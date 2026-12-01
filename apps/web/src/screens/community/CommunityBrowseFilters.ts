import type { CommunityPeriod, CommunitySort } from "@aegis/shared/decks/community";
import { CommunitySearchScope } from "@aegis/shared/decks/CommunitySearchScope";

export type CommunityBrowseFilters = {
  search: string;
  searchScope: CommunitySearchScope;
  sort: CommunitySort;
  period: CommunityPeriod;
  colors: readonly string[];
  withGuide: boolean;
};

export const DEFAULT_COMMUNITY_BROWSE_FILTERS: CommunityBrowseFilters = {
  search: "",
  searchScope: CommunitySearchScope.TITLES.value,
  sort: "top",
  period: "week",
  colors: [],
  withGuide: false,
};
