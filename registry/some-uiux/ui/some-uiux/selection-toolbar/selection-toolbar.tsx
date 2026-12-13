"use client";
/** @registry name="selection-toolbar" type="ui" title="Selection toolbar" description="Select text and a toolbar floats above it with actions for that text: ask AI, explain, rewrite, quote, copy. Mouse, touch and keyboard selections all open it; Tab reaches it, arrows move along it, Escape puts focus and the selection back. The selection stays highlighted while you type a prompt in the toolbar." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/selection-toolbar.tsx @9e4685e.
 *
 * SelectionToolbar: watches selections inside `container` (pointer up, and selection keys: Shift with arrows, Home, End or
 * a select-all). A non-empty selection opens a role="toolbar" panel portaled above it (below when there is no room), placed
 * with the kit's computePosition and kept there on scroll, resize and when its own content changes size. It closes when the
 * selection collapses, on a press outside or on Escape. Keyboard: once it is open, Tab (from the page) moves into it; the
 * arrows, Home and End move between its buttons (one Tab stop); Escape closes it, restores the selection and returns focus.
 * Pressing a button does not steal the selection. While focus is inside (a prompt field, say) the toolbar holds the text it
 * opened with, and the CSS Custom Highlight API keeps the selected words painted. The toolbar content is yours: build it from
 * SelectionToolbarButton and SelectionToolbarSeparator, or pass a function of { text, close } to swap in a prompt field.
 * Motion: the kit's floating fade (--su-dur-fast); reduced motion: none.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { FLOAT_FADE, FLOAT_SURFACE, computePosition, fixedOrigin, portalHostFor, useExit } from "../use-floating";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface SelectionToolbarApi {
  /** The selected text, trimmed. */
  text: string;
  /** A copy of the selected range (still valid after the page selection moves on). */
  range: Range | null;
  /** Closes the toolbar. `restore` puts the selection back and focus where it was (Escape does this). */
  close: (restore?: boolean) => void;
}

export interface SelectionToolbarProps {
  /** Only selections inside this element open the toolbar. Default: anywhere on the page. */
  container?: RefObject<HTMLElement | null>;
  /** Accessible name of the toolbar. Default "Selection actions". */
  label?: string;
  /** Toolbar content, or a function of { text, range, close }. */
  children: ReactNode | ((api: SelectionToolbarApi) => ReactNode);
  /** Shortest selection (in characters, trimmed) that opens it. Default 1. */
  minLength?: number;
  /** Preferred side of the selection. Default "top". */
  side?: "top" | "bottom";
  onOpenChange?: (open: boolean) => void;
  /** The selected text, every time a new selection opens or moves the toolbar ("" when it closes). */
  onSelectionChange?: (text: string) => void;
  /** Stop watching selections. */
  disabled?: boolean;
  className?: string;
}

const Ctx = createContext<SelectionToolbarApi | null>(null);

/** The toolbar's text, range and close(), for anything rendered inside it. */
export function useSelectionToolbar(): SelectionToolbarApi {
  const api = useContext(Ctx);
  if (!api) throw new Error("useSelectionToolbar must be used inside SelectionToolbar");
  return api;
}

/** Highlight colour kept on the words while focus is in the toolbar (the page's own selection is gone by then). */
const HIGHLIGHT = `::highlight(su-selection){background-color:color-mix(in srgb,var(--su-accent,var(--primary)) 22%,transparent)}`;

const SELECT_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown", "a", "A"]);

/** The non-empty selection inside `root` (or anywhere when it is null), or null. Ignores selections inside `ignore`. */
export function readSelection(root: HTMLElement | null, ignore: HTMLElement | null, minLength = 1): { text: string; range: Range } | null {
  const sel = typeof window === "undefined" ? null : window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
  const range = sel.getRangeAt(0);
  const node = range.commonAncestorContainer;
  const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  if (!el || (root && !root.contains(el)) || (ignore && ignore.contains(el))) return null;
  // Text fields keep their own selection; the toolbar is for page text.
  if (el.closest("input, textarea")) return null;
  const text = sel.toString().trim();
  if (text.length < minLength) return null;
  return { text, range: range.cloneRange() };
}

