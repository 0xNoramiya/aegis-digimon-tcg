// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { CommunityPlayer } from "@aegis/shared/decks/CommunityPlayer";
import { communityApi } from "@/community/client";
import { I18nProvider } from "@/i18n";
import { en } from "@/i18n/en";
import { CommunityPlayerPage } from "@/screens/community/CommunityPlayerPage";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const player: CommunityPlayer = {
  id: "account-1",
  displayName: "Gotsumon",
  avatarUrl: null,
  avatarId: null,
  decks: [
    {
      id: "deck-1",
      name: "Jesmon Blitz",
      author: { id: "account-1", displayName: "Gotsumon" },
      colors: ["Red"],
      coverCardId: null,
      likeCount: 2,
      copyCount: 1,
      likedByMe: false,
      hasGuide: false,
      legal: true,
      publishedAt: 1,
      updatedAt: 1,
    },
  ],
};

function renderPage(onOpenDeck = vi.fn<(id: string) => void>()) {
  render(
    <I18nProvider>
      <CommunityPlayerPage
        playerId="account-1"
        signedIn={false}
        accountId={undefined}
        onBack={() => undefined}
        onOpenDeck={onOpenDeck}
        onPlay={() => undefined}
        onCopy={() => undefined}
      />
    </I18nProvider>,
  );
  return onOpenDeck;
}

describe("CommunityPlayerPage", () => {
  it("shows the player's name and public decks", async () => {
    vi.spyOn(communityApi, "player").mockResolvedValue(player);
    const onOpenDeck = renderPage();
    expect(await screen.findByRole("heading", { name: "Gotsumon" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Jesmon Blitz" }));
    expect(onOpenDeck).toHaveBeenCalledWith("deck-1");
  });

  it("says when the player has no public decks", async () => {
    vi.spyOn(communityApi, "player").mockResolvedValue({ ...player, decks: [] });
    renderPage();
    expect(await screen.findByText(en["community.playerNoDecks"])).toBeTruthy();
  });

  it("says when the player cannot be found", async () => {
    vi.spyOn(communityApi, "player").mockRejectedValue(new Error("404"));
    renderPage();
    expect(await screen.findByText(en["community.playerNotFound"])).toBeTruthy();
  });
});
