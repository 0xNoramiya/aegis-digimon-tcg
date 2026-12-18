import { useEffect, useState } from "react";
import { useTranslation } from "@/i18n/useTranslation";

type MatchmakingCooldownBannerParams = {
  cooldownUntil: number | null | undefined;
};

function formatCooldownRemaining(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function MatchmakingCooldownBanner({ cooldownUntil }: MatchmakingCooldownBannerParams) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!cooldownUntil || cooldownUntil <= Date.now()) {
      return;
    }
    setNow(Date.now());
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= cooldownUntil) {
        window.clearInterval(timer);
      }
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [cooldownUntil]);

  if (!cooldownUntil || cooldownUntil <= now) {
    return null;
  }

  return (
    <div
      role="alert"
      data-testid="matchmaking-cooldown-banner"
      style={{
        padding: "10px 14px",
        borderRadius: 10,
        border: "1px solid var(--ds-danger, #dc2626)",
        background: "color-mix(in srgb, var(--ds-danger, #dc2626) 12%, transparent)",
        display: "grid",
        gap: 4,
      }}
    >
      <strong style={{ fontSize: 13 }}>
        {t("lobby.cooldown.title", { time: formatCooldownRemaining(cooldownUntil - now) })}
      </strong>
      <span style={{ fontSize: 12, opacity: 0.9 }}>{t("lobby.cooldown.body")}</span>
    </div>
  );
}
