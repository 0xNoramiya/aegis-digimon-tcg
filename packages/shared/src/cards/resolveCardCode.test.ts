import { describe, expect, it } from "vitest";
import { resolveCardCode } from "#shared/cards/resolveCardCode";

describe("resolveCardCode", () => {
  it.each([
    ["BT1-009", "BT1-009"],
    ["bt27-018", "BT27-018"],
    ["SD01-002", "SD01-02"],
    ["ED01-009", "ED01-09"],
    ["SD1-02", "SD01-02"],
    ["ST01-02", "ST1-02"],
    ["ST1-002", "ST1-02"],
    ["P-001", "P-001"],
  ])("reads %s as %s", (code, cardId) => {
    expect(resolveCardCode(code)).toBe(cardId);
  });

  it("leaves unknown codes unresolved", () => {
    expect(resolveCardCode("ZZ9-999")).toBeUndefined();
    expect(resolveCardCode("not a card")).toBeUndefined();
  });
});
