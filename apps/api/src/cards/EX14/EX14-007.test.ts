import { expect, it } from "vitest";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it("Bukamon draws and discards once for opposing Digimon played by effects, ignoring Tamers and friendly plays", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-014", under: ["EX14-007"] }],
        hand: [{ card: "BT1-009", as: "mine" }],
        deck: ["BT1-010", "BT1-011"],
      },
      1: {
        hand: [
          { card: "BT1-087", as: "tamer" },
          { card: "BT1-009", as: "first" },
          { card: "BT1-009", as: "second" },
        ],
      },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  for (const alias of ["tamer", "mine"]) {
    await advance(s.engine).verb.playInstances([s.inst(alias).instanceId]);
  }
  expect(s.state.players[0]!.deck).toHaveLength(2);
  for (const alias of ["first", "second"]) {
    await advance(s.engine).verb.playInstances([s.inst(alias).instanceId]);
    await settle();
  }
  expect(s.state.players[0]!.deck).toHaveLength(1);
  expect(s.state.players[0]!.trash.map((c) => c.cardId)).toEqual(["BT1-010"]);
  expect(s.state.players[0]!.hand).toHaveLength(0);
});
