import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import "#api/cards/index";
import { advance } from "#api/engine/testkit/advance";
import { playByAssembly } from "#api/engine/testkit/assembly";
import { settle, setupEngine } from "#api/engine/testkit/harness";
import type { BoardSpec } from "#api/engine/scenario/types";

function prepare(board: BoardSpec, accept = true) {
  const s = setupEngine(board, { autoAcceptOptional: accept, autoDeclineOptional: !accept, autoSelectCards: true });
  s.state.memory = 10;
  return s;
}

it("assembles ShineGreymon, RizeGreymon, GeoGreymon and Agumon for 6 less with Rush, Piercing and Execute", async () => {
  const { s, result } = await playByAssembly("EX14-076", ["ST24-07", "ST24-06", "ST24-05", "BT1-010"], 10);
  expect(result).toEqual({ ok: true });
  await settle(() => s.state.players[0]!.battleArea.length === 1 && !s.state.pendingDecision);
  const host = s.state.players[0]!.battleArea[0]!;
  expect(host.stack).toHaveLength(4);
  expect([...host.keywords]).toEqual(expect.arrayContaining(["Rush", "Piercing", "Execute"]));
  expect(s.state.memory).toBe(1);
});

it("rejects Assembly when a named material is missing", async () => {
  const { s, result } = await playByAssembly("EX14-076", ["ST24-07", "ST24-06", "ST24-05", "BT1-009"], 10);
  expect(result.ok).toBe(false);
  expect(s.state.memory).toBe(10);
});

it.each([
  ["a green DATA SQUAD Lv.6 by the trait route", "BT26-049", true, 5],
  ["a red Lv.6 by the color route", "BT3-016", false, 5],
])("digivolves from %s", async (_, base, alternate, cost) => {
  const s = prepare({
    0: { battleArea: [{ card: base, as: "base" }], hand: [{ card: "EX14-076", as: "next" }] },
    1: { battleArea: [{ card: "EX14-077", as: "target" }] },
  });
  await s.ready();
  const intent = { type: "digivolve", permanentId: s.perm("base").permanentId, instanceId: s.inst("next").instanceId };
  expect(s.engine.applyIntent(0, alternate ? { ...intent, useAlternateCost: true } : intent).ok).toBe(true);
  await settle(() => s.perm("base").topCard.cardId === "EX14-076" && !s.state.pendingDecision);
  expect(s.state.memory).toBe(10 - cost);
  expect(s.perm("target").currentDP).toBe(1000);
});

it("rejects a green Lv.6 without DATA SQUAD", async () => {
  const s = prepare({ 0: { battleArea: [{ card: "BT1-080", as: "base" }], hand: [{ card: "EX14-076", as: "next" }] } });
  await s.ready();
  const intent = { type: "digivolve", permanentId: s.perm("base").permanentId, instanceId: s.inst("next").instanceId };
  expect(s.engine.applyIntent(0, { ...intent, useAlternateCost: true }).ok).toBe(false);
  expect(s.engine.applyIntent(0, intent).ok).toBe(false);
});

it("offers the opponent's breeding-area Digimon as a target without deleting it", async () => {
  const s = prepare({
    0: { battleArea: [{ card: "EX14-076", as: "ruin" }] },
    1: { battleArea: [{ card: "EX14-077", as: "battle" }], breeding: { card: "BT1-010", as: "breeding" } },
  });
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("ruin"));
  await settle(() => !s.state.pendingDecision);
  expect(s.decisions[0]?.req.options).toMatchObject({ min: 1, max: 1 });
  expect(s.decisions[0]?.req.options.candidateInstanceIds).toEqual(
    expect.arrayContaining([s.perm("battle").permanentId, s.perm("breeding").permanentId]),
  );
  expect(s.state.players[1]!.breeding?.topCard.cardId).toBe("BT1-010");
  expect(s.perm("breeding").currentDP).toBe(2000);
});

it("keeps the -15000 DP on hold on a breeding-area Digimon", async () => {
  const s = prepare({
    0: { battleArea: [{ card: "EX14-076", as: "ruin" }] },
    1: { breeding: { card: "BT1-010", as: "breeding" } },
  });
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("ruin"));
  await settle(() => !s.state.pendingDecision);
  await s.engine.recomputeContinuousEffects();
  expect(s.perm("breeding").currentDP).toBe(2000);
  expect(JSON.parse(s.perm("breeding").heldDpEffectsJson)).toEqual([
    expect.objectContaining({ kind: "dp", value: -15000 }),
  ]);
});

it("hatches on deletion, then digivolves the breeding Digimon into an Agumon-named card for free", async () => {
  const s = prepare({
    0: {
      battleArea: [{ card: "EX14-076", as: "ruin" }],
      eggDeck: ["EX14-001"],
      hand: ["BT1-009", "BT1-010"],
    },
  });
  await s.ready();
  await advance(s.engine).verb.deletePermanent([s.perm("ruin").permanentId]);
  await settle(() => !s.state.pendingDecision);
  const breeding = s.state.players[0]!.breeding;
  expect(breeding?.topCard.cardId).toBe("BT1-010");
  expect(breeding?.stack.map((card) => card.cardId)).toEqual(["EX14-001"]);
  expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual(["BT1-009"]);
  expect(s.state.memory).toBe(10);
});

it("does not digivolve into a card without Agumon, Greymon or DATA SQUAD", async () => {
  const s = prepare({
    0: { battleArea: [{ card: "EX14-076", as: "ruin" }], eggDeck: ["EX14-001"], hand: ["BT1-009"] },
  });
  await s.ready();
  await advance(s.engine).verb.deletePermanent([s.perm("ruin").permanentId]);
  await settle(() => !s.state.pendingDecision);
  expect(s.state.players[0]!.breeding?.topCard.cardId).toBe("EX14-001");
  expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual(["BT1-009"]);
});

it("does nothing on deletion when the hatch is declined and the breeding area is empty", async () => {
  const s = prepare(
    { 0: { battleArea: [{ card: "EX14-076", as: "ruin" }], eggDeck: ["EX14-001"], hand: ["BT1-010"] } },
    false,
  );
  await s.ready();
  await advance(s.engine).verb.deletePermanent([s.perm("ruin").permanentId]);
  await settle(() => !s.state.pendingDecision);
  expect(s.state.players[0]!.breeding).toBeUndefined();
  expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual(["BT1-010"]);
});
