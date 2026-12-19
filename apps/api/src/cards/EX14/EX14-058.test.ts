import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each([true, false])(
  "Leviamon gates the fewest-source deletion, then deletes one largest stack (parity=%s)",
  async (parity) => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX14-058", as: "host" }, ...Array(parity ? 3 : 4).fill("BT1-087")] },
        1: {
          battleArea: [
            { card: "BT1-009" },
            { card: "BT1-009" },
            { card: "BT1-014", under: ["BT1-009"] },
            { card: "BT1-020", under: ["BT1-009", "BT1-014"] },
          ],
        },
      },
      { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("host"));
    await settle();
    await advance(s.engine).recompute();
    expect(s.state.players[1]!.battleArea.map((p) => p.topCard.cardId)).toEqual(
      parity ? ["BT1-014"] : ["BT1-009", "BT1-009", "BT1-014"],
    );
    const host = s.perm("host");
    expect(host.currentDP).toBe(16000);
    expect(host.securityAttack).toBe(2);
    expect(observe(s.engine).hasKeyword(host, "Rush")).toBe(true);
    expect(observe(s.engine).hasPierce(host)).toBe(true);
  },
);
it("decodes an Envy level five from its own stack on effect removal", async () => {
  const s = setupEngine(
    { 0: { battleArea: [{ card: "EX14-058", as: "host", under: ["EX14-048", "EX14-058", "EX14-018"] }] } },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  await advance(s.engine).verb.deletePermanent([s.perm("host").permanentId], "byEffect");
  await settle();
  expect(s.state.players[0]!.battleArea.map((p) => p.topCard.cardId)).toEqual(["EX14-018"]);
});
it.each([true, false])("Leviamon requires three different levels for Assembly -5 (valid=%s)", async (valid) => {
  const materials = ["EX14-014", "EX14-016", "EX14-018"];
  if (!valid) {
    materials[1] = materials[0]!;
  }
  const s = setupEngine(
    { 0: { hand: [{ card: "EX14-058", as: "mega" }], trash: materials.map((card, i) => ({ card, as: `mat${i}` })) } },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  s.state.memory = 10;
  await s.ready();
  expect(
    s.engine.applyIntent(0, {
      type: "playCard",
      instanceId: s.inst("mega").instanceId,
      assembly: { materialInstanceIds: materials.map((_, i) => s.inst(`mat${i}`).instanceId) },
    }).ok,
  ).toBe(valid);
  await settle();
  expect(s.state.memory).toBe(valid ? 2 : 10);
  expect(s.state.players[0]!.trash).toHaveLength(valid ? 0 : 3);
  expect(s.state.players[0]!.battleArea[0]?.stack.length ?? 0).toBe(valid ? 3 : 0);
});
