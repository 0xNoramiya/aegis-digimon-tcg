import { EffectTiming } from "@aegis/shared";
import { expect, it } from "vitest";
import "../../cards/index.js";
import { advance } from "../testkit/advance.js";
import { settle, setupEngine } from "../testkit/harness.js";

it.each([
  { returnsDeletedCard: true, revives: false },
  { returnsDeletedCard: false, revives: true },
])(
  "Q7476: a granted On Deletion activates only while its deleted card stays in trash (returnsDeletedCard=$returnsDeletedCard)",
  async ({ returnsDeletedCard, revives }) => {
    const preferInstanceIds: string[] = [];
    const s = setupEngine(
      {
        0: {
          hand: [{ card: "EX13-077", as: "merciful" }],
          battleArea: [
            { card: "AD1-001", as: "red" },
            { card: "AD1-010", as: "blue" },
            { card: "ST20-07", as: "green" },
          ],
          deck: ["BT1-012", "BT1-013", "BT1-014"],
          security: ["BT1-090"],
        },
        1: {
          battleArea: [{ card: "EX8-012", as: "xGrowlmon", under: [{ card: "BT2-013", as: "growlmon" }] }],
          hand: [{ card: "BT1-010", as: "discard" }],
          trash: [
            { card: "EX8-009", as: "guilmon" },
            { card: "BT1-009", as: "filler0" },
            { card: "BT1-011", as: "filler1" },
            { card: "BT1-012", as: "filler2" },
            { card: "BT1-013", as: "filler3" },
          ],
          deck: ["BT1-013", "BT1-014", "BT1-015"],
          security: ["BT1-014"],
        },
      },
      { autoAcceptOptional: true, declinePrompts: ["Attack"], autoSelectCards: true, preferInstanceIds },
    );
    s.state.memory = 10;
    await s.ready();
    preferInstanceIds.push(s.inst("discard").instanceId);
    await advance(s.engine).fire(EffectTiming.WhenDigivolving, s.perm("xGrowlmon"));
    await settle(() => s.state.pendingDecision === undefined);
    expect(s.state.players[1]!.hand.some(({ instanceId }) => instanceId === s.inst("discard").instanceId)).toBe(false);

    preferInstanceIds.length = 0;
    preferInstanceIds.push(
      ...(returnsDeletedCard
        ? ["xGrowlmon", "growlmon", "filler0", "filler1", "filler2"]
        : ["filler0", "filler1", "filler2", "filler3", "discard"]
      ).map((alias) => s.inst(alias).instanceId),
    );
    const chooseOption = async (optionIndex: number) => {
      await settle(() => s.state.pendingDecision?.kind === "chooseOption");
      expect(
        s.engine.applyIntent(0, {
          type: "respondDecision",
          decisionId: s.state.pendingDecision!.decisionId,
          response: { kind: "chooseOption", optionIndex },
        }),
      ).toEqual({ ok: true });
    };
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("merciful").instanceId })).toEqual({
      ok: true,
    });
    await chooseOption(0);
    await settle(() => s.state.players[1]!.battleArea.length === 0);
    await chooseOption(1);
    await settle(() => s.state.players[1]!.deck.length === 7);
    await settle(() => s.state.pendingDecision === undefined);

    const opponent = s.state.players[1]!;
    const guilmonId = s.inst("guilmon").instanceId;
    expect(opponent.deck.some(({ instanceId }) => instanceId === s.inst("xGrowlmon").instanceId)).toBe(
      returnsDeletedCard,
    );
    expect(opponent.battleArea.map(({ topCard }) => topCard.instanceId)).toEqual(revives ? [guilmonId] : []);
    expect(opponent.trash.some(({ instanceId }) => instanceId === guilmonId)).toBe(!revives);
  },
);
