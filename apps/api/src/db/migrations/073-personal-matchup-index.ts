import type { Migration } from "#api/db/migrator";

export const personalMatchupIndex: Migration = {
  id: "073-personal-matchup-index",
  up: "CREATE INDEX IF NOT EXISTS competitive_match_facts_account ON competitive_match_facts(account_id, origin, format, finished_at)",
};
