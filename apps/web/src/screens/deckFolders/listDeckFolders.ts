import type { DeckListing } from "@/game/decks";

export function listDeckFolders(decks: readonly Pick<DeckListing, "folder">[]): string[] {
  const folders = new Set(decks.flatMap((deck) => (deck.folder ? [deck.folder] : [])));
  return [...folders].sort((a, b) => a.localeCompare(b));
}
