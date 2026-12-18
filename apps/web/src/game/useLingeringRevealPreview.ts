import { useEffect, useState } from "react";

export type RevealPreview = { cardId: string; artId?: string; x: number; y: number };

const MOVE_AWAY_PX = 24;

export function useLingeringRevealPreview(showcaseOpen: boolean) {
  const [preview, setPreview] = useState<RevealPreview | null>(null);
  const lingeringPreview = showcaseOpen ? null : preview;

  useEffect(() => {
    if (lingeringPreview === null) return;
    const close = () => setPreview(null);
    const closeWhenMovedAway = (event: PointerEvent) => {
      const distance = Math.hypot(event.clientX - lingeringPreview.x, event.clientY - lingeringPreview.y);
      if (distance > MOVE_AWAY_PX) close();
    };
    window.addEventListener("pointermove", closeWhenMovedAway);
    window.addEventListener("pointerdown", close, true);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("pointermove", closeWhenMovedAway);
      window.removeEventListener("pointerdown", close, true);
      window.removeEventListener("scroll", close, true);
    };
  }, [lingeringPreview]);

  return { lingeringPreview, setPreview };
}
