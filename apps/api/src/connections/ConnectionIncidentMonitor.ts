import type { ConnectionDropStore } from "#api/connections/ConnectionDropStore";

const WINDOW_MS = 10_000;
const MIN_OFFLINE_MS = 5_000;
const FOLLOW_UP_MS = 60_000;
const DETECTION_MS = WINDOW_MS + MIN_OFFLINE_MS;
const MIN_ROOMS = 15;
type Drop = { roomId: string; droppedAt: number; offlineMs: number | null };
type Listener = { roomId: string; droppedAt: number; protect: () => void };
type Options = {
  store: Pick<ConnectionDropStore, "readIncidentDrops">;
  report: () => void;
  onError: (error: unknown) => void;
};

function findIncident(drops: Drop[], now: number) {
  const rooms = new Map<string, number>();
  for (const drop of drops) {
    const confirmedAt = drop.droppedAt + MIN_OFFLINE_MS;
    if (confirmedAt > now) {
      break;
    }
    for (const [room, until] of rooms) {
      if (until <= confirmedAt) {
        rooms.delete(room);
      }
    }
    const until = drop.droppedAt + Math.min(DETECTION_MS, drop.offlineMs ?? Infinity);
    if (until > confirmedAt) {
      rooms.set(drop.roomId, Math.max(until, rooms.get(drop.roomId) ?? 0));
    }
    if (rooms.size >= MIN_ROOMS && confirmedAt + FOLLOW_UP_MS >= now) {
      return { confirmedAt, roomId: drop.roomId };
    }
  }
}

export class ConnectionIncidentMonitor {
  private readonly waiting = new Set<Listener>();
  private timer?: ReturnType<typeof setTimeout>;
  private reading = false;
  private lastReport = -Infinity;
  constructor(private readonly options: Options) {}

  watch(listener: Listener) {
    this.waiting.add(listener);
    this.schedule();
    return () => {
      this.waiting.delete(listener);
      if (!this.waiting.size) {
        clearTimeout(this.timer);
        this.timer = undefined;
      }
    };
  }

  private schedule() {
    if (this.reading || this.timer || !this.waiting.size) {
      return;
    }
    this.timer = setTimeout(() => {
      this.timer = undefined;
      void this.check();
    }, 1000);
    this.timer.unref();
  }

  private async check() {
    this.reading = true;
    try {
      const drops = await this.options.store.readIncidentDrops(Date.now() - DETECTION_MS - FOLLOW_UP_MS);
      const now = Date.now();
      const incident = findIncident(drops, now);
      for (const listener of this.waiting) {
        if (
          incident &&
          listener.droppedAt >= incident.confirmedAt - DETECTION_MS &&
          listener.droppedAt <= incident.confirmedAt + FOLLOW_UP_MS
        ) {
          this.waiting.delete(listener);
          listener.protect();
          if (listener.roomId === incident.roomId && now - this.lastReport > FOLLOW_UP_MS) {
            this.lastReport = now;
            this.options.report();
          }
        } else if (now - listener.droppedAt > DETECTION_MS + 1000) {
          this.waiting.delete(listener);
        }
      }
    } catch (error) {
      this.options.onError(error);
    } finally {
      this.reading = false;
      this.schedule();
    }
  }
}
