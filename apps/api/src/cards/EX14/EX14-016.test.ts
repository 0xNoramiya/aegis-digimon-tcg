import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it("Gesomon counts opposing Digimon including empty stacks and restricts one stack emptied by the effect", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-016", as: "host" }] },
      1: {
        battleArea: [
          { card: "BT1-020", as: "stack", under: ["BT1-009", "BT1-014"] },
          { card: "BT1-009", as: "empty" },
          { card: "BT1-087", under: ["BT1-009"] },
        ],
      },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("host"));
  await settle();
  expect(s.perm("stack").stack).toHaveLength(0);
  expect(s.state.players[1]!.trash).toHaveLength(2);
  expect(["stack", "empty"].filter((name) => observe(s.engine).isRestricted(s.perm(name), "suspend"))).toHaveLength(1);
});
it("plays the checked Gesomon after battle and resolves On Play", async () => {
  const s = setupEngine(
    { 0: { battleArea: [{ card: "BT1-020", as: "host", under: ["BT1-009"] }] }, 1: { security: ["EX14-016"] } },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  expect(
    s.engine.applyIntent(0, {
      type: "attack",
      attackerPermanentId: s.perm("host").permanentId,
      target: { kind: "player" },
    }),
  ).toEqual({ ok: true });
  await settle();
  expect(s.state.players[1]!.battleArea.map((p) => p.topCard.cardId)).toEqual(["EX14-016"]);
  expect(s.perm("host").stack).toHaveLength(0);
});
