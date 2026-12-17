export type LatencyStore = {
  get: () => number | undefined;
  set: (latencyMs: number) => void;
  subscribe: (listener: () => void) => () => void;
};

export function createLatencyStore(): LatencyStore {
  let latencyMs: number | undefined;
  const listeners = new Set<() => void>();
  return {
    get: () => latencyMs,
    set: (next) => {
      const rounded = Math.round(next);
      if (rounded === latencyMs) return;
      latencyMs = rounded;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
