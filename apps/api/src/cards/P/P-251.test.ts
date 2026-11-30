import { describe, expect, it } from "vitest";
import { digivolutionRequirementsFor, getCardDefinition, Phase } from "@aegis/shared";
import { runtimeCompiledCard } from "#api/engine/effects/interpreter";
import { assertNoLoudGap, settle, setupEngine, type EngineSetup } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import { compiled } from "./P-251.js";
import "../index.js";

const cardId = "P-251";
const omniShoutmon = "BT11-015";
const xAntibody = "BT9-109";
const xrosHeartTamer = "BT12-087";
const plainRedTamer = "ST1-12";
const redLevel4 = "ST1-05";
const yellowLevel4 = "ST3-06";
const blueLevel4 = "BT2-024";
const greenXrosHeartLevel4 = "BT10-049";
const plainLevel3 = "BT1-009";
const weakSecurity = "BT1-028";
const highDpLevel6 = "BT1-084";
const midDpLevel5 = "BT1-038";

function digivolve(s: EngineSetup, base: string, alternateRequirementIndex?: number) {
  return s.engine.applyIntent(0, {
    type: "digivolve",
    permanentId: s.perm(base).permanentId,
    instanceId: s.inst("omni").instanceId,
    ...(alternateRequirementIndex === undefined ? {} : { alternateRequirementIndex }),
  });
}

function setupDigivolve(base: string, options: { under?: string[]; hand?: string[] } = {}) {
  return setupEngine(
    {
      0: {
        battleArea: [{ card: base, as: "base", under: options.under ?? [] }],
        hand: [{ card: cardId, as: "omni" }, ...(options.hand ?? []).map((card) => ({ card }))],
        deck: [plainLevel3, plainLevel3],
      },
      1: { security: [weakSecurity, weakSecurity, weakSecurity] },
    },
    { autoAcceptOptional: true, autoSelectCards: true },
  );
}

