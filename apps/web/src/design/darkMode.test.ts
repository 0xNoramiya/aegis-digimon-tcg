// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

let systemDark = false;
const changeListeners = new Set<() => void>();

async function loadDarkMode() {
  vi.resetModules();
  return import("@/design/darkMode");
}

beforeEach(() => {
  localStorage.clear();
  systemDark = false;
  changeListeners.clear();
  vi.stubGlobal(
    "matchMedia",
    vi.fn<(query: string) => MediaQueryList>(
      () =>
        ({
          get matches() {
            return systemDark;
          },
          addEventListener: (_type: string, listener: () => void) => changeListeners.add(listener),
        }) as unknown as MediaQueryList,
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function changeSystemTheme(dark: boolean) {
  systemDark = dark;
  for (const listener of changeListeners) listener();
}

it("follows the system theme live once chosen and keeps it after a reload", async () => {
  const theme = await loadDarkMode();
  theme.systemTheme.setFollowing(true);
  expect(theme.getDarkMode()).toBe(false);
  changeSystemTheme(true);
  expect(theme.getDarkMode()).toBe(true);
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  const reloaded = await loadDarkMode();
  expect(reloaded.systemTheme.isFollowing()).toBe(true);
  expect(reloaded.getDarkMode()).toBe(true);
});

it("stops following the system theme when the player picks a theme by hand", async () => {
  const theme = await loadDarkMode();
  theme.systemTheme.setFollowing(true);
  changeSystemTheme(true);
  theme.setDarkMode(false);
  expect(theme.systemTheme.isFollowing()).toBe(false);
  expect(theme.getDarkMode()).toBe(false);
  changeSystemTheme(true);
  expect(theme.getDarkMode()).toBe(false);
});

it("restores the account's manual theme without leaving the system theme", async () => {
  const theme = await loadDarkMode();
  theme.systemTheme.setFollowing(true);
  theme.systemTheme.restoreManualDark(true);
  expect(theme.systemTheme.isFollowing()).toBe(true);
  expect(theme.systemTheme.getManualDark()).toBe(true);
  expect(theme.getDarkMode()).toBe(false);
});
