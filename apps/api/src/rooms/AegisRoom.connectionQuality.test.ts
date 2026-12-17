import { describe, expect, it, vi } from "vitest";
import type { Client } from "colyseus";
import { CONNECTION_QUALITY_CHANNEL } from "@aegis/shared/protocol/connectionQualityChannel";
import { ConnectionQuality } from "@aegis/shared/protocol/ConnectionQuality";
import { AegisRoom } from "#api/rooms/AegisRoom";

const EMPTY_DECK = { mainDeck: [], eggDeck: [] };

function createClient(sessionId: string): Client {
  return { sessionId, send: vi.fn<Client["send"]>(), view: undefined } as unknown as Client;
}

function createSeatedRoom(): { room: AegisRoom; first: Client; second: Client } {
  const room = new AegisRoom();
  room.lock = vi.fn<AegisRoom["lock"]>(async () => {});
  room.unlock = vi.fn<AegisRoom["unlock"]>(async () => {});
  room.broadcast = vi.fn<AegisRoom["broadcast"]>(() => true);
  room.onCreate({ seed: 1 });
  room.broadcastPatch = vi.fn<AegisRoom["broadcastPatch"]>(() => false);
  const first = createClient("session-a");
  const second = createClient("session-b");
  room.clients.push(first);
  room.onJoin(first, { displayName: "Agumon", deck: EMPTY_DECK });
  room.clients.push(second);
  room.onJoin(second, { displayName: "Gabumon", deck: EMPTY_DECK });
  return { room, first, second };
}

function sendMessage(room: AegisRoom, client: Client, payload: unknown): void {
  const handlers = (
    room as unknown as { onMessageEvents: { events: Record<string, ((...args: unknown[]) => void)[]> } }
  ).onMessageEvents.events;
  for (const handler of handlers["*"] ?? []) handler(client, CONNECTION_QUALITY_CHANNEL, payload);
}

function qualityOf(room: AegisRoom, sessionId: string): string | undefined {
  return [...room.state.players.values()].find((player) => player.sessionId === sessionId)?.connectionQuality;
}

describe("connection quality shared with both players", () => {
  it("publishes each seat's reported signal on its own player state", () => {
    const { room, first, second } = createSeatedRoom();
    expect(qualityOf(room, first.sessionId)).toBe(ConnectionQuality.UNKNOWN.value);

    sendMessage(room, first, { quality: ConnectionQuality.POOR.value });
    sendMessage(room, second, { quality: ConnectionQuality.EXCELLENT.value });

    expect(qualityOf(room, first.sessionId)).toBe(ConnectionQuality.POOR.value);
    expect(qualityOf(room, second.sessionId)).toBe(ConnectionQuality.EXCELLENT.value);
  });

  it("ignores unknown values and visitors without a seat", () => {
    const { room, first } = createSeatedRoom();
    sendMessage(room, first, { quality: ConnectionQuality.GOOD.value });

    sendMessage(room, first, { quality: "constructor" });
    sendMessage(room, first, { quality: ConnectionQuality.UNKNOWN.value });
    sendMessage(room, first, null);
    sendMessage(room, createClient("spectator"), { quality: ConnectionQuality.POOR.value });

    expect(qualityOf(room, first.sessionId)).toBe(ConnectionQuality.GOOD.value);
  });
});
