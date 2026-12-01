import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Icons, type IconComponent } from "@/design/icons";
import { Button } from "@/design/primitives";
import { useDismissOnOutsidePress } from "@/game/chat/useDismissOnOutsidePress";
import "./MenuButton.css";

export type MenuButtonItem = {
  key: string;
  label: string;
  ariaLabel?: string;
  onSelect: () => void;
};

type MenuButtonProps = {
  label: string;
  ariaLabel?: string;
  menuLabel: string;
  icon?: IconComponent;
  items: readonly MenuButtonItem[];
};

const NAVIGATION_KEYS = ["ArrowDown", "ArrowUp", "Home", "End"];

export function MenuButton({ label, ariaLabel, menuLabel, icon, items }: MenuButtonProps) {
  const [menuPosition, setMenuPosition] = useState<CSSProperties>();
  const open = menuPosition !== undefined;
  const menuId = useId();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setMenuPosition(undefined), []);
  const closeAndFocusTrigger = useCallback(() => {
    close();
    anchorRef.current?.querySelector("button")?.focus();
  }, [close]);
  useDismissOnOutsidePress(menuRef, anchorRef.current, close);

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open, close]);

  const toggle = () => {
    const anchor = anchorRef.current;
    if (open || !anchor) {
      close();
      return;
    }
    const rect = anchor.getBoundingClientRect();
    setMenuPosition({ top: rect.bottom + 4, right: window.innerWidth - rect.right, minWidth: rect.width });
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeAndFocusTrigger();
      return;
    }
    if (event.key === "Tab") {
      close();
      return;
    }
    if (!NAVIGATION_KEYS.includes(event.key)) return;
    event.preventDefault();
    const entries = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
    const current = entries.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? entries.length - 1
          : (current + (event.key === "ArrowUp" ? -1 : 1) + entries.length) % entries.length;
    entries[next]?.focus();
  };

  return (
    <span ref={anchorRef} className="aegis-menu-button">
      <Button
        variant="secondary"
        size="sm"
        icon={icon}
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={toggle}
      >
        {label}
        <Icons.ChevronDown className="aegis-menu-button__caret" size={14} />
      </Button>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              id={menuId}
              className="aegis-menu-button__menu"
              style={menuPosition}
              role="menu"
              aria-label={menuLabel}
              onKeyDown={onMenuKeyDown}
            >
              {items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="menuitem"
                  aria-label={item.ariaLabel}
                  onClick={() => {
                    closeAndFocusTrigger();
                    item.onSelect();
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}
