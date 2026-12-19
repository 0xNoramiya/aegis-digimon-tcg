import { describe, expect, it } from "vitest";
import type { DecisionResponse } from "@aegis/shared";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

type Session = ReturnType<typeof setupEngine>;

function pendingPrompt(s: Session) {
  const pending = s.state.pendingDecision;
  return { seat: pending?.seat, kind: pending?.kind, ...(JSON.parse(pending?.payloadJson ?? "{}") as object) };
}

async function respond(s: Session, response: DecisionResponse) {
  const pending = s.state.pendingDecision!;
  expect(
    s.engine.applyIntent(pending.seat, { type: "respondDecision", decisionId: pending.decisionId, response }),
  ).toEqual({ ok: true });
  await settle(() => s.state.pendingDecision?.decisionId !== pending.decisionId);
}

async function playMercifulWithYesPreset(): Promise<Session> {
  const s = setupEngine(
    {
      0: {
        hand: [{ card: "EX13-077", as: "merciful" }],
        battleArea: [
          { card: "AD1-020", as: "colorTamer" },
          { card: "ST21-09", as: "lillymon", suspended: true },
        ],
        deck: ["BT1-012", "BT1-012"],
        security: ["BT1-090"],
      },
      1: {
        battleArea: [{ card: "BT1-009", as: "opponentDigimon" }],
        deck: ["BT1-013"],
        security: ["BT1-014"],
      },
    },
    { autoOrderTriggers: false },
  );
  s.state.memory = 10;
  await s.ready();
  expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("merciful").instanceId })).toEqual({
    ok: true,
  });
  await settle(() => s.state.pendingDecision?.kind === "orderTriggers");
  const { triggerKeys } = JSON.parse(s.state.pendingDecision!.payloadJson) as { triggerKeys: string[] };
  const mercifulIndex = triggerKeys.findIndex((key) => key.includes("EX13-077"));
  expect(mercifulIndex).toBeGreaterThanOrEqual(0);
  await respond(s, {
    kind: "orderTriggers",
    order: [],
    orderIndexes: [mercifulIndex],
    optionalAnswersByIndex: triggerKeys.map((_, index) => (index === mercifulIndex ? true : null)),
  } as DecisionResponse);
  return s;
}

async function declareAttackOnPlayer(s: Session) {
  const { candidateInstanceIds } = pendingPrompt(s) as { candidateInstanceIds: string[] };
  await respond(s, { kind: "chooseTargets", instanceIds: [candidateInstanceIds[0]!] });
  await respond(s, { kind: "selectCards", instanceIds: ["player"] });
}

async function chooseBattleBullet(s: Session) {
  expect(pendingPrompt(s)).toMatchObject({ seat: 0, kind: "chooseOption", choices: ["Battle"] });
  await respond(s, { kind: "chooseOption", optionIndex: 0 });
}

describe("Modal Battle bullet under a Yes trigger preset", () => {
  it("asks whether to battle instead of battling automatically", async () => {
    const s = await playMercifulWithYesPreset();
    await declareAttackOnPlayer(s);
    await chooseBattleBullet(s);

    expect(pendingPrompt(s)).toMatchObject({ seat: 0, kind: "optional" });
    expect(s.events.some(({ kind }) => kind === "battleCompared")).toBe(false);
  });

  it("keeps the opponent's Digimon when the controller declines every Battle", async () => {
    const s = await playMercifulWithYesPreset();
    await declareAttackOnPlayer(s);
    for (let activation = 0; activation < 2; activation++) {
      await chooseBattleBullet(s);
      await respond(s, { kind: "optional", accept: false });
    }

    expect(s.events.some(({ kind }) => kind === "battleCompared")).toBe(false);
    expect(s.state.players[1]!.battleArea.map(({ topCard }) => topCard?.cardId)).toEqual(["BT1-009"]);
  });
});
