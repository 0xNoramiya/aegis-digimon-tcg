// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { ConnectionQuality } from "@aegis/shared/protocol/ConnectionQuality";
import { I18nProvider } from "@/i18n/I18nProvider";
import { createLatencyStore } from "@/net/createLatencyStore";
import { ConnectionSignal } from "@/design/ConnectionSignal";

afterEach(cleanup);

function litBars(): number {
  return screen.getByTestId("connection-signal").querySelectorAll("i[data-lit]").length;
}

it("shows the opponent's synced signal without exact latency", () => {
  render(
    <I18nProvider>
      <ConnectionSignal quality={ConnectionQuality.FAIR.value} connected />
    </I18nProvider>,
  );
  expect(screen.getByRole("img", { name: "Fair connection" })).toBeTruthy();
  expect(litBars()).toBe(2);
});

it("shows the viewer's own latency live and warns when it is poor", () => {
  const latency = createLatencyStore();
  latency.set(80);
  render(
    <I18nProvider>
      <ConnectionSignal quality={ConnectionQuality.UNKNOWN.value} connected latency={latency} />
    </I18nProvider>,
  );
  expect(screen.getByRole("img", { name: "Excellent connection · 80 ms" })).toBeTruthy();
  expect(litBars()).toBe(4);
  act(() => latency.set(1_400));
  expect(
    screen.getByRole("img", {
      name: "Poor connection · 1400 ms. Unstable connection. Your actions may arrive late.",
    }),
  ).toBeTruthy();
  expect(litBars()).toBe(1);
});

it("hides an unreported signal and marks a dropped player as disconnected", () => {
  const { rerender } = render(
    <I18nProvider>
      <ConnectionSignal quality={ConnectionQuality.UNKNOWN.value} connected />
    </I18nProvider>,
  );
  expect(screen.queryByTestId("connection-signal")).toBeNull();
  rerender(
    <I18nProvider>
      <ConnectionSignal quality={ConnectionQuality.GOOD.value} connected={false} />
    </I18nProvider>,
  );
  expect(screen.getByRole("img", { name: "Disconnected" })).toBeTruthy();
  expect(litBars()).toBe(0);
});

it("stays hidden while connecting and shows a drop after the first measurement", () => {
  const latency = createLatencyStore();
  const signal = (connected: boolean) => (
    <I18nProvider>
      <ConnectionSignal quality={ConnectionQuality.UNKNOWN.value} connected={connected} latency={latency} />
    </I18nProvider>
  );
  const { rerender } = render(signal(false));
  expect(screen.queryByTestId("connection-signal")).toBeNull();
  act(() => latency.set(120));
  rerender(signal(false));
  expect(screen.getByRole("img", { name: "Disconnected" })).toBeTruthy();
});
