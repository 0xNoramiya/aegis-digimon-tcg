import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import "#api/cards/index";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupScenario } from "#api/engine/testkit/scenario";
import type { BoardSpec } from "#api/engine/scenario/types";
import { settle } from "#api/engine/testkit/harness";

function prepare(board: BoardSpec) {
  return setupScenario(
    { board, memory: 9, turnSeat: 0, turnCount: 4, isFirstPlayersFirstTurn: false },
    { autoAcceptOptional: true, autoSelectCards: true, autoChooseOption: true },
  );
}

it.each([EffectTiming.OnPlay, EffectTiming.WhenDigivolving, EffectTiming.OnUseAttack])(
  "uses boosted DP and pays only the bottom face-down card at timing %i",
  async (timing) => {
    const s = prepare({
      0: {
        battleArea: [
          { card: "EX14-011", as: "rize" },
          {
            card: "BT1-085",
            as: "tamer",
            under: [
              { card: "BT1-009", faceUp: false },
              { card: "BT1-010", faceUp: false },
            ],
          },
        ],
      },
      1: { battleArea: [{ card: "EX14-012" }, { card: "BT1-009", dp: 10000 }] },
    });
    await s.ready();
    await advance(s.engine).fireForPermanent(timing, s.perm("rize"), {
      attackerPermanentId: s.perm("rize").permanentId,
    });
    expect(s.perm("rize").currentDP).toBe(10000);
    expect(s.perm("tamer").stack.map((c) => c.cardId)).toEqual(["BT1-010"]);
    expect(s.state.players[1]!.trash.map((c) => c.cardId)).toEqual(["BT1-009"]);
  },
);

it("prevents leaving only once per turn even with another payment available", async () => {
  const s = prepare({
    0: {
      battleArea: [
        { card: "EX14-011", as: "rize" },
        {
          card: "BT1-085",
          as: "tamer",
          under: [
            { card: "BT1-009", faceUp: false },
            { card: "BT1-010", faceUp: false },
          ],
        },
      ],
    },
  });
  await s.ready();
  const id = s.perm("rize").permanentId;
  expect(await advance(s.engine).verb.deletePermanent([id], "byEffect")).toBe(0);
  expect(await advance(s.engine).verb.deletePermanent([id], "byEffect")).toBe(1);
  expect(s.perm("tamer").stack).toHaveLength(1);
});

it("grants inherited Guard only to TERMINAL hosts", async () => {
  const s = prepare({
    0: {
      battleArea: [
        { card: "EX14-012", as: "terminal", under: ["EX14-011"] },
        { card: "BT1-084", as: "other", under: ["EX14-011"] },
      ],
    },
  });
  await s.ready();
  expect(observe(s.engine).hasKeyword(s.perm("terminal"), "Guard")).toBe(true);
  expect(observe(s.engine).hasKeyword(s.perm("other"), "Guard")).toBe(false);
});

it.each([
  ["BT1-010", true],
  ["EX14-010", true],
  ["EX14-001", true],
  ["EX14-011", false],
  ["BT1-009", false],
] as const)("checks Assembly with %s", async (card, valid) => {
  const s = prepare({
    0: { deck: ["BT1-009", "BT1-010"], hand: [{ card: "EX14-011", as: "rize" }], trash: [{ card, as: "material" }] },
  });
  await s.ready();
  const loop = s.engine.startTurnLoop();
  await advance(s.engine).waitForMainPhase(0);
  const result = s.engine.applyIntent(0, {
    type: "playCard",
    instanceId: s.inst("rize").instanceId,
    assembly: { materialInstanceIds: [s.inst("material").instanceId] },
  });
  expect(result.ok).toBe(valid);
  if (valid) {
    await settle(() => s.state.players[0]!.battleArea[0]?.currentDP === 10000);
  }
  expect(s.state.memory).toBe(valid ? 4 : 9);
  expect(s.state.players[0]!.battleArea[0]?.stack[0]?.cardId).toBe(valid ? card : undefined);
  s.engine.applyIntent(0, { type: "surrender" });
  await loop;
});
