import { DeckListLayout } from "@/screens/deckListLayout/DeckListLayout";

export const DECK_LIST_LAYOUT_STORAGE_KEY = "aegis:deckListLayout";

function readDeckListLayout(): DeckListLayout {
  try {
    return localStorage.getItem(DECK_LIST_LAYOUT_STORAGE_KEY) === DeckListLayout.CARDS.value
      ? DeckListLayout.CARDS.value
      : DeckListLayout.ROWS.value;
  } catch {
    return DeckListLayout.ROWS.value;
  }
}

export const deckListLayoutStore = {
  layout: readDeckListLayout(),
  listeners: new Set<() => void>(),
};
