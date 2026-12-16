import type { MatchReplay } from "@aegis/shared";
import type { ReplayDecisionEntry } from "@/replays/decisions/ReplayDecisionEntry";

export function listReplayDecisions(replay: MatchReplay): ReplayDecisionEntry[] {
  const entries: ReplayDecisionEntry[] = [];
  replay.frames.forEach((frame, index) => {
    for (const decision of frame.decisions ?? []) entries.push({ decision, frame: index, number: entries.length + 1 });
  });
  return entries;
}
