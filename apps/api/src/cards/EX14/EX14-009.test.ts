import { afterEach, expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { syntheticDefinitions } from "#api/engine/testkit/syntheticDefinitions";
import "#api/cards/index";

const tamer = "TEST-TERMINAL-TAMER";
const next = "TEST-NEXT";
afterEach(() => {
  syntheticDefinitions.delete(tamer);
  syntheticDefinitions.delete(next);
});

it.each(["play", "move"])("Agumon adds NEXT and saves a different TERMINAL card face down on %s", async (timing) => {
  syntheticDefinitions.set(tamer, { ...getCardDefinition("BT1-087")!, cardId: tamer, types: ["TERMINAL"] });
  syntheticDefinitions.set(next, { ...getCardDefinition("BT1-009")!, cardId: next, types: ["NEXT"] });
  const agumon = { card: "EX14-009", as: "agumon" };
  const preferred: string[] = [];
  const s = setupEngine(
    {
      0: {
        breeding: timing === "move" ? agumon : undefined,
        hand: timing === "play" ? [agumon] : [],
        battleArea: [
          { card: "BT1-088", as: "other" },
          { card: tamer, as: "tamer" },
        ],
        deck: [{ card: next, as: "take" }, "EX14-010", "BT1-009", "BT1-010"],
        security: ["BT1-012"],
      },
      1: { deck: ["BT1-013"], security: ["BT1-014"] },
    },
    { autoSelectCards: true, autoOrderCards: true, preferInstanceIds: preferred },
  );
  preferred.push(s.inst("take").instanceId);
  s.state.memory = 5;
  await s.ready();
  const loop = timing === "move" ? s.engine.startTurnLoop() : undefined;
  if (loop) {
    await settle(() => s.state.phase === "Breeding");
  }
  const result = loop
    ? s.engine.applyIntent(0, { type: "moveFromBreeding", permanentId: s.perm("agumon").permanentId })
    : s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("agumon").instanceId });
  expect(result).toEqual({ ok: true });
  await settle(() => s.perm("tamer").stack.length === 1 && !s.state.pendingDecision);
  expect(s.perm("tamer").stack[0]).toMatchObject({ cardId: "EX14-010", faceUp: false });
  expect(s.perm("other").stack).toHaveLength(0);
  expect(s.state.players[0]!.hand.map((c) => c.cardId)).toEqual([next]);
  expect(s.state.players[0]!.deck.map((c) => c.cardId)).toEqual(["BT1-010", "BT1-009"]);
  if (loop) {
    s.engine.applyIntent(0, { type: "surrender" });
    await loop;
  }
});

it("returns unused revealed cards to the bottom without a TERMINAL Tamer", async () => {
  const s = setupEngine(
    {
      0: {
        hand: [{ card: "EX14-009", as: "agumon" }],
        battleArea: [{ card: "BT1-087", as: "other" }],
        deck: ["EX14-010", "EX14-063", "BT1-009", "BT1-010"],
      },
    },
    { autoSelectCards: true, autoOrderCards: true },
  );
  s.state.memory = 5;
  await s.ready();
  expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("agumon").instanceId }).ok).toBe(true);
  await settle(() => s.state.players[0]!.deck.length === 3 && !s.state.pendingDecision);
  expect(s.perm("other").stack).toHaveLength(0);
  expect(s.state.players[0]!.deck[0]!.cardId).toBe("BT1-010");
  expect(s.state.players[0]!.hand).toHaveLength(1);
});

it("evolves from Nyaromon for zero using the TERMINAL route", async () => {
  const s = setupEngine({
    0: { breeding: { card: "EX14-001", as: "egg" }, hand: [{ card: "EX14-009", as: "agumon" }], deck: ["BT1-009"] },
  });
  await s.ready();
  s.state.memory = 3;
  expect(
    s.engine.applyIntent(0, {
      type: "digivolve",
      permanentId: s.perm("egg").permanentId,
      instanceId: s.inst("agumon").instanceId,
      useAlternateCost: true,
    }).ok,
  ).toBe(true);
  await settle(() => s.perm("egg").topCard.cardId === "EX14-009");
  expect(s.perm("egg").stack[0]!.cardId).toBe("EX14-001");
  expect(s.state.memory).toBe(3);
});

it.each([
  { base: "BT1-001", evolution: "EX14-009" },
  { base: "BT1-009", evolution: "EX14-010" },
])("rejects the TERMINAL route on $base while keeping the red route", async ({ base, evolution }) => {
  const s = setupEngine({
    0: { breeding: { card: base, as: "base" }, hand: [{ card: evolution, as: "next" }], deck: ["BT1-009"] },
  });
  await s.ready();
  s.state.memory = 5;
  const permanentId = s.perm("base").permanentId;
  const instanceId = s.inst("next").instanceId;
  expect(
    s.engine.applyIntent(0, {
      type: "digivolve",
      permanentId,
      instanceId,
      useAlternateCost: true,
      alternateRequirementIndex: 0,
    }).ok,
  ).toBe(false);
  expect(s.engine.applyIntent(0, { type: "digivolve", permanentId, instanceId }).ok).toBe(true);
  await settle(() => s.perm("base").topCard.cardId === evolution);
  expect(s.state.memory).toBe(evolution === "EX14-009" ? 5 : 3);
});
