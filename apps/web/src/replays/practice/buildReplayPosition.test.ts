import { describe, expect, it } from "vitest";
import type { MatchReplay } from "@aegis/shared";
import { buildReplayPosition } from "@/replays/practice/buildReplayPosition";
import type { ReplayPositionSeat } from "@aegis/shared/replays/practice/ReplayPosition";

const mainDeck = Array.from({ length: 12 }, (_, index) => `BT1-${String(index + 10).padStart(3, "0")}`);
const eggDeck = ["BT1-001", "BT1-002"];
const card = (cardId: string) => ({ cardId });

function replayWith({ opponentHandVisible }: { opponentHandVisible: boolean }): MatchReplay {
  const me = {
    hand: [card("BT1-010"), card("BT1-011")],
    handCount: 2,
    securityCount: 3,
    trash: [card("BT1-012")],
    delayZone: [],
    battleArea: [{ topCard: card("BT1-014"), stack: [card("BT1-013")], linked: [], isSuspended: true }],
    breeding: { topCard: card("BT1-001"), stack: [], linked: [], isSuspended: false },
  };
  const rival = {
    hand: opponentHandVisible ? [card("BT1-010")] : [],
    handCount: 1,
    securityCount: 4,
    trash: [],
    delayZone: [],
    battleArea: [],
  };
  return {
    players: ["Me", "Rival"],
    decks: [
      { deckName: "A", mainDeck, eggDeck },
      { deckName: "B", mainDeck, eggDeck },
    ],
    frames: [
      {
        atMs: 0,
        events: [],
        state: {
          players: [me, rival],
          turnSeat: 1,
          turnCount: 7,
          isFirstPlayersFirstTurn: false,
          memory: 3,
          gameOver: false,
        },
      },
    ],
  } as unknown as MatchReplay;
}

function allCards(seat: ReplayPositionSeat): string[] {
  return [
    ...seat.hand,
    ...seat.deck,
    ...seat.eggDeck,
    ...seat.security,
    ...seat.trash,
    ...seat.delayZone,
    ...[...seat.battleArea, ...(seat.breeding ? [seat.breeding] : [])].flatMap((permanent) => [
      permanent.card,
      ...permanent.under,
      ...permanent.linked,
    ]),
  ].sort();
}

describe("buildReplayPosition", () => {
  it("keeps the visible board and rebuilds hidden zones from the decklist", () => {
    const position = buildReplayPosition({ replay: replayWith({ opponentHandVisible: false }), index: 0, seat: 0 })!;
    const [me, rival] = position.seats;

    expect(me.hand).toEqual(["BT1-010", "BT1-011"]);
    expect(me.battleArea).toEqual([{ card: "BT1-014", under: ["BT1-013"], linked: [], suspended: true }]);
    expect(me.breeding).toMatchObject({ card: "BT1-001" });
    expect(me.security).toHaveLength(3);
    expect(me.eggDeck).toEqual(["BT1-002"]);
    expect(allCards(me)).toEqual([...mainDeck, ...eggDeck].sort());
    expect(rival.hand).toHaveLength(1);
    expect(rival.security).toHaveLength(4);
    expect(allCards(rival)).toEqual([...mainDeck, ...eggDeck].sort());
    expect(position).toMatchObject({ turnSeat: 1, turnCount: 6, memory: 3 });
  });

  it("puts the chosen seat first and maps the turn player", () => {
    const position = buildReplayPosition({ replay: replayWith({ opponentHandVisible: true }), index: 0, seat: 1 })!;
    expect(position.seats[0].name).toBe("Rival");
    expect(position.seats[0].hand).toEqual(["BT1-010"]);
    expect(position.turnSeat).toBe(0);
  });

  it("refuses a replay without both decklists", () => {
    const replay = replayWith({ opponentHandVisible: false });
    expect(
      buildReplayPosition({ replay: { ...replay, decks: [replay.decks![0], null] }, index: 0, seat: 0 }),
    ).toBeUndefined();
  });
});
