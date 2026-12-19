import type { Seat } from "#shared/schema/enums";

export const REPLAY_POSITION_MAX_ZONE_CARDS = 80;

export const REPLAY_POSITION_MAX_PERMANENTS = 30;

export const REPLAY_POSITION_MAX_TURN = 1000;

export interface ReplayPositionPermanent {
  card: string;
  under: string[];
  linked: string[];
  suspended: boolean;
}

export interface ReplayPositionSeat {
  name: string;
  hand: string[];
  deck: string[];
  eggDeck: string[];
  security: string[];
  trash: string[];
  delayZone: string[];
  battleArea: ReplayPositionPermanent[];
  breeding: ReplayPositionPermanent | null;
}

export interface ReplayPosition {
  turnSeat: Seat;
  turnCount: number;
  firstPlayersFirstTurn: boolean;
  memory: number;
  seats: [ReplayPositionSeat, ReplayPositionSeat];
}
