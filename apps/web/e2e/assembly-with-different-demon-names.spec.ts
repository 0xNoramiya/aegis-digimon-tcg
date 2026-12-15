import { test, expect } from "@e2e/scenario-page";
import { stubCardArtwork } from "@e2e/card-artwork";
import fixture from "@api-fixtures/assembly-with-different-demon-names.fixture";

test("Assembly distinguishes duplicate names and uses colors from the seven selected cards", async ({
  scenario,
  page,
}) => {
  await stubCardArtwork(page);
  const refs = await scenario.openFixture(fixture, "normal", "none");
  await scenario.resolveUntil((state) => state.phase === "Main" && !state.pendingDecision);
  await scenario.play("Ogudomon", "Digimon");
  const panel = page.getByRole("dialog", { name: "＜Assembly＞ Ogudomon", exact: true });
  const copies = panel.getByRole("button", { name: "Creepymon (trash)", exact: true });
  await copies.first().click();
  await expect(copies.last()).toBeDisabled();
  const confirm = panel.getByRole("button", { name: "Assembly (7 cards)", exact: true });
  for (const name of ["DemiDevimon", "Vilemon", "Impmon", "Ai & Mako", "Seventh Full Cluster", "Lilithmon"]) {
    await expect(confirm).toBeDisabled();
    await panel.getByRole("button", { name: `${name} (trash)`, exact: true }).click();
  }
  await confirm.click();
  const highlight = page.getByRole("dialog", { name: "Ogudomon · effect" }).locator(".decision-overlay__effect-step");
  await expect(highlight).toHaveText(
    /^If there's black .*If blue, .*If yellow, .*If red, trash their top security card\.$/,
  );
  await page.getByRole("button", { name: "4 cards", exact: true }).click();
  await expect(highlight).toHaveText("If green, this Digimon may battle 1 of their Digimon.");
  await scenario.resolveUntil(
    (state) =>
      !state.pendingDecision && state.players[1]!.securityCount === 2 && state.players[0]!.battleArea.length === 1,
    () => ({ accept: false }),
  );
  const state = await scenario.snapshot();
  const ogudomon = state.players[0]!.battleArea[0]!;
  expect(ogudomon.topCard.instanceId).toBe(refs.instanceId("ogudomon"));
  expect(ogudomon.stack).toHaveLength(7);
  expect(ogudomon.stack.map(({ instanceId }) => instanceId)).toEqual(
    expect.arrayContaining([refs.instanceId("option"), refs.instanceId("tamer")]),
  );
  expect(state.memory).toBe(0);
  await scenario.healthy();
});
