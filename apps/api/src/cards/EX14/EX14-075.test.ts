import { expect, it } from "vitest";
import { effectiveExactNames } from "@aegis/shared/cards/effectiveNames";
import { getCardDefinition } from "@aegis/shared";
import { EffectTiming } from "@aegis/shared/schema/enums";
import "#api/cards/index";
import { advance } from "#api/engine/testkit/advance";
import { settle, setupEngine } from "#api/engine/testkit/harness";
import { setupScenario } from "#api/engine/testkit/scenario";
import type { BoardSpec } from "#api/engine/scenario/types";

function prepare(board: BoardSpec, memory = 10, accept = true) {
  return setupScenario(
    { board, memory, turnSeat: 0, turnCount: 4, isFirstPlayersFirstTurn: false },
    { autoAcceptOptional: accept, autoDeclineOptional: !accept, autoSelectCards: true, autoChooseOption: true },
  );
}

function prepareMain(board: BoardSpec, accept = true) {
  const s = setupEngine(board, { autoAcceptOptional: accept, autoDeclineOptional: !accept, autoSelectCards: true });
  s.state.memory = 10;
  return s;
}

const tops = (s: { state: ReturnType<typeof prepare>["state"] }) =>
  s.state.players[0]!.battleArea.map((p) => p.topCard.cardId);

it("is also treated as King Drasil_7D6", () => {
  expect(effectiveExactNames(getCardDefinition("EX14-075")!)).toEqual(
    expect.arrayContaining(["Norn Mikihara", "King Drasil_7D6"]),
  );
});

it.each([
  [2, 3],
  [3, 3],
  [0, 3],
  [4, 4],
])("sets %i memory to %i at the start of the turn", async (memory, expected) => {
  const s = prepare({ 0: { battleArea: [{ card: "EX14-075", as: "norn" }] } }, memory);
  await s.ready();
  await advance(s.engine).fire(EffectTiming.OnStartTurn, s.perm("norn"));
  expect(s.state.memory).toBe(expected);
});

it.each([
  ["white and blue", [], 2],
  ["white, blue and yellow", [{ card: "EX14-069" }], 3],
  ["non-TERMINAL red ignored", [{ card: "BT1-009" }], 2],
])(
  "suspends when a TERMINAL Digimon is played and plays a TERMINAL Digimon reduced per color (%s)",
  async (_, extra, reduction) => {
    const s = prepareMain({
      0: {
        battleArea: [{ card: "EX14-075", as: "norn" }, ...extra],
        hand: [
          { card: "EX14-013", as: "trigger" },
          { card: "EX14-015", as: "follow" },
        ],
      },
    });
    await s.ready();
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("trigger").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => tops(s).includes("EX14-015") && s.state.pendingDecision === undefined);
    expect(s.perm("norn").isSuspended).toBe(true);
    expect(tops(s)).toEqual(expect.arrayContaining(["EX14-013", "EX14-015"]));
    expect(s.state.memory).toBe(10 - 3 - (5 - reduction));
  },
);

it("does not trigger when a non-TERMINAL Digimon is played", async () => {
  const s = prepareMain({
    0: {
      battleArea: [{ card: "EX14-075", as: "norn" }],
      hand: [
        { card: "BT1-010", as: "trigger" },
        { card: "EX14-015", as: "follow" },
      ],
    },
  });
  await s.ready();
  expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("trigger").instanceId })).toEqual({ ok: true });
  await settle(() => s.state.pendingDecision === undefined && tops(s).includes("BT1-010"));
  expect(s.perm("norn").isSuspended).toBe(false);
  expect(tops(s)).not.toContain("EX14-015");
  expect(s.state.memory).toBe(7);
});

it("stays unsuspended and plays nothing when the player declines", async () => {
  const s = prepareMain(
    {
      0: {
        battleArea: [{ card: "EX14-075", as: "norn" }],
        hand: [
          { card: "EX14-013", as: "trigger" },
          { card: "EX14-015", as: "follow" },
        ],
      },
    },
    false,
  );
  await s.ready();
  expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("trigger").instanceId })).toEqual({ ok: true });
  await settle(() => s.state.pendingDecision === undefined && tops(s).includes("EX14-013"));
  expect(s.perm("norn").isSuspended).toBe(false);
  expect(tops(s)).not.toContain("EX14-015");
  expect(s.state.memory).toBe(7);
});

it("plays itself from security for free", async () => {
  const s = prepare({ 0: { security: [{ card: "EX14-075", as: "security", faceUp: true }], deck: ["BT1-010"] } });
  await s.ready();
  await advance(s.engine).fireForInstance(EffectTiming.Security, s.inst("security"));
  expect(s.state.players[0]!.battleArea[0]!.topCard.instanceId).toBe(s.inst("security").instanceId);
  expect(s.state.memory).toBe(10);
});
