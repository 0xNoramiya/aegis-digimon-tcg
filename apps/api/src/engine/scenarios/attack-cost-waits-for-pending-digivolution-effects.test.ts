import { describe, expect, it } from "vitest";
import "#api/cards/index";
import { settle, setupEngine } from "#api/engine/testkit/harness";

describe("OmniShoutmon attack after Arts Digivolve", () => {
  it("returns the deleted Sirenmon to security before checking security", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "BT11-015", as: "base" }],
          hand: [{ card: "P-251", as: "omnishoutmon" }],
          deck: ["BT1-009"],
        },
        1: {
          battleArea: [{ card: "BT25-039", as: "sirenmon" }],
          security: ["BT1-028", "BT1-028", "BT1-028"],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true, declinePrompts: ["Raid"] },
    );
    s.state.memory = 8;
    await s.ready();
    expect(
      s.engine.applyIntent(0, {
        type: "playCard",
        instanceId: s.inst("omnishoutmon").instanceId,
        useAs: "option",
      }),
    ).toEqual({ ok: true });
    await settle(() => s.events.some((event) => event.kind === "attackEnded") && !s.state.pendingDecision);
    const sirenmonIndex = s.events.findIndex(
      (event) => event.kind === "effectResolved" && event.sourceCardId === "BT25-039",
    );
    const securityIndex = s.events.findIndex((event) => event.kind === "securityRevealed");
    expect(sirenmonIndex).toBeGreaterThanOrEqual(0);
    expect(securityIndex).toBeGreaterThan(sirenmonIndex);
    expect(s.state.players[1]!.security.at(-1)).toMatchObject({
      instanceId: s.inst("sirenmon").instanceId,
      faceUp: true,
    });
  });
});
