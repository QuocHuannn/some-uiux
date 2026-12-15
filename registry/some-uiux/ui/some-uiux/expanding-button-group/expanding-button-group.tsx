"use client";
/** @registry name="expanding-button-group" type="ui" title="Expanding Button Group" description="A compact pill of icon buttons where one action always shows its label: the one you point at or focus takes the label over while its neighbours slide aside, and an action can confirm in place with a drawn check and a past-tense word. On touch the first tap reveals the label and the second runs it." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/expanding-button-group/expanding-button-group.tsx via https://uiarc.dev/r/expanding-button-group.json (fetched 2026-12-15).

/**
 * ExpandingButtonGroup: a role="toolbar" (one Tab stop, arrows, Home and End) of icon buttons. One action is always
 * expanded: `defaultExpanded`, else the first enabled one. Pointing at another (a few px inside it, so a resting
 * pointer on a boundary never flips) or focusing it from the keyboard moves the label there; it comes back when the
 * pointer and focus leave. The label opens as a grid column from 0fr to 1fr on the glide curve, so the icon never moves
 * and the neighbours slide; a change mid-way reverses from where it is. `onSelect` may return a promise (the icon
 * breathes while it runs) and false or a rejection to skip the confirmation; with `doneLabel` the icon draws a check
 * and the word becomes the past tense for `confirmDuration`, announced politely. Disabled actions stay focusable and
 * still reveal their label. Reduced motion: the label appears at once, no draw, no breathing.
 */

import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";

export type ExpandingButtonGroupSize = "sm" | "md";

export interface ExpandingButtonGroupItem {
  /** Stable key, also passed to onAction. */
  id: string;
  /** The label once expanded, and the accessible name. A short verb: "Archive". */
  label: string;
  /** The icon shown collapsed; sized by the group. */
  icon: ReactNode;
  /** Runs the action. Return false, or reject, to skip the confirmation. A promise keeps the button busy until it settles. */
  onSelect?: () => void | boolean | Promise<void | boolean>;
  /** The past tense shown after the action, e.g. "Archived"; the icon becomes a check. Omit for actions that open something. */
  doneLabel?: string;
  /** "danger" colours it red while expanded, for Delete. */
  tone?: "neutral" | "danger";
  /** Dimmed and inert, but focusable and still reveals its label. */
  disabled?: boolean;
}

export interface ExpandingButtonGroupProps {
  items: readonly ExpandingButtonGroupItem[];
  /** Names the toolbar, e.g. "Message actions". */
  label: string;
  /** 28px or 36px buttons (36 / 40 on touch screens). Default "md". */
  size?: ExpandingButtonGroupSize;
  /** The action whose label shows at rest. Default: the first enabled one. */
  defaultExpanded?: string | null;
  /** Called with the id whenever an action runs, before its own onSelect. */
  onAction?: (id: string) => void;
  /** How long the confirmation stays, ms. Default 1400. */
  confirmDuration?: number;
  className?: string;
}

/** Pixels the pointer must travel into a neighbour before the label moves to it. */
const HYSTERESIS = 4;

const DrawnCheck = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-full">
    <path className="su-m-stroke" pathLength={1} d="M3 8.5 6.5 12 13 4.5" />
  </svg>
);

