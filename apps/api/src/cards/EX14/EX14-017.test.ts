import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import "#api/cards/index";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupScenario } from "#api/engine/testkit/scenario";
import { settle } from "#api/engine/testkit/harness";
import type { BoardSpec } from "#api/engine/scenario/types";

function prepare(board: BoardSpec, preferred: string[] = []) {
  return setupScenario(
    { board, memory: 9, turnSeat: 0, turnCount: 4, isFirstPlayersFirstTurn: false },
    {
      autoAcceptOptional: true,
      autoSelectCards: true,
      autoChooseOption: true,
      preferInstanceIds: preferred,
      declinePrompts: ["Guard"],
    },
  );
}

const tamerWithTwoCards = {
  card: "BT1-085",
  as: "tamer",
  under: [
    { card: "BT1-009", faceUp: false },
    { card: "BT1-010", faceUp: false },
  ],
};

it.each([EffectTiming.OnPlay, EffectTiming.WhenDigivolving, EffectTiming.OnUseAttack])(
  "trashes 2 sources and locks a Digimon with as many sources or fewer at timing %i",
  async (timing) => {
    const preferred: string[] = [];
    const s = prepare(
      {
        0: { battleArea: [{ card: "EX14-017", as: "mach", under: ["EX14-015"] }, tamerWithTwoCards] },
        1: {
          battleArea: [
            { card: "BT1-020", as: "stripped", under: ["BT1-009", "BT1-010", "BT1-011"] },
            { card: "BT1-020", as: "big", under: ["BT1-009", "BT1-010"] },
          ],
        },
      },
      preferred,
    );
    preferred.push(s.perm("stripped").topCard.instanceId);
    await s.ready();
    await advance(s.engine).fireForPermanent(timing, s.perm("mach"), {
      attackerPermanentId: s.perm("mach").permanentId,
    });
    expect(s.perm("stripped").stack).toHaveLength(1);
    expect(s.perm("big").stack).toHaveLength(2);
    expect(s.perm("tamer").stack.map((card) => card.cardId)).toEqual(["BT1-010"]);
    expect(observe(s.engine).isRestricted(s.perm("stripped").permanentId, "suspend")).toBe(true);
    expect(observe(s.engine).isRestricted(s.perm("big").permanentId, "suspend")).toBe(false);
  },
);

it("still trashes sources but locks nothing without a face-down Tamer card", async () => {
  const s = prepare({
    0: {
      battleArea: [
        { card: "EX14-017", as: "mach" },
        { card: "BT1-085", as: "tamer" },
      ],
    },
    1: { battleArea: [{ card: "BT1-020", as: "target", under: ["BT1-009", "BT1-010"] }] },
  });
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("mach"));
  expect(s.perm("target").stack).toHaveLength(0);
  expect(observe(s.engine).isRestricted(s.perm("target").permanentId, "suspend")).toBe(false);
});

it("prevents leaving only once per turn by paying a face-down Tamer card", async () => {
  const s = prepare({ 0: { battleArea: [{ card: "EX14-017", as: "mach" }, tamerWithTwoCards] } });
  await s.ready();
  const id = s.perm("mach").permanentId;
  expect(await advance(s.engine).verb.deletePermanent([id], "byEffect")).toBe(0);
  expect(s.perm("tamer").stack.map((card) => card.cardId)).toEqual(["BT1-010"]);
  expect(await advance(s.engine).verb.deletePermanent([id], "byEffect")).toBe(1);
});

it("grants inherited Guard only to TERMINAL hosts", async () => {
  const s = prepare({
    0: {
      battleArea: [
        { card: "EX14-019", as: "terminal", under: ["EX14-017"] },
        { card: "BT1-084", as: "other", under: ["EX14-017"] },
      ],
    },
  });
  await s.ready();
  expect(observe(s.engine).hasKeyword(s.perm("terminal"), "Guard")).toBe(true);
  expect(observe(s.engine).hasKeyword(s.perm("other"), "Guard")).toBe(false);
});

it.each([
  ["EX14-013", true],
  ["EX14-015", true],
  ["EX14-009", true],
  ["EX14-017", false],
  ["BT1-009", false],
] as const)("checks Assembly with %s", async (card, valid) => {
  const s = prepare({
    0: { deck: ["BT1-009", "BT1-010"], hand: [{ card: "EX14-017", as: "mach" }], trash: [{ card, as: "material" }] },
  });
  await s.ready();
  const loop = s.engine.startTurnLoop();
  await advance(s.engine).waitForMainPhase(0);
  const result = s.engine.applyIntent(0, {
    type: "playCard",
    instanceId: s.inst("mach").instanceId,
    assembly: { materialInstanceIds: [s.inst("material").instanceId] },
  });
  expect(result.ok).toBe(valid);
  if (valid) {
    await settle(() => s.state.players[0]!.battleArea[0]?.topCard.cardId === "EX14-017");
  }
  expect(s.state.memory).toBe(valid ? 4 : 9);
  expect(s.state.players[0]!.battleArea[0]?.stack[0]?.cardId).toBe(valid ? card : undefined);
  s.engine.applyIntent(0, { type: "surrender" });
  await loop;
});
