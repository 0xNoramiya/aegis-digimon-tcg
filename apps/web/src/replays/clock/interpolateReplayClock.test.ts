import { expect, it } from "vitest";
import type { GameState } from "@aegis/shared";
import { interpolateReplayClock } from "@/replays/clock/interpolateReplayClock";

const clock = (timerRemaining0: number, timerRemaining1: number, matchTimer = true) =>
  ({
    matchTimer,
    timerRemaining0,
    timerRemaining1,
    mulliganTimerRemaining0: 30,
    mulliganTimerRemaining1: 30,
  }) as GameState;

it("runs the clock toward the next recorded frame", () => {
  expect(interpolateReplayClock(clock(300, 280), clock(260, 280), 0.5)).toMatchObject({
    timerRemaining0: 280,
    timerRemaining1: 280,
  });
});

it("never passes the next recorded value", () => {
  expect(interpolateReplayClock(clock(300, 280), clock(260, 280), 3).timerRemaining0).toBe(260);
});

it("keeps the frame state when nothing moves", () => {
  const state = clock(300, 280);
  expect(interpolateReplayClock(state, clock(300, 280), 0.5)).toBe(state);
  expect(interpolateReplayClock(state, clock(200, 280), 0)).toBe(state);
});

it("leaves untimed matches alone", () => {
  const state = clock(300, 300, false);
  expect(interpolateReplayClock(state, clock(100, 100, false), 0.5)).toBe(state);
});
