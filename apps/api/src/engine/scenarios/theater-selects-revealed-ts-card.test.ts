import { describe, expect, it } from "vitest";
import "#api/cards/index";
import { settle } from "#api/engine/testkit/harness";
import { advance } from "#api/engine/testkit/advance";
import { setupScenario } from "#api/engine/testkit/scenario";
import fixture from "#api/engine/scenarios/theater-selects-revealed-ts-card.fixture";

describe("In-Between Theater reveal with three TS cards", () => {
  it("asks for a card before asking for the order of the remaining cards", async () => {
    const s = setupScenario(fixture, { autoOrderCards: false });
    const loop = s.engine.startTurnLoop();
    try {
      await advance(s.engine).waitForMainPhase(0);
      expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("theater").instanceId })).toEqual({
        ok: true,
      });
      await settle(() => s.state.pendingDecision !== undefined);
      const reveal = s.decisions.at(-1)!.req;
      expect(reveal.kind).toBe("selectCards");
      expect(reveal.options?.candidateInstanceIds).toEqual(
        expect.arrayContaining(["deramon", "shota", "sirenmon"].map((alias) => s.inst(alias).instanceId)),
      );
      expect(
        s.engine.applyIntent(0, {
          type: "respondDecision",
          decisionId: reveal.decisionId,
          response: { kind: "selectCards", instanceIds: [s.inst("sirenmon").instanceId] },
        }),
      ).toEqual({ ok: true });
      await settle(() => s.state.pendingDecision?.kind === "orderCards");
      const order = s.decisions.at(-1)!.req;
      expect(order.options?.candidateInstanceIds).toHaveLength(2);
      expect(
        s.engine.applyIntent(0, {
          type: "respondDecision",
          decisionId: order.decisionId,
          response: { kind: "orderCards", order: order.options!.candidateInstanceIds! },
        }),
      ).toEqual({ ok: true });
      await settle(
        () => !s.state.pendingDecision && s.state.players[0]!.battleArea.some((p) => p.topCard.cardId === "BT24-100"),
      );
      expect(s.state.players[0]!.hand.map((card) => card.cardId)).toContain("BT25-039");
    } finally {
      s.engine.applyIntent(0, { type: "surrender" });
      await loop;
    }
  });
});
