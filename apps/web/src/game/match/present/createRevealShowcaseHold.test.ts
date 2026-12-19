import { describe, expect, it } from "vitest";
import { createRevealShowcaseHold } from "./createRevealShowcaseHold";
import type { RevealShowcase } from "./revealShowcases";

function showcaseWithKey(key: number) {
  return { key, seat: 1, eventIndices: [], cards: [] } as unknown as RevealShowcase;
}

function harness(initial: RevealShowcase | null) {
  let current = initial;
  const hold = createRevealShowcaseHold((next) => {
    current = typeof next === "function" ? next(current) : next;
  });
  return { ...hold, show: (next: RevealShowcase) => (current = next), current: () => current };
}

describe("createRevealShowcaseHold", () => {
  it("clears a row nobody is holding at once", () => {
    const row = harness(showcaseWithKey(1));
    row.clear(1);
    expect(row.current()).toBeNull();
  });

  it("keeps an expired row up while the viewer holds it and clears it when they let go", () => {
    const row = harness(showcaseWithKey(1));
    row.hold(true);
    row.clear(1);
    expect(row.current()?.key).toBe(1);
    row.hold(false);
    expect(row.current()).toBeNull();
  });

  it("lets a newer reveal replace a held row and survive the old row's release", () => {
    const row = harness(showcaseWithKey(1));
    row.hold(true);
    row.clear(1);
    row.show(showcaseWithKey(2));
    row.hold(false);
    expect(row.current()?.key).toBe(2);
  });
});
