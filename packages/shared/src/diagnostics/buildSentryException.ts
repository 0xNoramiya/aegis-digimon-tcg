import { buildSentryTags } from "#shared/diagnostics/buildSentryTags";

type Frame = {
  filename?: string;
  lineno?: number;
  colno?: number;
};

type BuildSentryExceptionParams = {
  stack?: string;
  parseStack: (stack: string) => Frame[];
  category: string;
  matchId?: string;
  roomId?: string;
};

function getCodeLocation(frame: Frame) {
  const path = frame.filename?.split(/[?#]/, 1)[0];
  const file = path?.match(/(?:^|\/)([\w.-]+\.[cm]?[jt]sx?)$/i)?.[1];
  if (!path || !file || !frame.lineno) {
    return [];
  }
  const servedAsset = path.match(/^https?:\/\/[\w.-]+(?::\d+)?\/assets\/[\w.-]+$/i)?.[0];
  return [{ filename: servedAsset ?? file, lineno: frame.lineno, colno: frame.colno }];
}

export function buildSentryException({ stack, parseStack, category, matchId, roomId }: BuildSentryExceptionParams) {
  const frames = stack ? parseStack(stack.slice(0, 8192)).flatMap(getCodeLocation).slice(-30) : [];
  const type =
    stack?.match(/^(TypeError|ReferenceError|SyntaxError|RangeError|URIError|AggregateError|DOMException):/)?.[1] ??
    "Error";
  return {
    level: "error" as const,
    exception: { values: [{ type, value: category, ...(frames.length ? { stacktrace: { frames } } : {}) }] },
    tags: buildSentryTags({ category, matchId, roomId }),
  };
}
