import type { Migration } from "#api/db/migrator";

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS community_deck_comments (
     id serial PRIMARY KEY,
     public_deck_id uuid NOT NULL REFERENCES public_decks(id) ON DELETE CASCADE,
     account_id uuid REFERENCES accounts(id) ON DELETE SET NULL,
     body text NOT NULL,
     created_at bigint NOT NULL
   )`,
  "CREATE INDEX IF NOT EXISTS community_deck_comments_deck_idx ON community_deck_comments(public_deck_id, id)",
];

export const communityDeckComments: Migration = {
  id: "072-community-deck-comments",
  up: async (db) => {
    for (const statement of STATEMENTS) {
      await db.query(statement);
    }
  },
};
