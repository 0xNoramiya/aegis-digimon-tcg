import type { Migration } from "#api/db/migrator";

type Database = Parameters<Extract<Migration["up"], (db: never) => unknown>>[0];

const FALLBACK_STATUS_CHECKS = ["feedback_reports_status_check", "feedback_reports_constraint_2"];

async function statusCheckNames(db: Database): Promise<string[]> {
  try {
    const rows = await db.query<{ conname: string }>(
      `SELECT c.conname FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid
       WHERE c.contype='c' AND t.relname='feedback_reports' AND pg_get_constraintdef(c.oid) LIKE '%wont_fix%'`,
    );
    return rows.rows.map((row) => row.conname);
  } catch {
    return [];
  }
}

export const feedbackWithdrawnStatus: Migration = {
  id: "066-feedback-withdrawn-status",
  up: async (db) => {
    const named = await statusCheckNames(db);
    for (const name of named.length > 0 ? named : FALLBACK_STATUS_CHECKS) {
      await db.query(`ALTER TABLE feedback_reports DROP CONSTRAINT IF EXISTS ${name}`);
    }
    await db.query(
      `ALTER TABLE feedback_reports ADD CONSTRAINT feedback_reports_status_check
         CHECK (status IN ('new', 'triaged', 'in_progress', 'resolved', 'wont_fix', 'duplicate', 'withdrawn'))`,
    );
  },
};
