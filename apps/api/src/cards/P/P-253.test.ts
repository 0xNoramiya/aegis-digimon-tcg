import { describe, expect, it } from "vitest";
import { digivolutionRequirementsFor, getCardDefinition } from "@aegis/shared";
import { runtimeCompiledCard } from "#api/engine/effects/interpreter";
import { advance } from "#api/engine/testkit/advance";
import { assertNoLoudGap, settle, setupEngine, type EngineSetup } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import { compiled } from "./P-253.js";
import "../index.js";

const cardId = "P-253";
const rizeGreymon = "BT12-042";
const xAntibody = "BT9-109";
const yellowTamer = "ST3-12";
const redTamer = "ST1-12";
const blueTamer = "ST2-12";
const yellowLevel4 = "ST3-06";
const redLevel4 = "ST1-05";
const blueLevel4 = "BT2-024";
const agumon = "BT3-007";
const plainLevel3 = "BT1-009";
const level5Opponent = "BT1-038";

function digivolve(s: EngineSetup, alternateRequirementIndex?: number) {
  return s.engine.applyIntent(0, {
    type: "digivolve",
    permanentId: s.perm("base").permanentId,
    instanceId: s.inst("rize").instanceId,
    ...(alternateRequirementIndex === undefined ? {} : { alternateRequirementIndex }),
  });
}

function setupDigivolve(base: string, options: { under?: string[]; hand?: string[]; accept?: boolean } = {}) {
  return setupEngine(
    {
      0: {
        battleArea: [{ card: base, as: "base", under: options.under ?? [] }],
        hand: [{ card: cardId, as: "rize" }, ...(options.hand ?? []).map((card) => ({ card }))],
        deck: [plainLevel3, plainLevel3],
      },
      1: { battleArea: [{ card: level5Opponent, as: "opponent" }] },
    },
    options.accept === false
      ? { autoDeclineOptional: true, autoSelectCards: true }
      : { autoAcceptOptional: true, autoSelectCards: true },
  );
}

async function digivolveAndSettle(s: EngineSetup, alternateRequirementIndex?: number) {
  await s.ready();
  expect(digivolve(s, alternateRequirementIndex)).toEqual({ ok: true });
  await settle(() => s.perm("base").topCard.cardId === cardId && s.state.pendingDecision === undefined);
}

const fieldCardIds = (s: EngineSetup, seat: 0 | 1) =>
  s.state.players[seat]!.battleArea.map((permanent) => permanent.topCard.cardId);

