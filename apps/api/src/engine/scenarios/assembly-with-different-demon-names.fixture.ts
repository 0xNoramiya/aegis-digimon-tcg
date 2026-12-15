import type { ScenarioFixture } from "#api/engine/scenario/types";

const fixture: ScenarioFixture = {
  memory: 9,
  turnSeat: 0,
  turnCount: 0,
  isFirstPlayersFirstTurn: false,
  board: {
    0: {
      hand: [
        { card: "EX14-077", as: "ogudomon" },
        { card: "BT3-091", as: "handLilithmon" },
      ],
      trash: [
        { card: "EX6-058", as: "creepymon" },
        { card: "EX14-040", as: "demidevimon" },
        { card: "EX14-042", as: "vilemon" },
        { card: "EX14-037", as: "impmon" },
        { card: "EX14-070", as: "tamer" },
        { card: "BT12-110", as: "option" },
        { card: "BT3-091", as: "lilithmon" },
        { card: "EX14-053", as: "otherCreepymon" },
        { card: "EX6-073", as: "avatar" },
      ],
      deck: Array<string>(8).fill("BT1-009"),
      security: 3,
    },
    1: {
      battleArea: [{ card: "BT1-071", under: ["BT1-064"] }],
      trash: ["BT2-055"],
      deck: Array<string>(8).fill("BT1-009"),
      security: 3,
    },
  },
  presentation: { holdBotAfterTurn: 1 },
};

export default fixture;
