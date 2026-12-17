import type { Server } from "node:http";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { GAME_MESSAGE_LIMITS } from "@aegis/shared/protocol/gameMessageLimits";

type Params = {
  server: Server;
};

const SOCKET_PING_INTERVAL_MS = 4_000;
const SOCKET_PING_MAX_RETRIES = 3;

export function createGameTransport({ server }: Params): WebSocketTransport {
  return new WebSocketTransport({
    server,
    maxPayload: GAME_MESSAGE_LIMITS.maxMessageBytes,
    pingInterval: SOCKET_PING_INTERVAL_MS,
    pingMaxRetries: SOCKET_PING_MAX_RETRIES,
  });
}
