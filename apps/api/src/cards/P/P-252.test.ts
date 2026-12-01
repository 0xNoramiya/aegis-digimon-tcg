import { describe, expect, it } from "vitest";
import { EffectTiming, getCardDefinition, Phase } from "@aegis/shared";
import { runtimeCompiledCard } from "#api/engine/effects/interpreter";
import { advance } from "#api/engine/testkit/advance";
import { assertNoLoudGap, settle, setupEngine, type PermanentSpec } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import "../index.js";

const cardId = "P-252";
const alysionTamer = "BD01-10";
const iceSnowTextTamer = "EX8-066";
const plainBlueTamer = "ST2-12";
const vanillaIceSnowLevel4 = "BT11-026";
const vanillaBlueLevel3 = "BT1-027";
const vanillaBlueLevel5 = "BT1-038";
const weakBlueLevel3 = "BT1-028";
const bottomSource = "BT1-003";
const middleSource = "BT1-009";
const topSource = "BT1-010";

async function startMainPhaseWith(tamer: string, opponentBattleArea: PermanentSpec[]) {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: cardId, as: "renamon" }, { card: tamer }] },
      1: { battleArea: opponentBattleArea },
    },
    { autoSelectCards: true },
  );
  s.state.memory = 0;
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnStartMainPhase, s.perm("renamon"));
  await settle(() => s.state.pendingDecision === undefined);
  return s;
}

async function attackPlayerWith(host: string) {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: host, as: "host", under: [cardId], dp: 7000 }] },
      1: {
        battleArea: [
          { card: vanillaBlueLevel3, as: "suspendedBare", suspended: true },
          { card: weakBlueLevel3, as: "stacked", under: [bottomSource] },
          { card: vanillaBlueLevel5, as: "bare" },
        ],
        security: [weakBlueLevel3, weakBlueLevel3, weakBlueLevel3],
      },
    },
    { autoAcceptOptional: true, autoSelectCards: true },
  );
  await s.ready();
  expect(
    s.engine.applyIntent(0, {
      type: "attack",
      attackerPermanentId: s.perm("host").permanentId,
      target: { kind: "player" },
    }),
  ).toEqual({ ok: true });
  await settle(() => s.state.phase === Phase.Main && !observe(s.engine).isAttacking(), 5000);
  return s;
}

const stackIds = (s: ReturnType<typeof setupEngine>, alias: string) => s.perm(alias).stack.map((card) => card.cardId);

describe("P-252 Renamon", () => {
  it("matches the printed card", () => {
    expect(getCardDefinition(cardId)).toMatchObject({
      cardId,
      set: "P",
      nameEn: "Renamon",
      nameJp: "レナモン",
      colors: ["Blue"],
      kinds: ["Digimon"],
      level: 3,
      playCost: 3,
      dp: 2000,
      evoCosts: [{ color: "Blue", level: 2, memoryCost: 0 }],
      forms: ["Rookie"],
      attributes: ["Data"],
      types: ["Beastkin", "ALYSION"],
      rarity: "P",
    });
    expect(runtimeCompiledCard(cardId)).toMatchObject({ coverage: "full", residual: [] });
  });

  it("has the [Ice-Snow] trait through its [Rule]", async () => {
    const s = setupEngine({ 0: { battleArea: [{ card: cardId, as: "renamon" }] } });
    await s.ready();
    expect(observe(s.engine).hasEffectiveTrait(s.perm("renamon"), "Ice-Snow")).toBe(true);
  });

  it("with an [ALYSION] Tamer trashes the bottom 2 digivolution cards and gains 1 memory once none remain", async () => {
    const s = await startMainPhaseWith(alysionTamer, [
      { card: vanillaBlueLevel5, as: "target", under: [bottomSource, middleSource] },
    ]);
    expect(stackIds(s, "target")).toEqual([]);
    expect(s.state.players[1]!.trash.map((card) => card.cardId).sort()).toEqual([bottomSource, middleSource].sort());
    expect(s.state.memory).toBe(1);
    assertNoLoudGap(s);
  });

  it("links Renamon to the opposing Digimon whose digivolution cards it trashes", async () => {
    const s = await startMainPhaseWith(alysionTamer, [
      { card: vanillaBlueLevel5, as: "target", under: [bottomSource, middleSource] },
    ]);
    expect(s.events.filter((event) => event.kind === "effectTargetsSelected")).toEqual([
      {
        kind: "effectTargetsSelected",
        seat: 0,
        sourcePermanentId: s.perm("renamon").permanentId,
        targetPermanentIds: [s.perm("target").permanentId],
      },
    ]);
  });

  it("keeps the top digivolution card and gains no memory while the opponent still has digivolution cards", async () => {
    const s = await startMainPhaseWith(alysionTamer, [
      { card: vanillaBlueLevel5, as: "target", under: [bottomSource, middleSource, topSource] },
    ]);
    expect(stackIds(s, "target")).toEqual([topSource]);
    expect(s.state.memory).toBe(0);
  });

  it("also works with a Tamer that has [Ice-Snow] in its text", async () => {
    const s = await startMainPhaseWith(iceSnowTextTamer, [
      { card: vanillaBlueLevel5, as: "target", under: [bottomSource, middleSource] },
    ]);
    expect(stackIds(s, "target")).toEqual([]);
    expect(s.state.memory).toBe(1);
  });

  it("does nothing without a Tamer that has [Ice-Snow] in its text or the [ALYSION] trait", async () => {
    const s = await startMainPhaseWith(plainBlueTamer, [
      { card: vanillaBlueLevel5, as: "target", under: [bottomSource, middleSource] },
    ]);
    expect(stackIds(s, "target")).toEqual([bottomSource, middleSource]);
    expect(s.state.memory).toBe(0);
  });

  it("lets an [Ice-Snow] host redirect to the unsuspended Digimon with the fewest digivolution cards", async () => {
    const s = await attackPlayerWith(vanillaIceSnowLevel4);
    expect(s.state.players[1]!.battleArea.map((permanent) => permanent.permanentId)).toEqual([
      s.perm("suspendedBare").permanentId,
      s.perm("stacked").permanentId,
    ]);
    expect(s.state.players[1]!.security).toHaveLength(3);
    assertNoLoudGap(s);
  });

  it("gives no redirect to a host without the [Ice-Snow] trait", async () => {
    const s = await attackPlayerWith(vanillaBlueLevel3);
    expect(s.state.players[1]!.battleArea).toHaveLength(3);
    expect(s.state.players[1]!.security).toHaveLength(2);
  });
});
