import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import "#api/cards/index";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupScenario } from "#api/engine/testkit/scenario";
import type { BoardSpec } from "#api/engine/scenario/types";

function prepare(board: BoardSpec, accept = true) {
  return setupScenario(
    { board, memory: 5, turnSeat: 0, turnCount: 4, isFirstPlayersFirstTurn: false },
    { autoAcceptOptional: accept, autoDeclineOptional: !accept, autoSelectCards: accept, autoChooseOption: accept },
  );
}

it.each([true, false])("plays one TERMINAL card from hand for 2 less once per turn (accept=%s)", async (accept) => {
  const s = prepare(
    { 0: { battleArea: [{ card: "EX14-015", as: "gaogamon" }], hand: ["BT1-009", "EX14-013", "EX14-013"] } },
    accept,
  );
  await s.ready();
  const attacker = s.perm("gaogamon");
  for (let attack = 0; attack < 2; attack++) {
    await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, attacker, {
      attackerPermanentId: attacker.permanentId,
    });
  }
  expect(s.state.players[0]!.battleArea).toHaveLength(accept ? 2 : 1);
  expect(s.state.memory).toBe(accept ? 4 : 5);
  expect(s.state.players[0]!.hand.map((card) => card.cardId)).toContain("BT1-009");
});

it("has Jamming itself and grants it as an inherited effect", async () => {
  const s = prepare({
    0: {
      battleArea: [
        { card: "EX14-015", as: "gaogamon" },
        { card: "EX14-017", as: "host", under: ["EX14-015"] },
        { card: "BT1-020", as: "other" },
      ],
    },
  });
  await s.ready();
  expect(observe(s.engine).hasKeyword(s.perm("gaogamon"), "Jamming")).toBe(true);
  expect(observe(s.engine).hasKeyword(s.perm("host"), "Jamming")).toBe(true);
  expect(observe(s.engine).hasKeyword(s.perm("other"), "Jamming")).toBe(false);
});
