import { findFirstAppFrame } from "@/clientErrors/findFirstAppFrame";

const CROSS_ORIGIN_SCRIPT_ERROR = "Script error.";
const EXTENSION_FRAME = /\b(?:chrome|moz|safari-web)-extension:\/\//;

type IsForeignClientErrorParams = {
  message: string;
  stack: string;
  origin: string;
};

export function isForeignClientError({ message, stack, origin }: IsForeignClientErrorParams): boolean {
  if (message === CROSS_ORIGIN_SCRIPT_ERROR && stack.trim() === "") {
    return true;
  }
  if (!/\.[cm]?[jt]sx?:\d+:\d+/.test(stack)) {
    if (message.includes("__firefox__") && /^global code@https?:\/\/[^\n]+:1:\d+$/.test(stack.trim())) {
      return true;
    }
    if (message.includes("UCShellJava.sdkEventFire") && stack.includes("at <anonymous>:1:")) {
      return true;
    }
    if (
      message.includes("Cannot read properties of undefined (reading 'local')") &&
      stack.includes("at readState (<anonymous>:") &&
      stack.includes("at flushPending (<anonymous>:")
    ) {
      return true;
    }
  }
  return EXTENSION_FRAME.test(stack) && findFirstAppFrame({ stack, origin }) === undefined;
}
