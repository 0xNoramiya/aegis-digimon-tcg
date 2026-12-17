import { describe, expect, it } from "vitest";
import { ConnectionQuality } from "#shared/protocol/ConnectionQuality";
import { getConnectionQualityEntry } from "#shared/protocol/getConnectionQualityEntry";
import { getConnectionQualityForLatency } from "#shared/protocol/getConnectionQualityForLatency";

describe("connection quality", () => {
  it("maps round-trip latency to signal bars", () => {
    expect(getConnectionQualityForLatency(40)).toBe(ConnectionQuality.EXCELLENT);
    expect(getConnectionQualityForLatency(150)).toBe(ConnectionQuality.EXCELLENT);
    expect(getConnectionQualityForLatency(151)).toBe(ConnectionQuality.GOOD);
    expect(getConnectionQualityForLatency(600)).toBe(ConnectionQuality.FAIR);
    expect(getConnectionQualityForLatency(601)).toBe(ConnectionQuality.POOR);
    expect(getConnectionQualityForLatency(12_000)).toBe(ConnectionQuality.POOR);
  });

  it("accepts only known serialized values", () => {
    expect(getConnectionQualityEntry("fair")).toBe(ConnectionQuality.FAIR);
    expect(getConnectionQualityEntry("constructor")).toBeUndefined();
    expect(getConnectionQualityEntry(3)).toBeUndefined();
  });
});
