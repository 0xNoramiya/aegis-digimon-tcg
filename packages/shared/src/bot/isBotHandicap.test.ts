import { describe, expect, it } from "vitest";
import { isBotHandicap } from "#shared/bot/isBotHandicap";

describe("isBotHandicap", () => {
  it("accepts whole security counts from 1 to 10", () => {
    expect(isBotHandicap({ playerSecurity: 1, botSecurity: 10 })).toBe(true);
  });

  it.each([
    null,
    "5",
    { playerSecurity: 5 },
    { playerSecurity: 0, botSecurity: 5 },
    { playerSecurity: 5, botSecurity: 11 },
    { playerSecurity: 2.5, botSecurity: 5 },
    { playerSecurity: "5", botSecurity: 5 },
  ])("refuses %j", (value) => {
    expect(isBotHandicap(value)).toBe(false);
  });
});
