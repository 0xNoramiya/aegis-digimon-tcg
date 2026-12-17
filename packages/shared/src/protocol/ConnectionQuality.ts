export const ConnectionQuality = {
  UNKNOWN: { name: "UNKNOWN", value: "unknown", bars: 0, maxLatencyMs: undefined },
  EXCELLENT: { name: "EXCELLENT", value: "excellent", bars: 4, maxLatencyMs: 150 },
  GOOD: { name: "GOOD", value: "good", bars: 3, maxLatencyMs: 300 },
  FAIR: { name: "FAIR", value: "fair", bars: 2, maxLatencyMs: 600 },
  POOR: { name: "POOR", value: "poor", bars: 1, maxLatencyMs: Number.POSITIVE_INFINITY },
} as const;

export type ConnectionQuality = (typeof ConnectionQuality)[keyof typeof ConnectionQuality]["value"];

export type ConnectionQualityEntry = (typeof ConnectionQuality)[keyof typeof ConnectionQuality];
