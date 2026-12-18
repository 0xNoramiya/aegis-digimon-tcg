const SCHEDULE_MS = [2 * 60 * 1000, 5 * 60 * 1000, 15 * 60 * 1000, 30 * 60 * 1000] as const;

type GetAbandonCooldownMsParams = {
  recentCount: number;
};

export function getAbandonCooldownMs({ recentCount }: GetAbandonCooldownMsParams): number {
  if (recentCount <= 0) {
    return 0;
  }
  const index = Math.min(recentCount - 1, SCHEDULE_MS.length - 1);
  return SCHEDULE_MS[index]!;
}
