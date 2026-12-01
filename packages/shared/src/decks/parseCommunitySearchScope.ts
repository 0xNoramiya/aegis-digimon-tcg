import { CommunitySearchScope } from "#shared/decks/CommunitySearchScope";

export function parseCommunitySearchScope(raw: unknown): CommunitySearchScope {
  const match = Object.values(CommunitySearchScope).find((scope) => scope.value === raw);
  return match?.value ?? CommunitySearchScope.TITLES.value;
}
