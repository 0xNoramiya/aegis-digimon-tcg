import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each([6, 7, 17])("Baalmon scales deletion after milling three from %i in trash", async (n) => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-048", as: "host" }],
        deck: Array(4).fill("BT1-009"),
        trash: Array(n).fill("BT1-009"),
      },
      1: { battleArea: [{ card: "BT1-080" }, { card: "BT1-020" }, { card: "BT1-014" }] },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("host"));
  await settle();
  expect(s.state.players[0]!.trash).toHaveLength(n + 3);
  expect(s.state.players[1]!.trash[0]?.cardId).toBe(["BT1-014", "BT1-020", "BT1-080"][Math.floor((n + 3) / 10)]);
});
it.each([0, 1])("discounts Beelzemon from trash by one on evolution route %i", async (preferOptionIndex) => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-048", as: "host" }],
        trash: ["EX14-053", "EX14-055"],
        deck: Array(9).fill("BT1-009"),
      },
    },
    {
      autoSelectCards: true,
      autoAcceptOptional: true,
      autoOrderCards: true,
      autoChooseOption: true,
      preferOptionIndex,
    },
  );
  s.state.memory = 6;
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("host"));
  await settle();
  expect(s.perm("host").topCard.cardId).toBe("EX14-055");
  expect(s.state.memory).toBe(3 + preferOptionIndex);
  expect(s.perm("host").stack[0]?.cardId).toBe("EX14-048");
});
it.each([
  ["EX14-055", 3, true],
  ["EX14-055", 2, false],
  ["EX14-053", 3, false],
] as const)("Baalmon only saves a Beelzemon by returning three cards (%s, %i)", async (card, count, saved) => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card, as: "host", under: ["EX14-048"] }],
        trash: Array(count).fill("BT1-009"),
        deck: ["BT1-010"],
      },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  const id = s.perm("host").permanentId;
  expect(await advance(s.engine).verb.deletePermanent([id], "byEffect")).toBe(saved ? 0 : 1);
  await settle();
  expect(s.state.players[0]!.deck).toHaveLength(saved ? 4 : 1);
  expect(s.state.players[0]!.deck[0]?.cardId).toBe("BT1-010");
});
