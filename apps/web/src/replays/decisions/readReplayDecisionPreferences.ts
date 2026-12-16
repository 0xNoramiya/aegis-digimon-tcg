import {
  REPLAY_DECISION_PREFERENCES_KEY,
  type ReplayDecisionPreferences,
} from "@/replays/decisions/ReplayDecisionPreferences";

export function readReplayDecisionPreferences(): ReplayDecisionPreferences {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(REPLAY_DECISION_PREFERENCES_KEY) ?? "null");
    if (typeof stored !== "object" || stored === null) return { visible: true, minimized: false };
    const { visible, minimized, position } = stored as Record<string, unknown>;
    const placed =
      typeof position === "object" &&
      position !== null &&
      Number.isFinite((position as Record<string, unknown>).left) &&
      Number.isFinite((position as Record<string, unknown>).top)
        ? {
            left: Number((position as Record<string, unknown>).left),
            top: Number((position as Record<string, unknown>).top),
          }
        : undefined;
    return { visible: visible !== false, minimized: minimized === true, ...(placed ? { position: placed } : {}) };
  } catch {
    return { visible: true, minimized: false };
  }
}
