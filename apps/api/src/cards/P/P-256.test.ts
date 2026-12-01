import { describe, expect, it } from "vitest";
import { EffectTiming, getCardDefinition } from "@aegis/shared";
import { runtimeCompiledCard } from "#api/engine/effects/interpreter";
import { advance } from "#api/engine/testkit/advance";
import { assertNoLoudGap, settle, setupEngine, type EngineSetup } from "#api/engine/testkit/harness";
import "../index.js";

const cardId = "P-256";
const nsoCost5 = "EX8-013";
const nspLevel3 = "EX7-038";
const wgCost6 = "BT21-038";
const plainLevel3 = "BT1-009";
const plainLevel4 = "ST1-05";
const securityFiller = "BT1-028";

const ownSecurity = (s: EngineSetup) => s.state.players[0]!.security;
const ownFieldCardIds = (s: EngineSetup) => s.state.players[0]!.battleArea.map((permanent) => permanent.topCard.cardId);

describe("P-256 Folder Continent", () => {
  it("matches the printed card", () => {
    expect(getCardDefinition(cardId)).toMatchObject({
      cardId,
      set: "P",
      nameEn: "Folder Continent",
      colors: ["White"],
      kinds: ["Option"],
      playCost: 2,
      types: ["NSp", "DS", "NSo", "WG", "ME", "VB"],
      rarity: "P",
    });
    expect(runtimeCompiledCard(cardId)).toMatchObject({ coverage: "full", residual: [] });
  });

  it("without white cards adds the top security card, places itself face up, then plays a trait card for 3 less", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: plainLevel4 }],
          hand: [
            { card: cardId, as: "option" },
            { card: nsoCost5, as: "skullMeramon" },
          ],
          security: [{ card: securityFiller, as: "top" }, securityFiller],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    s.state.memory = 5;
    await s.ready();
    const optionId = s.inst("option").instanceId;
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: optionId })).toEqual({ ok: true });
    await settle(() => ownFieldCardIds(s).includes(nsoCost5) && s.state.pendingDecision === undefined);

    expect(ownSecurity(s)[0]).toMatchObject({ instanceId: optionId, faceUp: true });
    expect(ownSecurity(s)).toHaveLength(2);
    expect(s.state.players[0]!.hand.map((card) => card.instanceId)).toEqual([s.inst("top").instanceId]);
    expect(s.state.memory).toBe(1);
    await s.engine.recomputeContinuousEffects();
    expect(s.state.players[0]!.battleArea.find((permanent) => permanent.topCard.cardId === nsoCost5)?.currentDP).toBe(
      9000,
    );
    assertNoLoudGap(s);
  });

  it("does not play a card without one of the listed traits", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: plainLevel4 }],
          hand: [{ card: cardId, as: "option" }, { card: plainLevel3 }],
          security: [securityFiller],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    s.state.memory = 5;
    await s.ready();
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => ownSecurity(s)[0]?.cardId === cardId && s.state.pendingDecision === undefined);
    expect(ownFieldCardIds(s)).toEqual([plainLevel4]);
    expect(s.state.memory).toBe(3);
  });

  it("can't ignore its color requirements while a [Folder Continent] is face up in security", async () => {
    const s = setupEngine({
      0: {
        battleArea: [{ card: plainLevel4 }],
        hand: [{ card: cardId, as: "option" }],
        security: [{ card: cardId, faceUp: true }],
      },
    });
    s.state.memory = 10;
    await s.ready();
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId })).toEqual({
      ok: false,
      reason: "color-requirement-unmet",
    });
  });

  it("gives your level 3 or higher Digimon +2000 DP while face up in security", async () => {
    const s = setupEngine({
      0: {
        security: [{ card: cardId, faceUp: true }],
        battleArea: [{ card: plainLevel3, as: "rookie" }],
      },
    });
    await s.ready();
    await s.engine.recomputeContinuousEffects();
    expect(s.perm("rookie").currentDP).toBe(5000);
  });

  it("does not boost while face down in security", async () => {
    const s = setupEngine({
      0: { security: [cardId], battleArea: [{ card: plainLevel3, as: "rookie" }] },
    });
    await s.ready();
    await s.engine.recomputeContinuousEffects();
    expect(s.perm("rookie").currentDP).toBe(3000);
  });

  it("from security plays a play cost 5 or lower listed trait card from the trash", async () => {
    const s = setupEngine(
      {
        0: {
          security: [{ card: cardId, as: "securityOption" }],
          trash: [{ card: nsoCost5, as: "skullMeramon" }],
          hand: [{ card: wgCost6 }],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).fireForInstance(EffectTiming.SecuritySkill, s.inst("securityOption"));
    await settle(() => ownFieldCardIds(s).includes(nsoCost5) && s.state.pendingDecision === undefined);
    expect(ownFieldCardIds(s)).toEqual([nsoCost5]);
    expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual([wgCost6]);
  });

  it("from security plays a listed trait card from the hand but never one above play cost 5", async () => {
    const s = setupEngine(
      {
        0: {
          security: [{ card: cardId, as: "securityOption" }],
          hand: [{ card: wgCost6 }, { card: nspLevel3 }],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).fireForInstance(EffectTiming.SecuritySkill, s.inst("securityOption"));
    await settle(() => ownFieldCardIds(s).length === 1 && s.state.pendingDecision === undefined);
    expect(ownFieldCardIds(s)).toEqual([nspLevel3]);
  });
});
