import type { WindowPosition } from "@/game/chat/useDraggableWindow";

export interface ReplayDecisionPreferences {
  visible: boolean;
  minimized: boolean;
  position?: WindowPosition;
}

export const REPLAY_DECISION_PREFERENCES_KEY = "aegis.replay.decisions";
