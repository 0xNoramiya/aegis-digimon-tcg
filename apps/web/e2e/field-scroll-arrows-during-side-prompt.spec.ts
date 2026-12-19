import fixture from "@api-fixtures/wide-field-blocker.fixture";
import { test, expect } from "@e2e/scenario-page";
import { stubCardArtwork } from "@e2e/card-artwork";

test("keeps field scroll arrows usable while a side prompt is open", async ({ scenario, page }) => {
  await stubCardArtwork(page);
  await page.setViewportSize({ width: 1000, height: 820 });
  await scenario.openFixture(fixture);
  await scenario.resolveUntil((state) => state.combatWindow?.kind === "block");
  await expect(page.getByRole("region", { name: "Block window", exact: true })).toBeVisible();
  const blocker = (await scenario.snapshot()).players[0]!.battleArea.find(
    (permanent) => permanent.topCard.cardId === "BT14-011",
  )!;
  const card = page.locator(`[data-id="${blocker.permanentId}"][role="button"]`);
  await expect(card).not.toBeInViewport({ ratio: 0.9 });
  const scrollRight = page.getByRole("button", { name: /Show cards to the right/ });
  await expect(scrollRight).toBeVisible();
  await scrollRight.click();
  await expect(card).toBeInViewport({ ratio: 0.9 });
  await card.click();
  const dialog = page.getByRole("dialog", { name: "Confirm block", exact: true });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("button", { name: /Show cards to the left/ })).toBeVisible();
  await dialog.getByRole("button", { name: "Block", exact: true }).click();
  await scenario.resolveUntil((state) => !state.combatWindow);
  await scenario.healthy();
});
