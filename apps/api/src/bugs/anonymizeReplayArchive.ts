import { gunzipSync, gzipSync } from "node:zlib";
import { MAX_REPLAY_BYTES } from "@aegis/shared/replays";

const seatName = (seat: number) => `Seat ${seat + 1}`;

function replaceIdentities(value: unknown, names: readonly string[]): void {
  if (Array.isArray(value)) {
    value.forEach((entry) => replaceIdentities(entry, names));
    return;
  }
  if (!value || typeof value !== "object") return;
  const record = value as Record<string, unknown>;
  if (typeof record.displayName === "string") {
    const seat = names.indexOf(record.displayName);
    record.displayName = seat >= 0 ? seatName(seat) : "";
    if ("avatarId" in record) record.avatarId = "";
    if ("sessionId" in record) record.sessionId = "";
  }
  if (typeof record.deckName === "string" && names.some((name) => (record.deckName as string).includes(name))) {
    record.deckName = "";
  }
  Object.values(record).forEach((entry) => replaceIdentities(entry, names));
}

export function anonymizeReplayArchive(archive: Buffer): Buffer {
  const replay = JSON.parse(gunzipSync(archive, { maxOutputLength: MAX_REPLAY_BYTES }).toString()) as {
    players?: unknown;
  };
  const names = Array.isArray(replay.players)
    ? replay.players.filter((name): name is string => typeof name === "string" && name.length > 0)
    : [];
  replay.players = [seatName(0), seatName(1)];
  replaceIdentities(replay, names);
  const text = JSON.stringify(replay);
  if (names.some((name) => text.includes(JSON.stringify(name)))) {
    throw new Error("Replay archive still names a player");
  }
  return gzipSync(text);
}
