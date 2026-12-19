import { useEffect, useRef, useState } from "react";

const BOT_MATCH_START_DEADLINE_MS = 30_000;

type BotMatchStartDeadlineParams = {
  connecting: boolean;
  seated: boolean;
  onExpired: () => void;
};

export function useBotMatchStartDeadline({ connecting, seated, onExpired }: BotMatchStartDeadlineParams): void {
  const onExpiredRef = useRef(onExpired);
  onExpiredRef.current = onExpired;
  const [started, setStarted] = useState(seated);
  if (seated && !started) setStarted(true);
  const waiting = connecting && !seated && !started;

  useEffect(() => {
    if (!waiting) return;
    const deadline = setTimeout(() => onExpiredRef.current(), BOT_MATCH_START_DEADLINE_MS);
    return () => clearTimeout(deadline);
  }, [waiting]);
}
