import { describe, expect, it } from "vitest";
import { buildSentryException } from "#shared/diagnostics/buildSentryException";

const parseStack = (stack: string) =>
  [...stack.matchAll(/\((.+):(\d+):(\d+)\)$/gm)].map(([, filename, lineno, colno]) => ({
    filename,
    lineno: Number(lineno),
    colno: Number(colno),
  }));

describe("buildSentryException", () => {
  it("keeps served asset URLs so uploaded source maps can resolve them", () => {
    const event = buildSentryException({
      category: "render",
      parseStack,
      stack: [
        "TypeError: private-data",
        "    at a (https://aegis-digi.online/assets/index-BItkqgNp.js:95:1348)",
        "    at b (https://example.org/private-data/main.js?access_token=private-data:21:4)",
        "    at c (chrome-extension://private-data/assets/content.js:3:9)",
      ].join("\n"),
    });
    expect(event.exception.values[0]).toEqual({
      type: "TypeError",
      value: "render",
      stacktrace: {
        frames: [
          { filename: "https://aegis-digi.online/assets/index-BItkqgNp.js", lineno: 95, colno: 1348 },
          { filename: "main.js", lineno: 21, colno: 4 },
          { filename: "content.js", lineno: 3, colno: 9 },
        ],
      },
    });
  });

  it("names a stackless error with a redacted message", () => {
    const event = buildSentryException({
      category: "unhandledrejection",
      parseStack,
      message: 'TimeoutError: signal timed out after 15000ms for "private-data" at https://example.org/private-data',
    });
    expect(event.exception.values[0]).toEqual({
      type: "TimeoutError",
      value: "unhandledrejection: TimeoutError: signal timed out after <number>ms for <text> at <url>",
    });
  });
});
