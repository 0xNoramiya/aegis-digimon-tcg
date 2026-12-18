import type { Migration } from "#api/db/migrator";

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS match_abandon_records (
     room_id text NOT NULL,
     account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
     kind text NOT NULL CHECK (kind IN ('disconnect', 'ranked_dodge')),
     created_at bigint NOT NULL,
     cooldown_until bigint NOT NULL,
     PRIMARY KEY (room_id, account_id)
   )`,
  "CREATE INDEX IF NOT EXISTS match_abandon_records_account_idx ON match_abandon_records(account_id, created_at DESC)",
];

export const matchAbandonCooldowns: Migration = {
  id: "070-match-abandon-cooldowns",
  up: async (db) => {
    for (const statement of STATEMENTS) {
      await db.query(statement);
    }
  },
};
