"use client";
/** @registry part-of="blocked-button" */
/* Adapted from Malay146/uibrik (MIT, Copyright (c) 2026 uibrik) components/disabled-reason/disabled-reason.tsx at 5752467.
   The hover and focus hint follows knowns-dev/knowns-ui (MIT, Copyright (c) 2026 Knowns Lab) registry/knowns/ui/knowns/locked-action.tsx at 2c20881.
   Rewritten for some-uiux as a hook that any submit control can use: several reasons in order, the reason travels to the
   field that needs work and stays until it is fixed, and it is always in the button's description. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type DOMAttributes, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { FLOAT_FADE, useFloating } from "../use-floating";

export interface Blocker {
  /** What to do about it, as an instruction: "Add a phone number". */
  reason: string;
  /** The control that fixes it: its id, a ref, or a function. A group (a radio group, a fieldset) sends focus to its first control. */
  target?: string | RefObject<HTMLElement | null> | (() => HTMLElement | null);
}

/** So a list can be written inline: `[!name && { reason: "Add your name", target: "name" }]`. */
export type BlockerEntry = Blocker | false | null | undefined | "" | 0;

export interface BlockersOptions {
  blockers: readonly BlockerEntry[];
  /** Called when the control is pressed while something is in the way. */
  onBlocked?: (blocker: Blocker) => void;
  /** Read out when the last reason goes away after a press. */
  readyText?: string;
  /** Said before the reasons in the control's description. */
  describe?: string;
}

const CONTROLS = "input:not([type=hidden]), select, textarea, button, a[href], [tabindex]:not([tabindex='-1'])";

/** The element that can take focus for a target, or null when there is none on the page (or it is disabled). */
export function controlOf(target: Blocker["target"]): HTMLElement | null {
  const el = typeof target === "string" ? document.getElementById(target) : typeof target === "function" ? target() : (target?.current ?? null);
  if (!el) return null;
  const all = el.matches(CONTROLS) ? [el] : [...el.querySelectorAll<HTMLElement>(CONTROLS)];
  // tabIndex: in a group of roving buttons only the current one is a stop.
  const usable = all.filter((n) => n.tabIndex >= 0 && !n.matches(":disabled") && n.getClientRects().length > 0);
  // In a radio group the checked one is the stop, so arrows go on from there.
  return usable.find((n) => n.matches(":checked[type=radio]")) ?? usable[0] ?? null;
}

const both = <E,>(yours: ((e: E) => void) | undefined, ours: (e: E) => void) => (yours ? (e: E) => (yours(e), ours(e)) : ours);
/** Your own handlers and the ones in `controlProps`, for a control that takes props from outside. Spread it after `controlProps`. */
export function joinHandlers<T extends HTMLElement>(yours: DOMAttributes<T>, ours: Required<Pick<DOMAttributes<T>, "onPointerEnter" | "onPointerLeave" | "onFocus" | "onKeyDown">>) {
  return {
    onPointerEnter: both(yours.onPointerEnter, ours.onPointerEnter),
    onPointerLeave: both(yours.onPointerLeave, ours.onPointerLeave),
    onFocus: both(yours.onFocus, ours.onFocus),
    onKeyDown: both(yours.onKeyDown, ours.onKeyDown),
  };
}

const andMore = (n: number) => (n === 1 ? "1 more thing after this" : `${n} more things after this`);

/**
 * Keeps a control pressable while something is missing, and explains what. Spread `controlProps` on the button, call
 * `attempt()` first in its click handler (true means: blocked, and handled), and render `hint` next to it.
 */
