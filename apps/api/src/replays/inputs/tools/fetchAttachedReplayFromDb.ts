import { gunzipSync } from "node:zlib";
import type { Queryable } from "#api/replays/inputs/tools/fetch";

export interface AttachedReplay {
  json: string;
  frameCount?: number;
}

export async function fetchAttachedReplayFromDb(
  db: Queryable,
  reportId: number,
  notBefore = 0,
): Promise<AttachedReplay | undefined> {
  const { rows } = await db.query(
    "SELECT encode(archive,'base64') AS archive FROM feedback_report_replay_files WHERE report_id = $1 AND created_at >= $2",
    [reportId, notBefore],
  );
  const archive = rows[0]?.archive;
  if (typeof archive !== "string") return undefined;
  const json = gunzipSync(Buffer.from(archive, "base64")).toString("utf8");
  const frames = (JSON.parse(json) as { frames?: unknown }).frames;
  return { json, ...(Array.isArray(frames) ? { frameCount: frames.length } : {}) };
}
