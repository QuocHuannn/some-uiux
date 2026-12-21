"use client";
/** @registry name="tour" type="ui" title="Tour" description="A product tour: the page dims around one element at a time and a card beside it explains it, with Back, Next, a step count and dots. Modal on the native dialog (focus stays in the card, Escape ends it), scrolls each target into view and follows scrolling and resizing." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/tour.tsx @8385bba;
 * the card kept whole on small phone screens follows @f8a0bcd.
 *
 * Tour: a modal <dialog> the size of the window, so the page behind is inert, Tab stays in the card and Escape ends the
 * tour (when `dismissible`). Inside it a spotlight (a rounded box with a dimming shadow around it) sits over the step's
 * target and the card sits beside it, placed like a popover (preferred side, flips, kept on screen; left and right fall
 * back to below on narrow screens). A step without a target, or whose target is missing, shows the card centred on a
 * full dim. Each step scrolls its target into view if it is not, and the spotlight and card follow scrolling, resizing
 * and changes in the target's size. Focus starts on Next and stays there from step to step, a polite live region reads
 * each new step, ArrowLeft and ArrowRight go back and on, and focus returns to where it was when the tour ends.
 * Motion: the spotlight and the card glide to the next step (--su-dur-slow, ease-in-out), the whole tour fades in and
 * out; reduced motion: no glide, no smooth scroll, a plain fade.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { computePosition, type FloatingAlign, type FloatingSide } from "../use-floating";

export interface TourStep {
  /** The element to point at: a CSS selector, a ref, or a function returning it. Leave it out for a centred card. */
  target?: string | RefObject<HTMLElement | null> | (() => HTMLElement | null) | null;
  title: ReactNode;
  description?: ReactNode;
  /** Anything else in the card, under the description (an image, a list). */
  content?: ReactNode;
  /** Side of the target the card prefers. Default "bottom". */
  side?: FloatingSide;
  align?: FloatingAlign;
  /** Room around the target inside the spotlight, px. Default the tour's `spotlightPadding`. */
  padding?: number;
}

export interface TourProps {
  steps: TourStep[];
  /** Whether the tour is running. Controlled. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The current step, 0-based. Controlled. */
  step?: number;
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  /** Done on the last step. */
  onComplete?: () => void;
  /** Ended early: the close button or Escape. Gets the step it ended on. */
  onSkip?: (step: number) => void;
  /** Escape and the close button end the tour. Default true. */
  dismissible?: boolean;
  /** Room around targets, px. Default 6. */
  spotlightPadding?: number;
  /** Corner radius of the spotlight, px. Default 10. */
  spotlightRadius?: number;
  /** Button words. */
  labels?: { next?: string; back?: string; done?: string; close?: string };
  className?: string;
}

type Box = { x: number; y: number; width: number; height: number };

/** The element a step points at, or null. */
export function resolveTarget(target: TourStep["target"]): HTMLElement | null {
  if (!target || typeof document === "undefined") return null;
  if (typeof target === "string") return document.querySelector<HTMLElement>(target);
  if (typeof target === "function") return target();
  return target.current;
}

/** True when `r` is fully inside the viewport with `margin` px to spare. */
export function fullyVisible(r: Box, vw: number, vh: number, margin = 16): boolean {
  return r.y >= margin && r.x >= 0 && r.y + r.height <= vh - margin && r.x + r.width <= vw;
}

const GAP = 12;

/*
 * The dialog fades in and out on the native open state (overlay and display stay painted through the exit with
 * allow-discrete), like the kit's Dialog. Reduced motion: no transition at all.
 */
const MOTION = `
[data-su-tour]{opacity:1;transition:opacity var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)),overlay var(--su-dur,180ms) allow-discrete,display var(--su-dur,180ms) allow-discrete}
[data-su-tour]:not([open]){opacity:0;transition-duration:var(--su-dur-fast,120ms)}
@starting-style{[data-su-tour][open]{opacity:0}}
[data-su-tour]::backdrop{background:transparent}
[data-su-tour] [data-glide]{transition:translate var(--su-dur-slow,280ms) var(--su-ease-inout,cubic-bezier(.65,0,.35,1)),width var(--su-dur-slow,280ms) var(--su-ease-inout,cubic-bezier(.65,0,.35,1)),height var(--su-dur-slow,280ms) var(--su-ease-inout,cubic-bezier(.65,0,.35,1)),opacity var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1))}
[data-su-tour] [data-glide][data-instant]{transition:none}
@media (prefers-reduced-motion:reduce){[data-su-tour],[data-su-tour]:not([open]),[data-su-tour] [data-glide]{transition:none!important}}
`;

