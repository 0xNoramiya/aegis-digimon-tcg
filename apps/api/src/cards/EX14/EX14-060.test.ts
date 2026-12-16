import { describe, expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import "#api/cards/index";

const opponentField = [
  { card: "BT3-083", as: "levelFour" },
  { card: "BT2-067", as: "levelThree" },
];

describe("Ravemon", () => {
  it("digivolves from Peckmon for 4 only while a TERMINAL Tamer is in play", async () => {
    for (const tamer of ["EX14-072", "BT1-089"]) {
      const s = setupEngine(
        {
          0: {
            battleArea: [{ card: "EX14-046", as: "peckmon" }, tamer],
            hand: [{ card: "EX14-060", as: "ravemon" }],
            deck: ["BT1-009"],
          },
          1: { battleArea: opponentField },
        },
        { autoSelectCards: true, autoDeclineOptional: true },
      );
      await s.ready();
      s.state.memory = 5;
      const result = s.engine.applyIntent(0, {
        type: "digivolve",
        permanentId: s.perm("peckmon").permanentId,
        instanceId: s.inst("ravemon").instanceId,
        alternateRequirementIndex: 1,
      });
      expect(result.ok).toBe(tamer === "EX14-072");
      if (!result.ok) continue;
      await settle(() => s.state.players[1]!.battleArea.length === 1);
      expect(s.state.memory).toBe(1);
      expect(s.state.players[1]!.battleArea[0]!.topCard.cardId).toBe("BT3-083");
    }
  });

  it.each([
    ["On Play", EffectTiming.OnPlay],
    ["When Digivolving", EffectTiming.WhenDigivolving],
  ])("%s deletes the lowest level and makes the opponent trash from hand or security", async (_label, timing) => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card: "EX14-060", as: "ravemon" },
            { card: "BT1-089", as: "tamer", under: [{ card: "BT1-010", as: "fuel", faceUp: false }] },
          ],
          deck: ["BT1-009"],
        },
        1: { battleArea: opponentField, hand: ["BT1-011"], security: ["BT1-012", "BT1-013"] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).fire(timing, s.perm("ravemon"));
    await settle(() => s.state.players[1]!.trash.length === 2);
    const opponent = s.state.players[1]!;
    expect(opponent.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(["BT3-083"]);
    expect(opponent.hand.length + opponent.security.length).toBe(2);
    expect(s.perm("tamer").stack).toHaveLength(0);
    expect(s.state.players[0]!.trash.map(({ instanceId }) => instanceId)).toContain(s.inst("fuel").instanceId);
  });

  it("still deletes when the Tamer cost is declined or on deletion", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card: "EX14-060", as: "ravemon" },
            { card: "BT1-089", as: "tamer", under: [{ card: "BT1-010", faceUp: false }] },
          ],
          deck: ["BT1-009"],
        },
        1: { battleArea: opponentField, hand: ["BT1-011"], security: ["BT1-012"] },
      },
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    await s.ready();
    await advance(s.engine).verb.deletePermanent([s.perm("ravemon").permanentId]);
    await settle(() => s.state.players[1]!.battleArea.length === 1);
    expect(s.state.players[1]!.battleArea[0]!.topCard.cardId).toBe("BT3-083");
    expect(s.perm("tamer").stack).toHaveLength(1);
    expect(s.state.players[1]!.hand).toHaveLength(1);
    expect(s.state.players[1]!.security).toHaveLength(1);
  });

  it("has Execute, Blocker and Retaliation", async () => {
    const s = setupEngine({ 0: { battleArea: [{ card: "EX14-060", as: "ravemon" }] } });
    await s.ready();
    for (const keyword of ["Execute", "Blocker", "Retaliation"]) {
      expect(observe(s.engine).hasKeyword(s.perm("ravemon"), keyword)).toBe(true);
    }
  });
});
