import { describe, expect, it } from "vitest";
import { getStoryScenario } from "#api/story/getStoryScenario";
import { getStorySeatDeck } from "#api/story/getStorySeatDeck";
import { withOwnStoryDeck } from "#api/story/withOwnStoryDeck";
import type { CardSpec } from "#api/engine/scenario/types";

const cardIds = (cards: readonly CardSpec[] | undefined) =>
  (cards ?? []).map((card) => (typeof card === "string" ? card : card.card));

describe("withOwnStoryDeck", () => {
  it("rebuilds the player's seat from their deck and keeps the story opponent", () => {
    const fixture = getStoryScenario("fi17")!;
    const deck = getStorySeatDeck({ fixture, seat: 1 });
    const story = fixture.board[0]!;

    const result = withOwnStoryDeck({ fixture, deck, seed: 7, randomKey: "story" });
    const seat = result.board[0]!;

    expect(seat.hand).toHaveLength(story.hand!.length);
    expect(seat.security).toHaveLength((story.security as CardSpec[]).length);
    expect([...cardIds(seat.hand), ...cardIds(seat.security as CardSpec[]), ...cardIds(seat.deck)].toSorted()).toEqual(
      deck.mainDeck.toSorted(),
    );
    expect(cardIds(seat.eggDeck).toSorted()).toEqual(deck.eggDeck.toSorted());
    expect(seat.battleArea).toEqual([]);
    expect(result.board[1]).toBe(fixture.board[1]);
  });
});
