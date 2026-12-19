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
  [EffectTiming.OnPlay, true, true],
  [EffectTiming.OnStartMainPhase, false, true],
  [EffectTiming.OnStartMainPhase, true, false],
] as const)(
  "separates placement from memory at timing %i (accept %s, opponent %s)",
  async (timing, accept, opponent) => {
    const s = prepare(
      {
        0: { battleArea: [{ card: "EX14-066", as: "tamer" }], deck: ["EX14-009"] },
        1: { battleArea: [opponent ? "EX14-010" : "BT1-085"] },
      },
      accept,
    );
    await s.ready();
    await advance(s.engine).fire(timing, s.perm("tamer"));
    expect(s.perm("tamer").stack).toHaveLength(accept ? 1 : 0);
    expect(s.perm("tamer").stack.map((card) => card.faceUp)).toEqual(accept ? [false] : []);
    expect(s.state.memory).toBe(opponent ? 6 : 5);
  },
);

it("suspends after RizeGreymon's payment and digivolves a TERMINAL Digimon for two less", async () => {
  const s = prepare({
    0: {
      battleArea: [
        { card: "EX14-011", as: "base" },
        { card: "EX14-066", as: "tamer", under: [{ card: "EX14-009", faceUp: false }] },
      ],
      hand: ["EX14-012"],
      deck: ["EX14-009", "EX14-010"],
    },
    1: { battleArea: ["EX14-010"] },
  });
  await s.ready();
  await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("base"));
  expect(s.perm("tamer").isSuspended).toBe(true);
  expect(s.perm("base").topCard.cardId).toBe("EX14-012");
  expect(s.state.memory).toBe(4);
});

it("plays the checked Tamer from security for free", async () => {
  const s = prepare({ 0: { security: [{ card: "EX14-066", as: "security", faceUp: true }], deck: ["EX14-009"] } });
  await s.ready();
  await advance(s.engine).fireForInstance(EffectTiming.Security, s.inst("security"));
  expect(s.state.players[0]!.battleArea[0]!.topCard.instanceId).toBe(s.inst("security").instanceId);
  expect(s.state.memory).toBe(5);
});
