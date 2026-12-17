import { ConnectionQuality, type ConnectionQualityEntry } from "#shared/protocol/ConnectionQuality";

export function getConnectionQualityEntry(value: unknown): ConnectionQualityEntry | undefined {
  if (typeof value !== "string") return undefined;
  return Object.values(ConnectionQuality).find((entry) => entry.value === value);
}
