import express from "express";
import type { Server } from "node:http";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AccountStore, type AuthSession } from "#api/accounts/AccountStore";
import { createMemoryPool } from "#api/db/memoryPool.fixture";
import { installRankedRoutes } from "#api/ranked/installRankedRoutes";

let accounts: AccountStore;
let server: Server;
let base: string;
let currentSession: AuthSession | undefined;

beforeEach(async () => {
  currentSession = undefined;
  vi.stubEnv("AEGIS_RANKED_ENABLED", "true");
  accounts = new AccountStore(createMemoryPool());
  await accounts.ensureReady();
  const app = express();
  installRankedRoutes({ app, accounts, session: async () => currentSession });
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("test server address missing");
  base = `http://127.0.0.1:${address.port}`;
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await accounts.close();
});

async function recordFact(
  matchId: string,
  accountId: string,
  opponentId: string,
  [archetype, opponentArchetype, result]: [string, string, string],
  origin = "ranked",
) {
  await accounts.pool.query(
    "INSERT INTO competitive_match_facts (match_id,account_id,opponent_account_id,origin,format,region,archetype,opponent_archetype,classifier_version,result,finished_at) VALUES ($1,$2,$3,$4,'standard',NULL,$5,$6,1,$7,1000)",
    [matchId, accountId, opponentId, origin, archetype, opponentArchetype, result],
  );
}

it("returns only the signed-in player's matchups, grouped by both archetypes", async () => {
  const me = await accounts.accountForIdentity("discord", "me", "Me");
  const rival = await accounts.accountForIdentity("discord", "rival", "Rival");
  await recordFact("m1", me.id, rival.id, ["Imperialdramon", "Jesmon", "win"]);
  await recordFact("m1", rival.id, me.id, ["Jesmon", "Imperialdramon", "loss"]);
  await recordFact("m2", me.id, rival.id, ["Imperialdramon", "Jesmon", "loss"]);
  await recordFact("m3", me.id, rival.id, ["Imperialdramon", "Jesmon", "win"]);
  await recordFact("m4", me.id, rival.id, ["Imperialdramon", "Jesmon", "win"], "tournament");

  expect((await fetch(`${base}/ranked/matchups/mine`)).status).toBe(401);

  currentSession = { id: "session", expiresAt: Number.MAX_SAFE_INTEGER, account: me };
  const response = await fetch(`${base}/ranked/matchups/mine?format=standard&origin=ranked&from=0&until=2000`);
  expect(await response.json()).toEqual([
    { archetype: "Imperialdramon", opponentArchetype: "Jesmon", games: 3, wins: 2, losses: 1, draws: 0 },
  ]);
  expect((await fetch(`${base}/ranked/matchups/mine?origin=casual`)).status).toBe(400);
});
