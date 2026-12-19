import { getCardDefinition } from "#shared/cards/registry";

const CARD_CODE = /^([A-Z]+)(\d*)-(\d+)$/;

export function resolveCardCode(code: string): string | undefined {
  const upper = code.trim().toUpperCase();
  const match = CARD_CODE.exec(upper);
  if (!match) return getCardDefinition(upper) ? upper : undefined;
  const [, letters, set = "", number = ""] = match;
  const sets = new Set([set, set.replace(/^0+(?=\d)/, ""), set.padStart(2, "0")]);
  const numbers = new Set([
    number,
    number.replace(/^0+(?=\d{2})/, ""),
    number.padStart(2, "0"),
    number.padStart(3, "0"),
  ]);
  for (const setPart of sets) {
    for (const numberPart of numbers) {
      const candidate = `${letters}${setPart}-${numberPart}`;
      if (getCardDefinition(candidate)) return candidate;
    }
  }
  return undefined;
}
