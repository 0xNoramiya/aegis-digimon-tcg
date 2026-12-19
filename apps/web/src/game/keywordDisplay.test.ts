import { describe, expect, it } from "vitest";
import { formatKeyword, formatResolvedKeyword } from "./keywordDisplay";

describe("keyword display", () => {
  it("prints server keywords with their official spelling", () => {
    expect(formatKeyword("IceClad")).toBe("Iceclad");
    expect(formatKeyword("BlastDNADigivolve")).toBe("Blast DNA Digivolve");
    expect(formatKeyword("BlastDigivolve")).toBe("Blast Digivolve");
    expect(formatKeyword("DeDigivolve")).toBe("De-Digivolve");
    expect(formatKeyword("DigiBurst")).toBe("Digi-Burst");
    expect(formatKeyword("Blocker")).toBe("Blocker");
  });

  it("keeps a granted keyword pill in its official spelling", () => {
    expect(formatResolvedKeyword("IceClad")).toBe("Iceclad");
    expect(formatResolvedKeyword("SecurityAttack", 1)).toBe("Security Attack +1");
  });
});
