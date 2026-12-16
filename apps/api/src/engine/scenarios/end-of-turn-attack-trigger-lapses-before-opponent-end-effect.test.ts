import { describe, expect, it } from "vitest";
import { setupScenario } from "#api/engine/testkit/scenario";
import { advance } from "#api/engine/testkit/advance";
import { settle } from "#api/engine/testkit/harness";
import { scenarioReferences } from "#api/engine/scenario/fixture";
import fixture from "#api/engine/scenarios/end-of-turn-attack-trigger-lapses-before-opponent-end-effect.fixture";
import "#api/cards/AD1/AD1-021";
import "#api/cards/P/P-253";
import "#api/cards/BT13/BT13-012";
import "#api/cards/EX14/EX14-070";
import "#api/cards/EX14/EX14-037";

describe("an attack made by an [End of Your Turn] effect", () => {
  it("lapses the turn player's untargetable suspension trigger before the opponent's [End of Opponent's Turn] effect", async () => {
    const s = setupScenario(fixture, {
      autoAcceptOptional: true,
      autoSelectCards: true,
      autoChooseOption: true,
      autoOrderTriggers: true,
      preferInstanceIds: [scenarioReferences(fixture).instanceId("marcus")],
    });
    const loop = s.engine.startTurnLoop();
    try {
      await advance(s.engine).waitForMainPhase(0);
      advance(s.engine).endMainPhaseIfOpen(0);
      await settle(() => s.state.turnSeat === 1);

      const order = s.events.flatMap((event) =>
        event.kind === "effectHadNoEffect" || event.kind === "effectTriggered"
          ? [`${event.kind}:${"sourceCardId" in event ? event.sourceCardId : ""}`]
          : [],
      );
      expect(order.indexOf("effectHadNoEffect:BT13-012")).toBeGreaterThanOrEqual(0);
      expect(order.filter((entry) => entry === "effectHadNoEffect:BT13-012")).toHaveLength(1);
      expect(order.indexOf("effectHadNoEffect:BT13-012")).toBeLessThan(order.indexOf("effectTriggered:EX14-070"));
      expect(s.state.players[1]!.battleArea.map(({ topCard }) => topCard.cardId)).toEqual(["EX14-037"]);
      expect(s.state.players[1]!.trash.some(({ cardId }) => cardId === "EX14-037")).toBe(false);
    } finally {
      s.engine.applyIntent(0, { type: "surrender" });
      await loop;
    }
  });
});
