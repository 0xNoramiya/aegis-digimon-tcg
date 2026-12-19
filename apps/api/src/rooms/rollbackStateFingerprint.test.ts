import { expect, it } from "vitest";
import { GameState } from "@aegis/shared/schema/GameState";
import { rollbackStateFingerprint } from "#api/rooms/rollbackStateFingerprint";

it("ignores elapsed room time when comparing a reconstructed game", () => {
  const state = new GameState();
  const engine = { state, refreshHandAffordances: () => {} };
  const original = rollbackStateFingerprint(engine);
  state.durationSeconds = 180;
  state.inactivitySeat = 0;
  state.inactivityRemainingSeconds = 25;
  state.rankedDeadlineAt = 1000;
  state.rankedRemainingSeconds = 60;
  expect(rollbackStateFingerprint(engine)).toBe(original);
  state.memory = 1;
  expect(rollbackStateFingerprint(engine)).not.toBe(original);
});
