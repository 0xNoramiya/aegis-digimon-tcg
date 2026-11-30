import type { GameState, Seat } from "@aegis/shared";

export function viewerDecisionSeconds(state: GameState, viewerSeat: Seat): number | undefined {
  const mulligan = state.pendingDecision?.kind === "mulligan";
  return state.inactivitySeat === viewerSeat && !mulligan ? state.inactivityRemainingSeconds : undefined;
}
