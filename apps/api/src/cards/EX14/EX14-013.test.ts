import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import "#api/cards/index";
import { advance } from "#api/engine/testkit/advance";
import { setupScenario } from "#api/engine/testkit/scenario";
import type { BoardSpec } from "#api/engine/scenario/types";

function prepare(board: BoardSpec) {
  return setupScenario(
    { board, memory: 5, turnSeat: 0, turnCount: 4, isFirstPlayersFirstTurn: false },
    { autoAcceptOptional: true, autoSelectCards: true, autoChooseOption: true, autoOrderCards: true },
  );
}

it("adds one TWIN card and one TERMINAL card and returns the rest to the bottom", async () => {
  const s = prepare({
    0: {
      battleArea: [{ card: "EX14-013", as: "gaomon" }],
      deck: ["BT1-009", "EX14-015", "EX14-066", "BT1-010"],
    },
  });
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("gaomon"));
  expect(
    s.state.players[0]!.hand.map((card) => card.cardId).toSorted((left, right) => left.localeCompare(right)),
  ).toEqual(["EX14-015", "EX14-066"]);
  expect(s.state.players[0]!.deck.map((card) => card.cardId)).toEqual(["BT1-010", "BT1-009"]);
});

it("adds only one card when a single revealed card fits both traits", async () => {
  const s = prepare({
    0: {
      battleArea: [{ card: "EX14-013", as: "gaomon" }],
      deck: ["BT1-009", "EX14-015", "BT1-010", "BT1-011"],
    },
  });
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("gaomon"));
  expect(s.state.players[0]!.hand.map((card) => card.cardId)).toEqual(["EX14-015"]);
  expect(s.state.players[0]!.deck).toHaveLength(3);
});

it.each([
  [7, 1],
  [8, 0],
])("inherited attack draw with %i cards in hand draws %i once per turn", async (handSize, drawn) => {
  const s = prepare({
    0: {
      battleArea: [{ card: "EX14-015", as: "host", under: ["EX14-013"] }],
      hand: Array.from({ length: handSize }, () => "BT1-009"),
      deck: ["BT1-010", "BT1-011"],
    },
  });
  await s.ready();
  const host = s.perm("host");
  for (let attack = 0; attack < 2; attack++) {
    await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, host, { attackerPermanentId: host.permanentId });
  }
  expect(s.state.players[0]!.hand).toHaveLength(handSize + drawn);
});
