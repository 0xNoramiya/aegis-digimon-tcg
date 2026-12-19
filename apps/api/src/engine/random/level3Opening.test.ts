import { getCardDefinition } from "@aegis/shared/cards/registry";
import { OPENING_HAND_SIZE } from "@aegis/shared/rules/OPENING_HAND_SIZE";
import { SECURITY_STACK_SIZE } from "@aegis/shared/rules/SECURITY_STACK_SIZE";
import { GameState } from "@aegis/shared/schema/GameState";
import type { CardInstance } from "@aegis/shared/schema/CardInstance";
import { describe, expect, it } from "vitest";
import { finalizeSecurity, mulliganRedraw, runSetup, shuffleInPlace, type Decklist } from "#api/engine/setup";
import { BLUE_DECK, MAIN_DECK_SIZE, RED_DECK } from "#api/engine/testDecks";
import { getRoomRandomness } from "#api/rooms/getRoomRandomness";

const level3Cards = RED_DECK.mainDeck.filter((id) => getCardDefinition(id)?.level === 3);
const otherCards = [...RED_DECK.mainDeck, ...BLUE_DECK.mainDeck].filter((id) => getCardDefinition(id)?.level !== 3);
const deck = {
  mainDeck: [...level3Cards.slice(0, 12), ...otherCards].slice(0, MAIN_DECK_SIZE),
  eggDeck: RED_DECK.eggDeck,
};

type Params = {
  seed: number;
  smoothLevel3Opening?: boolean;
  decks?: Decklist[];
};

function dealHands({ seed, smoothLevel3Opening, decks = [deck, deck] }: Params) {
  const state = new GameState();
  const shuffles: string[] = [];
  const setup = runSetup(state, {
    ...getRoomRandomness({ seed }),
    seats: decks.map((list, seat) => ({ deck: list, sessionId: String(seat), displayName: String(seat) })),
    firstSeat: 0,
    smoothLevel3Opening,
    onShuffled: (seat, pile) => shuffles.push(`${seat}:${pile}`),
  });
  return { state, setup, shuffles };
}

function countLevel3(cards: readonly CardInstance[]) {
  return cards.filter((card) => getCardDefinition(card.cardId)?.level === 3).length;
}

describe("level 3 opening hands", () => {
  it("prefers a full opening with a level 3 on either seat without extra visible shuffles", () => {
    const standard = dealHands({ seed: 29 });
    const smoothed = dealHands({ seed: 29, smoothLevel3Opening: true });
    expect(standard.state.players.map((player) => countLevel3(player.hand))).toEqual([0, 0]);
    expect(smoothed.state.players.map((player) => countLevel3(player.hand))).toEqual([1, 2]);
    expect(smoothed.shuffles).toEqual(["0:deck", "0:eggDeck", "1:deck", "1:eggDeck"]);
    finalizeSecurity(smoothed.state);
    for (const player of smoothed.state.players) {
      const original = standard.state.players[player.seat]!;
      const alternative = shuffleInPlace([...original.hand, ...original.deck], standard.setup.rngForSeat(player.seat));
      expect(player.eggDeck.map((card) => card.instanceId)).toEqual(original.eggDeck.map((card) => card.instanceId));
      expect(player.hand).toHaveLength(OPENING_HAND_SIZE);
      expect(player.security).toHaveLength(SECURITY_STACK_SIZE);
      expect(player.hasMulliganed).toBe(false);
      const cards = [...player.hand, ...player.security.slice().reverse(), ...player.deck];
      expect(cards.map((card) => card.instanceId)).toEqual(alternative.map((card) => card.instanceId));
      expect(cards.map((card) => card.cardId)).toEqual(alternative.map((card) => card.cardId));
    }
  });

  it("uses the proportion of level 3 cards in each player's own deck", () => {
    const { state } = dealHands({ seed: 0, decks: [deck, BLUE_DECK], smoothLevel3Opening: true });
    expect(state.players.map((player) => countLevel3(player.hand))).toEqual([1, 2]);
  });

  it("keeps the ordinary shuffle and random stream when the deck has no level 3", () => {
    const decks = [{ mainDeck: otherCards.slice(0, MAIN_DECK_SIZE), eggDeck: RED_DECK.eggDeck }, deck];
    const standard = dealHands({ seed: 29, decks });
    const smoothed = dealHands({ seed: 29, decks, smoothLevel3Opening: true });
    expect(smoothed.state.players[0]!.toJSON()).toEqual(standard.state.players[0]!.toJSON());
    expect(smoothed.setup.rngForSeat(0).generator.snapshot()).toEqual(
      standard.setup.rngForSeat(0).generator.snapshot(),
    );
    expect(countLevel3(smoothed.state.players[1]!.hand)).toBe(2);
  });

  it("can still miss on both candidates and keeps the original order on a tie", () => {
    const standard = dealHands({ seed: 7 }).state.players[1]!;
    const smoothed = dealHands({ seed: 7, smoothLevel3Opening: true }).state.players[1]!;
    expect(countLevel3(smoothed.hand)).toBe(0);
    expect(smoothed.hand.map((card) => card.instanceId)).toEqual(standard.hand.map((card) => card.instanceId));
    expect(smoothed.deck.map((card) => card.instanceId)).toEqual(standard.deck.map((card) => card.instanceId));
  });

  it("leaves the normal mulligan available and takes security from the final deck", () => {
    const { state, setup } = dealHands({ seed: 12, smoothLevel3Opening: true });
    const player = state.players[0]!;
    expect(countLevel3(player.hand)).toBe(1);
    const opening = new Set(player.hand.map((card) => card.instanceId));
    mulliganRedraw(player, setup.rngForSeat(0));
    expect(countLevel3(player.hand)).toBe(0);
    expect(player.hasMulliganed).toBe(true);
    const top = player.deck.slice(0, SECURITY_STACK_SIZE).map((card) => card.instanceId);
    finalizeSecurity(state);
    expect(player.security.map((card) => card.instanceId)).toEqual(top.reverse());
    expect([...player.hand, ...player.security, ...player.deck].some((card) => opening.has(card.instanceId))).toBe(
      false,
    );
  });
});
