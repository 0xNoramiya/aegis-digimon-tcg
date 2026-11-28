import type { Migration } from "#api/db/migrator";

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS tournament_game_replays (
     game_id uuid PRIMARY KEY REFERENCES tournament_games(id),
     archive bytea NOT NULL,
     byte_size integer NOT NULL,
     created_at bigint NOT NULL
   )`,
];

export const tournamentGameReplays: Migration = {
  id: "065-tournament-game-replays",
  up: async (db) => {
    for (const statement of STATEMENTS) {
      await db.query(statement);
    }
  },
};
