import type { Pool } from "pg";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMemoryPool } from "#api/db/memoryPool.fixture";
import { runMigrations } from "#api/db/migrator";
import { migrations } from "#api/db/migrations/index";

describe("066-feedback-withdrawn-status", () => {
  let pool: Pool;
  beforeEach(async () => {
    pool = createMemoryPool();
    await runMigrations(pool, migrations);
  });
  afterEach(async () => {
    await pool.end();
  });

  const insert = (status: string, githubStatus = "disabled") =>
    pool.query("INSERT INTO feedback_reports (report, created_at, github_status, status) VALUES ('{}',1,$1,$2)", [
      githubStatus,
      status,
    ]);

  it("accepts the withdrawn status and keeps refusing unknown statuses and delivery states", async () => {
    await insert("withdrawn");
    await insert("wont_fix");

    await expect(insert("closed")).rejects.toThrow(/check/i);
    await expect(insert("new", "bogus")).rejects.toThrow(/check/i);
  });
});
