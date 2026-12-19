import { expect, it } from "vitest";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each(["EX14-016", "EX5-069", "BT1-014"])(
  "Gizamon checks traits and text, bottoms the rest and discards even on a miss (%s)",
  async (candidate) => {
    const s = setupEngine(
      {
        0: {
          hand: [{ card: "EX14-014", as: "rookie" }, "BT1-010"],
          deck: ["BT1-009", candidate, "BT1-020", "BT1-011"],
        },
      },
      { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
    );
    s.state.memory = 6;
    await s.ready();
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("rookie").instanceId })).toEqual({
      ok: true,
    });
    await settle();
    const matched = candidate !== "BT1-014";
    const player = s.state.players[0]!;
    expect(player.hand.map((c) => c.cardId)).toEqual(matched ? [candidate] : []);
    expect(player.trash.map((c) => c.cardId)).toEqual(["BT1-010"]);
    expect(player.deck[0]?.cardId).toBe("BT1-011");
    expect(player.deck).toHaveLength(matched ? 3 : 4);
    expect(s.state.pendingDecision).toBeUndefined();
  },
);
it("Gizamon gains memory once per turn from opposing effect plays", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-016", under: ["EX14-014"] }] },
      1: {
        hand: [
          { card: "BT1-009", as: "a" },
          { card: "BT1-010", as: "b" },
        ],
      },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  const memory = s.state.memory;
  for (const alias of ["a", "b"]) {
    await advance(s.engine).verb.playInstances([s.inst(alias).instanceId]);
    await settle();
  }
  expect(s.state.memory).toBe(memory + 1);
});
