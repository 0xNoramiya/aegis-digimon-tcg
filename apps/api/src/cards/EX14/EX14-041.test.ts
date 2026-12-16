import { afterEach, describe, expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { CardColor } from "@aegis/shared/schema/enums";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import { syntheticDefinitions } from "#api/engine/testkit/syntheticDefinitions";
import "#api/cards/index";

const terminalBaby = "TEST-TERMINAL-BABY";
afterEach(() => {
  syntheticDefinitions.delete(terminalBaby);
});

async function digivolveFalcomon(target: string) {
  const s = setupEngine({
    0: {
      battleArea: [{ card: "EX14-041", as: "falcomon" }],
      hand: [{ card: target, as: "next" }],
      deck: ["BT1-009"],
    },
  });
  await s.ready();
  s.state.memory = 5;
  expect(
    s.engine.applyIntent(0, {
      type: "digivolve",
      permanentId: s.perm("falcomon").permanentId,
      instanceId: s.inst("next").instanceId,
    }),
  ).toEqual({ ok: true });
  await settle(() => s.perm("falcomon").topCard.cardId === target);
  return s;
}

describe("Falcomon", () => {
  it.each([
    ["Peckmon", "EX14-046", 4],
    ["the DATA SQUAD Peckmon by name", "BT26-072", 4],
    ["an unrelated Bakemon", "BT4-080", 3],
  ])("reduces the cost into %s", async (_label, target, memory) => {
    const s = await digivolveFalcomon(target);
    expect(s.state.memory).toBe(memory);
  });

  it("digivolves from a level 2 TERMINAL Digimon of another color for 0", async () => {
    syntheticDefinitions.set(terminalBaby, {
      ...getCardDefinition("BT1-001")!,
      cardId: terminalBaby,
      colors: [CardColor.White],
      types: ["TERMINAL"],
    });
    const s = setupEngine({
      0: {
        breeding: { card: terminalBaby, as: "egg" },
        hand: [{ card: "EX14-041", as: "falcomon" }],
        deck: ["BT1-009"],
      },
    });
    await s.ready();
    s.state.memory = 2;
    expect(
      s.engine.applyIntent(0, {
        type: "digivolve",
        permanentId: s.state.players[0]!.breeding!.permanentId,
        instanceId: s.inst("falcomon").instanceId,
        alternateRequirementIndex: 0,
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[0]!.breeding?.topCard.cardId === "EX14-041");
    expect(s.state.memory).toBe(2);
  });

  it("gives Retaliation only as an inherited source", async () => {
    const s = setupEngine({
      0: {
        battleArea: [
          { card: "BT4-080", as: "host", under: ["EX14-041"] },
          { card: "EX14-041", as: "top" },
        ],
      },
    });
    await s.ready();
    expect(observe(s.engine).hasKeyword(s.perm("host"), "Retaliation")).toBe(true);
    expect(observe(s.engine).hasKeyword(s.perm("top"), "Retaliation")).toBe(false);
  });
});
