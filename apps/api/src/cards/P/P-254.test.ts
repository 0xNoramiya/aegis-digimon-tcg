import { describe, expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared";
import { runtimeCompiledCard } from "#api/engine/effects/interpreter";
import { advance } from "#api/engine/testkit/advance";
import {
  assertNoLoudGap,
  settle,
  setupEngine,
  type EngineSetup,
  type SetupEngineOptions,
} from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import "../index.js";

const cardId = "P-254";
const venomMyotismon = "BT2-079";
const whiteDiaboromon = "BT5-084";
const purpleMaloMyotismon = "BT3-092";
const whiteArmageddemon = "BT5-085";
const secondAttacker = "BT1-010";
const blueLevel4 = "BT2-024";
const purpleVanilla = "BT11-075";
const blackVanilla = "BT2-064";
const filler = "BT1-009";
const deck = Array(20).fill(filler);
const security = Array(20).fill(filler);

async function endOwnTurnWithDelay(
  ownBattleArea: { card: string; as: string }[],
  trash: { card: string; as: string }[],
  options: SetupEngineOptions,
) {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: cardId, as: "option" }, ...ownBattleArea], trash, deck, security },
      1: { battleArea: [{ card: filler, as: "opponent" }], deck, security },
    },
    options,
  );
  s.state.memory = 3;
  const loop = s.engine.startTurnLoop();
  await advance(s.engine).waitForMainPhase(0);
  expect(s.engine.applyIntent(0, { type: "endPhase" })).toEqual({ ok: true });
  await advance(s.engine).waitForMainPhase(1);
  return { s, loop };
}

async function finish(s: EngineSetup, loop: Promise<unknown>) {
  expect(s.engine.applyIntent(1, { type: "surrender" })).toEqual({ ok: true });
  await loop;
}

const battleAreaInstanceIds = (s: EngineSetup) =>
  s.state.players[0]!.battleArea.map((permanent) => permanent.topCard.instanceId);
const trashInstanceIds = (s: EngineSetup) => s.state.players[0]!.trash.map((card) => card.instanceId);

