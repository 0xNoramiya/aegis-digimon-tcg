import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CardInstance, GameState, PlayerState } from "@aegis/shared";
import type { ReplayDecision } from "@aegis/shared/replays/ReplayDecision";
import { I18nProvider } from "@/i18n";
import { ReplayDecisionPanel } from "@/replays/ReplayDecisionPanel";

afterEach(cleanup);

function boardWithHand(): GameState {
  const state = new GameState();
  const player = Object.assign(new PlayerState(), { seat: 0, displayName: "Ana" });
  for (const [instanceId, cardId] of [
    ["a", "BT1-010"],
    ["b", "BT1-011"],
  ])
    player.hand.push(Object.assign(new CardInstance(), { instanceId, cardId, artId: cardId, faceUp: true }));
  state.players.push(player);
  return state.toJSON() as unknown as GameState;
}

function show(decisions: ReplayDecision[], onClose = vi.fn<() => void>()) {
  render(
    <I18nProvider>
      <ReplayDecisionPanel
        decisions={decisions}
        states={[boardWithHand()]}
        players={["Ana", "Bia"]}
        onClose={onClose}
      />
    </I18nProvider>,
  );
  return onClose;
}

it("marks the chosen card among the offered ones", () => {
  show([
    {
      request: {
        decisionId: "d1",
        seat: 0,
        kind: "selectCards",
        promptText: "Choose 1 card",
        options: { candidateInstanceIds: ["a", "b"] },
      },
      response: { kind: "selectCards", instanceIds: ["b"] },
    },
  ]);

  expect(screen.getByText("Ana's choice")).toBeTruthy();
  const cards = screen.getAllByRole("listitem");
  expect(cards.map((card) => card.hasAttribute("data-chosen"))).toEqual([true, false]);
});

it("marks the chosen answer and pages through several decisions", () => {
  const onClose = show([
    {
      request: { decisionId: "d1", seat: 0, kind: "optional", promptText: "Use the effect?" },
      response: { kind: "optional", accept: false },
    },
    {
      request: {
        decisionId: "d2",
        seat: 1,
        kind: "chooseOption",
        promptText: "Pick one",
        options: { choices: ["Top", "Bottom"] },
      },
      response: { kind: "chooseOption", optionIndex: 1 },
    },
  ]);

  expect(screen.getByText("Bia's choice")).toBeTruthy();
  expect(screen.getByText("Bottom").closest("li")?.hasAttribute("data-chosen")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Previous action" }));
  expect(screen.getByText("No").closest("li")?.hasAttribute("data-chosen")).toBe(true);
  expect(screen.getByText("Yes").closest("li")?.hasAttribute("data-chosen")).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Hide decision" }));
  expect(onClose).toHaveBeenCalledOnce();
});
