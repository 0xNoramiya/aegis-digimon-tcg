import { describe, expect, it } from "vitest";
import { getAbandonCooldownMs } from "#shared/account/getAbandonCooldownMs";

describe("getAbandonCooldownMs", () => {
  it("escalates cooldowns from 2 minutes up to 30 minutes", () => {
    expect(getAbandonCooldownMs({ recentCount: 0 })).toBe(0);
    expect(getAbandonCooldownMs({ recentCount: 1 })).toBe(2 * 60 * 1000);
    expect(getAbandonCooldownMs({ recentCount: 2 })).toBe(5 * 60 * 1000);
    expect(getAbandonCooldownMs({ recentCount: 3 })).toBe(15 * 60 * 1000);
    expect(getAbandonCooldownMs({ recentCount: 4 })).toBe(30 * 60 * 1000);
    expect(getAbandonCooldownMs({ recentCount: 10 })).toBe(30 * 60 * 1000);
  });
});
