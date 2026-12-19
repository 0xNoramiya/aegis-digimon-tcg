import { describe, expect, it } from "vitest";
import { advance } from "../testkit/advance.js";
import { setupEngine, settle } from "../testkit/harness.js";
import { observe } from "../testkit/observe.js";
import "../../cards/index.js";

describe("Ascension under a security-add restriction", () => {
  it("leaves the deleted Ascension card in the trash while its controller can't add security cards", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "BT26-029", as: "holder", suspended: true }],
          security: [{ card: "BT1-028", as: "oldSecurity" }],
          deck: ["BT1-028"],
        },
        1: {
          battleArea: [{ card: "BT1-080", as: "attacker" }, { card: "BT2-056" }],
          hand: [{ card: "BT9-103", as: "kongou" }],
          security: ["BT1-028"],
          deck: ["BT1-028"],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true, autoOrderTriggers: true },
    );
    s.state.turnSeat = 1;
    s.state.memory = 10;
    await s.ready();
    expect(s.engine.applyIntent(1, { type: "playCard", instanceId: s.inst("kongou").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => s.state.players[1]!.trash.some((card) => card.instanceId === s.inst("kongou").instanceId));
    expect(advance(s.engine).ledgers.continuous.cannotAddSecurityFromEffect(0)).toBe(true);
    const holder = s.perm("holder");
    const holderId = holder.topCard.instanceId;

    expect(
      s.engine.applyIntent(1, {
        type: "attack",
        attackerPermanentId: s.perm("attacker").permanentId,
        target: { kind: "permanent", permanentId: holder.permanentId },
      }),
    ).toEqual({ ok: true });
    await settle(() => !observe(s.engine).isAttacking());
    await settle();

    expect(s.state.players[0]!.battleArea).toHaveLength(0);
    expect(s.state.players[0]!.security.map((card) => card.instanceId)).toEqual([s.inst("oldSecurity").instanceId]);
    expect(s.state.players[0]!.trash.map((card) => card.instanceId)).toContain(holderId);
  });
});
