import { afterEach, expect, it, vi } from "vitest";
import { readArena3dDeviceSignals } from "@/game/arena3d/quality/readArena3dDeviceSignals";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("keeps the classic board when the browser can only create WebGL 1 contexts", () => {
  vi.stubGlobal("window", { WebGLRenderingContext: Object, screen: { width: 800, height: 600 } });
  const getContext = vi.fn<(kind: string) => object | null>((kind) =>
    kind === "webgl2"
      ? null
      : {
          getParameter: () => 2048,
          getExtension: () => null,
        },
  );
  vi.stubGlobal("document", { createElement: () => ({ getContext }) });
  expect(readArena3dDeviceSignals()).toBeUndefined();
  expect(getContext).toHaveBeenCalledExactlyOnceWith("webgl2");
});
