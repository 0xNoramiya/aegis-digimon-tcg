import { test, expect } from "@e2e/scenario-page";
import fixture from "@api-fixtures/assembly-material-dp-limit.fixture";

test("Assembly allows the DP boundary and keeps the landscape controls clear of the title", async ({
  scenario,
  page,
}) => {
  const refs = await scenario.openFixture(fixture);
  await scenario.resolveUntil((state) => state.phase === "Main" && !state.pendingDecision);
  await scenario.play("Lucemon: Chaos Mode", "Digimon");
  const panel = page.getByRole("dialog", { name: "＜Assembly＞ Lucemon: Chaos Mode" });
  await expect(panel.getByText(/≤ 10000 DP/)).toBeVisible();
  await page.setViewportSize({ width: 718, height: 449 });
  await expect(panel.getByRole("button", { name: "Lucemon: Chaos Mode (trash)" })).toBeDisabled();
  const confirm = panel.getByRole("button", { name: "Assembly (1 card)", exact: true });
  await expect(confirm).toBeDisabled();
  await expect
    .poll(() =>
      panel.evaluate((element) => {
        const header = element.querySelector(".material-prompt__header")!.getBoundingClientRect();
        const actions = element.querySelector(".game-actions-row")!.getBoundingClientRect();
        return actions.top >= header.bottom && actions.right <= innerWidth && actions.bottom <= innerHeight;
      }),
    )
    .toBe(true);
  await panel.getByRole("button", { name: "Lucemon (trash)", exact: true }).click();
  await confirm.click();
  await scenario.resolveUntil(
    (state) =>
      !state.pendingDecision &&
      state.players[0]!.battleArea.some((card) => card.topCard.instanceId === refs.instanceId("chaos")),
  );
  const result = await scenario.snapshot();
  expect(result.players[0]!.battleArea[0]!.stack.map((card) => card.instanceId)).toEqual([refs.instanceId("eligible")]);
});
