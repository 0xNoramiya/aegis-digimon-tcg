import type { AddressInfo } from "node:net";
import express from "express";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMemoryPool } from "../db/memoryPool.fixture.js";
import { AccountStore } from "./AccountStore.js";
import { installAccountRoutes } from "./routes.js";

let url: string;
let cookie: string;
let store: AccountStore;
let close: () => Promise<void>;

beforeEach(async () => {
  store = new AccountStore(createMemoryPool());
  const app = express();
  app.use(express.json());
  installAccountRoutes(app, store);
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const account = await store.accountForIdentity("discord", "folder-owner", "Tamer");
  cookie = `aegis_session=${(await store.issueSession(account)).id}`;
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  close = () => new Promise<void>((resolve) => server.close(() => resolve()));
});

afterEach(async () => {
  await close();
  await store.close();
});

function putDeck(body: Record<string, unknown>): Promise<Response> {
  return fetch(`${url}/account/decks/foldered`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ name: "Foldered", mainDeck: ["BT1-010"], eggDeck: ["BT1-001"], ...body }),
  });
}

async function savedDeck() {
  const response = await fetch(`${url}/account/decks`, { headers: { Cookie: cookie } });
  return ((await response.json()) as Array<{ folder?: string }>)[0];
}

describe("PUT /account/decks/:id folder", () => {
  it("stores a trimmed folder and keeps it when a save leaves it out", async () => {
    expect((await putDeck({ folder: "  Locals  " })).status).toBe(200);
    expect((await savedDeck())?.folder).toBe("Locals");

    expect((await putDeck({})).status).toBe(200);
    expect((await savedDeck())?.folder).toBe("Locals");
  });

  it.each([null, "", "   "])("clears the folder when it is sent as %j", async (folder) => {
    await putDeck({ folder: "Locals" });
    expect((await putDeck({ folder })).status).toBe(200);
    expect((await savedDeck())?.folder).toBeUndefined();
  });

  it.each([
    ["a number", 7],
    ["a name over 40 characters", "x".repeat(41)],
  ])("rejects %s", async (_label, folder) => {
    expect((await putDeck({ folder })).status).toBe(400);
  });
});
