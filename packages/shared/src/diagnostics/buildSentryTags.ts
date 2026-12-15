type SentryContext = { category: string; matchId?: string; roomId?: string };

export function buildSentryTags({ category, matchId, roomId }: SentryContext) {
  return {
    category,
    ...(matchId && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(matchId) ? { match_id: matchId } : {}),
    ...(roomId && /^[\w-]{1,32}$/.test(roomId) ? { room_id: roomId } : {}),
  };
}
