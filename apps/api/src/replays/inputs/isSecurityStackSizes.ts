import { BOT_HANDICAP_MAX_SECURITY, BOT_HANDICAP_MIN_SECURITY } from "@aegis/shared/bot/BotHandicap";

export function isSecurityStackSizes(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every(
      (size) => Number.isInteger(size) && size >= BOT_HANDICAP_MIN_SECURITY && size <= BOT_HANDICAP_MAX_SECURITY,
    )
  );
}
