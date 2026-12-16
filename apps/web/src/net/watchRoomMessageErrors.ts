import { CloseCode, Protocol } from "@colyseus/sdk";
import type { AegisRoom } from "@/net/client";

type WatchRoomMessageErrorsParams = {
  room: AegisRoom;
  report: (error: Error) => void;
};

type StatePatchParams = { event: MessageEvent; error: Error };

function isInvalidStatePatch({ event, error }: StatePatchParams): boolean {
  const data: unknown = event.data;
  const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : data;
  return (
    bytes instanceof Uint8Array &&
    bytes[0] === Protocol.ROOM_STATE_PATCH &&
    /^a '[^']+' was expected, but '[^']+' was provided in [^#]+#.+$/.test(error.message)
  );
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
      if (
        !(error instanceof Error) ||
        (error.message !== "Unexpected end of MessagePack data" && !isInvalidStatePatch({ event, error }))
      ) {
        throw error;
      }
      failed = true;
      try {
        report(error);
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
