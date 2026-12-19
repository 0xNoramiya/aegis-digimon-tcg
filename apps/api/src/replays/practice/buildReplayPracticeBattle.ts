import { getCardDefinition } from "@aegis/shared/cards/registry";
import { isReplayPosition } from "@aegis/shared/replays/practice/isReplayPosition";
import type { ReplayPositionPermanent, ReplayPositionSeat } from "@aegis/shared/replays/practice/ReplayPosition";
import type { PermanentSpec, SeatSpec } from "#api/engine/scenario/types";
import type { SoloBattle } from "#api/story/SoloBattle";

const PRACTICE_ID = "replay-practice";
const MAX_MEMORY_AT_TURN_START = 10;

function seatCards(seat: ReplayPositionSeat): string[] {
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
  ];
}

function toPermanent(permanent: ReplayPositionPermanent): PermanentSpec {
  return { card: permanent.card, suspended: permanent.suspended, under: permanent.under, linked: permanent.linked };
}

function toSeat(seat: ReplayPositionSeat): SeatSpec {
  return {
    hand: seat.hand,
    deck: seat.deck,
    eggDeck: seat.eggDeck,
    security: seat.security,
    trash: seat.trash,
    delayZone: seat.delayZone,
    battleArea: seat.battleArea.map(toPermanent),
    ...(seat.breeding ? { breeding: toPermanent(seat.breeding) } : {}),
  };
}

export function buildReplayPracticeBattle(position: unknown): SoloBattle | undefined {
  if (!isReplayPosition(position)) return undefined;
  const [player, opponent] = position.seats;
  if (![player, opponent].flatMap(seatCards).every((card) => getCardDefinition(card) !== undefined)) return undefined;
  return {
    id: PRACTICE_ID,
    deckName: player.name,
    opponentName: opponent.name,
    shuffleDecks: false,
    fixture: {
      name: PRACTICE_ID,
      memory: Math.min(MAX_MEMORY_AT_TURN_START, Math.max(0, position.memory)),
      turnSeat: position.turnSeat,
      turnCount: position.turnCount,
      isFirstPlayersFirstTurn: position.firstPlayersFirstTurn,
      presentation: { timed: false },
      board: { 0: toSeat(player), 1: toSeat(opponent) },
    },
  };
}
