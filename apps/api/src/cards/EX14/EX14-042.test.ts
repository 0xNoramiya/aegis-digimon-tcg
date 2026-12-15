import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each([7, 8, 10, 11])("Vilemon checks both thresholds independently at %i opposing trash cards", async (count) => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-042", as: "host" }], deck: ["BT1-009", "BT1-010"] },
      1: { trash: Array(count).fill("BT1-009"), deck: ["BT1-009", "BT1-010"] },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  expect(observe(s.engine).hasKeyword(s.perm("host"), "Guard")).toBe(count >= 10);
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("host"));
  await settle();
  await advance(s.engine).recompute();
  const amount = count <= 10 ? 2 : 0;
  expect(s.state.players[0]!.trash).toHaveLength(amount);
  expect(s.state.players[1]!.trash).toHaveLength(count + amount);
  expect(observe(s.engine).hasKeyword(s.perm("host"), "Guard")).toBe(count + amount >= 10);
});

it.each([9, 10])(
  "Vilemon can sacrifice itself against Gaia Force at ten opposing trash cards (count=%i)",
  async (count) => {
    const preferInstanceIds: string[] = [];
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "BT1-009" }],
          hand: [{ card: "ST1-16", as: "gaia" }],
          trash: Array(count).fill("BT1-009"),
        },
        1: { battleArea: [{ card: "EX14-042" }, { card: "BT1-020", as: "target" }] },
      },
      { autoAcceptOptional: true, autoSelectCards: true, autoChooseOption: true, preferInstanceIds },
    );
    s.state.memory = 10;
    await s.ready();
    preferInstanceIds.push(s.inst("target").instanceId);
    const instanceId = s.inst("gaia").instanceId;
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId })).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.trash.some((c) => c.instanceId === instanceId));
    expect(s.state.players[1]!.battleArea.map((p) => p.topCard.cardId)).toEqual([
      count === 10 ? "BT1-020" : "EX14-042",
    ]);
    expect(s.state.players[1]!.trash.map((c) => c.cardId)).toEqual([count === 10 ? "EX14-042" : "BT1-020"]);
  },
);
