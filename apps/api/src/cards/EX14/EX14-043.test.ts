import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each([true, false])(
  "Wizardmon recovers a newly milled purple Gluttony card and excludes yellow Wizards (accept=%s)",
  async (accept) => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "EX14-043", as: "host" }],
          trash: ["BT18-036", "BT11-075"],
          deck: ["EX14-048", "BT1-009", "BT1-010"],
        },
      },
      { autoSelectCards: accept, autoAcceptOptional: accept, autoDeclineOptional: !accept, autoChooseOption: true },
    );
    await s.ready();
    expect(observe(s.engine).hasKeyword(s.perm("host"), "Blocker")).toBe(true);
    await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("host"));
    await settle();
    expect(s.state.players[0]!.deck).toHaveLength(1);
    expect(s.state.players[0]!.hand.map((c) => c.cardId)).toEqual(accept ? ["EX14-048"] : []);
    expect(s.state.pendingDecision).toBeUndefined();
  },
);
