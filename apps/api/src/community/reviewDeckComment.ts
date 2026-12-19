import { COMMUNITY_DECK_COMMENT_MAX, type CommunityDeckCommentError } from "@aegis/shared/decks/CommunityDeckComment";
import { hasBlockedCommunityText } from "#api/community/hasBlockedCommunityText";

type Params = { raw: unknown };
type Review = { allowed: true; body: string } | { allowed: false; error: CommunityDeckCommentError };

export function reviewDeckComment({ raw }: Params): Review {
  const body = typeof raw === "string" ? raw.trim() : "";
  if (!body) {
    return { allowed: false, error: "invalid_comment" };
  }
  if (body.length > COMMUNITY_DECK_COMMENT_MAX) {
    return { allowed: false, error: "comment_too_long" };
  }
  if (hasBlockedCommunityText(body)) {
    return { allowed: false, error: "comment_not_allowed" };
  }
  return { allowed: true, body };
}
