import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  memory: 8,
  turnSeat: 0,
  turnCount: 0,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      hand: [{ card: "EX14-051", as: "chaos" }],
      trash: [
        { card: "BT4-115", as: "eligible" },
        { card: "BT7-109", as: "option" },
        { card: "EX14-051", as: "overLimit" },
      ],
      deck: Array<string>(8).fill("ST1-03"),
      eggDeck: ["BT1-001"],
      security: 3,
    },
    1: { deck: Array<string>(8).fill("ST1-03"), eggDeck: ["BT1-001"], security: 3 },
  },
  presentation: { holdBotAfterTurn: 1 },
};

export default fixture;
