import { describe, expect, it } from "vitest";
import { DEFAULT_COMMUNITY_BROWSE_FILTERS } from "@/screens/community/CommunityBrowseFilters";
import { parseCommunityBrowseFilters } from "@/screens/community/parseCommunityBrowseFilters";
import { serializeCommunityBrowseFilters } from "@/screens/community/serializeCommunityBrowseFilters";

describe("community browse filters in the URL", () => {
  it("omits every default so the plain browse page has no query", () => {
    expect(serializeCommunityBrowseFilters(DEFAULT_COMMUNITY_BROWSE_FILTERS)).toBe("");
    expect(parseCommunityBrowseFilters("")).toEqual(DEFAULT_COMMUNITY_BROWSE_FILTERS);
  });

  it("round-trips search text, the card toggle, sort, period, colors and the guide filter", () => {
    const filters = {
      search: "jesmon & co",
      searchScope: "cards" as const,
      sort: "new" as const,
      period: "month" as const,
      colors: ["Red", "Blue"],
      withGuide: true,
    };
    const query = serializeCommunityBrowseFilters(filters);
    expect(query).toBe("?q=jesmon+%26+co&scope=cards&sort=new&period=month&colors=Red%2CBlue&guide=1");
    expect(parseCommunityBrowseFilters(query)).toEqual(filters);
  });

  it("falls back to defaults for unknown values and drops unknown or repeated colors", () => {
    expect(parseCommunityBrowseFilters("?sort=hot&period=year&scope=yes&guide=true&colors=Red,Pink,Red,None")).toEqual({
      ...DEFAULT_COMMUNITY_BROWSE_FILTERS,
      colors: ["Red"],
    });
  });

  it("trims the search text and keeps it within the API limit", () => {
    expect(serializeCommunityBrowseFilters({ ...DEFAULT_COMMUNITY_BROWSE_FILTERS, search: "   " })).toBe("");
    expect(parseCommunityBrowseFilters(`?q=${"a".repeat(80)}`).search).toHaveLength(60);
  });
});
