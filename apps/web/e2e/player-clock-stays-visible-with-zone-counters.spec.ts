import fixture from "@api-fixtures/timed-match-full-hand.fixture";
import { test, expect } from "@e2e/scenario-page";
import { stubCardArtwork } from "@e2e/card-artwork";

for (const pileCounts of ["shown", "hidden"]) {
  test(`keeps both clocks uncovered with zone counters ${pileCounts}`, async ({ scenario, page }) => {
    await stubCardArtwork(page);
    await page.addInitScript((mode) => localStorage.setItem("aegis.pile-counts", mode), pileCounts);
    await page.setViewportSize({ width: 1440, height: 900 });
    await scenario.openFixture(fixture, "normal", "none");
    await expect(page.locator('.game-arena-counters[data-side="you"]')).toHaveCount(pileCounts === "shown" ? 1 : 0);
    const clocks = [
      page.getByTestId("viewer-match-timer"),
      page.getByTestId("opponent-match-timer").or(page.getByTestId("docked-opponent-match-timer")),
    ];
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 568, height: 320 },
      { width: 667, height: 375 },
      { width: 844, height: 390 },
      { width: 900, height: 540 },
      { width: 900, height: 600 },
      { width: 1024, height: 599 },
      { width: 1024, height: 768 },
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
      { width: 1280, height: 720 },
    ]) {
      await page.setViewportSize(viewport);
      for (const clock of clocks) {
        await expect(clock).toBeVisible();
        await expect
          .poll(
            () =>
              clock.evaluate((element) => {
                const originalPointerEvents = element.style.pointerEvents;
                element.style.pointerEvents = "auto";
                try {
                  return [...element.querySelectorAll(".match-timer__value")].filter((value) => {
                    const rect = value.getBoundingClientRect();
                    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
                    return !element.contains(hit);
                  }).length;
                } finally {
                  element.style.pointerEvents = originalPointerEvents;
                }
              }),
            { message: `covered clock values at ${viewport.width}x${viewport.height}` },
          )
          .toBe(0);
      }
    }
    await scenario.healthy();
  });
}
