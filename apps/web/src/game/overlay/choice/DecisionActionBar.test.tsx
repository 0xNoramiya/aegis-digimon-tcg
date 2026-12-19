// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DecisionResponse } from "@aegis/shared";
import { I18nProvider } from "@/i18n/I18nProvider";
import { DecisionOptionalFooter } from "@/game/overlay/choice/DecisionOptionalFooter";
import { DecisionSelectFooter } from "@/game/overlay/choice/DecisionSelectFooter";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function stubPhone(phone: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: phone,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function renderOptional(onOpenBoard = vi.fn<() => void>()) {
  render(
    <I18nProvider>
      <DecisionOptionalFooter onRespond={vi.fn<(response: DecisionResponse) => void>()} onOpenBoard={onOpenBoard} />
    </I18nProvider>,
  );
  return onOpenBoard;
}

describe("decision action bar", () => {
  it("leads a phone prompt with the primary action, then an icon-only board button and the decline", () => {
    stubPhone(true);
    const onOpenBoard = renderOptional();

    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.getAttribute("aria-label") ?? button.textContent?.trim())).toEqual([
      "Yes, activate",
      "View board",
      "No, decline",
    ]);
    const board = screen.getByRole("button", { name: "View board" });
    expect(board.getAttribute("title")).toBe("View board");
    expect(board.textContent).toBe("");
    expect(board.parentElement?.classList.contains("decision-action-bar")).toBe(true);

    fireEvent.click(board);
    expect(onOpenBoard).toHaveBeenCalledOnce();
  });

  it("keeps the labelled desktop footer outside phone layouts", () => {
    stubPhone(false);
    renderOptional();

    expect(screen.getByRole("button", { name: "View board" }).textContent?.trim()).toBe("View board");
    expect(document.querySelector(".decision-action-bar")).toBeNull();
    expect(document.querySelector(".decision-overlay__footer")).not.toBeNull();
  });

  it("orders a phone selection footer as Confirm targets, board, then None", () => {
    stubPhone(true);
    render(
      <I18nProvider>
        <DecisionSelectFooter
          canConfirm={false}
          onConfirm={() => {}}
          min={0}
          onNone={() => {}}
          onOpenBoard={() => {}}
        />
      </I18nProvider>,
    );

    expect(
      screen.getAllByRole("button").map((button) => button.getAttribute("aria-label") ?? button.textContent?.trim()),
    ).toEqual(["Confirm targets", "View board", "None"]);
  });
});