/** Where the toolbar anchors: the first line of the selection when placed on top, the last when placed below. */
function anchorRect(range: Range, side: "top" | "bottom"): DOMRect {
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 || r.height > 0);
  const all = range.getBoundingClientRect();
  if (rects.length < 2) return all;
  const line = side === "top" ? rects[0]! : rects[rects.length - 1]!;
  // Centre over the whole selection's width, at the height of its first (or last) line.
  return new DOMRect(all.x, line.y, all.width, line.height);
}

/** Text selected on the page opens a toolbar of actions above it. */
export function SelectionToolbar({
  container,
  label = "Selection actions",
  children,
  minLength = 1,
  side = "top",
  onOpenChange,
  onSelectionChange,
  disabled = false,
  className,
}: SelectionToolbarProps) {
  const [sel, setSel] = useState<{ text: string; range: Range } | null>(null);
  const open = sel !== null && !disabled;
  const { mounted, closing } = useExit(open);
  const panel = useRef<HTMLDivElement>(null);
  const engaged = useRef(false);
  /** Tab has already moved focus into the toolbar for this selection; the next Tab from the page goes where it normally would. */
  const tabbed = useRef(false);
  const returnTo = useRef<HTMLElement | null>(null);
  const last = useRef<{ text: string; range: Range } | null>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [announce, setAnnounce] = useState("");
  // The last selection, kept through the exit fade after `sel` is cleared.
  const [kept, setKept] = useState<{ text: string; range: Range } | null>(null);
  const shown = sel ?? kept;

  const cb = useRef({ onOpenChange, onSelectionChange });
  const labelRef = useRef(label);
  useEffect(() => {
    cb.current = { onOpenChange, onSelectionChange };
    labelRef.current = label;
  });

  const selRef = useRef(sel);
  const commit = useCallback((next: { text: string; range: Range } | null) => {
    const prev = selRef.current;
    if (!prev && !next) return;
    if (prev && next && prev.text === next.text && prev.range.compareBoundaryPoints(Range.START_TO_START, next.range) === 0 && prev.range.compareBoundaryPoints(Range.END_TO_END, next.range) === 0) return;
    selRef.current = next;
    setSel(next);
    // A new selection (or none) earns one more Tab into the toolbar.
    tabbed.current = false;
    if (next) {
      last.current = next;
      setKept(next);
    }
    if (!prev !== !next) cb.current.onOpenChange?.(!!next);
    cb.current.onSelectionChange?.(next?.text ?? "");
  }, []);

  const clearHighlight = () => {
    if (typeof CSS !== "undefined" && "highlights" in CSS) CSS.highlights.delete("su-selection");
  };

  const close = useCallback(
    (restore = false) => {
      const current = last.current;
      const back = returnTo.current;
      engaged.current = false;
      returnTo.current = null;
      clearHighlight();
      commit(null);
      if (!restore || !current) return;
      // Focus first (focusing can move the selection), then put the words back under the selection.
      if (back?.isConnected) back.focus({ preventScroll: true });
      else (document.activeElement as HTMLElement | null)?.blur?.();
      const s = window.getSelection();
      s?.removeAllRanges();
      s?.addRange(current.range);
    },
    [commit],
  );

  // Watch selections: open on pointer up and on selection keys, close when the selection collapses.
  useEffect(() => {
    if (disabled) return;
    let raf = 0;
    let keyTimer: ReturnType<typeof setTimeout> | undefined;
    const check = (keyboard: boolean) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const next = readSelection(container?.current ?? null, panel.current, minLength);
        if (!next) {
          if (!engaged.current) commit(null);
          return;
        }
        engaged.current = false;
        // Every fresh selection gesture earns one Tab into the toolbar, even when it selects the same words again.
        tabbed.current = false;
        clearHighlight();
        // Say once, for a keyboard selection, that there is something to Tab to.
        setAnnounce(keyboard && !selRef.current ? `${labelRef.current} available. Press Tab to reach them.` : "");
        commit(next);
      });
    };
    const onPointerUp = (e: PointerEvent) => {
      if (panel.current?.contains(e.target as Node)) return;
      check(false);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (panel.current?.contains(e.target as Node)) return;
      if (!e.shiftKey && !((e.metaKey || e.ctrlKey) && (e.key === "a" || e.key === "A"))) return;
      if (!SELECT_KEYS.has(e.key)) return;
      clearTimeout(keyTimer);
      keyTimer = setTimeout(() => check(true), 120);
    };
    const onSelectionChange = () => {
      if (engaged.current) return;
      const s = window.getSelection();
      if (!s || s.isCollapsed) commit(null);
    };
    document.addEventListener("pointerup", onPointerUp);
    document.addEventListener("keyup", onKeyUp);
    document.addEventListener("selectionchange", onSelectionChange);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(keyTimer);
      document.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("selectionchange", onSelectionChange);
      // Turned off (or pointed elsewhere): let go of the selection it was showing.
      if (selRef.current) close();
    };
  }, [container, minLength, disabled, commit, close]);

  // While open: Tab from the page enters the toolbar, Escape closes it, a press outside closes it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const inside = panel.current?.contains(document.activeElement);
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
        return;
      }
      if (e.key === "Tab" && !e.shiftKey && !inside && !tabbed.current && !e.defaultPrevented) {
        const items = Array.from(panel.current?.querySelectorAll<HTMLElement>("[data-st-item]:not(:disabled)") ?? []);
        const first = items.find((b) => b.tabIndex === 0) ?? items[0] ?? panel.current?.querySelector<HTMLElement>("input, textarea, button, [tabindex='0']");
        if (!first) return;
        e.preventDefault();
        tabbed.current = true;
        first.focus({ preventScroll: true });
      }
    };
    const onDown = (e: PointerEvent) => {
      if (panel.current?.contains(e.target as Node)) return;
      if (engaged.current) close(false);
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, close]);

  // Place it before paint, and again on scroll, resize and when its content changes size.
  const place = useCallback(() => {
    const p = panel.current;
    const current = last.current;
    if (!p || !current) return;
    const r = anchorRect(current.range, side);
    if (r.width === 0 && r.height === 0) return;
    const at = computePosition({ x: r.x, y: r.y, width: r.width, height: r.height }, { width: p.offsetWidth, height: p.offsetHeight }, { width: window.innerWidth, height: window.innerHeight }, { side, align: "center", offset: 8 });
    const origin = fixedOrigin(p);
    setPos((prev) => (prev && prev.x === at.x - origin.x && prev.y === at.y - origin.y ? prev : { x: at.x - origin.x, y: at.y - origin.y }));
  }, [side]);

  useIsoLayoutEffect(() => {
    if (!mounted) {
      setPos(null);
      return;
    }
    setHost(portalHostFor(container?.current ?? null));
  }, [mounted, container]);

  useIsoLayoutEffect(() => {
    if (mounted && host) place();
  }, [mounted, host, sel, place]);

  useEffect(() => {
    if (!mounted || !host) return;
    const onMove = () => place();
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    const ro = typeof ResizeObserver === "undefined" || !panel.current ? null : new ResizeObserver(onMove);
    if (panel.current) ro?.observe(panel.current);
    return () => {
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
      ro?.disconnect();
    };
  }, [mounted, host, place]);

  // Focus entering the toolbar freezes the selection it opened with, and paints those words.
  const onFocus = (e: ReactFocusEvent<HTMLDivElement>) => {
    const from = e.relatedTarget as HTMLElement | null;
    if (!engaged.current) {
      engaged.current = true;
      if (from && !panel.current?.contains(from)) returnTo.current = from;
      const current = last.current;
      if (current && typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined") CSS.highlights.set("su-selection", new Highlight(current.range));
    }
  };

  // Focus leaving the toolbar for the page (Tab past it, Shift+Tab, a click that takes focus) closes it, leaving the selection
  // and focus where they are. Focus that drops to nothing (a button swapped for a prompt field) is checked a tick later.
  const onBlur = (e: ReactFocusEvent<HTMLDivElement>) => {
    const to = e.relatedTarget as Node | null;
    if (to) {
      if (!panel.current?.contains(to)) close(false);
      return;
    }
    // Switching windows keeps activeElement inside, so only a real departure (Tab past the end of the page) closes it.
    setTimeout(() => {
      const p = panel.current;
      if (p && !p.contains(document.activeElement)) close(false);
    }, 0);
  };

  // One Tab stop: the arrows, Home and End move between the buttons.
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(panel.current?.querySelectorAll<HTMLElement>("[data-st-item]:not(:disabled)") ?? []);
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    let to = -1;
    if (e.key === (rtl ? "ArrowLeft" : "ArrowRight")) to = (at + 1) % items.length;
    else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft")) to = (at - 1 + items.length) % items.length;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = items.length - 1;
    if (to < 0) return;
    e.preventDefault();
    items.forEach((b, i) => (b.tabIndex = i === to ? 0 : -1));
    items[to]?.focus();
  };

  // Keep exactly one item in the Tab order whenever the content changes.
  useIsoLayoutEffect(() => {
    const items = Array.from(panel.current?.querySelectorAll<HTMLElement>("[data-st-item]") ?? []);
    if (!items.length) return;
    const enabled = items.filter((b) => !(b as HTMLButtonElement).disabled);
    const stop = enabled.find((b) => b.tabIndex === 0) ?? enabled[0];
    items.forEach((b) => (b.tabIndex = b === stop ? 0 : -1));
  });

  const api: SelectionToolbarApi = { text: shown?.text ?? "", range: shown?.range ?? null, close };

  return (
    <>
      <span role="status" className="sr-only">
        {open ? announce : ""}
      </span>
      {mounted &&
        host &&
        shown &&
        createPortal(
          <Ctx.Provider value={api}>
            <style href="su-selection-highlight" precedence="default">
              {HIGHLIGHT}
            </style>
            <div
              ref={panel}
              role="toolbar"
              aria-label={label}
              aria-orientation="horizontal"
              data-state={closing ? "closed" : "open"}
              onFocus={onFocus}
              onBlur={onBlur}
              onKeyDown={onKeyDown}
              // A press on the toolbar's own surface must not clear the selection it acts on.
              onPointerDown={(e) => {
                if (!(e.target as Element).closest("input, textarea, [contenteditable='true']")) e.preventDefault();
              }}
              style={{ position: "fixed", left: pos?.x ?? 0, top: pos?.y ?? 0, visibility: pos ? undefined : "hidden" }}
              className={cn("z-[60] flex max-w-[calc(100vw-1rem)] items-center gap-0.5 p-1", FLOAT_SURFACE, FLOAT_FADE, className)}
            >
              {/* api.close reads refs only when it is called (an event), never while the render prop runs. */}
              {/* eslint-disable-next-line react-hooks/refs */}
              {typeof children === "function" ? children(api) : children}
            </div>
          </Ctx.Provider>,
          host,
        )}
    </>
  );
}

