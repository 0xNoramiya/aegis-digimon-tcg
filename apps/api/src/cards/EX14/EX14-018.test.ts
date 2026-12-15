import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each(["trash", "stack"])(
  "WaruSeadramon plays from the opponent's %s once, suppresses On Play and triggers both inherited gains",
  async (zone) => {
    const target = { card: "EX14-042", as: "vile" };
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "EX14-018", under: ["EX14-014", "EX14-016"], as: "host" }],
          deck: ["BT1-009", "BT1-010"],
        },
        1: {
          trash: zone === "trash" ? ["BT1-020", target] : ["BT1-020"],
          battleArea: [
            { card: "BT1-087", under: ["BT1-009"] },
            { card: "BT1-020", under: zone === "stack" ? [target] : [] },
          ],
          deck: ["BT1-009", "BT1-010"],
        },
      },
      { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
    );
    s.state.memory = 3;
    await s.ready();
    const id = s.inst("vile").instanceId;
    await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("host"));
    await settle();
    expect(s.state.players[1]!.battleArea.map((p) => p.topCard.instanceId)).toContain(id);
    expect(s.state.memory).toBe(5);
    expect(s.state.players[0]!.deck).toHaveLength(2);
    expect(s.state.players[1]!.battleArea[0]!.stack).toHaveLength(1);
  },
);
it("evolves into Leviamon for free on parity and grants Execute only during its controller's turn", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-018", as: "host" }], trash: ["EX14-058"], deck: ["BT1-009"] },
      1: { hand: [{ card: "BT1-009", as: "other" }] },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  s.state.memory = 4;
  await s.ready();
  await advance(s.engine).verb.playInstances([s.inst("other").instanceId]);
  await settle();
  expect(s.perm("host").topCard.cardId).toBe("EX14-058");
  expect(s.state.memory).toBe(4);
  expect(observe(s.engine).hasKeyword(s.perm("host"), "Execute")).toBe(true);
  s.state.turnSeat = 1;
  await advance(s.engine).recompute();
  expect(observe(s.engine).hasKeyword(s.perm("host"), "Execute")).toBe(false);
});

it("shares the optional play across evolution and attack, and counts friendly Tamers for the evolution condition", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-018", as: "host" }, { card: "BT1-087" }], trash: ["EX14-058"] },
      1: { trash: ["BT1-014", "BT1-009"] },
    },
    { autoAcceptOptional: true, autoSelectCards: true, autoChooseOption: true },
  );
  await s.ready();
  const host = s.perm("host");
  await advance(s.engine).fire(EffectTiming.WhenDigivolving, host);
  await settle();
  await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, host, { attackerPermanentId: host.permanentId });
  await settle();
  expect(host.topCard.cardId).toBe("EX14-018");
  expect(s.state.players[1]!.battleArea).toHaveLength(1);
  expect(s.state.players[1]!.trash).toHaveLength(1);
});
