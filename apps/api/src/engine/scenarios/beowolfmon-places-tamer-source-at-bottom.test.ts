import { describe, expect, it } from "vitest";
import { advance } from "../testkit/advance.js";
import { setupEngine, settle } from "../testkit/harness.js";
import "../../cards/AD1/AD1-015.js";

describe("Beowolfmon [End of Attack] placement under a Tamer", () => {
  it("places the Hybrid card at the bottom of the Tamer's digivolution cards", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card: "BT7-087", as: "koji", under: [{ card: "BT12-012", as: "existingSource" }] },
            { card: "AD1-015", as: "beowolfmon" },
          ],
          hand: [{ card: "BT12-009", as: "hybrid" }],
          deck: ["BT1-010", "BT1-011", "BT1-012"],
        },
        1: { security: ["BT1-011"] },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    s.state.memory = 2;
    await s.ready();

    expect(
      s.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: s.perm("beowolfmon").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await advance(s.engine).finishAttack();
    await settle(() => s.perm("koji").stack.length === 2);

    expect(s.perm("koji").stack.map(({ instanceId }) => instanceId)).toEqual([
      s.inst("hybrid").instanceId,
      s.inst("existingSource").instanceId,
    ]);
  });
});
