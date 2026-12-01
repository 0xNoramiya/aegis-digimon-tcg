import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/I18nProvider";
import { CommunityBrowse } from "@/screens/community/CommunityBrowse";

function renderBrowse(url: string) {
  window.history.replaceState(null, "", url);
  const fetchMock = vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify({ decks: [], hasMore: false }), { status: 200 }),
  );
  vi.stubGlobal("fetch", fetchMock);
  render(
    <I18nProvider>
      <CommunityBrowse
        signedIn={false}
        accountId={undefined}
        onOpenDeck={() => undefined}
        onPlay={() => undefined}
        onCopy={() => undefined}
      />
    </I18nProvider>,
  );
  const browseQueries = () =>
    fetchMock.mock.calls
      .map(([input]) => new URL(String(input), "http://localhost"))
      .filter((requested) => requested.searchParams.get("period") !== null && requested.pathname.endsWith("/decks"))
      .map((requested) => requested.searchParams);
  return { browseQueries };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

describe("community browse filters", () => {
  it("restores the filters from the URL and asks the API with them", async () => {
    const { browseQueries } = renderBrowse("/community?q=jesmon&scope=cards&sort=new&colors=Red&guide=1");
    expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("jesmon");
    expect(screen.getByRole("button", { name: "Search cards in decks" }).getAttribute("aria-pressed")).toBe("true");
    await waitFor(() => expect(browseQueries().some((query) => query.get("q") === "jesmon")).toBe(true));
    const query = browseQueries().find((candidate) => candidate.get("q") === "jesmon");
    expect(query!.get("scope")).toBe("cards");
    expect(query!.get("sort")).toBe("new");
    expect(query!.get("colors")).toBe("Red");
    expect(query!.get("guide")).toBe("1");
  });

  it("searches cards only after the toggle is on and writes it to the URL", async () => {
    const { browseQueries } = renderBrowse("/community?q=jesmon");
    await waitFor(() => expect(browseQueries().some((query) => query.get("q") === "jesmon")).toBe(true));
    expect(
      browseQueries()
        .find((query) => query.get("q") === "jesmon")!
        .get("scope"),
    ).toBe("titles");
    fireEvent.click(screen.getByRole("button", { name: "Search cards in decks" }));
    await waitFor(() => expect(browseQueries().at(-1)!.get("scope")).toBe("cards"));
    expect(window.location.search).toBe("?q=jesmon&scope=cards");
  });

  it("follows the URL when the browser goes back", async () => {
    renderBrowse("/community");
    fireEvent.click(screen.getByRole("button", { name: "New" }));
    expect(window.location.search).toBe("?sort=new");
    window.history.replaceState(null, "", "/community?q=gabumon");
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("gabumon");
    expect(screen.getByRole("button", { name: "New" }).getAttribute("aria-pressed")).toBe("false");
  });
});
