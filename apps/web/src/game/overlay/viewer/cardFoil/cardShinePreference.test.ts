import { afterEach, describe, expect, it, vi } from "vitest";

async function loadPreference() {
  vi.resetModules();
  return (await import("@/game/overlay/viewer/cardFoil/cardShinePreference")).cardShinePreference;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cardShinePreference", () => {
  it("shines by default and remembers when the player turns it off", async () => {
    const stored = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    });
    const preference = await loadPreference();
    expect(preference.isEnabled()).toBe(true);
    preference.setEnabled(false);
    expect((await loadPreference()).isEnabled()).toBe(false);
  });
});
