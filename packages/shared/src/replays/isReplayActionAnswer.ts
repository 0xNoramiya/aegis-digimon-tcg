import type { Intent } from "#shared/protocol/intents";
import type { ReplayActionAnswer } from "#shared/replays/ReplayDecision";

const ACTION_ANSWER_TYPES = new Set<Intent["type"]>([
  "mulligan",
  "declareBlock",
  "declineBlock",
  "respondCounter",
  "respondAlliance",
  "respondEvade",
  "respondBarrier",
]);

export function isReplayActionAnswer(intent: Intent): intent is ReplayActionAnswer {
  return ACTION_ANSWER_TYPES.has(intent.type);
}
