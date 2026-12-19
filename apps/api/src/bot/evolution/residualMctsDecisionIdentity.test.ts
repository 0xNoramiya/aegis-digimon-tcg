import { describe, expect, it } from "vitest";
import { BLUE_DECK, RED_DECK } from "#api/engine/testDecks";
import { SEED_HEURISTIC } from "#api/bot/evolution/heuristic";
import { SEED_RESIDUAL } from "#api/bot/evolution/residualPolicy";
import { runMctsResidualMatch } from "#api/bot/evolution/runMctsResidualMatch";

const PINNED_SEARCHES = [
  [
    [3, 1, 0.60631],
    [0, 1, 0.578025],
    [1, 1, 0.561071],
    [5, 1, 0.503887],
    [4, 1, 0.481374],
    [2, 1, 0.391188],
    [6, 0, 0],
    [7, 0, 0],
    [8, 0, 0],
    [9, 0, 0],
    [10, 0, 0],
    [11, 0, 0],
  ],
  [
    [4, 1, 0.579841],
    [5, 1, 0.579328],
    [1, 1, 0.571696],
    [2, 1, 0.552317],
    [0, 1, 0.471199],
    [3, 1, 0.423871],
    [6, 0, 0],
    [7, 0, 0],
  ],
  [
    [0, 1, 0.587799],
    [2, 1, 0.496273],
    [4, 1, 0.388494],
    [1, 1, 0.377997],
    [3, 1, 0.350708],
    [5, 1, 0.335133],
    [6, 0, 0],
    [7, 0, 0],
    [8, 0, 0],
    [9, 0, 0],
    [10, 0, 0],
    [11, 0, 0],
    [12, 0, 0],
  ],
];

async function playPinnedMatch() {
  const game = await runMctsResidualMatch({
    seed: 719,
    learnerSeat: 0,
    decks: [RED_DECK, BLUE_DECK],
    program: SEED_RESIDUAL,
    simulations: 6,
    searchSeed: 917,
    maxSearches: 3,
    rolloutTurns: 1,
    moveOrderingProgram: SEED_HEURISTIC,
  });
  return {
    valid: game.valid,
    decisions: game.decisions,
    winnerSeat: game.result.winnerSeat,
    searches: game.searches.map((search) =>
      search.root.map(({ action, visits, meanReward }) => [action, visits, Number(meanReward.toFixed(6))]),
    ),
  };
}

describe("residual MCTS decision identity", () => {
  it("keeps the pinned root statistics and chosen actions for a fixed seed and rollout count", async () => {
    const game = await playPinnedMatch();
    expect(game).toEqual({ valid: true, decisions: 60, winnerSeat: 1, searches: PINNED_SEARCHES });
  }, 180_000);
});
