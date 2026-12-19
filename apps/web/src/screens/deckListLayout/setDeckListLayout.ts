import type { DeckListLayout } from "@/screens/deckListLayout/DeckListLayout";
import { DECK_LIST_LAYOUT_STORAGE_KEY, deckListLayoutStore } from "@/screens/deckListLayout/deckListLayoutStore";

export function setDeckListLayout(layout: DeckListLayout): void {
  if (deckListLayoutStore.layout === layout) {
    return;
  }
  deckListLayoutStore.layout = layout;
  try {
    localStorage.setItem(DECK_LIST_LAYOUT_STORAGE_KEY, layout);
  } catch {}
  for (const listener of deckListLayoutStore.listeners) {
    listener();
  }
}
