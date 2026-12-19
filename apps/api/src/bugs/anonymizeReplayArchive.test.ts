import { gunzipSync, gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { anonymizeReplayArchive } from "#api/bugs/anonymizeReplayArchive";

const player = (displayName: string) => ({ displayName, avatarId: "agumon", sessionId: "session", memory: 3 });

function archive(replay: unknown): Buffer {
  return gzipSync(JSON.stringify(replay));
}

describe("anonymizeReplayArchive", () => {
  it("replaces player names and identities with seat labels", () => {
    const result = JSON.parse(
      gunzipSync(
        anonymizeReplayArchive(
          archive({
            format: "aegis-replay",
            players: ["Kai", "Mika"],
            frames: [
              { atMs: 0, state: { players: [player("Kai"), player("Mika")] }, events: [] },
              { atMs: 1, patch: { o: { players: { r: [{ displayName: "Mika", avatarId: "gabumon" }] } } } },
              { atMs: 2, state: { turnCount: 2 }, events: [] },
            ],
          }),
        ),
      ).toString(),
    );

    expect(result.players).toEqual(["Seat 1", "Seat 2"]);
    expect(result.frames[0].state.players).toEqual([
      { displayName: "Seat 1", avatarId: "", sessionId: "", memory: 3 },
      { displayName: "Seat 2", avatarId: "", sessionId: "", memory: 3 },
    ]);
    expect(result.frames[1].patch.o.players.r).toEqual([{ displayName: "Seat 2", avatarId: "" }]);
    expect(result.frames[2]).toEqual({ atMs: 2, state: { turnCount: 2 }, events: [] });
  });

  it("clears a deck name that contains a player name", () => {
    const result = JSON.parse(
      gunzipSync(
        anonymizeReplayArchive(
          archive({ players: ["Kai", "Mika"], decks: [{ deckName: "Red Hybrid" }, { deckName: "Mika" }], frames: [] }),
        ),
      ).toString(),
    );

    expect(result.decks).toEqual([{ deckName: "Red Hybrid" }, { deckName: "" }]);
  });

  it("refuses a replay that still names a player elsewhere", () => {
    const replay = archive({
      players: ["Kai", "Mika"],
      frames: [{ atMs: 0, state: { winner: "Kai" }, events: [] }],
    });

    expect(() => anonymizeReplayArchive(replay)).toThrow("names a player");
  });
});
