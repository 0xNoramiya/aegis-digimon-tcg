import "#api/cards/index";
import { EffectDuration, EffectTiming } from "@aegis/shared";
import { describe, expect, it } from "vitest";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";

describe("a stacked-card trash lock leaves Sekkamon free to unsuspend", () => {
  it.each(["BT27-029", "ST26-04"])(
    "%s unsuspends its Ice-Snow host when the opponent's stacked cards could not be trashed",
    async (inheritedSource) => {
      const s = setupEngine(
        {
          0: { battleArea: [{ card: "ST26-05", as: "yukinamon", under: [inheritedSource], suspended: true }] },
          1: { battleArea: [{ card: "EX12-059", as: "machinedramon", under: ["EX12-016", "EX12-064", "EX12-003"] }] },
        },
        { autoAcceptOptional: true, autoSelectCards: true },
      );
      await s.ready();
      advance(s.engine).ledgers.continuous.addSeatStackTrashLock(1, EffectDuration.UntilOpponentTurnEnd);
      await advance(s.engine).fire(EffectTiming.EndOfYourTurn, s.perm("yukinamon"));
      await settle(() => s.state.pendingDecision === undefined);

      expect(s.perm("machinedramon").stack).toHaveLength(3);
      expect(s.perm("yukinamon").isSuspended).toBe(false);
    },
  );
});
