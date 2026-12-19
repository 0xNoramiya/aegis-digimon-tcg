import { isChunkLoadError } from "@/clientErrors/isChunkLoadError";
import { lazy, type LazyExoticComponent } from "react";

type LazyComponent = Awaited<ReturnType<Parameters<typeof lazy>[0]>>["default"];

type CreateLazyComponentParams<Module, Component extends LazyComponent> = {
  load: () => Promise<Module>;
  pick: (module: Module) => Component;
};

const reloadInProgress = new Promise<never>(() => undefined);

const FAILED_CHUNK_URL = /https?:\/\/\S+?\.js\b/;

function retryChunk<Module>(error: TypeError, load: () => Promise<Module>): Promise<Module> {
  const url = FAILED_CHUNK_URL.exec(error.message)?.[0];
  if (!url?.startsWith(`${window.location.origin}/`)) return load();
  return import(/* @vite-ignore */ `${url}?retry=${Date.now()}`) as Promise<Module>;
}

export function createLazyComponent<Module, Component extends LazyComponent>({
  load,
  pick,
}: CreateLazyComponentParams<Module, Component>): LazyExoticComponent<Component> {
  return lazy(async () => {
    const module: Module | undefined = await load().catch((error: unknown) => {
      if (error instanceof TypeError && isChunkLoadError(error) && navigator.onLine) {
        return retryChunk(error, load);
      }
      throw error;
    });
    if (module === undefined) {
      return reloadInProgress;
    }
    return { default: pick(module) };
  });
}
