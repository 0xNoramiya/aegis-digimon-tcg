export const CommunitySearchScope = {
  TITLES: { name: "TITLES", value: "titles" },
  CARDS: { name: "CARDS", value: "cards" },
} as const;

export type CommunitySearchScope = (typeof CommunitySearchScope)[keyof typeof CommunitySearchScope]["value"];
