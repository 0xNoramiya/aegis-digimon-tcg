import type { Client } from "colyseus";
import { afterEach, expect, it, vi } from "vitest";
import { AegisRoom } from "#api/rooms/AegisRoom";
import { getStoryScenario } from "#api/story/getStoryScenario";
import { getStorySeatDeck } from "#api/story/getStorySeatDeck";

const rooms: AegisRoom[] = [];

afterEach(() => {
  for (const room of rooms.splice(0)) {
    room.onDispose();
    room.clock.stop();
  }
});

it("seats the opponent in the Arisa rematch with a complete story deck", () => {
  const room = new AegisRoom();
  rooms.push(room);
  room.broadcast = vi.fn<() => boolean>(() => true) as AegisRoom["broadcast"];
  room.onCreate({ botRoom: true, betaBattleRoom: true, storyBattleId: "arisa-rematch", seed: 1265452487 });
  const human = { sessionId: "human", send: vi.fn<() => void>() } as unknown as Client;
  room.clients.push(human);
  room.onJoin(human, { displayName: "Human", deck: { mainDeck: [], eggDeck: [] } });

  expect(room.addBot()).toBe(true);
  expect(room.state.players[1]?.sessionId).toBe("bot");
});

it("lets the player bring their own deck to a catalog story battle", () => {
  const room = new AegisRoom();
  rooms.push(room);
  room.broadcast = vi.fn<() => boolean>(() => true) as AegisRoom["broadcast"];
  room.onCreate({ botRoom: true, storyBattleId: "fi17", seed: 1265452487 });
  const human = { sessionId: "human", send: vi.fn<() => void>() } as unknown as Client;
  room.clients.push(human);
  const deck = getStorySeatDeck({ fixture: getStoryScenario("fi17")!, seat: 1 });
  room.onJoin(human, { displayName: "Human", deckName: "My deck", storyOwnDeck: true, deck });

  expect(room.addBot()).toBe(true);
  const hand = [...(room.state.players[0]?.hand ?? [])].map((card) => card.cardId);
  expect(hand.length).toBeGreaterThan(0);
  expect(hand.every((card) => deck.mainDeck.includes(card))).toBe(true);
});
