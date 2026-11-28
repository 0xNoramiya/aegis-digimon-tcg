import type { CommunityPeriod, CommunitySort } from "@aegis/shared/decks/community";

export type CommunityBrowseFilters = {
  search: string;
  searchCards: boolean;
  sort: CommunitySort;
  period: CommunityPeriod;
  colors: readonly string[];
  withGuide: boolean;
};

export const DEFAULT_COMMUNITY_BROWSE_FILTERS: CommunityBrowseFilters = {
  search: "",
  searchCards: false,
  sort: "top",
  period: "week",
  colors: [],
  withGuide: false,
};