export interface SelectionToolbarButtonProps {
  label: string;
  icon?: ReactNode;
  /** Show the label next to the icon. Default true; false keeps it as the accessible name only. */
  showLabel?: boolean;
  /** Runs with the selected text. Return true to keep the toolbar open (e.g. to show a prompt field). */
  onSelect: (text: string, api: SelectionToolbarApi) => void | boolean;
  disabled?: boolean;
  className?: string;
}

/** A button in the toolbar. Closes the toolbar after it runs unless `onSelect` returns true. */
export function SelectionToolbarButton({ label, icon, showLabel = true, onSelect, disabled, className }: SelectionToolbarButtonProps) {
  const api = useSelectionToolbar();
  const iconOnly = !!icon && !showLabel;
  return (
    <Button
      data-st-item=""
      variant="ghost"
      size="sm"
      icon={icon}
      disabled={disabled}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      onClick={() => {
        const keep = onSelect(api.text, api);
        if (keep !== true) api.close(false);
      }}
      className={cn("text-foreground/80", className)}
    >
      {iconOnly ? undefined : label}
    </Button>
  );
}

/** A thin divider between groups of buttons. */
export function SelectionToolbarSeparator() {
  return <span role="separator" aria-orientation="vertical" className="mx-0.5 h-5 w-px flex-none bg-border" />;
}

export default SelectionToolbar;
