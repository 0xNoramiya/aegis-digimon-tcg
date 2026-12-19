import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "theater-selects-revealed-ts-card",
  memory: 5,
  turnSeat: 0,
  turnCount: 3,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      battleArea: ["BT24-009"],
      hand: [{ card: "BT24-100", as: "theater" }],
      deck: [
        "BT1-009",
        { card: "BT25-055", as: "deramon" },
        { card: "BT26-092", as: "shota" },
        { card: "BT25-039", as: "sirenmon" },
        "BT1-009",
      ],
      security: 3,
    },
    1: { deck: ["BT1-009", "BT1-009"], security: 3 },
  },
};

export default fixture;
