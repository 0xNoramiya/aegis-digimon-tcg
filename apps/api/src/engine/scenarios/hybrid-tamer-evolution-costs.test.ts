import "#api/cards/index";
import { expect, it } from "vitest";
import { drainMicrotasks, setupEngine, settle } from "#api/engine/testkit/harness";

it.each(["BT17-022", "BT17-023"])("%s evolves by name alone on blue Koji without triggering Takumi", async (card) => {
  for (const tamer of ["BT7-087", "BT17-083"]) {
    const s = setupEngine(
      {
        0: {
          battleArea: [
            { card: tamer, as: "koji" },
            { card: "BT5-091", as: "takumi" },
          ],
          hand: [{ card, as: "hybrid" }],
          deck: ["BT1-009", "BT1-009", "BT1-009"],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    s.state.memory = 5;
    await s.ready();
    s.engine.refreshHandAffordances();
    const permanentId = s.perm("koji").permanentId;
    const hybrid = s.inst("hybrid");
    const routes = hybrid.digivolveRoutes.filter((route) => route.permanentId === permanentId);
    expect([...new Set(routes.map((route) => route.projectedCost))]).toEqual([2]);
    expect(s.engine.applyIntent(0, { type: "digivolve", permanentId, instanceId: hybrid.instanceId })).toEqual({
      ok: true,
    });
    await settle(() => s.perm("koji").topCard.cardId === card);
    await drainMicrotasks();
    expect(s.perm("takumi").isSuspended).toBe(false);
    expect(s.state.memory).toBe(3);
  }
});
