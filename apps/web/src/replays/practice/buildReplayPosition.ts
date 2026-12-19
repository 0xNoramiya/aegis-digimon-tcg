import type { MatchReplay, Seat } from "@aegis/shared";
import type {
  ReplayPosition,
  ReplayPositionPermanent,
  ReplayPositionSeat,
} from "@aegis/shared/replays/practice/ReplayPosition";

type Params = { replay: MatchReplay; index: number; seat: Seat; random?: () => number };

type FrameCard = { cardId?: string };
type FramePermanent = {
  topCard?: FrameCard;
  stack?: Iterable<FrameCard>;
  linked?: Iterable<FrameCard>;
  isSuspended?: boolean;
};
type FramePlayer = {
  hand?: Iterable<FrameCard>;
  handCount?: number;
  securityCount?: number;
  trash?: Iterable<FrameCard>;
  delayZone?: Iterable<FrameCard>;
  battleArea?: Iterable<FramePermanent>;
  breeding?: FramePermanent;
};

function cardIds(cards: Iterable<FrameCard> | undefined): string[] {
  return Array.from(cards ?? [], (card) => card.cardId ?? "");
}

function toPermanent(permanent: FramePermanent): ReplayPositionPermanent | undefined {
  const card = permanent.topCard?.cardId;
  if (!card) return undefined;
  return {
    card,
    under: cardIds(permanent.stack),
    linked: cardIds(permanent.linked),
    suspended: permanent.isSuspended === true,
  };
}

function shuffle<T>(cards: T[], random: () => number): T[] {
  for (let index = cards.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [cards[index], cards[swap]] = [cards[swap]!, cards[index]!];
  }
  return cards;
}

function takeOne(pool: string[], card: string): void {
  const found = pool.indexOf(card);
  if (found !== -1) pool.splice(found, 1);
}

function buildSeat(
  player: FramePlayer,
  deck: { mainDeck: string[]; eggDeck: string[] },
  name: string,
  random: () => number,
): ReplayPositionSeat | undefined {
  const battleArea = Array.from(player.battleArea ?? [], toPermanent);
  const breeding = player.breeding ? toPermanent(player.breeding) : null;
  if (battleArea.some((permanent) => !permanent) || breeding === undefined) return undefined;
  const hand = cardIds(player.hand);
  const handVisible = hand.length === (player.handCount ?? hand.length) && hand.every(Boolean);
  const trash = cardIds(player.trash);
  const delayZone = cardIds(player.delayZone);
  const permanents = [...(battleArea as ReplayPositionPermanent[]), ...(breeding ? [breeding] : [])];
  const visible = [
    ...(handVisible ? hand : []),
    ...trash,
    ...delayZone,
    ...permanents.flatMap((permanent) => [permanent.card, ...permanent.under, ...permanent.linked]),
  ];
  if (visible.some((card) => !card)) return undefined;
  const mainPool = [...deck.mainDeck];
  const eggPool = [...deck.eggDeck];
  for (const card of visible) {
    if (eggPool.includes(card)) takeOne(eggPool, card);
    else takeOne(mainPool, card);
  }
  shuffle(mainPool, random);
  const hiddenHand = handVisible ? [] : mainPool.splice(0, player.handCount ?? 0);
  const security = mainPool.splice(0, player.securityCount ?? 0);
  return {
    name,
    hand: handVisible ? hand : hiddenHand,
    deck: mainPool,
    eggDeck: shuffle(eggPool, random),
    security,
    trash,
    delayZone,
    battleArea: battleArea as ReplayPositionPermanent[],
    breeding,
  };
}

export function buildReplayPosition({ replay, index, seat, random = Math.random }: Params): ReplayPosition | undefined {
  const state = replay.frames[index]?.state;
  const players = state ? (Array.from(state.players) as FramePlayer[]) : [];
  if (!state || state.gameOver || players.length !== 2) return undefined;
  const seats: Seat[] = [seat, (1 - seat) as Seat];
  const built = seats.map((owner) => {
    const deck = replay.decks?.[owner];
    return deck ? buildSeat(players[owner]!, deck, replay.players[owner], random) : undefined;
  });
  if (!built[0] || !built[1]) return undefined;
  return {
    turnSeat: state.turnSeat === seat ? 0 : 1,
    turnCount: Math.max(0, state.turnCount - 1),
    firstPlayersFirstTurn: state.isFirstPlayersFirstTurn,
    memory: Math.max(-10, Math.min(10, state.memory)),
    seats: [built[0], built[1]],
  };
}
