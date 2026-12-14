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
        battleArea: ["BT14-084", { card: "BT8-039", as: "rapidmon", under: ["BT13-034"] }, "LM-064"],
      },
      1: fixture.board[1],
    },
  });
  await expect.poll(async () => (await scenario.snapshot()).combatWindow?.kind).toBe("counter");
  const second = refs.instanceId("second");
  await page.locator(`[data-hand-instance-id="${second}"]`).tap({ timeout: 5000 });
  const host = refs.permanentId("rapidmon");
  await page.locator(`[data-drop="perm-you"][data-id="${host}"]`).tap();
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
