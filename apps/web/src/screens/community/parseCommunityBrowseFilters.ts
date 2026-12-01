import { COMMUNITY_PERIODS, COMMUNITY_SORTS } from "@aegis/shared/decks/community";
import { parseCommunitySearchScope } from "@aegis/shared/decks/parseCommunitySearchScope";
import { CardColor } from "@aegis/shared/schema/enums";
import {
  DEFAULT_COMMUNITY_BROWSE_FILTERS,
  type CommunityBrowseFilters,
} from "@/screens/community/CommunityBrowseFilters";

const MAX_SEARCH = 60;
const DECK_COLORS: readonly string[] = Object.values(CardColor).filter((color) => color !== CardColor.None);

export function parseCommunityBrowseFilters(search: string): CommunityBrowseFilters {
  const params = new URLSearchParams(search);
  const defaults = DEFAULT_COMMUNITY_BROWSE_FILTERS;
  const colors = (params.get("colors") ?? "").split(",").filter((color) => DECK_COLORS.includes(color));
  return {
    search: (params.get("q") ?? "").slice(0, MAX_SEARCH),
    searchScope: parseCommunitySearchScope(params.get("scope")),
    sort: COMMUNITY_SORTS.find((value) => value === params.get("sort")) ?? defaults.sort,
    period: COMMUNITY_PERIODS.find((value) => value === params.get("period")) ?? defaults.period,
    colors: [...new Set(colors)],
    withGuide: params.get("guide") === "1",
  };
}
