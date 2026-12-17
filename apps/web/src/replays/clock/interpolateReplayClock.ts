import type { GameState } from "@aegis/shared";

const CLOCK_FIELDS = [
  "timerRemaining0",
  "timerRemaining1",
  "mulliganTimerRemaining0",
  "mulliganTimerRemaining1",
] as const;

export function interpolateReplayClock(state: GameState, next: GameState | undefined, progress: number): GameState {
  if (!state.matchTimer || !next || progress <= 0) return state;
  const share = Math.min(1, progress);
  const clocks = Object.fromEntries(
    CLOCK_FIELDS.map((field) => [field, Math.round(state[field] + (next[field] - state[field]) * share)]),
  );
  return CLOCK_FIELDS.every((field) => clocks[field] === state[field]) ? state : ({ ...state, ...clocks } as GameState);
}
