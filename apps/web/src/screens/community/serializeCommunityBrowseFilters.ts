import {
  DEFAULT_COMMUNITY_BROWSE_FILTERS,
  type CommunityBrowseFilters,
} from "@/screens/community/CommunityBrowseFilters";

export function serializeCommunityBrowseFilters(filters: CommunityBrowseFilters): string {
  const defaults = DEFAULT_COMMUNITY_BROWSE_FILTERS;
  const params = new URLSearchParams();
  const search = filters.search.trim();
  if (search) params.set("q", search);
  if (filters.searchScope !== defaults.searchScope) params.set("scope", filters.searchScope);
  if (filters.sort !== defaults.sort) params.set("sort", filters.sort);
  if (filters.period !== defaults.period) params.set("period", filters.period);
  if (filters.colors.length > 0) params.set("colors", filters.colors.join(","));
  if (filters.withGuide) params.set("guide", "1");
  const query = params.toString();
  return query ? `?${query}` : "";
}
