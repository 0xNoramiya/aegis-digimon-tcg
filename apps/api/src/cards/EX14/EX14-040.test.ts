import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each(["EX14-047", "BT24-096", "BT1-014"])(
  "DemiDevimon checks traits and text, bottoms the rest and discards even on a miss (%s)",
  async (candidate) => {
    const s = setupEngine(
      {
        0: {
          hand: [{ card: "EX14-040", as: "rookie" }, "BT1-010"],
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
it("DemiDevimon and its champion each trigger once on the same attack", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "BT1-020", as: "host", under: ["EX14-040", "EX14-042"] }],
        deck: Array(6).fill("BT1-009"),
      },
      1: { deck: Array(6).fill("BT1-009") },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  const host = s.perm("host");
  for (let i = 0; i < 2; i++) {
    await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, host, { attackerPermanentId: host.permanentId });
    await settle();
  }
  expect(s.state.players[0]!.trash).toHaveLength(2);
  expect(s.state.players[1]!.trash).toHaveLength(2);
});
