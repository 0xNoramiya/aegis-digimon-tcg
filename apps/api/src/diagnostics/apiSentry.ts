import { createApiSentry } from "#api/diagnostics/createApiSentry";

export const apiSentry = createApiSentry(process.env.VITEST ? undefined : process.env.SENTRY_DSN?.trim());
