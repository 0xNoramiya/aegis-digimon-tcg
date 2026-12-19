import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "touch-digivolution-into-raising",
  memory: 5,
  turnSeat: 0,
  turnCount: 3,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      breeding: { card: "ST1-01", as: "egg" },
      security: 5,
      hand: ["ST1-02", "ST1-03", "ST1-07", "ST1-04", ...Array<string>(8).fill("ST1-06")],
      deck: ["ST1-06", "ST1-06", "ST1-06"],
    },
    1: { deck: ["ST2-05", "ST2-05", "ST2-05"], security: 5 },
  },
};

export default fixture;
