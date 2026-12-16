import type { DecisionRequest } from "#shared/protocol/events";
import type { DecisionResponse } from "#shared/protocol/intents";

export interface ReplayDecision {
  request: DecisionRequest;
  response: DecisionResponse;
}
