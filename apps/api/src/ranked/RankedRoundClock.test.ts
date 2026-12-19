import { expect, it } from "vitest";
import { RankedRoundClock } from "#api/ranked/RankedRoundClock";

it("preserves regulation and overtime during a collective outage without counting overlapping pauses twice", () => {
  const clock = new RankedRoundClock(0);
  const end = clock.getDeadline();
  clock.pause(end - 5000);
  clock.pause(end);
  expect(clock.shouldDrawBeforeTurn({ now: end + 400000, turn: 10 })).toBe(false);
  expect(clock.getOvertimeTurn()).toBeUndefined();
  clock.resume(end + 95000);
  expect(clock.getDeadline()).toBe(end + 100000);
  expect(clock.shouldDraw({ now: end + 100000, turn: 10, safe: true })).toBe(false);
  expect(clock.getOvertimeTurn()).toBe(10);
  clock.pause(end + 101000);
  expect(clock.shouldDraw({ now: end + 460000, turn: 10, safe: true })).toBe(false);
  clock.resume(end + 201000);
  expect(clock.shouldDraw({ now: end + 559999, turn: 10, safe: true })).toBe(false);
  expect(clock.shouldDraw({ now: end + 560000, turn: 10, safe: true })).toBe(true);
});
