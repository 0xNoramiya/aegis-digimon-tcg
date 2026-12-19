import type { DigimonWorldAvatarId } from "#shared/account/avatars";
import type { CommunityDeckSummary } from "#shared/decks/community";

export const COMMUNITY_PLAYER_DECK_LIMIT = 100;

export interface CommunityPlayer {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  avatarId: DigimonWorldAvatarId | null;
  decks: CommunityDeckSummary[];
}