describe("P-251 OmniShoutmon (X Antibody)", () => {
  it("matches the printed card", () => {
    expect(getCardDefinition(cardId)).toMatchObject({
      cardId,
      set: "P",
      nameEn: "OmniShoutmon (X Antibody)",
      colors: ["Red", "Yellow"],
      kinds: ["Digimon", "Option"],
      level: 5,
      playCost: 4,
      dp: 9000,
      evoCosts: [
        { color: "Red", level: 4, memoryCost: 4 },
        { color: "Yellow", level: 4, memoryCost: 4 },
      ],
      forms: ["Ultimate"],
      attributes: ["Vaccine"],
      types: ["Dragonkin", "X Antibody"],
      isDualCard: true,
      dualEffect: "Flare Rock Soul",
      optionColorRequirements: ["Red"],
      rarity: "P",
    });
    expect(runtimeCompiledCard(cardId)).toMatchObject({ coverage: "full", residual: [] });
    expect(digivolutionRequirementsFor(cardId)).toEqual(compiled.digivolutionRequirement);
  });

  it.each([
    ["red", redLevel4],
    ["yellow", yellowLevel4],
  ])("digivolves from a %s level 4 Digimon for 4", async (_color, base) => {
    const s = setupDigivolve(base);
    s.state.memory = 4;
    await s.ready();
    expect(digivolve(s, "base")).toEqual({ ok: true });
    await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);
    expect(s.state.memory).toBe(0);
  });

  it("can't digivolve from a level 4 Digimon that is neither red, yellow nor [Xros Heart]", async () => {
    const s = setupDigivolve(blueLevel4);
    s.state.memory = 10;
    await s.ready();
    expect(digivolve(s, "base")).toMatchObject({ ok: false });
  });

  it("digivolves from [OmniShoutmon] for 1", async () => {
    const s = setupDigivolve(omniShoutmon);
    s.state.memory = 1;
    await s.ready();
    expect(digivolve(s, "base", 0)).toEqual({ ok: true });
    await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);
    expect(s.state.memory).toBe(0);
  });

  it("digivolves from a level 4 [Xros Heart] Digimon of another color for 4", async () => {
    const s = setupDigivolve(greenXrosHeartLevel4);
    s.state.memory = 4;
    await s.ready();
    expect(digivolve(s, "base", 1)).toEqual({ ok: true });
    await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);
    expect(s.state.memory).toBe(0);
  });

  it("has ＜Raid＞, ＜Armor Purge＞ and the [Xros Heart] trait", async () => {
    const s = setupEngine({ 0: { battleArea: [{ card: cardId, as: "omni" }] } });
    await s.ready();
    const view = observe(s.engine);
    expect(view.hasKeyword(s.perm("omni"), "Raid")).toBe(true);
    expect(view.hasKeyword(s.perm("omni"), "Armor Purge")).toBe(true);
    expect(view.hasEffectiveTrait(s.perm("omni"), "Xros Heart")).toBe(true);
  });

  it("plays an [Xros Heart] Tamer, then attacks with ＜Piercing＞ and ＜Security A. +1＞ when [X Antibody] is under it", async () => {
    const s = setupDigivolve(redLevel4, { under: [xAntibody], hand: [xrosHeartTamer] });
    s.state.memory = 4;
    await s.ready();
    expect(digivolve(s, "base")).toEqual({ ok: true });
    await settle(
      () => s.state.phase === Phase.Main && !observe(s.engine).isAttacking() && s.state.pendingDecision === undefined,
      5000,
    );

    expect(s.state.players[0]!.battleArea.map((permanent) => permanent.topCard.cardId)).toContain(xrosHeartTamer);
    expect(s.state.players[1]!.security).toHaveLength(1);
    expect(s.perm("base").isSuspended).toBe(true);
    expect(observe(s.engine).hasKeyword(s.perm("base"), "Piercing")).toBe(true);
    assertNoLoudGap(s);
  });

  it("asks for the Tamer with the hand selection alone, without a yes/no prompt first", async () => {
    const s = setupEngine({
      0: {
        battleArea: [{ card: redLevel4, as: "base" }],
        hand: [{ card: cardId, as: "omni" }, { card: xrosHeartTamer }],
        deck: [plainLevel3, plainLevel3],
      },
    });
    s.state.memory = 4;
    await s.ready();
    expect(digivolve(s, "base")).toEqual({ ok: true });
    await settle(() => s.state.pendingDecision !== undefined);
    expect(s.state.pendingDecision?.kind).toBe("selectCards");
  });

  it("does not play a Tamer without the [Xros Heart] trait", async () => {
    const s = setupDigivolve(redLevel4, { hand: [plainRedTamer] });
    s.state.memory = 4;
    await s.ready();
    expect(digivolve(s, "base")).toEqual({ ok: true });
    await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);
    expect(s.state.players[0]!.battleArea).toHaveLength(1);
  });

  it("does not attack when neither [OmniShoutmon] nor [X Antibody] is under it", async () => {
    const s = setupDigivolve(redLevel4);
    s.state.memory = 4;
    await s.ready();
    expect(digivolve(s, "base")).toEqual({ ok: true });
    await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);
    expect(s.state.players[1]!.security).toHaveLength(3);
    expect(s.perm("base").isSuspended).toBe(false);
  });

  it("lets the player decline the attack", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: omniShoutmon, as: "base" }],
          hand: [{ card: cardId, as: "omni" }],
          deck: [plainLevel3],
        },
        1: { security: [weakSecurity, weakSecurity, weakSecurity] },
      },
      { autoDeclineOptional: true },
    );
    s.state.memory = 1;
    await s.ready();
    expect(digivolve(s, "base", 0)).toEqual({ ok: true });
    await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);
    expect(s.state.players[1]!.security).toHaveLength(3);
    expect(s.perm("base").isSuspended).toBe(false);
  });

  it("needs a red card or an [Xros Heart] trait card on the field to use its Option side", async () => {
    const s = setupEngine({
      0: { battleArea: [{ card: yellowLevel4 }], hand: [{ card: cardId, as: "option" }] },
    });
    s.state.memory = 10;
    await s.ready();
    expect(
      s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId, useAs: "option" }),
    ).toEqual({ ok: false, reason: "color-requirement-unmet" });
  });

  it("deletes the opponent's highest DP Digimon from its Option side", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: greenXrosHeartLevel4 }], hand: [{ card: cardId, as: "option" }] },
        1: {
          battleArea: [
            { card: highDpLevel6, as: "highest" },
            { card: midDpLevel5, as: "middle" },
          ],
        },
      },
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    s.state.memory = 10;
    await s.ready();
    expect(
      s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId, useAs: "option" }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.battleArea.length === 1 && s.state.pendingDecision === undefined);
    expect(s.state.players[1]!.battleArea.map((permanent) => permanent.permanentId)).toEqual([
      s.perm("middle").permanentId,
    ]);
    expect(s.state.memory).toBe(6);
  });
});
