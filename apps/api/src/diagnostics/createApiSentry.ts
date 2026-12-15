import { buildSentryException } from "@aegis/shared/diagnostics/buildSentryException";

const WINDOW_MS = 60_000;
const MAX_ERRORS_PER_WINDOW = 30;

type CaptureFailureParams = {
  args: unknown[];
  matchId?: string;
  roomId?: string;
};

export function createApiSentry(dsn?: string) {
  async function createClient() {
    if (!dsn) {
      return;
    }
    const { NodeClient, defaultStackParser, makeNodeTransport } = await import("@sentry/node");
    const client = new NodeClient({
      dsn,
      release: process.env.AEGIS_REVISION,
      environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || "development",
      stackParser: defaultStackParser,
      transport: makeNodeTransport,
      integrations: [],
      includeServerName: false,
      sendClientReports: false,
    });
    client.init();
    return { client, parseStack: defaultStackParser };
  }

  const ready = createClient().catch(() => undefined);

  const recentErrors = new Map<string, number>();

  async function captureFailure({ args, matchId, roomId }: CaptureFailureParams) {
    const sdk = await ready;
    if (!sdk) {
      return;
    }
    const error = args.find((value) => value instanceof Error);
    const prefix = typeof args[0] === "string" ? args[0].match(/^\[([a-zA-Z0-9_/-]{1,40})\]/)?.[1] : undefined;
    const event = buildSentryException({
      stack: error?.stack,
      parseStack: sdk.parseStack,
      category: prefix ?? "API error",
      matchId,
      roomId,
    });
    const now = Date.now();
    for (const [key, at] of recentErrors) {
      if (now - at >= WINDOW_MS) {
        recentErrors.delete(key);
      }
    }
    const signature = JSON.stringify(event.exception);
    if (recentErrors.size >= MAX_ERRORS_PER_WINDOW || recentErrors.has(signature)) {
      return;
    }
    recentErrors.set(signature, now);
    sdk.client.captureEvent(event);
  }

  return {
    reportIncident() {
      void ready
        .then((sdk) =>
          sdk?.client.captureEvent({
            message: "Collective disconnection protection activated",
            level: "warning",
            tags: { category: "connection_drop_burst" },
          }),
        )
        .catch(() => undefined);
    },
    capture(params: CaptureFailureParams) {
      if (dsn) {
        void captureFailure(params).catch(() => undefined);
      }
    },
    async flush() {
      const sdk = await ready;
      await sdk?.client.flush(2000);
    },
  };
}
