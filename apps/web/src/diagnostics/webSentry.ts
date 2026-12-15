import { buildSentryTags } from "@aegis/shared/diagnostics/buildSentryTags";
import type { ClientErrorReport } from "@aegis/shared/clientErrors/ClientErrorReport";
import { buildSentryException } from "@aegis/shared/diagnostics/buildSentryException";
import type { ConnectionReport } from "@aegis/shared/protocol/ConnectionReport";

type ReconnectFailure = Partial<ConnectionReport> & { roomId?: string; matchId?: string };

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
  capture({ kind, stack, matchId, roomId }: ClientErrorReport) {
    void ready
      .then((sdk) =>
        sdk?.client.captureEvent(
          buildSentryException({ category: kind, stack, matchId, roomId, parseStack: sdk.parseStack }),
        ),
      )
      .catch(() => undefined);
  },
  reconnectFailed({ matchId, roomId, closeCode, attempts, offlineMs, hiddenAtDrop, onlineAtDrop }: ReconnectFailure) {
    void ready
      .then((sdk) => {
        if (!sdk) {
          return;
        }
        const tags = buildSentryTags({ category: "reconnect_failed", matchId, roomId });
        sdk.client.captureEvent({
          level: "warning",
          message: "Could not reconnect to match",
          tags,
          extra: { closeCode, attempts, offlineMs, hiddenAtDrop, onlineAtDrop },
        });
      })
      .catch(() => undefined);
  },
};
