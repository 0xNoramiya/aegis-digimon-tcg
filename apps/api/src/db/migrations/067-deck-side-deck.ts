import type { Migration } from "#api/db/migrator";

export const deckSideDeck: Migration = {
  id: "067-deck-side-deck",
  up: "ALTER TABLE saved_decks ADD COLUMN IF NOT EXISTS side_deck jsonb NOT NULL DEFAULT '[]'::jsonb",
};
