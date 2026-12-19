export const COMMUNITY_DECK_COMMENT_MAX = 500;

export const COMMUNITY_DECK_COMMENT_LIMIT = 200;

export type CommunityDeckCommentError = "invalid_comment" | "comment_too_long" | "comment_not_allowed";

export interface CommunityDeckComment {
  id: number;
  author: { id: string; displayName: string } | null;
  body: string;
  createdAt: number;
  canDelete: boolean;
}
