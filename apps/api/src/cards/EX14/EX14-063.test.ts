import { afterEach, describe, expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { CardColor, EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { syntheticDefinitions } from "#api/engine/testkit/syntheticDefinitions";
import "#api/cards/index";

const terminal = "TEST-TERMINAL";
afterEach(() => {
  syntheticDefinitions.delete(terminal);
});

describe("Burpmon", () => {
  it("pays VictoryGreymon's TERMINAL cost and prevents an effect from evolving back into Burpmon", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "EX14-063", as: "base" }],
          hand: [
            { card: "EX14-012", as: "next" },
            { card: "EX14-063", as: "another" },
          ],
          deck: ["BT1-009", "BT1-010"],
        },
      },
      { autoSelectCards: true, autoDeclineOptional: true },
    );
    await s.ready();
    s.state.memory = 6;
    const permanentId = s.perm("base").permanentId;
    expect(s.engine.applyIntent(0, { type: "digivolve", permanentId, instanceId: s.inst("next").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => s.perm("base").currentDP === 15000);
    expect(s.state.memory).toBe(3);
    await advance(s.engine).verb.digivolveFromInstance(permanentId, s.inst("another").instanceId, {
      ignoreRequirements: true,
    });
    expect(s.perm("base").topCard.cardId).toBe("EX14-012");
    expect(s.perm("base").stack.map((c) => c.cardId)).toEqual(["EX14-063"]);
    expect(s.state.players[0]!.hand.map((c) => c.cardId)).toContain("EX14-063");
  });

  it.each([
    { level: 5, traits: ["TERMINAL"], inherited: false, allowed: true },
    { level: 6, traits: ["TERMINAL"], inherited: false, allowed: false },
    { level: 3, traits: ["TWIN"], inherited: false, allowed: false },
    { level: 3, traits: ["TERMINAL"], inherited: true, allowed: false },
  ])(
    "checks the base and inherited restriction for $level $traits inherited=$inherited",
    async ({ level, traits, inherited, allowed }) => {
      syntheticDefinitions.set(terminal, { ...getCardDefinition("BT1-009")!, cardId: terminal, level, types: traits });
      const s = setupEngine({
        0: {
          battleArea: [{ card: terminal, as: "base", under: inherited ? ["EX14-063"] : [] }],
          hand: [{ card: "EX14-063", as: "next" }],
          deck: ["BT1-009"],
        },
      });
      await s.ready();
      s.state.memory = 5;
      expect(
        s.engine.applyIntent(0, {
          type: "digivolve",
          permanentId: s.perm("base").permanentId,
          instanceId: s.inst("next").instanceId,
        }).ok,
      ).toBe(allowed);
      if (allowed) {
        await settle(() => s.perm("base").topCard.cardId === "EX14-063");
      }
      const priorStack = inherited ? ["EX14-063"] : [];
      expect(s.perm("base").stack.map((c) => c.cardId)).toEqual(allowed ? [terminal] : priorStack);
      expect(s.state.memory).toBe(allowed ? 3 : 5);
    },
  );

  it.each([
    { level: 3, color: CardColor.White, traits: ["TERMINAL"], allowed: true },
    { level: 2, color: CardColor.White, traits: ["TERMINAL"], allowed: false },
    { level: 3, color: CardColor.Red, traits: ["TERMINAL"], allowed: false },
    { level: 3, color: CardColor.White, traits: ["TWIN"], allowed: false },
  ])("waives only level for $color $level $traits", async ({ level, color, traits, allowed }) => {
    syntheticDefinitions.set(terminal, {
      ...getCardDefinition("BT1-009")!,
      cardId: terminal,
      level,
      types: traits,
      evoCosts: [{ level: 2, color, memoryCost: 1 }],
    });
    const s = setupEngine({
      0: { battleArea: [{ card: "EX14-063", as: "base" }], hand: [{ card: terminal, as: "next" }], deck: ["BT1-009"] },
    });
    await s.ready();
    s.state.memory = 5;
    expect(
      s.engine.applyIntent(0, {
        type: "digivolve",
        permanentId: s.perm("base").permanentId,
        instanceId: s.inst("next").instanceId,
      }).ok,
    ).toBe(allowed);
    if (allowed) {
      await settle(() => s.perm("base").topCard.cardId === terminal);
    }
    expect(s.perm("base").stack.map((c) => c.cardId)).toEqual(allowed ? ["EX14-063"] : []);
    expect(s.state.memory).toBe(allowed ? 4 : 5);
  });

  it.each([
    { trash: false, count: 10, accept: true, opponent: false },
    { trash: true, count: 10, accept: true, opponent: true },
    { trash: false, count: 9, accept: true, opponent: false },
    { trash: false, count: 10, accept: false, opponent: false },
  ])(
    "resolves at turn end with $count cards, trash=$trash accept=$accept opponent=$opponent",
    async ({ trash, count, accept, opponent }) => {
      const next = { card: "EX14-012", as: "next" };
      const s = setupEngine(
        {
          0: {
            battleArea: [{ card: "EX14-063", as: "base" }],
            hand: ["BT1-009", ...(trash ? [] : [next])],
            trash: [...Array<string>(count).fill("BT1-009"), ...(trash ? [next] : [])],
            deck: ["BT1-010", "BT1-010"],
          },
        },
        { autoSelectCards: true, autoAcceptOptional: accept, autoDeclineOptional: !accept },
      );
      await s.ready();
      s.state.turnSeat = opponent ? 1 : 0;
      s.state.memory = 2;
      await advance(s.engine).fire(EffectTiming.OnEndTurn, s.perm("base"));
      const evolves = accept && count === 10;
      expect(s.perm("base").topCard.cardId).toBe(evolves ? "EX14-012" : "EX14-063");
      expect(s.state.memory).toBe(2);
      expect(s.state.players[0]!.trash).toHaveLength(evolves ? 0 : count);
      expect(s.perm("base").stack.map((c) => c.cardId)).toEqual(evolves ? ["EX14-063"] : []);
      const remainingDeck = evolves ? ["BT1-010", ...Array<string>(10).fill("BT1-009")] : ["BT1-010", "BT1-010"];
      expect(s.state.players[0]!.deck.map((c) => c.cardId)).toEqual(remainingDeck);
    },
  );
});
