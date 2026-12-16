const CHUNK_LOAD_FAILURE =
  /Unable to preload CSS for|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed/;

export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : error;
  return typeof message === "string" && CHUNK_LOAD_FAILURE.test(message);
}
