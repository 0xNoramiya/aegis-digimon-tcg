import { expect, it } from "vitest";
import { Phase } from "@aegis/shared/schema/enums";
import type { LogEntry } from "@/game/log/LogEntry";
import { insertLogEntries } from "@/game/log/insertLogEntries";

const entry = (id: string, seq?: number): LogEntry => ({
  id,
  seq,
  text: id,
  kind: "sys",
  turnCount: 1,
  turnSeat: 0,
  phase: Phase.Main,
});

it("places each extra entry after the entries that came before it", () => {
  const merged = insertLogEntries({
    entries: [entry("a", 1), entry("b", 2), entry("c", 3)],
    extra: [entry("x", 2.01), entry("y", 2.02), entry("z", 9.01)],
  });
  expect(merged.map((item) => item.id)).toEqual(["a", "b", "x", "y", "c", "z"]);
});
