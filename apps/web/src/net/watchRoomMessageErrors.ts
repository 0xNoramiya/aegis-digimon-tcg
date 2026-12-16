import { CloseCode, Protocol } from "@colyseus/sdk";
import type { AegisRoom } from "@/net/client";

type WatchRoomMessageErrorsParams = {
  room: AegisRoom;
  report: (error: Error, messageKind: RoomMessageKind) => void;
};

export type RoomMessageKind = "patch" | "full_state" | "message";

function messageKind(event: MessageEvent): RoomMessageKind {
  const data: unknown = event.data;
  const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : data;
  if (!(bytes instanceof Uint8Array)) return "message";
  if (bytes[0] === Protocol.ROOM_STATE_PATCH) return "patch";
  if (bytes[0] === Protocol.ROOM_STATE) return "full_state";
  return "message";
}

export function watchRoomMessageErrors({ room, report }: WatchRoomMessageErrorsParams): () => void {
  const events = room.connection.events;
  const receive = events.onmessage;
  let failed = false;

  function receiveMessage(event: MessageEvent): void {
    if (failed) {
      return;
    }
    try {
      receive?.call(events, event);
    } catch (error) {
      const kind = messageKind(event);
      if (!(error instanceof Error) || (error.message !== "Unexpected end of MessagePack data" && kind !== "patch")) {
        throw error;
      }
      failed = true;
      try {
        report(error, kind);
      } finally {
        room.connection.close(CloseCode.MAY_TRY_RECONNECT);
      }
    }
  }

  events.onmessage = receiveMessage;
  return () => {
    if (events.onmessage === receiveMessage) {
      events.onmessage = receive;
    }
  };
}
