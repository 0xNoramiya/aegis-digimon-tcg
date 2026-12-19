import fixture from "@api-fixtures/touch-digivolution-into-raising.fixture";
import { stubCardArtwork } from "@e2e/card-artwork";
import { expect, test } from "@e2e/scenario-page";

test.use({ hasTouch: true, viewport: { width: 900, height: 540 } });

test("finishes a touch drag from a scrolling hand into raising", async ({ page, scenario, browserName }) => {
  test.skip(browserName !== "chromium", "Native touch input uses Chromium CDP");
  await stubCardArtwork(page);
  await scenario.openFixture(fixture, "normal", "none");
  const hand = page.getByTestId("hand");
  const card = hand.getByRole("button", { name: "Select Dracomon", exact: true });
  const raising = page.locator('[data-drop="breeding-you"]');
  await expect(page.getByRole("button", { name: /^end turn$/i })).toBeEnabled();
  const from = (await card.boundingBox())!;
  const to = (await raising.boundingBox())!;
  const x = from.x + from.width / 2;
  const y = from.y + from.height / 2;
  const targetX = to.x + to.width / 2;
  const targetY = to.y + to.height / 2;
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - 30 }] });
    await expect(page.getByTestId("drag-ghost")).toBeVisible();
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: targetX, y: y - 30 }],
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: targetX, y: targetY }],
    });
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await session.detach();
  }
  await scenario.resolveUntil(
    (state) => state.players[0]!.breeding?.topCard.cardId === "ST1-04" && !state.pendingDecision,
  );
  await scenario.healthy();
});
