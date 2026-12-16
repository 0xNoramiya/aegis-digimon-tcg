import { describe, expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

describe("Sho Kahara", () => {
  it.each([
    ["an opposing Digimon", ["BT1-009"], 6],
    ["no opposing Digimon", [], 5],
  ])("places the top card under a TERMINAL Tamer with %s", async (_label, opponentField, memory) => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card: "BT1-089", as: "plain" },
            { card: "EX14-072", as: "sho" },
          ],
          deck: [{ card: "BT1-010", as: "top" }, "BT1-011"],
        },
        1: { battleArea: opponentField },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    s.state.memory = 5;
    await advance(s.engine).fire(EffectTiming.OnStartMainPhase, s.perm("sho"));
    await settle();
    expect(s.perm("plain").stack).toHaveLength(0);
    expect(s.perm("sho").stack.map(({ instanceId, faceUp }) => [instanceId, faceUp])).toEqual([
      [s.inst("top").instanceId, false],
    ]);
    expect(s.state.memory).toBe(memory);
  });

  it("suspends to return a card with Ravemon in its text when effects trash from under it", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "EX14-072", as: "sho", under: [{ card: "BT1-010", as: "fuel", faceUp: false }] }],
          trash: ["BT2-067", { card: "BT26-065", as: "ravemonText" }],
          deck: ["BT1-009"],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).verb.trashDigivolutionCards(s.perm("sho").permanentId, [s.inst("fuel").instanceId], 0);
    await settle(() => s.state.players[0]!.hand.length === 1);
    expect(s.perm("sho").isSuspended).toBe(true);
    expect(s.state.players[0]!.hand.map(({ instanceId }) => instanceId)).toEqual([s.inst("ravemonText").instanceId]);
  });

  it("returns a Mysterious Bird card when the opponent's hand is trashed", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "EX14-072", as: "sho" }],
          trash: ["BT2-067", { card: "BT13-085", as: "bird" }],
          deck: ["BT1-009"],
        },
        1: { hand: [{ card: "BT1-011", as: "discard" }] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).verb.trash([s.inst("discard").instanceId], 0);
    await settle(() => s.state.players[0]!.hand.length === 1);
    expect(s.perm("sho").isSuspended).toBe(true);
    expect(s.state.players[0]!.hand.map(({ instanceId }) => instanceId)).toEqual([s.inst("bird").instanceId]);
  });

  it("does nothing when the suspension is declined", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX14-072", as: "sho" }], trash: ["EX14-060"], deck: ["BT1-009"] },
        1: { hand: [{ card: "BT1-011", as: "discard" }] },
      },
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).verb.trash([s.inst("discard").instanceId], 0);
    await settle();
    expect(s.perm("sho").isSuspended).toBe(false);
    expect(s.state.players[0]!.hand).toHaveLength(0);
  });

  it("plays itself from security for free", async () => {
    const s = setupEngine({ 0: { security: [{ card: "EX14-072", as: "security", faceUp: true }], deck: ["BT1-009"] } });
    await s.ready();
    s.state.memory = 5;
    await advance(s.engine).fireForInstance(EffectTiming.SecuritySkill, s.inst("security"));
    expect(s.state.players[0]!.battleArea[0]!.topCard.cardId).toBe("EX14-072");
    expect(s.state.memory).toBe(5);
  });
});
