import { ALL_FAMOUS_DECKS, famousDeckById, famousDeckGroups, type DeckFormat, type FamousDeck } from "@aegis/shared";
import { RANDOM_SET_BOT_DECK_PREFIX } from "@aegis/shared/decks/randomSetBotDeckPrefix";
import { validateDecklist } from "./deckValidation.js";

function findRandomSetPool(requestedDeckId: string | undefined): readonly FamousDeck[] {
  if (!requestedDeckId?.startsWith(RANDOM_SET_BOT_DECK_PREFIX)) {
    return [];
  }
  const collection = requestedDeckId.slice(RANDOM_SET_BOT_DECK_PREFIX.length);
  return famousDeckGroups().find((group) => group.collection === collection)?.decks ?? [];
}

export function playableBotPreset(
  requestedDeckId: string | undefined,
  format: DeckFormat = "standard",
): FamousDeck | undefined {
  const isLegal = (preset: FamousDeck) => validateDecklist(preset.decklist, { format }).ok;
  const requested = requestedDeckId === undefined ? undefined : famousDeckById(requestedDeckId);
  if (requested && isLegal(requested)) {
    return requested;
  }
  const setCandidates = findRandomSetPool(requestedDeckId).filter(isLegal);
  const candidates = setCandidates.length > 0 ? setCandidates : ALL_FAMOUS_DECKS.filter(isLegal);
  return candidates[Math.floor(Math.random() * candidates.length)];
}
