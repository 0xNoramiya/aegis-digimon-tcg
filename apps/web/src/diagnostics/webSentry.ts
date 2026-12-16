import { buildSentryTags } from "@aegis/shared/diagnostics/buildSentryTags";
import { ClientErrorKind } from "@aegis/shared/clientErrors/ClientErrorKind";
import type { ClientErrorReport } from "@aegis/shared/clientErrors/ClientErrorReport";
import { buildSentryException } from "@aegis/shared/diagnostics/buildSentryException";
import type { ConnectionReport } from "@aegis/shared/protocol/ConnectionReport";
import type { RoomLivenessSummary } from "@/net/watchRoomLiveness";

type ReconnectFailure = Partial<ConnectionReport> & { roomId?: string; matchId?: string; gameOver?: boolean };

type LatencyReport = RoomLivenessSummary & { roomId?: string; matchId?: string };

const ROUTINE_LATENCY_SAMPLE_RATE = 0.1;
const LATENCY_BUCKETS_MS = [250, 500, 1_000, 3_000, 6_000, 12_000];

function latencyBucket(ms: number): string {
  const ceiling = LATENCY_BUCKETS_MS.find((limit) => ms < limit);
  return ceiling === undefined ? `>=${LATENCY_BUCKETS_MS.at(-1)}` : `<${ceiling}`;
}

const TOLERATED_MUTATION = /^Error: Tolerated (removeChild|insertBefore) of a node moved by foreign code$/;

async function createClient() {
  const dsn = import.meta.env.VITE_SENTRY_DSN?.trim();
  if (!dsn) {
    return;
  }
  const { BrowserClient, makeFetchTransport, defaultStackParser } = await import("@sentry/browser");
  const client = new BrowserClient({
    dsn,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
    release: import.meta.env.VITE_AEGIS_REVISION,
    integrations: [],
    stackParser: defaultStackParser,
    transport: makeFetchTransport,
    transportOptions: { fetchOptions: { referrerPolicy: "no-referrer", credentials: "omit" } },
    sendClientReports: false,
  });
  client.init();
  return { client, parseStack: defaultStackParser };
}

const ready = createClient().catch(() => undefined);

export const webSentry = {
  capture({ kind, stack, matchId, roomId, message }: ClientErrorReport) {
    if (kind === ClientErrorKind.ERROR.value && TOLERATED_MUTATION.test(message)) {
      void ready
        .then((sdk) =>
          sdk?.client.captureEvent({
            level: "warning",
            message: "Recovered from an external DOM mutation",
            tags: buildSentryTags({ category: "dom_mutation_recovered", matchId, roomId }),
          }),
        )
        .catch(() => undefined);
      return;
    }
    void ready
      .then((sdk) =>
        sdk?.client.captureEvent(
          buildSentryException({ category: kind, stack, matchId, roomId, parseStack: sdk.parseStack }),
        ),
      )
      .catch(() => undefined);
  },
  reconnectFailed({
    matchId,
    roomId,
    closeCode,
    attempts,
    offlineMs,
    hiddenAtDrop,
    onlineAtDrop,
    gameOver,
  }: ReconnectFailure) {
    void ready
      .then((sdk) => {
        if (!sdk) {
          return;
        }
        const tags = buildSentryTags({ category: "reconnect_failed", matchId, roomId });
        sdk.client.captureEvent({
          level: "warning",
          message: "Could not reconnect to match",
          tags: {
            ...tags,
            ...(closeCode !== undefined && { close_code: String(closeCode) }),
            ...(hiddenAtDrop !== undefined && { hidden_at_drop: String(hiddenAtDrop) }),
            ...(onlineAtDrop !== undefined && { online_at_drop: String(onlineAtDrop) }),
            ...(gameOver !== undefined && { game_over: String(gameOver) }),
            reconnect_source: closeCode === undefined ? "saved_session" : "socket",
          },
          extra: { closeCode, attempts, offlineMs, hiddenAtDrop, onlineAtDrop },
        });
      })
      .catch(() => undefined);
  },
  connectionLatency({ matchId, roomId, ...summary }: LatencyReport) {
    const notable = summary.slowReplyCount > 0 || summary.closedSilentMs !== undefined;
    if (!notable && Math.random() >= ROUTINE_LATENCY_SAMPLE_RATE) {
      return;
    }
    void ready
      .then((sdk) =>
        sdk?.client.captureEvent({
          level: "info",
          message: "Match connection latency",
          tags: {
            ...buildSentryTags({ category: "connection_latency", matchId, roomId }),
            ping_median: latencyBucket(summary.medianMs),
            ping_p95: latencyBucket(summary.p95Ms),
            ping_max: latencyBucket(summary.maxMs),
            slow_replies: String(summary.slowReplyCount > 0),
            closed_silent: String(summary.closedSilentMs !== undefined),
            routine_sample: String(!notable),
          },
          extra: summary,
        }),
      )
      .catch(() => undefined);
  },
};
