export const DeckListLayout = {
  ROWS: { name: "ROWS", value: "rows", icon: "List", labelKey: "deck.viewList" },
  CARDS: { name: "CARDS", value: "cards", icon: "LayoutGrid", labelKey: "deck.viewGrid" },
} as const;

export type DeckListLayout = (typeof DeckListLayout)[keyof typeof DeckListLayout]["value"];
