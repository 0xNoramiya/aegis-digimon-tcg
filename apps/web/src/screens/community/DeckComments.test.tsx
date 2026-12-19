import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { CommunityDeckComment } from "@aegis/shared/decks/CommunityDeckComment";
import { I18nProvider } from "@/i18n/I18nProvider";
import { DeckComments } from "@/screens/community/DeckComments";

const posted: CommunityDeckComment = {
  id: 1,
  author: { id: "reader", displayName: "Reader" },
  body: "Great curve!",
  createdAt: Date.UTC(2026, 11, 1),
  canDelete: true,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function stubComments(handler: (init?: RequestInit) => Response) {
  const fetchMock = vi.fn<typeof fetch>(async (_input, init) => handler(init));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderComments(signedIn: boolean) {
  render(
    <I18nProvider>
      <DeckComments deckId="deck-1" signedIn={signedIn} />
    </I18nProvider>,
  );
}

it("posts a comment and shows the updated thread", async () => {
  const fetchMock = stubComments((init) => Response.json(init?.method === "POST" ? [posted] : []));
  renderComments(true);
  expect(await screen.findByText("No comments yet.")).toBeTruthy();

  fireEvent.change(screen.getByRole("textbox", { name: "Add a comment" }), { target: { value: "Great curve!" } });
  fireEvent.click(screen.getByRole("button", { name: "Post comment" }));

  expect(await screen.findByText("Great curve!")).toBeTruthy();
  expect(fetchMock.mock.calls.at(-1)?.[1]).toMatchObject({
    method: "POST",
    body: JSON.stringify({ body: "Great curve!" }),
  });
  expect((screen.getByRole("textbox", { name: "Add a comment" }) as HTMLTextAreaElement).value).toBe("");
});

it("explains a blocked comment and keeps the draft", async () => {
  stubComments((init) =>
    init?.method === "POST" ? Response.json({ error: "comment_not_allowed" }, { status: 422 }) : Response.json([]),
  );
  renderComments(true);
  await screen.findByText("No comments yet.");
  fireEvent.change(screen.getByRole("textbox", { name: "Add a comment" }), { target: { value: "rude" } });
  fireEvent.click(screen.getByRole("button", { name: "Post comment" }));

  expect(await screen.findByText("This comment contains words that aren't allowed.")).toBeTruthy();
  expect((screen.getByRole("textbox", { name: "Add a comment" }) as HTMLTextAreaElement).value).toBe("rude");
});

it("asks guests to sign in instead of showing the form", async () => {
  stubComments(() => Response.json([{ ...posted, canDelete: false }]));
  renderComments(false);
  expect(await screen.findByText("Great curve!")).toBeTruthy();
  expect(screen.getByText("Sign in to join the conversation.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Delete comment" })).toBeNull();
});
