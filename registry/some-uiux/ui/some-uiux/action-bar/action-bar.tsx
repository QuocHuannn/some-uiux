"use client";
/** @registry name="action-bar" type="ui" title="Action bar" description="A floating bar for bulk actions on a selection: the count, a clear button and actions in an arrow-key toolbar. An action can hand back an undo; the bar then offers Undo for a few seconds, paused while you point at it or focus it. Escape clears the selection." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/action-bar.tsx @8385bba.
 *
 * ActionBar: rises from the bottom while `count` is above zero. It is a toolbar (role toolbar): one Tab stop, ArrowLeft
 * and ArrowRight (Home, End) move between its buttons, Escape clears the selection. An action's `onSelect` may return a
 * promise (its button spins, the others wait) and may return `{ message, undo }`: the bar then shows the message with an
 * Undo button for `undoTimeout` ms, a thin line counting down (paused while the pointer is on the bar or focus is in it),
 * announces it, and moves focus to Undo if focus was in the bar. When the bar goes away with focus inside, focus returns to
 * where it came from. Below 640px the action labels fold into their icons (they stay the accessible names).
 * Motion: rise and fade (--su-dur, ease-out), exit two thirds as long; reduced motion: fade only, no countdown line.
 */

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { useExit } from "../use-floating";

export interface ActionBarUndo {
  /** What happened, e.g. "Archived 3 files". */
  message: string;
  /** Puts it back. */
  undo: () => void;
}

export interface ActionBarAction {
  id: string;
  label: string;
  icon?: ReactNode;
  /** "danger" draws the action in red (delete, remove). */
  tone?: "default" | "danger";
  disabled?: boolean;
  /** Runs the action. Return (or resolve to) an undo to offer Undo. A promise spins the button while it runs. */
  onSelect: () => void | ActionBarUndo | Promise<void | ActionBarUndo>;
}

export interface ActionBarProps {
  /** How many items are selected; the bar shows while it is above zero (or an undo is on offer). */
  count: number;
  /** Clears the selection (the × button and Escape). */
  onClear: () => void;
  actions: ActionBarAction[];
  /** The word for one item; "file" reads "3 files selected". Default "item". */
  noun?: string;
  /** The plural when it is not noun + "s". */
  nounPlural?: string;
  /** How long Undo stays on offer, ms. Default 6000. */
  undoTimeout?: number;
  /** "fixed" sits at the bottom of the window; "absolute" at the bottom of the nearest positioned parent. Default "fixed". */
  position?: "fixed" | "absolute";
  /** Escape anywhere outside a text field clears the selection. Default true. */
  escapeClears?: boolean;
  /** Names the toolbar. Default "Bulk actions". */
  "aria-label"?: string;
  className?: string;
}

const X = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="m5 5 6 6m0-6-6 6" />
  </svg>
);
const UndoGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5.5 3.5 2.75 6.25 5.5 9" />
    <path d="M3 6.25h6.25a3.75 3.75 0 0 1 0 7.5H7" />
  </svg>
);

/** Escape there belongs to the control: a text field, a select, or something inside a dialog, menu or listbox. */
const ownsEscape = (el: Element | null) =>
  !!el &&
  (el.matches("input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=reset],[type=range],[type=color]), textarea, select, [contenteditable=''], [contenteditable='true']") ||
    !!el.closest("[role=dialog], dialog[open], [role=menu], [role=listbox]"));

/** "1 file", "3 files". */
export function countLabel(count: number, noun = "item", plural = `${noun}s`) {
  return `${count} ${count === 1 ? noun : plural}`;
}

