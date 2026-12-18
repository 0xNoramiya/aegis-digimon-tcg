/* The light/dark theme as a shared store, so controls outside the app shell (the
   match's arena look dialog) switch the same theme the Settings screen does. */

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "aegis:darkMode";
const FOLLOW_SYSTEM_STORAGE_KEY = "aegis:followSystemTheme";
const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";

const listeners = new Set<() => void>();

function readStored(key: string): boolean {
  try {
    return localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

function store(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // The theme is cosmetic; a blocked storage still applies for this session.
  }
}

function systemQuery(): MediaQueryList | undefined {
  return typeof window === "undefined" || typeof window.matchMedia !== "function"
    ? undefined
    : window.matchMedia(SYSTEM_DARK_QUERY);
}

let manualDark = readStored(STORAGE_KEY);
let followSystem = readStored(FOLLOW_SYSTEM_STORAGE_KEY);

function notify(): void {
  applyDarkMode();
  for (const listener of listeners) listener();
}

systemQuery()?.addEventListener("change", () => {
  if (followSystem) notify();
});

export function getDarkMode(): boolean {
  return followSystem ? (systemQuery()?.matches ?? manualDark) : manualDark;
}

export function applyDarkMode(): void {
  document.documentElement.classList.toggle("dark", getDarkMode());
}

export function setDarkMode(dark: boolean): void {
  if (dark === manualDark && !followSystem) return;
  manualDark = dark;
  followSystem = false;
  store(STORAGE_KEY, dark);
  store(FOLLOW_SYSTEM_STORAGE_KEY, false);
  notify();
}

export function subscribeDarkMode(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDarkMode(): boolean {
  return useSyncExternalStore(subscribeDarkMode, getDarkMode, () => false);
}

export const systemTheme = {
  isFollowing: () => followSystem,
  setFollowing(next: boolean): void {
    if (next === followSystem) return;
    followSystem = next;
    store(FOLLOW_SYSTEM_STORAGE_KEY, next);
    notify();
  },
  useFollowing: () =>
    useSyncExternalStore(
      subscribeDarkMode,
      () => followSystem,
      () => false,
    ),
  getManualDark: () => manualDark,
  useManualDark: () =>
    useSyncExternalStore(
      subscribeDarkMode,
      () => manualDark,
      () => false,
    ),
  restoreManualDark(dark: boolean): void {
    if (dark === manualDark) return;
    manualDark = dark;
    store(STORAGE_KEY, dark);
    notify();
  },
};
