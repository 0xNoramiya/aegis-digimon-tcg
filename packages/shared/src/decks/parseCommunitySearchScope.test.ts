import { describe, expect, it } from "vitest";
import { CommunitySearchScope } from "#shared/decks/CommunitySearchScope";
import { parseCommunitySearchScope } from "#shared/decks/parseCommunitySearchScope";

describe("parseCommunitySearchScope", () => {
  it("accepts every known scope", () => {
    expect(parseCommunitySearchScope("cards")).toBe(CommunitySearchScope.CARDS.value);
    expect(parseCommunitySearchScope("titles")).toBe(CommunitySearchScope.TITLES.value);
  });

  it("falls back to titles for missing, unknown or non-string values", () => {
    for (const raw of [undefined, "", "1", "constructor", "CARDS", 1, ["cards"]]) {
      expect(parseCommunitySearchScope(raw)).toBe(CommunitySearchScope.TITLES.value);
    }
  });
});
