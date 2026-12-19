import type { Migration } from "#api/db/migrator";

export const incidentEligibleDrops: Migration = {
  id: "068-incident-eligible-drops",
  up: "ALTER TABLE connection_drops ADD COLUMN IF NOT EXISTS incident_eligible boolean NOT NULL DEFAULT false",
};
