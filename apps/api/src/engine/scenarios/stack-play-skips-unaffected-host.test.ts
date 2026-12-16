import { describe, expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "../testkit/advance.js";
import { observe } from "../testkit/observe.js";
import { setupEngine, settle } from "../testkit/harness.js";
import "../../cards/index.js";

describe("playing from an opponent's digivolution cards", () => {
  it.each([
    { immune: true, played: false },
    { immune: false, played: true },
  ])("respects the host's immunity to opponent effects (immune: $immune)", async ({ immune, played }) => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX14-018", as: "host" }], deck: ["BT1-009", "BT1-010"] },
        1: {
          battleArea: [
            {
              card: "BT16-102",
              as: "magnamon",
              under: [{ card: "BT21-032", as: "veemon" }, ...(immune ? ["BT16-102"] : [])],
            },
          ],
          deck: ["BT1-009", "BT1-010"],
        },
      },
      { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
    );
    s.state.memory = 3;
    await s.ready();
    const magnamon = s.perm("magnamon");
    await advance(s.engine).fire(EffectTiming.WhenDigivolving, magnamon);
    await settle();
    expect(observe(s.engine).isRestrictedByEffect(magnamon, "beAffected", "Digimon")).toBe(immune);

    await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("host"));
    await settle();

    const veemonId = s.inst("veemon").instanceId;
    expect(s.state.players[1]!.battleArea.some((permanent) => permanent.topCard.instanceId === veemonId)).toBe(played);
    expect(magnamon.stack.some((card) => card.instanceId === veemonId)).toBe(!played);
  });
});
