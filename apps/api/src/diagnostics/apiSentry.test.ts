import { createApiSentry } from "#api/diagnostics/createApiSentry";
import { createServer } from "node:http";
import { once } from "node:events";
import { expect, it, vi } from "vitest";

it("sends sanitized errors and groups disconnects by distinct active room", async () => {
  const bodies: string[] = [];
  const server = createServer((req, res) => {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      bodies.push(body);
      res.end("{}");
    });
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Missing port");
    }
    const apiSentry = createApiSentry(`http://example@127.0.0.1:${address.port}/1`);
    vi.stubEnv("AEGIS_REVISION", "test-release");
    const error = new TypeError("private-player");
    error.stack = "TypeError: private-player\n    at run (/home/private-player/game.js:21:9)";
    apiSentry.capture({
      args: ["[engine] private-player", error, { token: "private-player" }],
      roomId: "room-1",
      matchId: "00000001-0000-4000-8000-000000000000",
    });
    apiSentry.capture({ args: ["[engine] private-player", error] });
    for (let i = 0; i < 25; i++) {
      apiSentry.recordDrop("room-1");
    }
    await apiSentry.flush();
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toContain("game.js");
    expect(bodies[0]).toContain("room-1");
    expect(bodies[0]).toContain("test-release");
    expect(bodies[0]).not.toContain("private-player");
    for (let i = 2; i <= 35; i++) {
      apiSentry.recordDrop("room-" + i);
    }
    await apiSentry.flush();
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).toContain("connection_drop_burst");
  } finally {
    server.close();
    server.closeAllConnections();
    vi.unstubAllEnvs();
  }
});
