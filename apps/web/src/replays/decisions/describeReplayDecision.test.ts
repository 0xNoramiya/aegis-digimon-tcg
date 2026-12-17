import { expect, it } from "vitest";
import type { ReplayDecision } from "@aegis/shared/replays/ReplayDecision";
import type { Translate } from "@/i18n/translationTypes";
import { describeReplayDecision } from "@/replays/decisions/describeReplayDecision";

const t: Translate = (key) => key;
const getCardName = (cardId: string) => `name:${cardId}`;

function optionalDecision(promptText: string, accept: boolean): ReplayDecision {
  return {
    request: { decisionId: "d", seat: 0, kind: "optional", promptText, sourceCardId: "EX13-018" },
    response: { kind: "optional", accept },
  } as unknown as ReplayDecision;
}

it("names the card that asks a short optional question", () => {
  const description = describeReplayDecision({
    decision: optionalDecision("Digivolve", false),
    states: [],
    getCardName,
    t,
  });

  expect(description).toEqual({
    question: "name:EX13-018 — Digivolve",
    answer: "replay.decision.no",
    cardIds: ["EX13-018"],
  });
});
