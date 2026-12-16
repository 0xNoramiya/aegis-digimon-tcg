import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  name: "end-of-turn-attack-trigger-lapses-before-opponent-end-effect",
  memory: 3,
  turnSeat: 0,
  turnCount: 5,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      battleArea: [
        { card: "AD1-021", as: "marcus" },
        { card: "P-253", as: "rizeGreymon", under: [{ card: "BT13-012", as: "geoGreymon" }] },
      ],
      security: 5,
      deck: Array(16).fill("BT1-009"),
    },
    1: {
      battleArea: [{ card: "EX14-070", as: "aiAndMako" }],
      trash: [{ card: "EX14-037", as: "impmon" }, ...Array(10).fill("BT1-009")],
      security: 5,
      deck: Array(16).fill("BT1-009"),
    },
  },
};

export default fixture;
