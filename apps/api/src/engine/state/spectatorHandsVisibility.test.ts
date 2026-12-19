import { ArraySchema, Decoder, Encoder, type StateView } from "@colyseus/schema";
import { CardInstance, GameState, PlayerState, Zone, type Seat } from "@aegis/shared";
import { describe, expect, it } from "vitest";
import {
  buildStateView,
  exposeCardInZone,
  forgetWithheldCards,
  refreshStateView,
  syncPublicCounts,
} from "./visibility.js";

function makeCard(id: string, cardId: string, ownerSeat: Seat): CardInstance {
  const card = new CardInstance();
  card.instanceId = id;
  card.cardId = cardId;
  card.ownerSeat = ownerSeat;
  card.faceUp = false;
  return card;
}

function makeState(spectatorsSeeHands: boolean): { state: GameState; encoder: Encoder<GameState> } {
  const state = new GameState();
  state.spectatorsSeeHands = spectatorsSeeHands;
  state.players = new ArraySchema<PlayerState>();
  for (const seat of [0, 1] as const) {
    const player = new PlayerState();
    player.seat = seat;
    player.hand.push(makeCard(`h-${seat}-0`, `BT1-00${seat + 1}`, seat));
    player.security.push(makeCard(`s-${seat}-0`, `BT1-01${seat + 1}`, seat));
    player.deck.push(makeCard(`d-${seat}-0`, `BT1-02${seat + 1}`, seat));
    state.players[seat] = player;
  }
  syncPublicCounts(state);
  const encoder = new Encoder(state);
  return { state, encoder };
}

function decodeSnapshot(encoder: Encoder<GameState>, view: StateView, decoder: Decoder<GameState>): void {
  const iterator = { offset: 0 };
  encoder.encodeAll(iterator);
  decoder.decode(encoder.encodeAllView(view, iterator.offset, iterator));
  encoder.discardChanges();
}

function decodePatch(encoder: Encoder<GameState>, view: StateView, decoder: Decoder<GameState>): void {
  const iterator = { offset: 0 };
  encoder.encode(iterator);
  decoder.decode(encoder.encodeView(view, iterator.offset, iterator));
  encoder.discardChanges();
}

describe("spectator hand visibility", () => {
  it("withholds both hands from spectators when spectatorsSeeHands is false", () => {
    const { state, encoder } = makeState(false);
    const view = buildStateView(state, undefined);
    const decoder = new Decoder(new GameState());
    decodeSnapshot(encoder, view, decoder);
    expect(decoder.state.players[0]!.hand.length).toBe(0);
    expect(decoder.state.players[1]!.hand.length).toBe(0);
    expect(decoder.state.players[0]!.handCount).toBe(1);
    expect(decoder.state.players[1]!.handCount).toBe(1);
    expect(decoder.state.players[0]!.security.length).toBe(0);
    expect(decoder.state.players[0]!.deck.length).toBe(0);
  });

  it("exposes both hands with cardIds to spectators when spectatorsSeeHands is true while keeping security and deck hidden", () => {
    const { state, encoder } = makeState(true);
    const view = buildStateView(state, undefined);
    const decoder = new Decoder(new GameState());
    decodeSnapshot(encoder, view, decoder);
    expect(decoder.state.players[0]!.hand.map((card) => card.cardId)).toEqual(["BT1-001"]);
    expect(decoder.state.players[1]!.hand.map((card) => card.cardId)).toEqual(["BT1-002"]);
    expect(decoder.state.players[0]!.security.length).toBe(0);
    expect(decoder.state.players[1]!.security.length).toBe(0);
    expect(decoder.state.players[0]!.deck.length).toBe(0);
    expect(decoder.state.players[1]!.deck.length).toBe(0);

    const drawn = state.players[0]!.deck.pop()!;
    state.players[0]!.hand.push(drawn);
    syncPublicCounts(state);
    exposeCardInZone(view, undefined, 0, Zone.Hand, drawn, state.spectatorsSeeHands);
    refreshStateView(view, state, undefined);
    decodePatch(encoder, view, decoder);
    forgetWithheldCards(view, state, undefined);
    expect(decoder.state.players[0]!.hand.map((card) => card.cardId)).toEqual(["BT1-001", "BT1-021"]);
  });
});
