import type { DecisionRequest, GameState } from "@aegis/shared";

export interface KnownReplayCard {
  cardId: string;
  artId?: string;
}

export function knownReplayCards(
  request: DecisionRequest | undefined,
  states: readonly GameState[],
): Map<string, KnownReplayCard> {
  const cards = new Map<string, KnownReplayCard>();
  const remember = (id: string, card: KnownReplayCard) => {
    if (id && card.cardId && !cards.has(id)) cards.set(id, card);
  };
  for (const card of request?.options?.visibleCards ?? []) remember(card.instanceId, card);
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (typeof value !== "object" || value === null) return;
    const entry = value as Record<string, unknown>;
    if (typeof entry.instanceId === "string" && typeof entry.cardId === "string")
      remember(entry.instanceId, {
        cardId: entry.cardId,
        artId: typeof entry.artId === "string" ? entry.artId : undefined,
      });
    if (typeof entry.permanentId === "string" && typeof entry.topCard === "object" && entry.topCard !== null) {
      const top = entry.topCard as Record<string, unknown>;
      if (typeof top.cardId === "string")
        remember(entry.permanentId, {
          cardId: top.cardId,
          artId: typeof top.artId === "string" ? top.artId : undefined,
        });
    }
    for (const child of Object.values(entry)) if (typeof child === "object") visit(child);
  };
  for (const state of states) visit(state.players);
  return cards;
}
