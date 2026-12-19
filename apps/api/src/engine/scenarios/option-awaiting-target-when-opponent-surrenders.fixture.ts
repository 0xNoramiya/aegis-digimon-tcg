import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "option-awaiting-target-when-opponent-surrenders",
  memory: 10,
  turnSeat: 0,
  turnCount: 3,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      hand: [{ card: "BT1-092", as: "nuclearLaser" }],
      deck: ["BT1-086", "BT1-009", "BT1-012", "BT1-013", "BT1-014", "BT1-015", "BT1-009"],
      eggDeck: ["BT1-001"],
      breeding: { card: "BT1-001" },
      security: ["BT1-009", "BT1-012"],
      battleArea: [
        { card: "BT1-019", as: "greymon" },
        { card: "BT1-009", as: "agumon" },
      ],
    },
    1: {
      deck: ["BT1-009", "BT1-012", "BT1-013", "BT1-014"],
      eggDeck: ["BT1-001"],
      security: ["BT1-019"],
    },
  },
};

export default fixture;
