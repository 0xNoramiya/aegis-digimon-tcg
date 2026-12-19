import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "link-to-breeding-through-effect",
  board: {
    0: {
      deck: Array<string>(10).fill("ST1-03"),
      security: 5,
      hand: [
        { card: "BT25-101", as: "divineArms" },
        { card: "BT24-091", as: "tidalStream" },
      ],
      battleArea: ["BT24-009"],
      breeding: { card: "BT25-008", as: "coronamon", under: ["BT25-001"] },
    },
    1: {
      deck: Array<string>(10).fill("ST1-03"),
      security: 5,
    },
  },
  memory: 6,
  turnSeat: 0,
  turnCount: 5,
  isFirstPlayersFirstTurn: false,
};

export default fixture;
