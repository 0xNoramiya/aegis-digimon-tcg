import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each([true, false])(
  "SkullSatamon deletes up to level four or mills both decks and plays an Evil Digimon (target=%s)",
  async (target) => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "EX14-047", as: "host" }],
          trash: ["EX14-047", "BT1-009", "BT2-068"],
          deck: ["BT1-009", "BT1-010", "BT1-011"],
        },
        1: { battleArea: [{ card: target ? "BT1-014" : "BT1-020" }], deck: ["BT1-009", "BT1-010", "BT1-011"] },
      },
      { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
    );
    await s.ready();
    const host = s.perm("host");
    await advance(s.engine).fire(EffectTiming.WhenDigivolving, host);
    await settle();
    await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, host, { attackerPermanentId: host.permanentId });
    await settle();
    expect(s.state.players[1]!.battleArea).toHaveLength(target ? 0 : 1);
    expect(s.state.players[0]!.deck).toHaveLength(target ? 3 : 1);
    expect(s.state.players[1]!.deck).toHaveLength(target ? 3 : 1);
    expect(s.state.players[0]!.battleArea.map((p) => p.topCard.cardId)).toEqual(
      target ? ["EX14-047"] : ["EX14-047", "BT2-068"],
    );
  },
);
it.each(["EX14-053", "BT24-078", "EX14-055"])(
  "only unsuspends a Creepymon host when the opponent mills (%s)",
  async (card) => {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card, as: "host", suspended: true, under: ["EX14-047"] },
            { card: "EX14-042", as: "miller" },
          ],
        },
        1: { deck: ["BT1-009"] },
      },
      { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
    );
    await s.ready();
    await advance(s.engine).fire(EffectTiming.OnPlay, s.perm("miller"));
    await settle();
    expect(s.perm("host").isSuspended).toBe(card === "EX14-055");
  },
);
