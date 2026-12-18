import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { runReplay } from "#api/replays/inputs/run";
import type { ReplayRecord } from "#api/replays/inputs/types";

const diaboromonTokenTriggersInput = 42;

it("skips Kurisarimon's same-name memory when its renamed host no longer shares the played token's name", async () => {
  const record: ReplayRecord = JSON.parse(
    readFileSync(
      new URL("./renamed-host-ignores-printed-name-for-same-name-memory.replay.json", import.meta.url),
      "utf8",
    ),
  );
  const run = await runReplay(record, { untilInput: diaboromonTokenTriggersInput });
  try {
    expect(run.divergences).toEqual([]);
    expect(run.state.memory).toBe(0);
    expect(run.state.pendingDecision).toMatchObject({ seat: 0, kind: "orderTriggers" });
    expect(run.state.pendingDecision!.payloadJson).toContain("BT22-064");
    expect(run.state.pendingDecision!.payloadJson).not.toContain("BT2-059");
  } finally {
    run.engine.applyIntent(0, { type: "surrender" });
  }
});
