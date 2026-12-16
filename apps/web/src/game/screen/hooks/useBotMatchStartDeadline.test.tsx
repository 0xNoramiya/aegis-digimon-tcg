// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useBotMatchStartDeadline } from "@/game/screen/hooks/useBotMatchStartDeadline";

type DeadlineOptions = Parameters<typeof useBotMatchStartDeadline>[0];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("bot match start deadline", () => {
  it("expires when the bot never takes its seat", () => {
    const onExpired = vi.fn<() => void>();
    renderHook(() => useBotMatchStartDeadline({ connecting: true, seated: false, onExpired }));

    act(() => vi.advanceTimersByTime(30_000));

    expect(onExpired).toHaveBeenCalledOnce();
  });

  it("stops once both seats are filled", () => {
    const onExpired = vi.fn<() => void>();
    const { rerender } = renderHook((options: DeadlineOptions) => useBotMatchStartDeadline(options), {
      initialProps: { connecting: true, seated: false, onExpired },
    });

    act(() => vi.advanceTimersByTime(10_000));
    rerender({ connecting: true, seated: true, onExpired });
    act(() => vi.advanceTimersByTime(30_000));

    expect(onExpired).not.toHaveBeenCalled();
  });

  it("does not restart after a started match reconnects with an empty state", () => {
    const onExpired = vi.fn<() => void>();
    const { rerender } = renderHook((options: DeadlineOptions) => useBotMatchStartDeadline(options), {
      initialProps: { connecting: true, seated: true, onExpired },
    });

    rerender({ connecting: false, seated: false, onExpired });
    rerender({ connecting: true, seated: false, onExpired });
    act(() => vi.advanceTimersByTime(60_000));

    expect(onExpired).not.toHaveBeenCalled();
  });
});
