import { describe, expect, it } from "vitest";
import "../../cards/index.js";
import { setupEngine, settle } from "../testkit/harness.js";

describe("trash recovery public card identity", () => {
  it("emits cardIds on cardsMoved when ST23-12 recovers a Glowing Dawn Digimon from trash to hand", async () => {
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "ST23-13", as: "tamer", under: [{ card: "BT1-001", faceUp: false }] }],
          hand: [{ card: "ST23-12", as: "chiropmon" }],
          trash: [{ card: "ST23-06", as: "returnTarget" }],
          deck: ["BT1-002"],
        },
        1: {},
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    s.state.memory = 10;
    await s.ready();
    const eventsBefore = s.events.length;
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("chiropmon").instanceId })).toEqual({
      ok: true,
    });
    const returnedId = s.inst("returnTarget").instanceId;
    await settle(() => s.state.players[0]!.hand.some((card) => card.instanceId === returnedId));
    const moveEvent = s.events
      .slice(eventsBefore)
      .find((event) => event.kind === "cardsMoved" && event.from === "trash" && event.to === "hand");
    expect(moveEvent).toBeDefined();
    expect(moveEvent && "cardIds" in moveEvent ? moveEvent.cardIds : undefined).toEqual(["ST23-06"]);
    expect(moveEvent && "seat" in moveEvent ? moveEvent.seat : undefined).toBe(0);
  });
});
