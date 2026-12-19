import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each([3, 4, 9])(
  "Yaamon counts the newly trashed card after starting at %i and only triggers once",
  async (count) => {
    const s = setupEngine({
      0: {
        battleArea: [{ card: "BT1-020", as: "host", under: ["EX14-008"] }],
        deck: ["BT1-009", "BT1-010"],
        trash: Array(count).fill("BT1-009"),
      },
    });
    await s.ready();
    const host = s.perm("host");
    const base = host.currentDP;
    for (let i = 0; i < 2; i++) {
      await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, host, {
        attackerPermanentId: host.permanentId,
      });
      await settle();
    }
    expect(s.state.players[0]!.trash).toHaveLength(count + 1);
    expect(host.currentDP).toBe(base + 1000 * Math.floor((count + 1) / 5));
  },
);
