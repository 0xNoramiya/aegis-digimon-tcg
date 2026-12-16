import { describe, expect, it, vi } from "vitest";
import type { Client } from "colyseus";
import { EVENT_CHANNEL } from "@aegis/shared";
import type { ServerEvent } from "@aegis/shared/protocol/events";
import { AegisRoom } from "./AegisRoom.js";

const EMPTY_DECK = { mainDeck: [], eggDeck: [] };

function fakeClient(sessionId: string): Client {
  return { sessionId, send: vi.fn<() => void>(), leave: vi.fn<() => void>(), view: undefined } as unknown as Client;
}

function sentCardMoves(client: Client): Record<string, unknown>[] {
  return (client.send as ReturnType<typeof vi.fn>).mock.calls
    .filter(([channel, event]) => channel === EVENT_CHANNEL && (event as { kind?: string }).kind === "cardsMoved")
    .map(([, event]) => event as Record<string, unknown>);
}

describe("AegisRoom owner-only card identities", () => {
  it("names returned hand cards for their owner and hides them from the opponent", () => {
    const room = new AegisRoom();
    room.lock = vi.fn<() => Promise<void>>(async () => {});
    room.unlock = vi.fn<() => Promise<void>>(async () => {});
    room.setMatchmaking = vi.fn<() => Promise<void>>(async () => {});
    room.broadcast = vi.fn<() => boolean>(() => true) as unknown as AegisRoom["broadcast"];
    room.onCreate({ seed: 1 });
    const owner = fakeClient("session-a");
    const opponent = fakeClient("session-b");
    room.clients.push(owner);
    room.onJoin(owner, { displayName: "A", deck: EMPTY_DECK });
    room.clients.push(opponent);
    room.onJoin(opponent, { displayName: "B", deck: EMPTY_DECK });
    try {
      const ownerSeat = (room as unknown as { seatByClient: Map<string, number> }).seatByClient.get("session-a");
      const event: ServerEvent = {
        kind: "cardsMoved",
        instanceIds: ["hand-card"],
        from: "hand",
        to: "deckBottom",
        deckReturnOrder: true,
        seat: ownerSeat as 0 | 1,
        ownerOnlyCardIds: ["ST1-03"],
      };
      (room as unknown as { engine: { hooks: { emit: (event: ServerEvent) => void } } }).engine.hooks.emit(event);
      const [ownerView] = sentCardMoves(owner);
      const [opponentView] = sentCardMoves(opponent);
      expect(ownerView).toMatchObject({ cardIds: ["ST1-03"] });
      expect(ownerView).not.toHaveProperty("ownerOnlyCardIds");
      expect(opponentView).not.toHaveProperty("cardIds");
      expect(opponentView).not.toHaveProperty("ownerOnlyCardIds");
    } finally {
      room.onDispose();
    }
  });
});