export function ExpandingButtonGroup({ items, label, size = "md", defaultExpanded = null, onAction, confirmDuration = 1400, className }: ExpandingButtonGroupProps) {
  const root = useRef<HTMLDivElement>(null);
  const [intent, setIntent] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; seq: number } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [focused, setFocused] = useState<string | null>(null);

  // What the pointer and keyboard are doing right now, so leave and blur can fall back correctly.
  const pointerOver = useRef<string | null>(null);
  const pointerAt = useRef<{ x: number; y: number } | null>(null);
  const keyFocus = useRef<string | null>(null);
  const touchOpen = useRef<string | null>(null);
  const press = useRef<{ id: string; kind: string; wasExpanded: boolean } | null>(null);
  const doneRef = useRef<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const mounted = useRef(true);
  const seq = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      window.clearTimeout(timer.current);
    };
  }, []);

  const has = (id: string | null) => !!id && items.some((i) => i.id === id);
  const firstEnabled = items.find((i) => !i.disabled)?.id ?? items[0]?.id ?? null;
  const restId = has(defaultExpanded) ? defaultExpanded : firstEnabled;
  const expandedId = has(intent) ? intent : restId;
  const tabStop = has(focused) ? focused : restId;

  // A tap outside closes a label opened by a first tap.
  useEffect(() => {
    if (!intent || touchOpen.current !== intent) return;
    const onDown = (e: globalThis.PointerEvent) => {
      if (root.current?.contains(e.target as Node)) return;
      touchOpen.current = null;
      setIntent(doneRef.current ?? keyFocus.current);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [intent]);

  const confirm = useCallback(
    (item: ExpandingButtonGroupItem) => {
      window.clearTimeout(timer.current);
      seq.current += 1;
      doneRef.current = item.id;
      setDone({ id: item.id, seq: seq.current });
      // A zero-width space on alternate runs, so the same word is announced again.
      setAnnouncement(`${item.doneLabel}${seq.current % 2 ? "" : "\u200b"}`);
      timer.current = window.setTimeout(() => {
        doneRef.current = null;
        setDone(null);
        // Collapse unless the pointer or the keyboard is still on it.
        if (pointerOver.current !== item.id && keyFocus.current !== item.id) {
          if (touchOpen.current === item.id) touchOpen.current = null;
          setIntent((cur) => (cur === item.id ? (pointerOver.current ?? keyFocus.current) : cur));
        }
      }, confirmDuration);
    },
    [confirmDuration],
  );

  const activate = async (item: ExpandingButtonGroupItem) => {
    if (item.disabled || busy === item.id || doneRef.current === item.id) return;
    setIntent(item.id);
    onAction?.(item.id);
    let result: void | boolean;
    try {
      const pending = item.onSelect?.();
      if (pending instanceof Promise) {
        setBusy(item.id);
        result = await pending;
      } else result = pending;
    } catch {
      result = false;
    } finally {
      if (mounted.current) setBusy((cur) => (cur === item.id ? null : cur));
    }
    if (!mounted.current || result === false || !item.doneLabel) return;
    confirm(item);
  };

  const onItemClick = (item: ExpandingButtonGroupItem) => {
    const last = press.current;
    press.current = null;
    // Touch has no hover: the first tap opens the label, the second runs it. An item already showing its label runs at once.
    if (last && last.id === item.id && last.kind === "touch" && !last.wasExpanded) {
      touchOpen.current = item.id;
      setIntent(item.id);
      return;
    }
    if (last?.kind === "touch") touchOpen.current = item.id;
    void activate(item);
  };

  const onItemFocus = (item: ExpandingButtonGroupItem, e: FocusEvent<HTMLButtonElement>) => {
    setFocused(item.id);
    // Only keyboard focus expands; a click or a tap has its own path and would otherwise leave the label open.
    let visible = true;
    try {
      visible = e.currentTarget.matches(":focus-visible");
    } catch {
      /* older engines expand on any focus */
    }
    if (!visible) return;
    keyFocus.current = item.id;
    setIntent(item.id);
  };

  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (root.current?.contains(e.relatedTarget as Node | null)) return;
    keyFocus.current = null;
    touchOpen.current = null;
    setIntent(pointerOver.current ?? doneRef.current);
  };

  // Hover follows real pointer movement only: a button that slides under a resting pointer must not take over.
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const at = pointerAt.current;
    if (at && Math.abs(at.x - e.clientX) < 1 && Math.abs(at.y - e.clientY) < 1) return;
    pointerAt.current = { x: e.clientX, y: e.clientY };
    const button = (e.target as HTMLElement).closest<HTMLElement>("[data-ebg-item]");
    const id = button?.dataset.id;
    if (!button || !id || id === pointerOver.current) return;
    if (pointerOver.current) {
      const box = button.getBoundingClientRect();
      if (e.clientX < box.left + HYSTERESIS || e.clientX > box.right - HYSTERESIS) return;
    }
    pointerOver.current = id;
    setIntent(id);
  };

  const onPointerLeave = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    pointerAt.current = null;
    pointerOver.current = null;
    setIntent(doneRef.current ?? keyFocus.current);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-ebg-item]") ?? []);
    const i = list.findIndex((b) => b === document.activeElement);
    if (i < 0) return;
    const rtl = getComputedStyle(root.current!).direction === "rtl";
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const last = list.length - 1;
    const to = e.key === fwd ? (i === last ? 0 : i + 1) : e.key === back ? (i === 0 ? last : i - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    list[to]!.focus();
  };

  const md = size === "md";

  return (
    <div
      ref={root}
      role="toolbar"
      aria-label={label}
      aria-orientation="horizontal"
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={cn(
        "relative isolate inline-flex max-w-full flex-none items-center gap-0.5 rounded-full bg-card p-[3px] shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)] dark:bg-[color-mix(in_srgb,var(--muted)_55%,var(--card))]",
        className,
      )}
    >
      <MotionStyle />
      {items.map((item) => {
        const expanded = expandedId === item.id;
        const showDone = done?.id === item.id && !!item.doneLabel;
        const isBusy = busy === item.id;
        const danger = item.tone === "danger";
        return (
          <button
            key={item.id}
            type="button"
            data-ebg-item=""
            data-id={item.id}
            data-expanded={expanded || undefined}
            data-state={showDone ? "done" : "idle"}
            aria-label={item.label}
            aria-disabled={item.disabled || undefined}
            aria-busy={isBusy || undefined}
            tabIndex={tabStop === item.id ? 0 : -1}
            onPointerDown={(e) => {
              press.current = { id: item.id, kind: e.pointerType, wasExpanded: expandedId === item.id };
            }}
            onClick={() => onItemClick(item)}
            onFocus={(e) => onItemFocus(item, e)}
            className={cn(
              "relative inline-flex flex-none cursor-pointer items-center overflow-hidden rounded-full font-medium whitespace-nowrap text-muted-foreground select-none touch-manipulation",
              "transition-[color,background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
              "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
              md ? "h-9 min-w-9 ps-2.5 text-[13.5px] pointer-coarse:h-10 pointer-coarse:min-w-10 pointer-coarse:ps-3" : "h-7 min-w-7 ps-[7px] text-[12.5px] pointer-coarse:h-9 pointer-coarse:min-w-9 pointer-coarse:ps-[11px]",
              "hover:text-foreground",
              expanded && "bg-[color-mix(in_srgb,var(--muted)_80%,transparent)] text-foreground dark:bg-muted",
              expanded && danger && "bg-red-500/[0.09] text-red-700 hover:text-red-700 dark:bg-red-500/15 dark:text-red-300 dark:hover:text-red-300",
              showDone && !danger && "bg-emerald-500/[0.1] dark:bg-emerald-500/15",
              isBusy && "cursor-progress",
              "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
            )}
          >
            <span
              key={showDone ? `done-${done?.seq}` : "icon"}
              aria-hidden="true"
              data-su-m={showDone ? "draw" : undefined}
              className={cn(
                "relative grid flex-none place-items-center [&_svg]:size-full",
                md ? "size-4" : "size-3.5",
                "transition-transform duration-(--su-dur) ease-(--su-ease-spring) in-[[data-ebg-item]:active:not([aria-disabled=true])]:scale-[.86] motion-reduce:transition-none motion-reduce:in-[[data-ebg-item]:active]:scale-none",
                showDone && !danger && "text-emerald-600 dark:text-emerald-400",
                isBusy && "animate-[su-expanding-button-group-busy_1.1s_ease-in-out_infinite] motion-reduce:animate-none motion-reduce:opacity-60",
              )}
            >
              {showDone ? <DrawnCheck /> : item.icon}
            </span>
            {/* The label column opens from 0fr to 1fr: the icon stays put and the neighbours slide. */}
            <span
              aria-hidden="true"
              className={cn(
                "grid transition-[grid-template-columns,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
                expanded ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0",
              )}
            >
              <span className="min-w-0 overflow-hidden">
                <span className={cn("inline-grid text-start", md ? "ps-[7px] pe-3.5" : "ps-[5px] pe-[11px]")}>
                  <span className="invisible col-start-1 row-start-1">{item.label}</span>
                  {item.doneLabel && <span className="invisible col-start-1 row-start-1">{item.doneLabel}</span>}
                  <span key={showDone ? `d-${done?.seq}` : "l"} className={cn("col-start-1 row-start-1", showDone && "su-m-text")}>
                    {showDone ? item.doneLabel : item.label}
                  </span>
                </span>
              </span>
            </span>
          </button>
        );
      })}
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}

export default ExpandingButtonGroup;
