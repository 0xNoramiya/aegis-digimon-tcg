import type { Migration } from "#api/db/migrator";

export const deckFolder: Migration = {
  id: "071-deck-folder",
  up: "ALTER TABLE saved_decks ADD COLUMN IF NOT EXISTS folder text",
};
