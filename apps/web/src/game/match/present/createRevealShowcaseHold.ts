import type { Dispatch, SetStateAction } from "react";
import type { RevealShowcase } from "./revealShowcases";

export function createRevealShowcaseHold(setRevealShowcase: Dispatch<SetStateAction<RevealShowcase | null>>) {
  let held = false;
  let expiredKey: number | null = null;
  function clear(key: number) {
    if (held) {
      expiredKey = key;
      return;
    }
    setRevealShowcase((current) => (current?.key === key ? null : current));
  }
  function hold(next: boolean) {
    held = next;
    if (held || expiredKey === null) return;
    const key = expiredKey;
    expiredKey = null;
    clear(key);
  }
  return { clear, hold };
}
