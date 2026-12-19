import { useSyncExternalStore } from "react";
import { DeckListLayout } from "@/screens/deckListLayout/DeckListLayout";
import { deckListLayoutStore } from "@/screens/deckListLayout/deckListLayoutStore";

function getDeckListLayout(): DeckListLayout {
  return deckListLayoutStore.layout;
}

function subscribeDeckListLayout(listener: () => void): () => void {
  deckListLayoutStore.listeners.add(listener);
  return () => deckListLayoutStore.listeners.delete(listener);
}

export function useDeckListLayout(): DeckListLayout {
  return useSyncExternalStore(subscribeDeckListLayout, getDeckListLayout, () => DeckListLayout.ROWS.value);
}
