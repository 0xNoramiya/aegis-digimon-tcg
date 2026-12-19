import { getCardDefinition } from "@aegis/shared/cards/registry";
import { CardKind } from "@aegis/shared/schema/enums";

type Params<T> = {
  deck: readonly T[];
  handSize: number;
  getCardId: (card: T) => string;
  shuffle: (cards: T[]) => T[];
};

export function chooseLevel3Opening<T>({ deck, handSize, getCardId, shuffle }: Params<T>): readonly T[] {
  function countLevel3(cards: readonly T[]): number {
    return cards.filter((card) => {
      const definition = getCardDefinition(getCardId(card));
      return definition?.level === 3 && definition.kinds.includes(CardKind.Digimon);
    }).length;
  }

  if (handSize === 0 || deck.length <= handSize) {
    return deck;
  }
  const total = countLevel3(deck);
  if (total === 0 || total === deck.length) {
    return deck;
  }
  const expected = (total * handSize) / deck.length;
  function getOpeningDistance(cards: readonly T[]): number {
    const count = countLevel3(cards.slice(0, handSize));
    return count === 0 ? Infinity : Math.abs(count - expected);
  }

  const alternative = shuffle([...deck]);
  return getOpeningDistance(alternative) < getOpeningDistance(deck) ? alternative : deck;
}
