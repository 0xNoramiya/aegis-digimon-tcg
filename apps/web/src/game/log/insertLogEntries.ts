import type { LogEntry } from "@/game/log/LogEntry";

type Params = { entries: readonly LogEntry[]; extra: readonly LogEntry[] };

export function insertLogEntries({ entries, extra }: Params): LogEntry[] {
  if (extra.length === 0) return [...entries];
  const merged: LogEntry[] = [];
  let next = 0;
  for (const entry of entries) {
    while (next < extra.length && entry.seq !== undefined && (extra[next]!.seq ?? Infinity) < entry.seq)
      merged.push(extra[next++]!);
    merged.push(entry);
  }
  merged.push(...extra.slice(next));
  return merged;
}
