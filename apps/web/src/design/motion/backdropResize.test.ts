import { createElement } from "react";
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PixelBackdrop } from "@/design/PixelBackdrop";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("defers canvas writes until after resize delivery and skips unchanged sizes", () => {
  const setTransform = vi.fn<() => void>();
  const frames = new Set<FrameRequestCallback>();
  let notify = () => {};
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.add(callback).size);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        notify = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    setTransform,
    clearRect: () => {},
    fillRect: () => {},
  } as unknown as CanvasRenderingContext2D);
  let width = 240;
  vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockImplementation(
    () => new DOMRect(0, 0, width, 320),
  );
  function drawFrame() {
    const callbacks = [...frames];
    frames.clear();
    for (const callback of callbacks) {
      callback(performance.now());
    }
  }
  render(createElement(PixelBackdrop));
  expect(setTransform).toHaveBeenCalledOnce();
  notify();
  drawFrame();
  expect(setTransform).toHaveBeenCalledOnce();
  width = 360;
  notify();
  notify();
  expect(setTransform).toHaveBeenCalledOnce();
  drawFrame();
  expect(setTransform).toHaveBeenCalledTimes(2);
});
