"use client";
/** @registry name="menu-bar" type="ui" title="Menu Bar" description="A row of application menus (File, Edit, View…) that follows the WAI-ARIA menubar pattern: arrows walk the bar and slide between open menus, with shortcuts, checks, radios and submenus in each menu." */
// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#menu-bar.html @3fe7293.

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Menu, type MenuItem, type MenuSection, type MenuSelectEvent } from "../menu";

export interface MenuBarMenu {
  id: string;
  /** The menu's title in the bar, and its accessible name. */
  label: string;
  /** Rows of the menu, exactly as Menu takes them: flat or in sections, with shortcuts, checks, radios, switches and submenus. */
  items: MenuItem[] | MenuSection[];
  /** Semibold title, for the application's own menu. */
  strong?: boolean;
  /** A glyph in place of the title text; `label` stays the accessible name. */
  icon?: ReactNode;
  /** Focusable and announced, but never opens. */
  disabled?: boolean;
}

export interface MenuBarProps {
  menus: MenuBarMenu[];
  /** An enabled leaf row was picked. For link rows, event.preventDefault() cancels the navigation. */
  onSelect: (item: MenuItem, menu: MenuBarMenu, event: MenuSelectEvent) => void;
  /** Name of the menubar for screen readers, e.g. "Application". */
  "aria-label": string;
  /** Content before the menus (a mark, a window title). Not part of the menubar. */
  start?: ReactNode;
  /** Content after the menus, pushed to the far end (status items, a clock). Not part of the menubar. */
  end?: ReactNode;
  /** The open menu (controlled), or null. */
  openMenu?: string | null;
  onOpenMenuChange?: (id: string | null) => void;
  className?: string;
}

/** Next enabled-or-not menu index from `from` in direction `dir`, wrapping. `skipDisabled` passes over disabled menus. -1 when none. */
export function nextMenuIndex(menus: Pick<MenuBarMenu, "disabled">[], from: number, dir: 1 | -1, skipDisabled = false): number {
  const n = menus.length;
  for (let step = 1; step <= n; step++) {
    const i = (((from + dir * step) % n) + n) % n;
    if (!skipDisabled || !menus[i]?.disabled) return i;
  }
  return -1;
}

/** Typeahead over the menu titles: the next title after `from` that starts with `char`, wrapping. -1 when none. */
export function menuTitleMatch(menus: Pick<MenuBarMenu, "label">[], from: number, char: string): number {
  const c = char.toLowerCase();
  const n = menus.length;
  for (let step = 1; step <= n; step++) {
    const i = (from + step) % n;
    if (menus[i]?.label.toLowerCase().startsWith(c)) return i;
  }
  return -1;
}

/**
 * Application menu bar. The titles form one Tab stop (role menubar, roving focus); each opens a Menu. While a menu
 * is open, Left and Right move to the neighbouring menu and open it, and hovering another title switches to it.
 */
