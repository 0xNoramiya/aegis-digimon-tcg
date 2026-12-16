import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it("WaruSeadramon cannot play a digivolution card of the opponent's breeding-area Digimon", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-018", as: "host" }], deck: ["BT1-009", "BT1-010"] },
      1: {
        breeding: { card: "BT1-020", under: [{ card: "EX14-042", as: "bred" }] },
        battleArea: [{ card: "BT1-087" }],
        deck: ["BT1-009", "BT1-010"],
      },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  const bredId = s.inst("bred").instanceId;
  expect(s.state.players[1]!.breeding?.stack.map((card) => card.instanceId)).toContain(bredId);
  await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("host"));
  await settle();
  expect(s.state.players[1]!.breeding?.stack.map((card) => card.instanceId)).toContain(bredId);
  expect(s.state.players[1]!.battleArea.map((permanent) => permanent.topCard.instanceId)).not.toContain(bredId);
});