/** A floating toolbar for bulk actions on a selection, with Undo after an action that can be undone. */
export function ActionBar({
  count,
  onClear,
  actions,
  noun = "item",
  nounPlural,
  undoTimeout = 6000,
  position = "fixed",
  escapeClears = true,
  "aria-label": label = "Bulk actions",
  className,
}: ActionBarProps) {
  const [undo, setUndo] = useState<ActionBarUndo | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [stop, setStop] = useState(0);
  const bar = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const cameFrom = useRef<HTMLElement | null>(null);
  const focusUndo = useRef(false);
  const id = useId();
  const open = count > 0 || !!undo;
  const { mounted, closing } = useExit(open);
  // The last count above zero, so the text does not flash "0 items" during the exit.
  const [shownCount, setShownCount] = useState(count);
  if (count > 0 && count !== shownCount) setShownCount(count);

  const buttons = () => [...(bar.current?.querySelectorAll<HTMLButtonElement>("[data-bar-item]:not(:disabled)") ?? [])];
  const allItems = () => [...(bar.current?.querySelectorAll<HTMLButtonElement>("[data-bar-item]") ?? [])];
  // Set before Undo, Dismiss, Clear or Escape remove the focused button: after the render, focus goes to the bar's first
  // button if it is still up, else back where it came from (by then the removed button has already dropped it to body).
  const refocus = useRef(false);
  const holdFocus = () => {
    if (bar.current?.contains(document.activeElement)) refocus.current = true;
  };
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    const first = open ? buttons()[0] : undefined;
    if (first) first.focus({ preventScroll: true });
    else if (cameFrom.current?.isConnected) cameFrom.current.focus({ preventScroll: true });
  });

  // Announce the selection as it changes (not on the first render).
  const firstCount = useRef(true);
  useEffect(() => {
    if (firstCount.current) {
      firstCount.current = false;
      return;
    }
    if (count > 0) setAnnounce(`${countLabel(count, noun, nounPlural)} selected`);
  }, [count, noun, nounPlural]);

  // Leaving with focus inside: put it back where it came from.
  useEffect(() => {
    if (open || !bar.current?.contains(document.activeElement)) return;
    const back = cameFrom.current;
    if (back?.isConnected) back.focus({ preventScroll: true });
    else (document.activeElement as HTMLElement | null)?.blur();
  }, [open]);

  // Escape clears, unless it belongs to a field, menu or dialog.
  useEffect(() => {
    if (!open || !escapeClears) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const inBar = bar.current?.contains(document.activeElement);
      if (!inBar && ownsEscape(document.activeElement)) return;
      e.preventDefault();
      if (inBar) refocus.current = true;
      if (undo) setUndo(null);
      else onClear();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, escapeClears, undo, onClear]);

  // The undo countdown: one linear animation on the line is the timer, so pausing it pauses both.
  useEffect(() => {
    const el = line.current;
    if (!undo || !el || typeof el.animate !== "function") return;
    const anim = el.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: undoTimeout, easing: "linear", fill: "forwards" });
    anim.onfinish = () => setUndo(null);
    const host = bar.current;
    const pause = () => anim.pause();
    const onFocusOut = (e: FocusEvent) => !host?.contains(e.relatedTarget as Node) && play();
    const play = () => {
      if (host?.matches(":hover") || host?.contains(document.activeElement)) return;
      anim.play();
    };
    host?.addEventListener("pointerenter", pause);
    host?.addEventListener("pointerleave", play);
    host?.addEventListener("focusin", pause);
    host?.addEventListener("focusout", onFocusOut);
    if (host?.contains(document.activeElement)) pause();
    return () => {
      anim.cancel();
      host?.removeEventListener("pointerenter", pause);
      host?.removeEventListener("pointerleave", play);
      host?.removeEventListener("focusin", pause);
      host?.removeEventListener("focusout", onFocusOut);
    };
  }, [undo, undoTimeout]);

  useEffect(() => {
    if (!undo || !focusUndo.current) return;
    focusUndo.current = false;
    bar.current?.querySelector<HTMLButtonElement>("[data-bar-undo]")?.focus({ preventScroll: true });
  }, [undo]);

  const run = async (a: ActionBarAction) => {
    if (busy || a.disabled) return;
    // Keyboard users land on Undo; a mouse press leaves focus alone (the pointer on the bar already pauses the countdown).
    const active = document.activeElement;
    const inBar = !!active && !!bar.current?.contains(active) && active.matches(":focus-visible");
    let result: void | ActionBarUndo;
    try {
      const out = a.onSelect();
      if (out instanceof Promise) {
        setBusy(a.id);
        result = await out;
      } else result = out;
    } finally {
      setBusy(null);
    }
    if (result && typeof result === "object" && "undo" in result) {
      focusUndo.current = inBar;
      setStop(0);
      setUndo(result);
      setAnnounce(`${result.message}. Undo available.`);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = buttons();
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    let to = -1;
    if (e.key === (rtl ? "ArrowLeft" : "ArrowRight")) to = (at + 1) % items.length;
    else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft")) to = (at - 1 + items.length) % items.length;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = items.length - 1;
    if (to < 0) return;
    e.preventDefault();
    setStop(allItems().indexOf(items[to]!));
    items[to]?.focus();
  };

  // Roving tabindex: one stop, kept on the last button focused; when that one is disabled (busy), the first enabled one.
  const flags = undo ? [false, false] : [!!busy, ...actions.map((a) => !!a.disabled || (!!busy && busy !== a.id))];
  const stopAt = flags[stop] === false ? stop : flags.indexOf(false);
  const tabStop = (i: number, _n?: number) => (i === stopAt ? 0 : -1);

  const itemClass = "max-sm:w-8 max-sm:px-0 max-sm:pointer-coarse:w-10";
  const danger = "text-red-700 not-disabled:hover:bg-red-500/[0.09] not-disabled:hover:text-red-700 dark:text-red-300 dark:not-disabled:hover:bg-red-500/15 dark:not-disabled:hover:text-red-300";

  const body = undo ? (
    <>
      <span className="min-w-0 flex-1 truncate px-2 text-[13px] text-foreground">{undo.message}</span>
      <Button data-bar-item="" data-bar-undo="" variant="secondary" size="sm" tabIndex={tabStop(0, 2)} icon={<UndoGlyph />} onClick={() => {
        const u = undo;
        holdFocus();
        setUndo(null);
        u.undo();
        setAnnounce("Undone");
      }}>
        Undo
      </Button>
      <Button data-bar-item="" variant="ghost" size="sm" tabIndex={tabStop(1, 2)} aria-label="Dismiss" icon={<X />} onClick={() => {
        holdFocus();
        setUndo(null);
      }} />
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-4 bottom-[3px] h-0.5 overflow-hidden rounded-full motion-reduce:invisible">
        <span ref={line} className="block h-full w-full origin-left bg-[color-mix(in_srgb,var(--foreground)_28%,transparent)]" />
      </span>
    </>
  ) : (
    <>
      <Button data-bar-item="" variant="ghost" size="sm" tabIndex={tabStop(0, actions.length + 1)} aria-label="Clear selection" icon={<X />} onClick={() => {
        holdFocus();
        onClear();
      }} disabled={!!busy} />
      <span className="flex-none pr-1 pl-0.5 text-[13px] font-medium whitespace-nowrap tabular-nums">
        {countLabel(shownCount, noun, nounPlural)}
        <span className="max-sm:sr-only"> selected</span>
      </span>
      <span aria-hidden="true" className="mx-1 h-5 w-px flex-none bg-border" />
      <span className="flex min-w-0 items-center gap-0.5">
        {actions.map((a, i) => (
          <Button
            key={a.id}
            data-bar-item=""
            variant="ghost"
            size="sm"
            tabIndex={tabStop(i + 1, actions.length + 1)}
            icon={a.icon}
            loading={busy === a.id}
            disabled={a.disabled || (!!busy && busy !== a.id)}
            aria-label={a.icon ? a.label : undefined}
            onClick={() => void run(a)}
            className={cn(a.icon && itemClass, a.tone === "danger" && danger)}
          >
            <span className={cn(a.icon && "max-sm:hidden")}>{a.label}</span>
          </Button>
        ))}
      </span>
    </>
  );

  return (
    <>
      <span role="status" className="sr-only">
        {announce}
      </span>
      {mounted && (
        <div className={cn("pointer-events-none inset-x-0 z-50 flex justify-center px-2", position === "fixed" ? "fixed bottom-[max(1rem,env(safe-area-inset-bottom))]" : "absolute bottom-4")}>
          <div
            ref={bar}
            id={id}
            role="toolbar"
            aria-label={label}
            aria-orientation="horizontal"
            data-state={closing ? "closed" : "open"}
            onKeyDown={onKeyDown}
            onFocus={(e) => {
              const from = e.relatedTarget as HTMLElement | null;
              if (from && !e.currentTarget.contains(from)) cameFrom.current = from;
              const target: EventTarget = e.target;
              const i = allItems().findIndex((b) => b === target);
              if (i >= 0) setStop(i);
            }}
            className={cn(
              "pointer-events-auto relative flex h-11 max-w-full min-w-0 items-center gap-1 rounded-xl bg-popover p-1.5 text-popover-foreground",
              "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_16px_40px_-12px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.08)]",
              "transition-[opacity,translate] duration-(--su-dur) ease-(--su-ease-out) starting:translate-y-2 starting:opacity-0",
              "data-[state=closed]:pointer-events-none data-[state=closed]:translate-y-2 data-[state=closed]:opacity-0 data-[state=closed]:duration-[calc(var(--su-dur)*.67)]",
              "motion-reduce:translate-y-0 motion-reduce:starting:translate-y-0 motion-reduce:data-[state=closed]:translate-y-0",
              undo ? "w-[min(26rem,100%)]" : "",
              className,
            )}
          >
            {body}
          </div>
        </div>
      )}
    </>
  );
}