describe("P-254 Matrix Conversion", () => {
  it("matches the printed card", () => {
    expect(getCardDefinition(cardId)).toMatchObject({
      cardId,
      set: "P",
      nameEn: "Matrix Conversion",
      colors: ["Black", "Purple"],
      kinds: ["Option"],
      playCost: 3,
      rarity: "P",
    });
    expect(runtimeCompiledCard(cardId)).toMatchObject({ coverage: "full", residual: [] });
  });

  it("ignores its color requirements while you have a card with [Diaboromon] in its text", async () => {
    const s = setupEngine(
      { 0: { battleArea: [{ card: whiteDiaboromon }], hand: [{ card: cardId, as: "option" }], deck } },
      { autoSelectCards: true },
    );
    s.state.memory = 5;
    await s.ready();
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId })).toEqual({
      ok: true,
    });
  });

  it("needs black and purple without the [Use Req.] cards", async () => {
    const s = setupEngine({ 0: { battleArea: [{ card: blueLevel4 }], hand: [{ card: cardId, as: "option" }] } });
    s.state.memory = 5;
    await s.ready();
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("option").instanceId })).toEqual({
      ok: false,
      reason: "color-requirement-unmet",
    });
  });

  it("draws 2, trashes 2 and places itself in the battle area", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: venomMyotismon }],
          hand: [{ card: cardId, as: "option" }, filler, filler],
          deck: [filler, filler, filler],
        },
      },
      { autoSelectCards: true },
    );
    s.state.memory = 5;
    await s.ready();
    const optionId = s.inst("option").instanceId;
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: optionId })).toEqual({ ok: true });
    await settle(
      () =>
        s.state.players[0]!.battleArea.some((permanent) => permanent.topCard.cardId === cardId) &&
        s.state.pendingDecision === undefined,
    );
    expect(s.state.players[0]!.hand).toHaveLength(2);
    expect(s.state.players[0]!.trash).toHaveLength(2);
    expect(s.state.players[0]!.deck).toHaveLength(1);
    expect(s.state.memory).toBe(2);
    assertNoLoudGap(s);
  });

  it("at the end of your turn deletes [VenomMyotismon] to play a purple [MaloMyotismon] text card from the trash", async () => {
    const { s, loop } = await endOwnTurnWithDelay(
      [{ card: venomMyotismon, as: "venom" }],
      [{ card: purpleMaloMyotismon, as: "malo" }],
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    expect(battleAreaInstanceIds(s)).toEqual([s.inst("malo").instanceId]);
    expect(trashInstanceIds(s)).toEqual(
      expect.arrayContaining([s.inst("option").instanceId, s.inst("venom").instanceId]),
    );
    await finish(s, loop);
  });

  it("does not play a card that doesn't share a color with the deleted Digimon", async () => {
    const { s, loop } = await endOwnTurnWithDelay(
      [{ card: venomMyotismon, as: "venom" }],
      [{ card: whiteArmageddemon, as: "armageddemon" }],
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    expect(trashInstanceIds(s)).toContain(s.inst("armageddemon").instanceId);
    expect(battleAreaInstanceIds(s)).not.toContain(s.inst("armageddemon").instanceId);
    await finish(s, loop);
  });

  it("deletes a white [Diaboromon] to play a white [Armageddemon] text card, not a purple one", async () => {
    const { s, loop } = await endOwnTurnWithDelay(
      [{ card: whiteDiaboromon, as: "diaboromon" }],
      [
        { card: purpleMaloMyotismon, as: "malo" },
        { card: whiteArmageddemon, as: "armageddemon" },
      ],
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    expect(battleAreaInstanceIds(s)).toEqual([s.inst("armageddemon").instanceId]);
    expect(trashInstanceIds(s)).toContain(s.inst("malo").instanceId);
    await finish(s, loop);
  });

  it("can use a same-color Option with [MaloMyotismon] in its text from the trash", async () => {
    const { s, loop } = await endOwnTurnWithDelay(
      [
        { card: venomMyotismon, as: "venom" },
        { card: purpleVanilla, as: "purple" },
        { card: blackVanilla, as: "black" },
      ],
      [{ card: cardId, as: "trashedCopy" }],
      { autoAcceptOptional: true, autoSelectCards: true, preferOptionIndex: 1 },
    );
    expect(s.state.players[0]!.battleArea.map((permanent) => permanent.topCard.cardId)).toEqual([
      purpleVanilla,
      blackVanilla,
      cardId,
    ]);
    expect(trashInstanceIds(s)).toContain(s.inst("option").instanceId);
    await finish(s, loop);
  });

  it("keeps everything in place when the Delay is declined", async () => {
    const { s, loop } = await endOwnTurnWithDelay(
      [{ card: venomMyotismon, as: "venom" }],
      [{ card: purpleMaloMyotismon, as: "malo" }],
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    expect(battleAreaInstanceIds(s)).toEqual([s.inst("option").instanceId, s.inst("venom").instanceId]);
    await finish(s, loop);
  });

  it("from security stops 1 opposing Digimon from attacking and returns to the hand", async () => {
    const preferred: string[] = [];
    const s = setupEngine(
      {
        0: { security: [{ card: cardId, as: "securityOption" }], deck },
        1: {
          battleArea: [
            { card: filler, as: "attacker" },
            { card: secondAttacker, as: "second" },
          ],
          deck,
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true, preferInstanceIds: preferred },
    );
    preferred.push(s.perm("second").topCard.instanceId);
    s.state.turnSeat = 1;
    s.state.memory = 3;
    await s.ready();
    const turn = s.engine.runOneTurn();
    await advance(s.engine).waitForMainPhase(1);
    expect(
      s.engine.applyIntent(1, {
        type: "attack",
        attackerPermanentId: s.perm("attacker").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.events.some((event) => event.kind === "securityChecked") && !observe(s.engine).isAttacking());
    expect(s.state.players[0]!.hand.map((card) => card.instanceId)).toContain(s.inst("securityOption").instanceId);
    expect(
      s.engine.applyIntent(1, {
        type: "attack",
        attackerPermanentId: s.perm("second").permanentId,
        target: { kind: "player" },
      }),
    ).toMatchObject({ ok: false });
    advance(s.engine).endMainPhaseIfOpen(1);
    await turn;
  });
});
