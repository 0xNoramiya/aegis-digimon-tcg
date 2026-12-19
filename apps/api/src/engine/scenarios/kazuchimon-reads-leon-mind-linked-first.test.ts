import { describe, expect, it } from "vitest";
import { Phase } from "@aegis/shared/schema/enums";
import "#api/cards/index";
import fixture from "#api/engine/scenarios/kazuchimon-reads-leon-mind-linked-first.fixture";
import { setupScenario } from "#api/engine/testkit/scenario";
import { settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";

async function digivolveIntoKazuchimon(firstTrigger: "BT20-089" | "BT17-040") {
  const s = setupScenario(fixture, {
    autoAcceptOptional: true,
    autoSelectCards: true,
    preferTriggerKeys: [firstTrigger],
  });
  s.state.phase = Phase.Main;
  await s.ready();
  expect(
    s.engine.applyIntent(0, {
      type: "digivolve",
      permanentId: s.perm("base").permanentId,
      instanceId: s.inst("kazuchimon").instanceId,
    }),
  ).toEqual({ ok: true });
  await settle(
    () =>
      s.perm("opponent").isSuspended &&
      s.perm("base").stack.some((card) => card.cardId === "BT20-089") &&
      s.state.pendingDecision === undefined,
  );
  return s;
}

describe("Kazuchimon with Code Cracker Fang & Hacker Judge", () => {
  it("offers the Mind Link beside [When Digivolving] and reads the linked Leon when it resolves first", async () => {
    const s = await digivolveIntoKazuchimon("BT20-089");
    const order = s.decisions.find((entry) => entry.req.kind === "orderTriggers");
    expect(order?.req.options?.triggerCardIds).toEqual(expect.arrayContaining(["BT17-040", "BT20-089"]));
    expect(observe(s.engine).keywordAmount(s.perm("opponent"), "SecurityAttack")).toBe(-1);
  });

  it("does not grant Security Attack -1 when [When Digivolving] resolves before the Mind Link", async () => {
    const s = await digivolveIntoKazuchimon("BT17-040");
    expect(observe(s.engine).keywordAmount(s.perm("opponent"), "SecurityAttack")).toBe(0);
  });
});
