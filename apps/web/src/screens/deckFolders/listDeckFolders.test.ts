import { describe, expect, it } from "vitest";
import { listDeckFolders } from "@/screens/deckFolders/listDeckFolders";

describe("listDeckFolders", () => {
  it("lists each folder once in name order and skips decks without one", () => {
    expect(listDeckFolders([{ folder: "Locals" }, {}, { folder: "Aggro" }, { folder: "Locals" }])).toEqual([
      "Aggro",
      "Locals",
    ]);
  });
});
