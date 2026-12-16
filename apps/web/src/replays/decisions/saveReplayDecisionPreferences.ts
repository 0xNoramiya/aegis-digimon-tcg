import {
  REPLAY_DECISION_PREFERENCES_KEY,
  type ReplayDecisionPreferences,
} from "@/replays/decisions/ReplayDecisionPreferences";

export function saveReplayDecisionPreferences(preferences: ReplayDecisionPreferences): void {
  try {
    localStorage.setItem(REPLAY_DECISION_PREFERENCES_KEY, JSON.stringify(preferences));
  } catch {
    return;
  }
}
