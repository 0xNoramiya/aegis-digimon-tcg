import { ConnectionQuality, type ConnectionQualityEntry } from "#shared/protocol/ConnectionQuality";

export function getConnectionQualityForLatency(latencyMs: number): ConnectionQualityEntry {
  return (
    Object.values(ConnectionQuality).find(
      (entry) => entry.maxLatencyMs !== undefined && latencyMs <= entry.maxLatencyMs,
    ) ?? ConnectionQuality.POOR
  );
}
