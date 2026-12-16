import type { SequencedServerEvent } from "#shared/protocol/events";
import type { GameState } from "#shared/schema/GameState";
import type { ReplayDecision } from "#shared/replays/ReplayDecision";
import type { ReplayPatch } from "#shared/replays/ReplayPatch";

export type EncodedReplayFrame =
  | { atMs: number; events: SequencedServerEvent[]; decisions?: ReplayDecision[]; state: GameState }
  | { atMs: number; events: SequencedServerEvent[]; decisions?: ReplayDecision[]; patch?: ReplayPatch };
