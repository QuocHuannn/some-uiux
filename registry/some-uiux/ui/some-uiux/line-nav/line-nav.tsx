"use client";
/* Adapted from ncdai/chanhdai.com (MIT, © 2026 Chánh Đại) src/registry/components/line-nav/line-nav.tsx @a9d52ba. */

/**
 * LineNav: a quiet vertical list of links drawn as a ruler. Every entry is a short hairline with its label; between
 * entries sit shorter tick lines, so the list reads as a scale. The line of the entry under the pointer, the one with
 * keyboard focus and the current one grows to full length on a spring and darkens, together with its label.
 *
 * Entries are links when they have an `href` and buttons otherwise, inside one <nav> with aria-current on the current
 * entry. Tab reaches every entry; ArrowUp / ArrowDown / Home / End also move between them. The current entry is
 * scrolled into view inside the nav's own scroll box on mount and when it changes (never the page).
 *
 * Changes from the source: no motion library (the line scales with a CSS transition on the kit's glide spring curve,
 * so it is a transform, not a width), focus grows the line like hover does, buttons as well as links, arrow keys,
 * labels truncate instead of overflowing, a tick count, and the active entry no longer scrolls the whole page.
 */

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface LineNavItem {
  /** Stable id, reported by onValueChange. */
  id: string;
  label: string;
  /** Makes the entry a link. Without it the entry is a button. */
  href?: string;
}

export interface LineNavProps {
  items: LineNavItem[];
  /** Id of the current entry, controlled. */
  value?: string | null;
  defaultValue?: string | null;
  /** Called when an entry is chosen (click, Enter or Space). */
  onValueChange?: (id: string) => void;
  /** Called on every entry click before the value changes; call event.preventDefault() on a link to handle the navigation yourself. */
  onItemClick?: (item: LineNavItem, event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
  /** Accessible name of the nav, e.g. "Handbook sections". */
  label: string;
  /** What aria-current says on the current entry: "page" for site links, "location" for sections of one page, "step", or true. Default "page". */
  current?: "page" | "location" | "step" | "true";
  /** Tick lines between two entries. Default 2. */
  ticks?: number;
  /** Scroll the current entry into view inside the nav when the nav itself scrolls (give it a max height). Default true. */
  scrollIntoView?: boolean;
  className?: string;
  style?: CSSProperties;
}

/* The resting line is 24px of a 40px line; the hover, focus and current line is the whole 40px. */
const LINE = 40;
const REST = 24 / LINE;

export function LineNav({ items, value, defaultValue = null, onValueChange, onItemClick, label, current = "page", ticks = 2, scrollIntoView = true, className, style }: LineNavProps) {
  const [own, setOwn] = useState<string | null>(defaultValue);
  const active = value !== undefined ? value : own;
  const nav = useRef<HTMLElement>(null);
  const tickCount = Math.max(0, Math.round(ticks));

  // Only the nav's own scroll box moves, so a docs page with several navs never jumps.
  useEffect(() => {
    const box = nav.current;
    if (!scrollIntoView || !box || box.scrollHeight <= box.clientHeight + 1) return;
    const el = box.querySelector<HTMLElement>("[data-su-line-current]");
    if (!el) return;
    // The nav is positioned, so an entry's offsetTop is already measured from the nav's own top.
    const top = el.offsetTop - (box.clientHeight - el.offsetHeight) / 2;
    box.scrollTop = Math.max(0, Math.min(top, box.scrollHeight - box.clientHeight));
  }, [active, scrollIntoView]);

  const choose = (item: LineNavItem, event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    onItemClick?.(item, event);
    if (value === undefined) setOwn(item.id);
    onValueChange?.(item.id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const entries = Array.from(nav.current?.querySelectorAll<HTMLElement>("[data-su-line-entry]") ?? []);
    const at = entries.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    let next = -1;
    if (event.key === "ArrowDown") next = Math.min(entries.length - 1, at + 1);
    else if (event.key === "ArrowUp") next = Math.max(0, at - 1);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = entries.length - 1;
    if (next < 0) return;
    event.preventDefault();
    entries[next].focus();
  };

  return (
    <nav ref={nav} aria-label={label} onKeyDown={onKeyDown} className={cn("relative flex min-w-0 flex-col gap-2 py-4", className)} style={style}>
      {items.map((item, i) => {
        const on = item.id === active;
        const entryClass = cn(
          "group/line relative z-10 -my-[13.5px] flex h-7 min-w-0 items-center gap-3 rounded-md pe-1 text-start outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        );
        const inner = (
          <>
            <span
              aria-hidden
              className={cn(
                "block h-px shrink-0 origin-left bg-foreground/20 transition-[scale,background-color] duration-[var(--su-dur-glide),160ms] ease-[var(--su-ease-glide),ease-out] rtl:origin-right motion-reduce:transition-none",
                "group-hover/line:scale-x-100 group-hover/line:bg-foreground group-focus-visible/line:scale-x-100 group-focus-visible/line:bg-foreground",
                on ? "scale-x-100 bg-foreground" : "scale-x-(--su-line-rest)",
              )}
              style={{ width: LINE, "--su-line-rest": REST } as CSSProperties}
            />
            <span
              className={cn(
                "min-w-0 truncate text-[13.5px] leading-5 transition-colors duration-150 ease-out motion-reduce:transition-none",
                "group-hover/line:text-foreground group-focus-visible/line:text-foreground",
                on ? "font-medium text-foreground" : "text-muted-foreground",
              )}
            >
              {item.label}
            </span>
          </>
        );
        const common = {
          "data-su-line-entry": "",
          "data-su-line-current": on ? "" : undefined,
          "aria-current": on ? (current === "true" ? true : current) : undefined,
          className: entryClass,
        };
        return (
          <div key={item.id} className="contents">
            {item.href ? (
              <a {...common} href={item.href} onClick={(e) => choose(item, e)}>
                {inner}
              </a>
            ) : (
              <button {...common} type="button" onClick={(e) => choose(item, e)}>
                {inner}
              </button>
            )}
            {i < items.length - 1 &&
              Array.from({ length: tickCount }, (_, t) => <span key={t} aria-hidden className="block h-px w-6 shrink-0 bg-foreground/20" />)}
          </div>
        );
      })}
    </nav>
  );
}
