import { afterEach, expect, it } from "vitest";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { syntheticDefinitions } from "#api/engine/testkit/syntheticDefinitions";
import { advance } from "#api/engine/testkit/advance";
import "#api/cards/index";

const tamer = "TEST-TERMINAL-TAMER";
afterEach(() => {
  syntheticDefinitions.delete(tamer);
});

it.each([
  { duplicate: false, accept: true, played: true },
  { duplicate: true, accept: true, played: false },
  { duplicate: false, accept: false, played: false },
])(
  "GeoGreymon checks Tamer names and the optional free play (duplicate=$duplicate, accept=$accept)",
  async ({ duplicate, accept, played }) => {
    syntheticDefinitions.set(tamer, { ...getCardDefinition("BT1-087")!, cardId: tamer, types: ["TERMINAL"] });
    const s = setupEngine(
      {
        0: {
          battleArea: [{ card: "EX14-009", as: "base", under: ["EX14-001"] }, duplicate ? "BT1-087" : "BT1-088"],
          hand: [{ card: "EX14-010", as: "geo" }, "BT1-089", "EX14-063", tamer],
          deck: ["BT1-009", "BT1-010"],
        },
      },
      { autoAcceptOptional: accept, autoDeclineOptional: !accept, autoSelectCards: accept, autoChooseOption: accept },
    );
    s.state.memory = 6;
    await s.ready();
    expect(
      s.engine.applyIntent(0, {
        type: "digivolve",
        permanentId: s.perm("base").permanentId,
        instanceId: s.inst("geo").instanceId,
        useAlternateCost: true,
      }),
    ).toEqual({ ok: true });
    await settle();
    expect(s.decisions.map(({ req }) => req.kind)).not.toContain("optional");
    expect(s.state.pendingDecision).toBeUndefined();
    expect(s.perm("base").topCard.cardId).toBe("EX14-010");
    expect(s.perm("base").currentDP).toBe(7000);
    expect(s.state.memory).toBe(4);
    expect(s.state.players[0]!.battleArea.map((p) => p.topCard.cardId)).toEqual([
      "EX14-010",
      duplicate ? "BT1-087" : "BT1-088",
      ...(played ? [tamer] : []),
    ]);
    s.state.turnSeat = 1;
    await advance(s.engine).recompute();
    expect(s.perm("base").currentDP).toBe(5000);
  },
);

it.each([false, true])("Raid redirects to the highest unsuspended Digimon (inherited=%s)", async (inherited) => {
  const s = setupEngine(
    {
      0: {
        battleArea: [
          { card: inherited ? "BT1-015" : "EX14-010", dp: 5000, as: "attacker", under: inherited ? ["EX14-010"] : [] },
        ],
      },
      1: {
        battleArea: [
          { card: "BT1-009", dp: 1000 },
          { card: "BT1-010", dp: 3000 },
          { card: "BT1-011", dp: 4000, suspended: true },
        ],
        security: ["BT1-009"],
      },
    },
    { autoSelectCards: true, autoAcceptOptional: true },
  );
  await s.ready();
  expect(
    s.engine.applyIntent(0, {
      type: "attack",
      attackerPermanentId: s.perm("attacker").permanentId,
      target: { kind: "player" },
    }),
  ).toEqual({ ok: true });
  await settle();
  expect(s.state.players[1]!.battleArea.map((p) => p.topCard.cardId)).toEqual(["BT1-009", "BT1-011"]);
  expect(s.state.players[1]!.security).toHaveLength(1);
});
