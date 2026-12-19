import type { Candidate } from "#api/bot/candidates";
import type { BotView } from "#api/bot/view";
import { PASS_TURN_MEMORY } from "#api/engine/MemoryGauge";

type Params<T> = {
  view: BotView;
  candidates: readonly T[];
  actionThreshold: number;
};

export function filterOpeningHardPlays<T extends { candidate: Candidate; score: number }>({
  view,
  candidates,
  actionThreshold,
}: Params<T>): readonly T[] {
  const breeding = view.breeding;
  if (view.turnCount > 2 || breeding === undefined || view.board.length > 0 || view.opponentBoard.length > 0) {
    return candidates;
  }

  const passCost = view.freeMemory + PASS_TURN_MEMORY;
  let breedingCost = Number.POSITIVE_INFINITY;
  for (const { candidate, score } of candidates) {
    if (
      score > actionThreshold &&
      candidate.kind === "digivolve" &&
      candidate.base?.permanentId === breeding.permanentId
    ) {
      breedingCost = Math.min(breedingCost, candidate.cost);
    }
  }
  if (breedingCost > passCost) return candidates;

  return candidates.filter(
    ({ candidate: { kind, intent, cost } }) =>
      kind !== "playDigimon" ||
      intent.type !== "playCard" ||
      intent.assembly !== undefined ||
      intent.digiXros !== undefined ||
      cost < passCost ||
      cost <= breedingCost,
  );
}
