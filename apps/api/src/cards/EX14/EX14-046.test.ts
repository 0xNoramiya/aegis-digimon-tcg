import { describe, expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

describe("Peckmon", () => {
  it("deletes only a level 3 Digimon when digivolving from Falcomon for 1", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "EX14-041", as: "base" }],
          hand: [{ card: "EX14-046", as: "peckmon" }],
          deck: ["BT1-009"],
        },
        1: {
          battleArea: [
            { card: "BT3-083", as: "levelFour" },
            { card: "BT2-067", as: "levelThree" },
          ],
        },
      },
      { autoSelectCards: true },
    );
    await s.ready();
    s.state.memory = 5;
    expect(
      s.engine.applyIntent(0, {
        type: "digivolve",
        permanentId: s.perm("base").permanentId,
        instanceId: s.inst("peckmon").instanceId,
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.battleArea.length === 1);
    expect(s.state.memory).toBe(4);
    expect(s.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(["BT3-083"]);
  });

  it.each([
    ["When Attacking alone", false, 1],
    ["When Attacking after When Digivolving", true, 1],
  ])("deletes once for %s", async (_label, digivolved, remaining) => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX14-046", as: "peckmon" }], deck: ["BT1-009"] },
        1: { battleArea: ["BT2-067", "ST6-02"] },
      },
      { autoSelectCards: true },
    );
    await s.ready();
    const peckmon = s.perm("peckmon");
    if (digivolved) await advance(s.engine).fire(EffectTiming.WhenDigivolving, peckmon);
    await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, peckmon, {
      attackerPermanentId: peckmon.permanentId,
    });
    await settle();
    expect(s.state.players[1]!.battleArea).toHaveLength(remaining);
  });

  it("trashes two face-down cards across Tamers to digivolve into Crowmon from the trash for 1", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card: "EX14-046", as: "peckmon" },
            { card: "BT1-089", as: "tamerA", under: [{ card: "BT1-009", as: "a", faceUp: false }] },
            { card: "BT1-089", as: "tamerB", under: [{ card: "BT1-010", as: "b", faceUp: false }] },
          ],
          trash: ["BT4-085", { card: "EX14-050", as: "crowmon" }],
          deck: ["BT1-011"],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    s.state.memory = 5;
    await advance(s.engine).fire(EffectTiming.OnDeclaration, s.perm("peckmon"));
    await settle(() => s.perm("peckmon").topCard.cardId === "EX14-050");
    expect(s.state.memory).toBe(4);
    expect(s.perm("tamerA").stack).toHaveLength(0);
    expect(s.perm("tamerB").stack).toHaveLength(0);
    expect(s.state.players[0]!.trash.map(({ cardId }) => cardId)).toEqual(
      expect.arrayContaining(["BT4-085", "BT1-009", "BT1-010"]),
    );
  });

  it("cannot pay with only one face-down card", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card: "EX14-046", as: "peckmon" },
            { card: "BT1-089", as: "tamer", under: [{ card: "BT1-009", faceUp: false }] },
          ],
          trash: ["EX14-050"],
          deck: ["BT1-011"],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    s.state.memory = 5;
    await advance(s.engine).fire(EffectTiming.OnDeclaration, s.perm("peckmon"));
    expect(s.perm("peckmon").topCard.cardId).toBe("EX14-046");
    expect(s.perm("tamer").stack).toHaveLength(1);
    expect(s.state.memory).toBe(5);
  });
});
