import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import "#api/cards/index";
import { advance } from "#api/engine/testkit/advance";
import { setupScenario } from "#api/engine/testkit/scenario";
import type { BoardSpec } from "#api/engine/scenario/types";

function prepare(board: BoardSpec, accept = true) {
  return setupScenario(
    { board, memory: 5, turnSeat: 0, turnCount: 4, isFirstPlayersFirstTurn: false },
    { autoAcceptOptional: accept, autoDeclineOptional: !accept, autoSelectCards: true, autoChooseOption: true },
  );
}

it.each([
  [EffectTiming.OnPlay, true],
  [EffectTiming.OnStartMainPhase, true],
  [EffectTiming.OnStartMainPhase, false],
] as const)("places a TERMINAL card from hand face down to draw at timing %i (accept %s)", async (timing, accept) => {
  const s = prepare(
    { 0: { battleArea: [{ card: "EX14-067", as: "yu" }], hand: ["BT1-009", "EX14-013"], deck: ["BT1-010"] } },
    accept,
  );
  await s.ready();
  await advance(s.engine).fire(timing, s.perm("yu"));
  expect(s.perm("yu").stack.map((card) => [card.cardId, card.faceUp])).toEqual(accept ? [["EX14-013", false]] : []);
  expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual(
    accept ? ["BT1-009", "BT1-010"] : ["BT1-009", "EX14-013"],
  );
});

it("does not draw without a TERMINAL card in hand", async () => {
  const s = prepare({ 0: { battleArea: [{ card: "EX14-067", as: "yu" }], hand: ["BT1-009"], deck: ["BT1-010"] } });
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("yu"));
  expect(s.perm("yu").stack).toHaveLength(0);
  expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual(["BT1-009"]);
});

it("suspends after MachGaogamon's payment and digivolves a TERMINAL Digimon for two less", async () => {
  const s = prepare({
    0: {
      battleArea: [
        { card: "EX14-017", as: "base" },
        { card: "EX14-067", as: "yu", under: [{ card: "EX14-013", faceUp: false }] },
      ],
      hand: ["EX14-019"],
    },
    1: { battleArea: [{ card: "BT1-020", under: ["BT1-009"] }] },
  });
  await s.ready();
  await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("base"));
  expect(s.perm("yu").isSuspended).toBe(true);
  expect(s.perm("base").topCard.cardId).toBe("EX14-019");
  expect(s.state.memory).toBe(4);
});

it("plays the checked Tamer from security for free", async () => {
  const s = prepare({ 0: { security: [{ card: "EX14-067", as: "security", faceUp: true }], deck: ["EX14-013"] } });
  await s.ready();
  await advance(s.engine).fireForInstance(EffectTiming.Security, s.inst("security"));
  expect(s.state.players[0]!.battleArea[0]!.topCard.instanceId).toBe(s.inst("security").instanceId);
  expect(s.state.memory).toBe(5);
});
