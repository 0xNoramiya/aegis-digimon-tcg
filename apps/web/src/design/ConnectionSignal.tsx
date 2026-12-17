import { memo, useSyncExternalStore } from "react";
import { ConnectionQuality, type ConnectionQualityEntry } from "@aegis/shared/protocol/ConnectionQuality";
import { getConnectionQualityEntry } from "@aegis/shared/protocol/getConnectionQualityEntry";
import { getConnectionQualityForLatency } from "@aegis/shared/protocol/getConnectionQualityForLatency";
import type { LatencyStore } from "@/net/createLatencyStore";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";
import "./connectionSignal.css";

const SIGNAL_LEVELS = [1, 2, 3, 4] as const;

const STATUS_KEYS: Record<Exclude<ConnectionQuality, "unknown">, TranslationKey> = {
  [ConnectionQuality.EXCELLENT.value]: "connectionSignal.excellent",
  [ConnectionQuality.GOOD.value]: "connectionSignal.good",
  [ConnectionQuality.FAIR.value]: "connectionSignal.fair",
  [ConnectionQuality.POOR.value]: "connectionSignal.poor",
};

type KnownQualityEntry = Exclude<ConnectionQualityEntry, typeof ConnectionQuality.UNKNOWN>;

function isKnown(entry: ConnectionQualityEntry | undefined): entry is KnownQualityEntry {
  return entry !== undefined && entry.value !== ConnectionQuality.UNKNOWN.value;
}

const subscribeToNothing = () => () => {};
const readNothing = () => undefined;

type Props = {
  quality: string;
  connected: boolean;
  latency?: LatencyStore;
};

export const ConnectionSignal = memo(function ConnectionSignal({ quality, connected, latency }: Props) {
  const { t } = useTranslation();
  const latencyMs = useSyncExternalStore(latency?.subscribe ?? subscribeToNothing, latency?.get ?? readNothing);
  const entry =
    latencyMs !== undefined ? getConnectionQualityForLatency(latencyMs) : getConnectionQualityEntry(quality);
  const neverMeasured = latency !== undefined && latencyMs === undefined;
  const shown = connected && isKnown(entry) ? entry : undefined;
  if ((connected && !shown) || (!connected && neverMeasured)) return null;
  const status = shown ? t(STATUS_KEYS[shown.value]) : t("connectionSignal.disconnected");
  const label =
    shown && latencyMs !== undefined ? t("connectionSignal.withLatency", { status, ms: latencyMs }) : status;
  const hint = shown?.value === ConnectionQuality.POOR.value && latency ? t("connectionSignal.poorHint") : undefined;
  return (
    <span
      className="connection-signal"
      role="img"
      aria-label={hint ? `${label}. ${hint}` : label}
      title={hint ? `${label}\n${hint}` : label}
      data-quality={shown?.value ?? "disconnected"}
      data-testid="connection-signal"
    >
      {SIGNAL_LEVELS.map((level) => (
        <i key={level} data-lit={shown && level <= shown.bars ? "" : undefined} />
      ))}
    </span>
  );
});
