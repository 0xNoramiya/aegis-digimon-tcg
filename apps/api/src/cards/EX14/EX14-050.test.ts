import { describe, expect, it } from "vitest";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import "#api/cards/index";

const trashPool = ["EX14-060", "BT2-067", "BT4-085", { card: "EX14-046", as: "peckmon" }];

describe("Crowmon", () => {
  it.each([
    ["its own effect", { card: "EX14-050", as: "deleted" }],
    ["its inherited effect", { card: "BT4-080", as: "deleted", under: ["EX14-050"] }],
  ])("plays a play cost 5 Avian TERMINAL card from the trash through %s", async (_label, deleted) => {
    const s = setupEngine(
      { 0: { battleArea: [deleted], trash: trashPool, deck: ["BT1-009"] } },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await s.ready();
    s.state.memory = 3;
    await advance(s.engine).verb.deletePermanent([s.perm("deleted").permanentId]);
    await settle(() => s.state.players[0]!.battleArea.length === 1);
    expect(s.state.players[0]!.battleArea[0]!.topCard.instanceId).toBe(s.inst("peckmon").instanceId);
    expect(s.state.memory).toBe(3);
  });

  it("plays a TERMINAL Tamer and leaves the trash alone when declined", async () => {
    const accepted = setupEngine(
      { 0: { battleArea: [{ card: "EX14-050", as: "deleted" }], trash: ["EX14-072"], deck: ["BT1-009"] } },
      { autoAcceptOptional: true, autoSelectCards: true },
    );
    await accepted.ready();
    await advance(accepted.engine).verb.deletePermanent([accepted.perm("deleted").permanentId]);
    await settle(() => accepted.state.players[0]!.battleArea.length === 1);
    expect(accepted.state.players[0]!.battleArea[0]!.topCard.cardId).toBe("EX14-072");

    const declined = setupEngine(
      { 0: { battleArea: [{ card: "EX14-050", as: "deleted" }], trash: ["EX14-072"], deck: ["BT1-009"] } },
      { autoDeclineOptional: true, autoSelectCards: true },
    );
    await declined.ready();
    await advance(declined.engine).verb.deletePermanent([declined.perm("deleted").permanentId]);
    await settle();
    expect(declined.state.players[0]!.battleArea).toHaveLength(0);
  });

  it("has Blocker and Retaliation", async () => {
    const s = setupEngine({ 0: { battleArea: [{ card: "EX14-050", as: "crowmon" }] } });
    await s.ready();
    expect(observe(s.engine).hasKeyword(s.perm("crowmon"), "Blocker")).toBe(true);
    expect(observe(s.engine).hasKeyword(s.perm("crowmon"), "Retaliation")).toBe(true);
  });
});
