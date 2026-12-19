import type { BotHandicap } from "@aegis/shared/bot/BotHandicap";
import { SECURITY_STACK_SIZE } from "@aegis/shared/rules/SECURITY_STACK_SIZE";

type WithSecurityCountParams = {
  handicap: BotHandicap | undefined;
  side: keyof BotHandicap;
  count: number;
};

export function withSecurityCount({ handicap, side, count }: WithSecurityCountParams): BotHandicap | undefined {
  const next = {
    playerSecurity: handicap?.playerSecurity ?? SECURITY_STACK_SIZE,
    botSecurity: handicap?.botSecurity ?? SECURITY_STACK_SIZE,
    [side]: count,
  };
  return next.playerSecurity === SECURITY_STACK_SIZE && next.botSecurity === SECURITY_STACK_SIZE ? undefined : next;
}
