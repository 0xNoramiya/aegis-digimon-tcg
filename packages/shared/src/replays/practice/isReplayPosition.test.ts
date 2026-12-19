import { describe, expect, it } from "vitest";
import { isReplayPosition } from "#shared/replays/practice/isReplayPosition";

const seat = {
  name: "Tamer",
  hand: ["BT1-010"],
  deck: ["BT1-011"],
  eggDeck: ["BT1-001"],
  security: ["BT1-012"],
  trash: [],
  delayZone: [],
  battleArea: [{ card: "BT1-010", under: ["BT1-009"], linked: [], suspended: true }],
  breeding: null,
};
const position = { turnSeat: 0, turnCount: 4, firstPlayersFirstTurn: false, memory: 3, seats: [seat, seat] };

describe("isReplayPosition", () => {
  it("accepts a well-formed position", () => {
    expect(isReplayPosition(position)).toBe(true);
  });

  it.each([
    ["an invalid turn seat", { ...position, turnSeat: 2 }],
    ["memory out of range", { ...position, memory: 11 }],
    ["one seat", { ...position, seats: [seat] }],
    ["a non-string card", { ...position, seats: [{ ...seat, hand: [7] }, seat] }],
    ["an oversized zone", { ...position, seats: [{ ...seat, deck: Array(81).fill("BT1-011") }, seat] }],
    ["a malformed permanent", { ...position, seats: [{ ...seat, battleArea: [{ card: "BT1-010" }] }, seat] }],
  ])("refuses %s", (_label, value) => {
    expect(isReplayPosition(value)).toBe(false);
  });
});
