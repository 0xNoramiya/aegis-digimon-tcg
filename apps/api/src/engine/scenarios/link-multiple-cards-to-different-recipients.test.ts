import { describe, expect, it } from "vitest";
import "../../cards/index.js";
import { setupEngine, settle } from "../testkit/harness.js";

describe("Link effect that links several cards to any of your Digimon", () => {
  it("lets each linked card choose its own recipient", async () => {
    const s = setupEngine(
      {
        0: {
          hand: [
            { card: "BT25-075", as: "vulcanusmon" },
            { card: "BT25-100", as: "firstLink" },
            { card: "BT25-100", as: "secondLink" },
          ],
          battleArea: [{ card: "BT25-071", as: "orochimon" }],
        },
        1: {
          battleArea: [
            { card: "BT25-081", as: "opponentA" },
            { card: "BT25-081", as: "opponentB" },
          ],
        },
      },
      { autoAcceptOptional: true },
    );
    s.state.memory = 7;
    const respond = async (kind: "selectCards" | "chooseTargets", instanceIds: string[]) => {
      await settle(() => s.state.pendingDecision?.kind === kind);
      expect(
        s.engine.applyIntent(0, {
          type: "respondDecision",
          decisionId: s.state.pendingDecision!.decisionId,
          response: { kind, instanceIds },
        }),
      ).toEqual({ ok: true });
    };

    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("vulcanusmon").instanceId })).toEqual({
      ok: true,
    });
    await respond("selectCards", [s.inst("firstLink").instanceId, s.inst("secondLink").instanceId]);
    await respond("chooseTargets", [s.perm("vulcanusmon").permanentId]);
    await respond("chooseTargets", [s.perm("orochimon").permanentId]);
    await settle(() => s.perm("orochimon").linked.length > 0);

    expect(s.perm("vulcanusmon").linked.map((card) => card.instanceId)).toEqual([s.inst("firstLink").instanceId]);
    expect(s.perm("orochimon").linked.map((card) => card.instanceId)).toEqual([s.inst("secondLink").instanceId]);
    expect(s.state.memory).toBe(0);
    expect(s.decisions.filter(({ req }) => req.kind === "chooseTargets").map(({ req }) => req.options)).toEqual([
      expect.objectContaining({ promptKey: "linkRecipient", linkCard: { cardId: "BT25-100", position: 1, total: 2 } }),
      expect.objectContaining({ promptKey: "linkRecipient", linkCard: { cardId: "BT25-100", position: 2, total: 2 } }),
    ]);
  });
});
