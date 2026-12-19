import fixture from "@api-fixtures/theater-selects-revealed-ts-card.fixture";
import { expect, test } from "@e2e/scenario-page";
import { stubCardArtwork } from "@e2e/card-artwork";

test("offers all three TS cards before asking for the bottom-deck order", async ({ scenario, page }) => {
  await stubCardArtwork(page);
  await scenario.openFixture(fixture, "normal", "none");
  await scenario.resolveUntil((state) => state.phase === "Main" && !state.pendingDecision);
  await scenario.play("In-Between Theater", "Option");
  let selected = false;
  let ordered = false;
  await scenario.resolveUntil(
    (state) =>
      selected &&
      ordered &&
      !state.pendingDecision &&
      state.players[0]!.hand.some((card) => card.cardId === "BT25-039"),
    async (decision) => {
      if (decision.kind === "selectCards") {
        expect(selected).toBe(false);
        expect(decision.options.candidateInstanceIds).toHaveLength(3);
        await expect(page.getByRole("button", { name: "Confirm targets", exact: true })).toBeInViewport();
        selected = true;
        return { cardId: "BT25-039" };
      }
      if (decision.kind === "orderCards") {
        expect(selected).toBe(true);
        expect(decision.options.candidateInstanceIds).toHaveLength(2);
        ordered = true;
      }
      return {};
    },
  );
  await scenario.healthy();
});
