import { getCardDefinition } from "@aegis/shared/cards/registry";
import { syntheticDefinitions } from "#api/engine/testkit/syntheticDefinitions";
import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each([true, false])("Nyaromon offers one discounted TERMINAL play per turn (accept=%s)", async (accept) => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-009", as: "attacker", under: ["EX14-001"] }],
        hand: ["BT1-009", "EX14-010", "EX14-063"],
        deck: ["BT1-009"],
      },
    },
    { autoAcceptOptional: accept, autoDeclineOptional: !accept, autoSelectCards: accept, autoChooseOption: accept },
  );
  s.state.memory = 7;
  await s.ready();
  const attacker = s.perm("attacker");
  for (let i = 0; i < 2; i++) {
    await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, attacker, {
      attackerPermanentId: attacker.permanentId,
    });
  }
  expect(s.decisions.map(({ req }) => req.kind)).not.toContain("optional");
  expect(s.decisions[0]?.req).toMatchObject({ kind: "selectCards", options: { min: 0, max: 1 } });
  expect(s.state.memory).toBe(accept ? 4 : 7);
  expect(s.state.players[0]!.battleArea).toHaveLength(accept ? 2 : 1);
  expect(s.state.players[0]!.hand.map((card) => card.cardId)).toContain("BT1-009");
  expect(s.state.pendingDecision).toBeUndefined();
});

it("can play a TERMINAL Tamer and floors the reduced cost at zero", async () => {
  const tamer = "TEST-TERMINAL-DISCOUNT";
  syntheticDefinitions.set(tamer, {
    ...getCardDefinition("BT1-087")!,
    cardId: tamer,
    types: ["TERMINAL"],
    playCost: 1,
  });
  try {
    const s = setupEngine(
      { 0: { battleArea: [{ card: "EX14-009", as: "attacker", under: ["EX14-001"] }], hand: ["BT1-087", tamer] } },
      { autoAcceptOptional: true, autoSelectCards: true, autoChooseOption: true },
    );
    s.state.memory = 4;
    await s.ready();
    const attacker = s.perm("attacker");
    await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, attacker, {
      attackerPermanentId: attacker.permanentId,
    });
    expect(s.state.memory).toBe(4);
    expect(s.state.players[0]!.battleArea.map((p) => p.topCard.cardId)).toEqual(["EX14-009", tamer]);
    expect(s.state.players[0]!.hand.map((c) => c.cardId)).toEqual(["BT1-087"]);
  } finally {
    syntheticDefinitions.delete(tamer);
  }
});
