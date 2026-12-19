import { expect, it } from "vitest";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it.each([
  [9, true, false],
  [10, true, true],
  [10, false, false],
] as const)("Pagumon checks %i opposing trash cards and allows refusal (%s)", async (count, accept, played) => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "BT1-009", as: "host", under: ["EX14-005"] }],
        trash: ["EX14-047", "BT1-009", "EX14-042"],
      },
      1: { trash: Array(count).fill("BT1-009") },
    },
    { autoAcceptOptional: accept, autoDeclineOptional: !accept, autoSelectCards: accept },
  );
  await s.ready();
  const memory = s.state.memory;
  await advance(s.engine).verb.deletePermanent([s.perm("host").permanentId], "byEffect");
  await settle();
  expect(s.state.players[0]!.battleArea.map((p) => p.topCard.cardId)).toEqual(played ? ["EX14-042"] : []);
  expect(s.state.memory).toBe(memory);
  expect(s.state.pendingDecision).toBeUndefined();
});
