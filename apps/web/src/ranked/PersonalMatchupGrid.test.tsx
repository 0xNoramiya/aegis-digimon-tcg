import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import type { PersonalMatchup } from "@aegis/shared/ranked/PersonalMatchup";
import { I18nProvider } from "@/i18n/I18nProvider";
import { PersonalMatchupGrid } from "@/ranked/PersonalMatchupGrid";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderGrid(rows: PersonalMatchup[]) {
  const fetchMock = vi.fn<typeof fetch>(async () => Response.json(rows));
  vi.stubGlobal("fetch", fetchMock);
  render(
    <I18nProvider>
      <PersonalMatchupGrid format="standard" origin="ranked" from={0} until={1000} />
    </I18nProvider>,
  );
  return fetchMock;
}

it("draws a grid of the player's archetypes against opponent archetypes", async () => {
  const fetchMock = renderGrid([
    { archetype: "Imperialdramon", opponentArchetype: "Jesmon", games: 4, wins: 3, losses: 1, draws: 0 },
    { archetype: "Imperialdramon", opponentArchetype: "Bloomlordmon", games: 2, wins: 0, losses: 2, draws: 0 },
    { archetype: "Jesmon", opponentArchetype: "Jesmon", games: 1, wins: 1, losses: 0, draws: 0 },
  ]);

  const table = await screen.findByRole("table");
  const headers = within(table)
    .getAllByRole("columnheader")
    .map((header) => header.textContent);
  expect(headers).toEqual(["Your deck", "Jesmon", "Bloomlordmon"]);
  const imperialdramon = within(table).getByRole("row", { name: /^Imperialdramon/ });
  const cells = within(imperialdramon).getAllByRole("cell");
  expect(cells[0]!.textContent).toBe("75%3W 1L 0D");
  expect(cells[0]!.getAttribute("data-tone")).toBe("good");
  expect(cells[1]!.getAttribute("data-tone")).toBe("bad");
  const jesmon = within(table).getByRole("row", { name: /^Jesmon/ });
  expect(within(jesmon).getAllByRole("cell")[1]!.getAttribute("data-empty")).toBe("true");
  expect(String(fetchMock.mock.calls[0]![0])).toContain("/ranked/matchups/mine?format=standard&origin=ranked");
});

it("explains when the player has no games in the period", async () => {
  renderGrid([]);
  expect(await screen.findByText("No games in this period yet.")).toBeTruthy();
});
