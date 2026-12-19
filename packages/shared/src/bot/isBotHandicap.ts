import { BOT_HANDICAP_MAX_SECURITY, BOT_HANDICAP_MIN_SECURITY, type BotHandicap } from "#shared/bot/BotHandicap";

function isSecurityCount(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= BOT_HANDICAP_MIN_SECURITY &&
    value <= BOT_HANDICAP_MAX_SECURITY
  );
}

export function isBotHandicap(value: unknown): value is BotHandicap {
  return (
    typeof value === "object" &&
    value !== null &&
    "playerSecurity" in value &&
    "botSecurity" in value &&
    isSecurityCount(value.playerSecurity) &&
    isSecurityCount(value.botSecurity)
  );
}
