import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConnectionIncidentMonitor } from "#api/connections/ConnectionIncidentMonitor";

const start = 100_000;
function createDrops(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    roomId: "room-" + i,
    droppedAt: start,
    offlineMs: null as number | null,
  }));
}
function createMonitor(drops = createDrops(15)) {
  const store = { readIncidentDrops: vi.fn<() => Promise<typeof drops>>(async () => drops) };
  const report = vi.fn<() => void>();
  const onError = vi.fn<(error: unknown) => void>();
  const monitor = new ConnectionIncidentMonitor({ store, report, onError });
  const protect = vi.fn<() => void>();
  const stop = monitor.watch({ roomId: "room-14", droppedAt: start, protect });
  return { monitor, protect, store, report, onError, stop };
}

describe("collective connection loss", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(start);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("detects across processes with one query per tick and one reporting room", async () => {
    const drops = createDrops(15);
    const { monitor, protect, report, store } = createMonitor(drops);
    const otherReport = vi.fn<() => void>();
    const remote = new ConnectionIncidentMonitor({
      store,
      report: otherReport,
      onError: vi.fn<(error: unknown) => void>(),
    });
    const second = vi.fn<() => void>();
    remote.watch({ roomId: "room-0", droppedAt: start, protect: second });
    const cancelled = vi.fn<() => void>();
    monitor.watch({ roomId: "room-1", droppedAt: start, protect: cancelled })();
    await vi.advanceTimersByTimeAsync(4999);
    expect(protect).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1001);
    expect(protect).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
    expect(cancelled).not.toHaveBeenCalled();
    expect(report).toHaveBeenCalledOnce();
    expect(otherReport).not.toHaveBeenCalled();
    expect(store.readIncidentDrops).toHaveBeenCalledTimes(10);
  });

  it("excludes retries from one room and drops resolved before the threshold", async () => {
    const drops = createDrops(14);
    drops.push({ ...drops[0]! }, { roomId: "brief", droppedAt: start, offlineMs: 4900 });
    const { protect, store } = createMonitor(drops);
    await vi.advanceTimersByTimeAsync(25000);
    expect(protect).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    expect(store.readIncidentDrops).toHaveBeenCalledTimes(17);
  });

  it("requires overlapping outages with starts less than ten seconds apart", async () => {
    const drops = createDrops(15);
    drops[14]!.droppedAt += 10000;
    const { protect } = createMonitor(drops);
    await vi.advanceTimersByTimeAsync(16000);
    expect(protect).not.toHaveBeenCalled();
  });

  it("reconstructs a confirmed incident after a second drop without extending unrelated later outages", async () => {
    const drops = createDrops(15).map((d) => ({ ...d, offlineMs: 7000 }));
    vi.setSystemTime(start + 56000);
    const { monitor } = createMonitor(drops);
    const repeat = vi.fn<() => void>();
    monitor.watch({ roomId: "room-1", droppedAt: Date.now(), protect: repeat });
    await vi.advanceTimersByTimeAsync(1000);
    expect(repeat).toHaveBeenCalledOnce();
    const later = vi.fn<() => void>();
    await vi.advanceTimersByTimeAsync(10000);
    monitor.watch({ roomId: "room-1", droppedAt: Date.now(), protect: later });
    await vi.advanceTimersByTimeAsync(18000);
    expect(later).not.toHaveBeenCalled();
  });

  it("keeps the normal deadline when storage fails and retries while the seat is held", async () => {
    const { store, protect, onError } = createMonitor();
    store.readIncidentDrops.mockRejectedValueOnce(new Error("unavailable"));
    await vi.advanceTimersByTimeAsync(1000);
    expect(onError).toHaveBeenCalledOnce();
    expect(protect).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5000);
    expect(protect).toHaveBeenCalledOnce();
  });
});
