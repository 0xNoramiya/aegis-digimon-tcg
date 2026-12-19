import fixture from "@api-fixtures/mobile-blast-counter-tap.fixture";
import { stubCardArtwork } from "@e2e/card-artwork";
import { expect, test } from "@e2e/scenario-page";

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

test("tapping the second identical ACE in hand Blast Digivolves the selected copy", async ({ page, scenario }) => {
  await stubCardArtwork(page);
  const refs = await scenario.openFixture({
    ...fixture,
    name: "duplicate-blast-counter",
    board: {
      0: {
        ...fixture.board[0],
        hand: [
          { card: "BT15-038", as: "first" },
          "BT16-102",
          { card: "BT15-038", as: "second" },
          "BT14-033",
          "ST17-06",
        ],
        battleArea: [
          "BT14-084",
          { card: "BT8-039", as: "rapidmon", under: ["BT13-034"] },
          { card: "EX13-036", as: "field" },
        ],
      },
      1: fixture.board[1],
    },
  });
  await expect.poll(async () => (await scenario.snapshot()).combatWindow?.kind).toBe("counter");
  const rail = page.locator(".board-prompt--counter");
  await expect(rail).toContainText("Tap a card in hand");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const handle = rail.locator(".board-prompt__move-handle");
  await expect(handle).toBeInViewport({ ratio: 1 });
  const bounds = (await handle.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - 380 }] });
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await session.detach();
  await expect(rail).toHaveAttribute("data-prompt-dragged", "true");
  expect((await rail.boundingBox())!.y).toBeLessThan(300);
  const field = page.locator(`[data-drop="perm-you"][data-id="${refs.permanentId("field")}"]`);
  await expect(field).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".game-hand-card--pickable")).toHaveCount(2);
  await field.tap();
  await expect(field).toHaveAttribute("aria-pressed", "true");
  await expect(rail.getByRole("button", { name: "Activate" })).toBeInViewport({ ratio: 1 });
  expect(await rail.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  const second = refs.instanceId("second");
  await page.locator(`[data-hand-instance-id="${second}"]`).tap({ timeout: 5000 });
  const host = refs.permanentId("rapidmon");
  const target = page.locator(`[data-drop="perm-you"][data-id="${host}"]`);
  await expect(target).toHaveAttribute("aria-pressed", "false");
  await expect(field).not.toHaveAttribute("aria-pressed");
  await expect(rail.getByRole("button", { name: "Pass", exact: true })).toBeInViewport({ ratio: 1 });
  await target.tap();
  await expect
    .poll(async () => {
      const player = (await scenario.snapshot()).players[0]!;
      return player.battleArea.find((card) => card.permanentId === host)?.topCard.instanceId;
    })
    .toBe(second);
  expect((await scenario.snapshot()).players[0]!.hand.map((card) => card.instanceId)).toContain(
    refs.instanceId("first"),
  );
});