describe("P-253 RizeGreymon (X Antibody)", () => {
  it("matches the printed card", () => {
    expect(getCardDefinition(cardId)).toMatchObject({
      cardId,
      set: "P",
      nameEn: "RizeGreymon (X Antibody)",
      colors: ["Yellow", "Red"],
      kinds: ["Digimon", "Option"],
      level: 5,
      playCost: 5,
      dp: 9000,
      evoCosts: [
        { color: "Yellow", level: 4, memoryCost: 4 },
        { color: "Red", level: 4, memoryCost: 4 },
      ],
      forms: ["Ultimate"],
      attributes: ["Vaccine"],
      types: ["Cyborg", "X Antibody"],
      isDualCard: true,
      dualEffect: "Sunrise Buster",
      optionColorRequirements: ["Yellow"],
      rarity: "P",
    });
    expect(runtimeCompiledCard(cardId)).toMatchObject({ coverage: "full", residual: [] });
    expect(digivolutionRequirementsFor(cardId)).toEqual(compiled.digivolutionRequirement);
  });

  it.each([
    ["yellow", yellowLevel4],
    ["red", redLevel4],
  ])("digivolves from a %s level 4 Digimon for 4", async (_color, base) => {
    const s = setupDigivolve(base, { accept: false });
    s.state.memory = 4;
    await digivolveAndSettle(s);
    expect(s.state.memory).toBe(0);
  });

  it("can't digivolve from a level 4 Digimon that is neither yellow nor red", async () => {
    const s = setupDigivolve(blueLevel4);
    s.state.memory = 10;
    await s.ready();
    expect(digivolve(s)).toMatchObject({ ok: false });
  });

  it("digivolves from [RizeGreymon] for 1", async () => {
    const s = setupDigivolve(rizeGreymon, { accept: false });
    s.state.memory = 1;
    await digivolveAndSettle(s, 0);
    expect(s.state.memory).toBe(0);
  });

  it("has ＜Barrier＞ and ＜Decode＞", async () => {
    const s = setupEngine({ 0: { battleArea: [{ card: cardId, as: "rize" }] } });
    await s.ready();
    const view = observe(s.engine);
    expect(view.hasKeyword(s.perm("rize"), "Barrier")).toBe(true);
    expect(view.hasKeyword(s.perm("rize"), "Decode")).toBe(true);
  });

  it.each([
    ["yellow", yellowTamer],
    ["red", redTamer],
  ])("plays a %s Tamer from the hand when digivolving", async (_color, tamer) => {
    const s = setupDigivolve(yellowLevel4, { hand: [tamer] });
    s.state.memory = 4;
    await digivolveAndSettle(s);
    expect(fieldCardIds(s, 0)).toContain(tamer);
    assertNoLoudGap(s);
  });

  it("does not play a Tamer that is neither yellow nor red", async () => {
    const s = setupDigivolve(yellowLevel4, { hand: [blueTamer] });
    s.state.memory = 4;
    await digivolveAndSettle(s);
    expect(fieldCardIds(s, 0)).toEqual([cardId]);
  });

  it("activates its Option side [Main] when [X Antibody] is under it", async () => {
    const s = setupDigivolve(yellowLevel4, { under: [xAntibody] });
    s.state.memory = 4;
    await digivolveAndSettle(s);
    await settle(() => s.state.players[1]!.battleArea.length === 0);
    expect(s.state.players[1]!.trash.map((card) => card.cardId)).toEqual([level5Opponent]);
  });

  it("activates its Option side [Main] when [RizeGreymon] is under it", async () => {
    const s = setupDigivolve(rizeGreymon);
    s.state.memory = 1;
    await digivolveAndSettle(s, 0);
    await settle(() => s.state.players[1]!.battleArea.length === 0);
    expect(s.state.players[1]!.battleArea).toHaveLength(0);
  });

  it("does not activate its Option side without [RizeGreymon] or [X Antibody] under it", async () => {
    const s = setupDigivolve(yellowLevel4);
    s.state.memory = 4;
    await digivolveAndSettle(s);
    expect(s.state.players[1]!.battleArea).toHaveLength(1);
  });

  it("lets the player decline the Option side activation", async () => {
    const s = setupDigivolve(yellowLevel4, { under: [xAntibody], accept: false });
    s.state.memory = 4;
    await digivolveAndSettle(s);
    expect(s.state.players[1]!.battleArea).toHaveLength(1);
  });

  it("decodes into a level 5 or lower [Agumon]/[Greymon] name card when an effect makes it leave", async () => {
    const s = setupEngine(
      { 0: { battleArea: [{ card: cardId, as: "host", under: [{ card: agumon, as: "agumon" }] }] } },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    const agumonId = s.inst("agumon").instanceId;
    expect(await advance(s.engine).verb.deletePermanent([s.perm("host").permanentId], "byEffect")).toBe(1);
    await settle(() => s.state.players[0]!.battleArea.some((permanent) => permanent.topCard.instanceId === agumonId));
    expect(fieldCardIds(s, 0)).toEqual([agumon]);
  });

  it("does not decode into a card without [Agumon]/[Greymon] in its name", async () => {
    const s = setupEngine(
      { 0: { battleArea: [{ card: cardId, as: "host", under: [plainLevel3] }] } },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    expect(await advance(s.engine).verb.deletePermanent([s.perm("host").permanentId], "byEffect")).toBe(1);
    await settle();
    expect(s.state.players[0]!.battleArea).toHaveLength(0);
  });

  it("gives 1 opposing Digimon -12000 DP from its Option side", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: yellowLevel4 }], hand: [{ card: cardId, as: "option" }] },
        1: { battleArea: [{ card: level5Opponent, as: "opponent" }] },
      },
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    s.state.memory = 10;
    await s.ready();
    expect(
      s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId, useAs: "option" }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.battleArea.length === 0 && s.state.pendingDecision === undefined);
    expect(s.state.memory).toBe(5);
  });

  it("needs a yellow card on the field to use its Option side", async () => {
    const s = setupEngine({ 0: { battleArea: [{ card: redLevel4 }], hand: [{ card: cardId, as: "option" }] } });
    s.state.memory = 10;
    await s.ready();
    expect(
      s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId, useAs: "option" }),
    ).toEqual({ ok: false, reason: "color-requirement-unmet" });
  });
});
