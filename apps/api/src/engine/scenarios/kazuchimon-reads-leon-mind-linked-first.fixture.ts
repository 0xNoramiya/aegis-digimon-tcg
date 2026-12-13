import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "kazuchimon-reads-leon-mind-linked-first",
  board: {
    0: {
      battleArea: [
        { card: "BT20-089", as: "tamer" },
        { card: "BT16-023", as: "base" },
      ],
      hand: [{ card: "BT17-040", as: "kazuchimon" }],
      deck: ["BT1-009", "BT1-009", "BT1-009"],
    },
    1: {
      battleArea: [{ card: "BT1-020", as: "opponent" }],
      deck: ["BT1-009", "BT1-009", "BT1-009"],
    },
  },
  memory: 4,
  turnSeat: 0,
  turnCount: 3,
  isFirstPlayersFirstTurn: false,
};

export default fixture;
