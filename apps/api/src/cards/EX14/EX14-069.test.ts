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

const handIds = (s: ReturnType<typeof prepare>) => s.state.players[0]!.hand.map((card) => card.cardId);
const deckIds = (s: ReturnType<typeof prepare>) => s.state.players[0]!.deck.map((card) => card.cardId);

it("reveals three cards, adds one TERMINAL card and returns the rest to the deck bottom", async () => {
  const s = prepare({
    0: { battleArea: [{ card: "EX14-069", as: "ami" }], deck: ["BT1-010", "EX14-013", "BT1-009", "BT1-020"] },
  });
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("ami"));
  expect(handIds(s)).toEqual(["EX14-013"]);
  expect(deckIds(s)[0]).toBe("BT1-020");
  expect([...deckIds(s)].sort()).toEqual(["BT1-009", "BT1-010", "BT1-020"]);
});

it("adds nothing when no revealed card has the TERMINAL trait", async () => {
  const s = prepare({
    0: { battleArea: [{ card: "EX14-069", as: "ami" }], deck: ["BT1-010", "BT1-009", "BT1-020"] },
  });
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("ami"));
  expect(handIds(s)).toEqual([]);
  expect(deckIds(s)).toHaveLength(3);
});

it("returns itself to the deck bottom to play a TERMINAL card for 2 less", async () => {
  const s = prepare({ 0: { battleArea: [{ card: "EX14-069", as: "ami" }], hand: ["BT1-020", "EX14-015"] } });
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnDeclaration, s.perm("ami"));
  const tops = s.state.players[0]!.battleArea.map((permanent) => permanent.topCard.cardId);
  expect(tops).toEqual(["EX14-015"]);
  expect(deckIds(s).at(-1)).toBe("EX14-069");
  expect(handIds(s)).toEqual(["BT1-020"]);
  expect(s.state.memory).toBe(2);
});

it("keeps the Tamer and plays nothing when the return cost is declined", async () => {
  const s = prepare({ 0: { battleArea: [{ card: "EX14-069", as: "ami" }], hand: ["EX14-015"] } }, false);
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnDeclaration, s.perm("ami"));
  expect(s.perm("ami").topCard.cardId).toBe("EX14-069");
  expect(handIds(s)).toEqual(["EX14-015"]);
  expect(s.state.memory).toBe(5);
});

it("plays itself from security for free", async () => {
  const s = prepare({ 0: { security: [{ card: "EX14-069", as: "security", faceUp: true }], deck: ["BT1-010"] } });
  await s.ready();
  await advance(s.engine).fireForInstance(EffectTiming.Security, s.inst("security"));
  expect(s.state.players[0]!.battleArea[0]!.topCard.instanceId).toBe(s.inst("security").instanceId);
  expect(s.state.memory).toBe(5);
});
