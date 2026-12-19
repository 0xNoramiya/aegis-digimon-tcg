import { ConnectionIncidentMonitor } from "#api/connections/ConnectionIncidentMonitor";
import { connectionDropStore } from "#api/connections/runtime";
import { apiSentry } from "#api/diagnostics/apiSentry";
import { logError } from "#api/logger";

export const connectionIncidentMonitor = connectionDropStore
  ? new ConnectionIncidentMonitor({
      store: connectionDropStore,
      report: () => apiSentry.reportIncident(),
      onError: (error) => logError("[connections] incident detection failed", error),
    })
  : undefined;