export function MenuBar({ menus, onSelect, "aria-label": label, start, end, openMenu, onOpenMenuChange, className }: MenuBarProps) {
  const [ownOpen, setOwnOpen] = useState<string | null>(null);
  const open = openMenu !== undefined ? openMenu : ownOpen;
  const [active, setActive] = useState<string | null>(null);
  // Title elements by menu id, and one ref callback per id kept across renders (Menu rebuilds its trigger ref
  // whenever this one changes). Plain Maps held in state: created once, never re-rendered on.
  const [triggers] = useState(() => new Map<string, HTMLButtonElement>());
  const [refFns] = useState(() => new Map<string, (el: HTMLButtonElement | null) => void>());
  const refFor = (id: string) => {
    let fn = refFns.get(id);
    if (!fn) {
      fn = (el) => {
        if (el) triggers.set(id, el);
        else triggers.delete(id);
      };
      refFns.set(id, fn);
    }
    return fn;
  };
  const bar = useRef<HTMLDivElement>(null);

  const setOpen = (id: string | null) => {
    if (openMenu === undefined) setOwnOpen(id);
    onOpenMenuChange?.(id);
  };

  // The Tab stop: the last focused title if it still exists, else the first one.
  const tabStop = menus.some((m) => m.id === active) ? active : (menus[0]?.id ?? null);
  const indexOf = (id: string | null) => menus.findIndex((m) => m.id === id);

  const focusTitle = (i: number) => {
    const m = menus[i];
    if (!m) return;
    setActive(m.id);
    triggers.get(m.id)?.focus();
  };

  /** Close the open menu and open the one `dir` steps away (skipping disabled titles). */
  const slide = (dir: 1 | -1) => {
    const i = nextMenuIndex(menus, indexOf(open), dir, true);
    const m = menus[i];
    if (!m) return;
    setActive(m.id);
    setOpen(m.id);
  };

  /** Keys on a title. Enter, Space, Down and Up fall through to Menu, which opens the menu. */
  const onTitleKey = (e: KeyboardEvent<HTMLButtonElement>, m: MenuBarMenu, i: number) => {
    switch (e.key) {
      case "ArrowRight":
        e.preventDefault();
        return focusTitle(nextMenuIndex(menus, i, 1));
      case "ArrowLeft":
        e.preventDefault();
        return focusTitle(nextMenuIndex(menus, i, -1));
      case "Home":
        e.preventDefault();
        return focusTitle(0);
      case "End":
        e.preventDefault();
        return focusTitle(menus.length - 1);
      case "Enter":
      case " ":
      case "ArrowDown":
      case "ArrowUp":
        // A disabled title takes focus but never opens.
        if (m.disabled) e.preventDefault();
        return;
    }
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const j = menuTitleMatch(menus, i, e.key);
      if (j >= 0) {
        e.preventDefault();
        focusTitle(j);
      }
    }
  };

  /**
   * Keys from an open menu panel reach the bar through the React tree (the panel is portalled). Menu handles Up,
   * Down, Escape, Enter and Left inside submenus itself; Left and Right it leaves alone mean "next menu".
   */
  const onBarKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || open === null || bar.current?.contains(e.target as Node)) return;
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    slide(e.key === "ArrowRight" ? 1 : -1);
  };

  return (
    <div
      className={cn(
        "flex h-9 min-w-0 items-center gap-1 border-b border-border bg-background/85 px-1.5 text-[13px] text-foreground backdrop-blur-md",
        className,
      )}
    >
      {start !== undefined && <div className="flex flex-none items-center pl-1">{start}</div>}
      <div
        ref={bar}
        role="menubar"
        aria-label={label}
        aria-orientation="horizontal"
        onKeyDown={onBarKey}
        // su-scroll-fade-x fades the edge the titles scroll under on narrow screens; no scrollbar, so the mask covers the full height.
        className="su-scroll-fade-x flex min-w-0 items-center gap-0.5 overflow-x-auto overscroll-x-contain [mask-size:100%_100%,0_0] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {menus.map((m, i) => (
          <Menu
            key={m.id}
            aria-label={m.label}
            items={m.items}
            open={open === m.id}
            onOpenChange={(v) => {
              if (v) {
                setActive(m.id);
                setOpen(m.id);
              } else if (open === m.id) setOpen(null);
            }}
            onSelect={(item, event) => onSelect(item, m, event)}
            side="bottom"
            trigger={
              <button
                ref={refFor(m.id)}
                type="button"
                role="menuitem"
                tabIndex={tabStop === m.id ? 0 : -1}
                aria-disabled={m.disabled || undefined}
                aria-label={m.icon !== undefined ? m.label : undefined}
                onFocus={() => setActive(m.id)}
                onClick={(e) => {
                  if (m.disabled) e.preventDefault();
                }}
                onKeyDown={(e) => onTitleKey(e, m, i)}
                onPointerEnter={(e: PointerEvent<HTMLButtonElement>) => {
                  // Once a menu is open, pointing at another title switches to it (mouse only: a tap is a click).
                  if (e.pointerType !== "mouse" || open === null || open === m.id || m.disabled) return;
                  setActive(m.id);
                  setOpen(m.id);
                }}
                className={cn(
                  "flex h-7 flex-none items-center gap-1.5 rounded-[7px] px-2.5 leading-none whitespace-nowrap select-none [&_svg]:size-4",
                  "outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
                  "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                  m.strong && "font-semibold",
                  m.disabled ? "cursor-default text-muted-foreground" : "cursor-default hover:bg-foreground/[0.06] aria-expanded:bg-foreground/[0.1] dark:aria-expanded:bg-foreground/[0.14]",
                )}
              >
                {m.icon ?? m.label}
              </button>
            }
          />
        ))}
      </div>
      {end !== undefined && <div className="ml-auto flex flex-none items-center gap-1 pr-1">{end}</div>}
    </div>
  );
}

export default MenuBar;
