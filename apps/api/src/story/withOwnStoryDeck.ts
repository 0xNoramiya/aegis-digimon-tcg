import type { CardSpec, ScenarioFixture } from "#api/engine/scenario/types";
import type { Decklist } from "#api/engine/setup";
import { shuffleStoryDecks } from "#api/story/shuffleStoryDecks";

type Params = { fixture: ScenarioFixture; deck: Decklist; seed: number; randomKey: string };

export function withOwnStoryDeck({ fixture, deck, seed, randomKey }: Params): ScenarioFixture {
  const storySeat = fixture.board[0];
  const handSize = storySeat?.hand?.length ?? 0;
  const securitySize = Array.isArray(storySeat?.security) ? storySeat.security.length : 0;
  const mainDeck: CardSpec[] = deck.mainDeck.map((card, index) => ({ card, fromDeck: { seat: 0, index } }));
  const seat = {
    hand: mainDeck.slice(0, handSize),
    security: mainDeck.slice(handSize, handSize + securitySize),
    deck: mainDeck.slice(handSize + securitySize),
    eggDeck: deck.eggDeck.map((card, index): CardSpec => ({ card, fromDeck: { seat: 0, index, egg: true } })),
    battleArea: [],
  };
  const result: ScenarioFixture = { ...fixture, board: { ...fixture.board, 0: seat } };
  shuffleStoryDecks({ fixture: { ...result, board: { 0: seat } }, seed, randomKey });
  return result;
}
