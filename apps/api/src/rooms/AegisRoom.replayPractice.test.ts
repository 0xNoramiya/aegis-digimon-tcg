import type { Client } from "colyseus";
import { afterEach, expect, it, vi } from "vitest";
import type { ReplayPosition, ReplayPositionSeat } from "@aegis/shared/replays/practice/ReplayPosition";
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

function seatFrom(deck: { mainDeck: string[]; eggDeck: string[] }, name: string): ReplayPositionSeat {
  const [top, under, ...rest] = deck.mainDeck;
  return {
    name,
    hand: rest.slice(0, 4),
    security: rest.slice(4, 8),
    deck: rest.slice(8),
    eggDeck: deck.eggDeck,
    trash: [],
    delayZone: [],
    battleArea: [{ card: top!, under: [under!], linked: [], suspended: true }],
    breeding: null,
  };
}

function practicePosition(): ReplayPosition {
  const fixture = getStoryScenario("fi17")!;
  return {
    turnSeat: 0,
    turnCount: 6,
    firstPlayersFirstTurn: false,
    memory: 2,
    seats: [
      seatFrom(getStorySeatDeck({ fixture, seat: 0 }), "Me"),
      seatFrom(getStorySeatDeck({ fixture, seat: 1 }), "Rival"),
    ],
  };
}

function createRoom(replayPractice: unknown) {
  const room = new AegisRoom();
  rooms.push(room);
  room.broadcast = vi.fn<() => boolean>(() => true) as AegisRoom["broadcast"];
  room.onCreate({ botRoom: true, replayPractice, seed: 1265452487 });
  return room;
}

it("starts a bot match from a replay position with the player's board", () => {
  const position = practicePosition();
  const room = createRoom(position);
  const human = { sessionId: "human", send: vi.fn<() => void>() } as unknown as Client;
  room.clients.push(human);
  room.onJoin(human, { displayName: "Human", deck: { mainDeck: [], eggDeck: [] } });

  expect(room.addBot()).toBe(true);
  const player = room.state.players[0]!;
  const permanent = player.battleArea[0]!;
  expect(permanent.topCard.cardId).toBe(position.seats[0].battleArea[0]!.card);
  expect(permanent.stack.map((card) => card.cardId)).toEqual(position.seats[0].battleArea[0]!.under);
  expect(player.securityCount).toBe(4);
  expect(room.state.players[1]!.displayName).toBe("Rival");
});

it.each([
  ["a malformed position", { turnSeat: 3 }],
  [
    "an unknown card",
    {
      ...practicePosition(),
      seats: [{ ...practicePosition().seats[0], hand: ["NOPE-001"] }, practicePosition().seats[1]],
    },
  ],
])("refuses %s", (_label, position) => {
  expect(() => createRoom(position)).toThrow("Invalid replay practice room");
});
