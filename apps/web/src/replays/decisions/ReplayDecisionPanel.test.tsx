import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CardInstance, GameState, PlayerState } from "@aegis/shared";
import type { ReplayDecision } from "@aegis/shared/replays/ReplayDecision";
import { I18nProvider } from "@/i18n";
import { ReplayDecisionPanel } from "@/replays/decisions/ReplayDecisionPanel";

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

function show(decision: ReplayDecision, overrides: Partial<Parameters<typeof ReplayDecisionPanel>[0]> = {}) {
  const props = {
    onMinimizedChange: vi.fn<(minimized: boolean) => void>(),
    onClose: vi.fn<() => void>(),
    onPrevious: vi.fn<() => void>(),
    ...overrides,
  };
  render(
    <I18nProvider>
      <ReplayDecisionPanel
        entry={{ decision, frame: 4, number: 2 }}
        total={5}
        live
        turn={3}
        states={[boardWithHand()]}
        players={["Ana", "Bia"]}
        minimized={false}
        onPositionChange={vi.fn<() => void>()}
        {...props}
      />
    </I18nProvider>,
  );
  return props;
}

const selection: ReplayDecision = {
  request: {
    decisionId: "d1",
    seat: 0,
    kind: "selectCards",
    promptText: "Choose 1 card",
    options: { candidateInstanceIds: ["a", "b"] },
  },
  response: { kind: "selectCards", instanceIds: ["b"] },
};

it("marks the chosen card among the offered ones and names the decision", () => {
  show(selection);

  expect(screen.getByText("Ana")).toBeTruthy();
  expect(screen.getByText(/Decision 2 of 5/)).toBeTruthy();
  const cards = screen.getAllByRole("listitem");
  expect(cards.map((card) => card.hasAttribute("data-chosen"))).toEqual([true, false]);
});

it("marks the chosen option, steps to other decisions and hides on request", () => {
  const props = show({
    request: {
      decisionId: "d2",
      seat: 1,
      kind: "chooseOption",
      promptText: "Pick one",
      options: { choices: ["Top", "Bottom"] },
    },
    response: { kind: "chooseOption", optionIndex: 1 },
  });

  expect(screen.getByText("Bottom").closest("li")?.hasAttribute("data-chosen")).toBe(true);
  expect(screen.getByText("Top").closest("li")?.hasAttribute("data-chosen")).toBe(false);
  expect(screen.getByRole("button", { name: "Next decision" })).toHaveProperty("disabled", true);
  fireEvent.click(screen.getByRole("button", { name: "Previous decision" }));
  expect(props.onPrevious).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "Minimize" }));
  expect(props.onMinimizedChange).toHaveBeenCalledWith(true);
  fireEvent.click(screen.getByRole("button", { name: "Hide decision" }));
  expect(props.onClose).toHaveBeenCalledOnce();
});

it("shrinks to the answer when minimized", () => {
  show(
    {
      request: { decisionId: "d3", seat: 0, kind: "optional", promptText: "Use the effect?" },
      response: { kind: "optional", accept: false },
    },
    { minimized: true },
  );

  expect(screen.getByText("No")).toBeTruthy();
  expect(screen.queryByText("Use the effect?")).toBeNull();
  expect(screen.getByRole("button", { name: "Expand" })).toBeTruthy();
});

it("shows the chosen trigger order with each preset answer", () => {
  show({
    request: {
      decisionId: "d4",
      seat: 0,
      kind: "orderTriggers",
      promptText: "Choose the next effect",
      options: { triggerKeys: ["k0", "k1", "k2"], triggerDescriptions: ["First", "Second", "Third"] },
    },
    response: {
      kind: "orderTriggers",
      order: [],
      orderIndexes: [2, 0, 1],
      optionalAnswersByIndex: [false, null, true],
    },
  });

  const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
  expect(rows).toEqual(["1ThirdYes", "2FirstNo", "3Second"]);
});

it("shows a mulligan with the hand it kept", () => {
  show({ seat: 0, answer: { type: "mulligan", keep: true } });

  expect(screen.getByText("Mulligan", { selector: "p" })).toBeTruthy();
  expect(screen.getByText("Keep hand").closest("[role=listitem]")?.hasAttribute("data-chosen")).toBe(true);
  expect(screen.getAllByRole("listitem").filter((item) => item.hasAttribute("data-plain"))).toHaveLength(2);
});

it("shows a declined block with the blockers that were available", () => {
  show({
    seat: 1,
    answer: { type: "declineBlock" },
    prompt: { kind: "blockWindowOpened", attackerPermanentId: "attacker", eligibleBlockerIds: ["a"] },
  });

  expect(screen.getByText("Bia")).toBeTruthy();
  expect(screen.getByText("Don't block")).toBeTruthy();
  expect(screen.getAllByRole("listitem").some((item) => item.hasAttribute("data-chosen"))).toBe(false);
});