const Close = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** A product tour over the page: spotlight, card, Back and Next. */
export function Tour({
  steps,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  onComplete,
  onSkip,
  dismissible = true,
  spotlightPadding = 6,
  spotlightRadius = 10,
  labels,
  className,
}: TourProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = (openProp ?? ownOpen) && steps.length > 0;
  const [ownStep, setOwnStep] = useState(defaultStep);
  const index = Math.min(Math.max(0, stepProp ?? ownStep), Math.max(0, steps.length - 1));
  const step = steps[index];
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const [hole, setHole] = useState<Box | null>(null);
  const [cardAt, setCardAt] = useState<{ x: number; y: number } | null>(null);
  // The first placement after opening lands without a glide.
  const [instant, setInstant] = useState(true);
  const titleId = useId();
  const descId = useId();
  const last = index === steps.length - 1;

  const setOpen = (v: boolean) => {
    if (openProp === undefined) setOwnOpen(v);
    onOpenChange?.(v);
  };
  const go = (i: number) => {
    const to = Math.min(Math.max(0, i), steps.length - 1);
    if (to === index) return;
    if (stepProp === undefined) setOwnStep(to);
    onStepChange?.(to);
  };
  const end = (completed: boolean) => {
    if (completed) onComplete?.();
    else onSkip?.(index);
    setOpen(false);
  };

  // Open and close the native dialog before paint (the step placement below measures the card in it); remember and give
  // back focus.
  useLayoutEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = document.activeElement as HTMLElement | null;
      setInstant(true);
      d.showModal();
      next.current?.focus({ preventScroll: true });
    } else if (!open && d.open) {
      d.close();
      const back = returnTo.current;
      if (back?.isConnected) back.focus({ preventScroll: true });
    }
  }, [open]);
  useEffect(() => {
    const d = dialog.current;
    return () => d?.close();
  }, []);

  /** Measure the target and place the spotlight and the card. */
  const place = useCallback(() => {
    if (!open || !step) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const el = resolveTarget(step.target);
    const pad = step.padding ?? spotlightPadding;
    const c = card.current;
    const size = { width: c?.offsetWidth ?? 0, height: c?.offsetHeight ?? 0 };
    // Not laid out yet (the dialog is still closed): wait for the next pass.
    if (!size.width) return;
    if (!el || !el.isConnected || el.getClientRects().length === 0) {
      setHole((h) => (h === null ? h : null));
      const at = { x: Math.round((vw - size.width) / 2), y: Math.round((vh - size.height) / 2) };
      setCardAt((p) => (p && p.x === at.x && p.y === at.y ? p : at));
      return;
    }
    const r = el.getBoundingClientRect();
    const box = { x: Math.round(r.left - pad), y: Math.round(r.top - pad), width: Math.round(r.width + pad * 2), height: Math.round(r.height + pad * 2) };
    setHole((h) => (h && h.x === box.x && h.y === box.y && h.width === box.width && h.height === box.height ? h : box));
    let side = step.side ?? "bottom";
    // Beside the target only when the card fits there; otherwise below (phones).
    if ((side === "left" || side === "right") && Math.max(box.x, vw - box.x - box.width) < size.width + GAP + 8) side = "bottom";
    const p = computePosition(box, size, { width: vw, height: vh }, { side, align: step.align ?? "center", offset: GAP, margin: 8 });
    // computePosition fits a shortened card; this one keeps its height, so on a short screen (a phone on its side) it
    // moves up to stay whole, over the target if it must, rather than running off the bottom.
    const y = Math.max(8, Math.min(p.y, vh - 8 - size.height));
    setCardAt((prev) => (prev && prev.x === p.x && prev.y === y ? prev : { x: p.x, y }));
  }, [open, step, spotlightPadding]);

  // A new step: bring its target into view (only when it is not), then place.
  useLayoutEffect(() => {
    if (!open || !step) return;
    const el = resolveTarget(step.target);
    if (el) {
      const r = el.getBoundingClientRect();
      if (!fullyVisible(r, window.innerWidth, window.innerHeight)) {
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ block: "center", inline: "nearest", behavior: still || instant ? "auto" : "smooth" });
      }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- place() measures the laid-out card and target before paint
    place();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  // After the first placement, later moves glide.
  useEffect(() => {
    if (!open || !instant || !cardAt) return;
    const id = requestAnimationFrame(() => setInstant(false));
    return () => cancelAnimationFrame(id);
  }, [open, instant, cardAt]);

  // Follow scrolling (any scroller), resizing, and size changes of the target and the card.
  useEffect(() => {
    if (!open) return;
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);
    const ro = new ResizeObserver(schedule);
    const el = resolveTarget(step?.target);
    if (el) ro.observe(el);
    if (card.current) ro.observe(card.current);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      ro.disconnect();
    };
  }, [open, step, place]);

  const labelNext = labels?.next ?? "Next";
  const labelDone = labels?.done ?? "Done";
  const announce = step ? `Step ${index + 1} of ${steps.length}` : "";

  return (
    <>
      <style href="su-tour" precedence="default">
        {MOTION}
      </style>
      <dialog
        ref={dialog}
        data-su-tour=""
        aria-labelledby={titleId}
        aria-describedby={step?.description ? descId : undefined}
        onClose={() => {
          // The browser closed it without a cancel event (a second Escape with no click in between): follow it.
          if (!open) return;
          if (dismissible) end(false);
          else dialog.current?.showModal();
        }}
        onCancel={(e) => {
          e.preventDefault();
          if (dismissible) end(false);
        }}
        onKeyDown={(e) => {
          const t = e.target as HTMLElement;
          if (t.closest("input, textarea, select, [contenteditable='true']")) return;
          if (e.key === "ArrowRight" && !last) {
            e.preventDefault();
            go(index + 1);
          } else if (e.key === "ArrowLeft" && index > 0) {
            e.preventDefault();
            go(index - 1);
          }
        }}
        className="fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden border-0 bg-transparent p-0 text-foreground outline-none"
      >
        {/* The dim: a box over the target whose huge shadow covers the rest; with no target, a plain full dim. */}
        <div
          aria-hidden="true"
          data-glide=""
          data-instant={instant || undefined}
          className="pointer-events-none absolute top-0 left-0 shadow-[0_0_0_200vmax_rgb(0_0_0/0.5)] dark:shadow-[0_0_0_200vmax_rgb(0_0_0/0.62)]"
          style={
            hole
              ? { width: hole.width, height: hole.height, translate: `${hole.x}px ${hole.y}px`, borderRadius: spotlightRadius }
              : { width: 0, height: 0, translate: "50vw 50vh", borderRadius: spotlightRadius }
          }
        />
        {hole && (
          <div
            aria-hidden="true"
            data-glide=""
            data-instant={instant || undefined}
            className="pointer-events-none absolute top-0 left-0 shadow-[0_0_0_2px_color-mix(in_srgb,var(--background)_70%,transparent)]"
            style={{ width: hole.width, height: hole.height, translate: `${hole.x}px ${hole.y}px`, borderRadius: spotlightRadius }}
          />
        )}
        {step && (
          <div
            ref={card}
            data-glide=""
            data-instant={instant || undefined}
            className={cn(
              "absolute top-0 left-0 flex max-h-[calc(100dvh-16px)] w-80 max-w-[calc(100vw-16px)] flex-col gap-3 overflow-y-auto overscroll-contain rounded-2xl border bg-popover p-4 text-[13.5px] text-popover-foreground shadow-[0_24px_64px_-16px_rgb(0_0_0/0.4)]",
              className,
            )}
            style={{ translate: cardAt ? `${cardAt.x}px ${cardAt.y}px` : undefined, opacity: cardAt ? 1 : 0 }}
          >
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="mb-1 text-[12px] font-medium text-muted-foreground tabular-nums">
                  Step {index + 1} of {steps.length}
                </p>
                <h2 id={titleId} className="text-[15px] leading-snug font-semibold tracking-tight">
                  {step.title}
                </h2>
              </div>
              {dismissible && (
                <Button variant="ghost" size="sm" aria-label={labels?.close ?? "End tour"} onClick={() => end(false)} className="-mt-1 -mr-2" icon={<Close />} />
              )}
            </div>
            {step.description && (
              <p id={descId} className="leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            )}
            {step.content}
            <div className="mt-1 flex items-center gap-2">
              <span aria-hidden="true" className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
                {steps.map((_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-1.5 rounded-full transition-[width,background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                      i === index ? "w-4 bg-foreground" : "w-1.5 bg-[color-mix(in_srgb,var(--foreground)_20%,transparent)]",
                    )}
                  />
                ))}
              </span>
              {index > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    go(index - 1);
                    // Back leaves with the first step: hand focus to Next instead of letting it drop to the page.
                    if (index === 1) requestAnimationFrame(() => next.current?.focus({ preventScroll: true }));
                  }}
                >
                  {labels?.back ?? "Back"}
                </Button>
              )}
              <Button ref={next} size="sm" onClick={() => (last ? end(true) : go(index + 1))}>
                {last ? labelDone : labelNext}
              </Button>
            </div>
          </div>
        )}
        <span aria-live="polite" className="sr-only">
          {open && step ? `${announce}. ` : ""}
          {open && step ? <>{step.title}</> : null}
        </span>
      </dialog>
    </>
  );
}
