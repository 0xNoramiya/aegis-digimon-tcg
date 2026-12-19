import type { ScenarioFixture } from "#api/engine/scenario/types";
import { buildStoryDrawPile } from "#api/story/buildStoryDrawPile";
import { tutorialBlueDeckCounts } from "#api/tutorial/tutorialBlueDeckCounts";
import { tutorialRedDeckCounts } from "#api/tutorial/tutorialRedDeckCounts";

const playerHand = ["ST1-02", "ST1-03", "ST1-04", "ST1-05", "ST1-06", "ST1-07", "ST1-08", "ST1-09", "ST1-13"];
const playerField = ["BT14-011"];
const opponentHand = ["ST2-04", "ST2-05", "ST2-10"];
const opponentField = ["ST2-02"];
const playerSecurity = ["ST1-03", "ST1-04", "ST1-05", "ST1-06", "ST1-07"];
const opponentSecurity = ["ST2-03", "ST2-04", "ST2-05", "ST2-06", "ST2-07"];

const fixture: ScenarioFixture = {
  name: "timed-match-full-hand",
  memory: 3,
  turnSeat: 0,
  turnCount: 5,
  isFirstPlayersFirstTurn: false,
  presentation: { timed: true },
  board: {
    0: {
      hand: playerHand,
      security: playerSecurity,
      battleArea: [{ card: "BT14-011", as: "monochromon" }],
      deck: buildStoryDrawPile({
        counts: tutorialRedDeckCounts,
        placed: [...playerHand, ...playerField, ...playerSecurity],
        opening: ["ST1-10"],
      }),
    },
    1: {
      hand: opponentHand,
      security: opponentSecurity,
      battleArea: [{ card: "ST2-02", as: "gomamon" }],
      deck: buildStoryDrawPile({
        counts: tutorialBlueDeckCounts,
        placed: [...opponentHand, ...opponentField, ...opponentSecurity],
        opening: ["ST2-10", "ST2-05"],
      }),
    },
  },
};

export default fixture;
