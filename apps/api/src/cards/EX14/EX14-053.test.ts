import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it("Creepymon deletes every tied lowest DP Digimon without milling and gains both bonuses only on its turn", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-053", as: "host" }] },
      1: {
        battleArea: [{ card: "BT1-009" }, { card: "BT1-009" }, { card: "BT1-020" }],
        deck: ["BT1-009", "BT1-009"],
        trash: Array(8).fill("BT1-009"),
      },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  const host = s.perm("host");
  expect(host.currentDP).toBe(12000);
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("host"));
  await settle();
  await advance(s.engine).recompute();
  expect(s.state.players[1]!.battleArea.map((p) => p.topCard.cardId)).toEqual(["BT1-020"]);
  expect(s.state.players[1]!.deck).toHaveLength(2);
  expect(host.currentDP).toBe(17000);
  expect(host.securityAttack).toBe(2);
  for (const keyword of ["Raid", "Piercing", "Engage"] as const) {
    expect(observe(s.engine).hasKeyword(host, keyword)).toBe(true);
  }
  s.state.turnSeat = 1;
  await advance(s.engine).recompute();
  expect(host.currentDP).toBe(12000);
  expect(host.securityAttack).toBe(1);
});
it("mills only the opposing deck on attack when nothing is deleted", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-053", as: "host" }], deck: ["BT1-009"] },
      1: { deck: ["BT1-009", "BT1-010", "BT1-011"], security: ["BT1-009", "BT1-009"] },
    },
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
  expect(s.state.players[0]!.deck).toHaveLength(1);
  expect(s.state.players[1]!.deck).toHaveLength(1);
});
it.each([true, false])("Creepymon requires three different levels for Assembly -5 (valid=%s)", async (valid) => {
  const materials = ["EX14-040", "EX14-042", "EX14-047"];
  if (!valid) {
    materials[1] = materials[0]!;
  }
  const s = setupEngine(
    { 0: { hand: [{ card: "EX14-053", as: "mega" }], trash: materials.map((card, i) => ({ card, as: `mat${i}` })) } },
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
  expect(s.state.memory).toBe(valid ? 3 : 10);
  expect(s.state.players[0]!.trash).toHaveLength(valid ? 0 : 3);
  expect(s.state.players[0]!.battleArea[0]?.stack.length ?? 0).toBe(valid ? 3 : 0);
});
