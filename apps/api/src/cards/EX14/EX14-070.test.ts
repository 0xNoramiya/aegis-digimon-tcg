import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each([true, false])("Ai & Mako plays the exact milled copy for free (accept=%s)", async (accept) => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-042", as: "host" }],
        trash: ["EX14-070"],
        deck: [{ card: "EX14-070", as: "milled" }, "BT1-009"],
      },
    },
    { autoAcceptOptional: accept, autoDeclineOptional: !accept, autoSelectCards: accept },
  );
  await s.ready();
  const id = s.inst("milled").instanceId;
  const memory = s.state.memory;
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("host"));
  await settle();
  expect(s.state.players[0]!.battleArea[1]?.topCard.instanceId).toBe(accept ? id : undefined);
  expect(s.state.memory).toBe(memory);
  expect(s.state.pendingDecision).toBeUndefined();
});
it.each([2, 4])("sets low starting memory to three but preserves %i if higher", async (memory) => {
  const s = setupEngine({ 0: { battleArea: [{ card: "EX14-070", as: "host" }] } });
  s.state.memory = memory;
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnStartTurn, s.perm("host"));
  expect(s.state.memory).toBe(Math.max(memory, 3));
});
it.each([
  [9, false, false],
  [10, true, false],
  [10, false, true],
] as const)(
  "returns the Tamer for Impmon only at ten with no Digimon (trash=%i, Digimon=%s)",
  async (count, occupied, play) => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "EX14-070", as: "host" }, ...(occupied ? [{ card: "BT1-009" }] : [])],
          deck: ["BT1-010"],
          trash: ["BT2-068", ...Array(count - 1).fill("BT1-009")],
        },
      },
      { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
    );
    s.state.turnSeat = 1;
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnEndTurn, s.perm("host"));
    await settle();
    expect(s.state.players[0]!.battleArea[0]?.topCard.cardId).toBe(play ? "BT2-068" : "EX14-070");
    expect(s.state.players[0]!.deck.map((c) => c.cardId)).toEqual(play ? ["BT1-010", "EX14-070"] : ["BT1-010"]);
  },
);
it("plays Ai & Mako from security", async () => {
  const s = setupEngine(
    { 0: { battleArea: [{ card: "BT1-009", as: "host" }] }, 1: { security: ["EX14-070"] } },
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
  expect(s.state.players[1]!.battleArea[0]?.topCard.cardId).toBe("EX14-070");
});
