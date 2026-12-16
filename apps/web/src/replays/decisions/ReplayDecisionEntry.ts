import type { ReplayDecision } from "@aegis/shared/replays/ReplayDecision";

export interface ReplayDecisionEntry {
  decision: ReplayDecision;
  frame: number;
  number: number;
}
