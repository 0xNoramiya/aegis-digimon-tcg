// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useLingeringRevealPreview } from "@/game/useLingeringRevealPreview";

const preview = { cardId: "BT1-009", x: 100, y: 100 };

function moveMouse(clientX: number, clientY: number) {
  act(() => {
    window.dispatchEvent(Object.assign(new Event("pointermove"), { clientX, clientY }));
  });
}

it("keeps the hovered card open after the reveal row closes until the mouse moves away", () => {
  const { result, rerender } = renderHook(({ open }) => useLingeringRevealPreview(open), {
    initialProps: { open: true },
  });
  act(() => result.current.setPreview(preview));
  expect(result.current.lingeringPreview).toBeNull();

  rerender({ open: false });
  expect(result.current.lingeringPreview).toEqual(preview);

  moveMouse(110, 108);
  expect(result.current.lingeringPreview).toEqual(preview);

  moveMouse(160, 100);
  expect(result.current.lingeringPreview).toBeNull();
});

it("closes the lingering card on a click", () => {
  const { result, rerender } = renderHook(({ open }) => useLingeringRevealPreview(open), {
    initialProps: { open: true },
  });
  act(() => result.current.setPreview(preview));
  rerender({ open: false });
  act(() => {
    window.dispatchEvent(new Event("pointerdown"));
  });
  expect(result.current.lingeringPreview).toBeNull();
});