export function useBlockers<T extends HTMLElement = HTMLButtonElement>({ blockers, onBlocked, readyText = "Ready", describe = "Not ready yet." }: BlockersOptions) {
  const id = useId();
  const list = blockers.filter((b): b is Blocker => !!b);
  const first = list[0];
  const blocked = !!first;
  const control = useRef<T | null>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [open, setOpen] = useState(false);
  // What the hint says stays put while it fades out.
  const [tip, setTip] = useState({ reason: "", more: 0, away: false, turn: 0 });
  const [said, setSaid] = useState("");
  const [told, setTold] = useState(false);
  const [was, setWas] = useState(blocked);
  if (was !== blocked) {
    setWas(blocked);
    setSaid(!blocked && told ? readyText : "");
    setTold(false);
  }
  // Fixed: the hint goes on the render that fixes it, and so does what was read out about it.
  const stands = (reason: string) => list.some((b) => b.reason === reason);
  if (open && !stands(tip.reason)) setOpen(false);
  else if (open && tip.more !== list.length - 1) setTip({ ...tip, more: list.length - 1 });
  if (blocked && said && !stands(said.replace("\u200b", ""))) setSaid("");

  const { floatingRef, style, placement, portalHost, closing, ready } = useFloating<HTMLElement, HTMLSpanElement>({ open, side: tip.away ? "bottom" : "top", align: tip.away ? "start" : "center", offset: 8, anchor: () => anchor.current });

  const show = (el: HTMLElement | null, away: boolean) => {
    if (!first || !el) return;
    clearTimeout(timer.current);
    anchor.current = el;
    setTip((t) => ({ reason: first.reason, more: list.length - 1, away, turn: t.turn + 1 }));
    setOpen(true);
  };
  const hide = () => {
    clearTimeout(timer.current);
    setOpen(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // It leaves with Escape, and when focus leaves the element it is about.
  useEffect(() => {
    const el = anchor.current;
    if (!open || !el) return;
    const key = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const out = () => setOpen(false);
    document.addEventListener("keydown", key);
    el.addEventListener("blur", out);
    return () => {
      document.removeEventListener("keydown", key);
      el.removeEventListener("blur", out);
    };
  }, [open, tip.turn]);

  // The reason travels from the button to the field it is about.
  const flown = useRef(0);
  useLayoutEffect(() => {
    const el = floatingRef.current;
    const from = control.current;
    if (!ready || !tip.away || !el || !from || flown.current === tip.turn) return;
    flown.current = tip.turn;
    if (prefersReducedMotion() || typeof el.animate !== "function") return;
    const a = from.getBoundingClientRect();
    const b = el.getBoundingClientRect();
    const run = el.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top - b.top}px) scale(.94)` }, { transform: "none" }], { duration: MOTION.travel, easing: EASE.out });
    run.finished?.catch(() => {});
  });

  const attempt = (): boolean => {
    if (!first) return false;
    const button = control.current;
    onBlocked?.(first);
    setTold(true);
    // A zero-width space on alternate presses, so the same reason is read again.
    setSaid((s) => `${first.reason}${s.endsWith("\u200b") ? "" : "\u200b"}`);
    const to = controlOf(first.target);
    if (to) {
      to.focus({ preventScroll: true });
      const r = to.getBoundingClientRect();
      // Room for the label above and the hint below.
      if (r.top < 64 || r.bottom > window.innerHeight - 96) to.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
      show(to, true);
    } else {
      // Safari does not focus a button on press; the hint leaves with the focus, so give it some.
      button?.focus({ preventScroll: true });
      show(button, false);
      if (button && !prefersReducedMotion()) button.animate?.([0, -4, 3, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: MOTION.slow, easing: EASE.out });
    }
    return true;
  };

  const controlProps = {
    ref: control,
    "aria-disabled": blocked || undefined,
    "aria-describedby": blocked ? `${id}-why` : undefined,
    onPointerEnter: (e: PointerEvent<T>) => {
      if (!blocked || open || e.pointerType === "touch") return;
      const el = e.currentTarget;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => show(el, false), 300);
    },
    onPointerLeave: (e: PointerEvent<T>) => {
      clearTimeout(timer.current);
      if (anchor.current === e.currentTarget && !e.currentTarget.matches(":focus-visible")) hide();
    },
    onFocus: (e: FocusEvent<T>) => {
      if (blocked && e.currentTarget.matches(":focus-visible")) show(e.currentTarget, false);
    },
    onKeyDown: (e: KeyboardEvent<T>) => {
      // A held Enter presses again and again; once is enough.
      if (blocked && e.key === "Enter" && e.repeat) e.preventDefault();
    },
  };

  const hint: ReactNode = (
    <>
      <span id={`${id}-why`} hidden>
        {first ? `${describe} ${first.reason}.${list.length > 1 ? ` ${andMore(list.length - 1)}.` : ""}` : ""}
      </span>
      <span role="status" className="sr-only">
        {said}
      </span>
      {portalHost &&
        createPortal(
          <span
            ref={floatingRef}
            aria-hidden="true"
            data-slot="blocker-hint"
            data-side={placement}
            data-state={closing ? "closed" : "open"}
            style={style}
            className={cn(
              "pointer-events-none z-[70] block w-max max-w-64 rounded-[min(9px,calc(var(--radius,1rem)*99))] bg-foreground px-2.5 py-1.5 text-[12.5px] leading-snug font-medium text-background",
              "shadow-[0_6px_20px_-8px_rgb(0_0_0/0.35)] forced-colors:outline-1 forced-colors:outline-solid forced-colors:outline-[CanvasText]",
              FLOAT_FADE,
            )}
          >
            {tip.reason}
            {tip.more > 0 && <span className="mt-0.5 block text-[12px] font-normal text-background/70">{andMore(tip.more)}</span>}
          </span>,
          portalHost,
        )}
    </>
  );

  return { list, first, blocked, attempt, controlProps, hint };
}
