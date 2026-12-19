import type { DecisionRequest, ServerEvent } from "#shared/protocol/events";
import type { DecisionResponse, Intent } from "#shared/protocol/intents";
import type { Seat } from "#shared/schema/enums";

export type ReplayDecision = ReplayPromptDecision | ReplayActionDecision;

export interface ReplayPromptDecision {
  request: DecisionRequest;
  response: DecisionResponse;
}

export interface ReplayActionDecision {
  seat: Seat;
  answer: ReplayActionAnswer;
  prompt?: ReplayActionPrompt;
}

export type ReplayActionAnswer = Extract<
  Intent,
  {
    type:
      | "mulligan"
      | "declareBlock"
      | "declineBlock"
      | "respondCounter"
      | "respondAlliance"
      | "respondEvade"
      | "respondBarrier";
  }
>;

export type ReplayActionPrompt = Extract<
  ServerEvent,
  { kind: "blockWindowOpened" | "counterWindowOpened" | "alliancePrompt" | "evadePrompt" | "barrierPrompt" }
>;
