// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MenuButton } from "@/design/MenuButton";

afterEach(cleanup);

function renderMenu(onSelect = vi.fn<(key: string) => void>()) {
  render(
    <MenuButton
      label="Replay"
      menuLabel="Replays"
      items={["one", "two", "three"].map((key) => ({ key, label: key, onSelect: () => onSelect(key) }))}
    />,
  );
  return { trigger: screen.getByRole("button", { name: "Replay" }), onSelect };
}

describe("menu button", () => {
  it("opens on click with the first item focused and closes after a choice", () => {
    const { trigger, onSelect } = renderMenu();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(trigger);

    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "one" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "two" }));
    expect(onSelect).toHaveBeenCalledWith("two");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("moves focus with the arrow keys and wraps around", () => {
    const { trigger } = renderMenu();
    fireEvent.click(trigger);
    const menu = screen.getByRole("menu", { name: "Replays" });

    fireEvent.keyDown(menu, { key: "ArrowUp" });
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "three" }));
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "one" }));
    fireEvent.keyDown(menu, { key: "End" });
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "three" }));
  });

  it("closes on Escape and on a press outside, returning focus on Escape", () => {
    const { trigger } = renderMenu();
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
