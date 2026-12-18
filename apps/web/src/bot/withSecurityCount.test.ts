import { describe, expect, it } from "vitest";
import { withSecurityCount } from "@/bot/withSecurityCount";

describe("withSecurityCount", () => {
  it("changes one side and keeps the standard count for the other", () => {
    expect(withSecurityCount({ handicap: undefined, side: "botSecurity", count: 7 })).toEqual({
      playerSecurity: 5,
      botSecurity: 7,
    });
  });

  it("drops the handicap once both sides are back to the standard count", () => {
    expect(
      withSecurityCount({ handicap: { playerSecurity: 5, botSecurity: 7 }, side: "botSecurity", count: 5 }),
    ).toBeUndefined();
  });
});
