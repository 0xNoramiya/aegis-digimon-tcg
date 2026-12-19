import type { Seat } from "#shared/schema/enums";
import type { ReplayDecision } from "#shared/replays/ReplayDecision";

export function replayDecisionSeat(decision: ReplayDecision): Seat {
  return "request" in decision ? decision.request.seat : decision.seat;
}
