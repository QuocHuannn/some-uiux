"use client";
/** @registry name="checklist-tour" type="ui" title="Checklist Tour" description="Guided setup that lives inside your app. A list of setup tasks waits in a corner; asked for help, it travels to the right control and becomes the hint beside it while the rest of the app dims. Using that control checks the task off and the hint moves on. Open any task on its own, fold the list into a pill, and pick an interrupted walkthrough up again." */

/**
 * ChecklistTour. A single floating surface changes shape: a task list resting in a corner of the positioned element
 * it lives in (your app shell), a compact pill when folded, and during the walkthrough a hint placed beside the
 * control of the current task. A shape change is a FLIP of that surface (offset, scale, corner radius) with its new
 * content fading in, so the list is seen moving to the control. The dim is the huge outer shadow of a single rounded
 * frame around the control; when the walkthrough opens the frame contracts onto the control from outside the app.
 *
 * Each task names an element in the same positioned parent by its `data-tour` value. Nothing is blocked while the hint
 * is up: the framed control works as usual, and using it (or reporting the task through `completed`) checks the task
 * off. The hint confirms with Done, then moves to whichever task is still open. Close it with Escape or the X and the
 * list returns ready to carry on from that task; `onSkip` hands you the task to store. Under reduced motion nothing
 * travels: the surface and frame appear in their new place and only opacity animates.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { cn, focusRing, localRect } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { EASE, MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "../button";

export interface ChecklistTourStep {
  id: string;
  /** Short and active: "Upload a recording". The checklist row and the tooltip heading. */
  title: string;
  /** The hint text: what the person gains once this is done. */
  description: string;
  /** The `data-tour` value of the element this step points at. */
  target: string;
}

export interface ChecklistTourProps {
  steps: ChecklistTourStep[];
  /** Ids already done, controlled. Feed it from your own data so work done outside the walkthrough counts too. */
  completed?: string[];
  defaultCompleted?: string[];
  /** Called with every done id whenever one more step is done. */
  onCompletedChange?: (completed: string[]) => void;
  /** The walkthrough was closed before the end, on this open step. Store it and hand it back through `resumeAt`. */
  onSkip?: (stepId: string) => void;
  /** The tour ran to its last step. */
  onFinish?: () => void;
  /** The step the card offers to continue from when the component mounts. */
  resumeAt?: string;
  /** Heading of the checklist. Default "Setup checklist". */
  title?: string;
  /** Corner of the parent it sits in. Default "bottom-right". */
  corner?: "bottom-right" | "bottom-left";
  /**
   * Start as the small pill (true) or the card (false). Left out, it starts as the pill when the parent is narrower
   * than 640px, where the card would cover most of the app.
   */
  defaultMinimized?: boolean;
  /** Pressing the highlighted control ticks its step. Default true. */
  completeOnTargetClick?: boolean;
  /** Polite screen reader messages as the walkthrough moves, checks a task off or closes. Turn it off when several share a page. Default true. */
  announce?: boolean;
  className?: string;
}

type Mode = "card" | "pill" | "tip";
type Box = { left: number; top: number; width: number; height: number };

/** Inset from the parent's corner, gap around the tooltip, and the room the spotlight leaves around a target, px. */
const INSET = 16;
const GAP = 8;
const SPOT_PAD = 5;
const CARD_W = 320;
const TIP_W = 292;
/** Below this parent width the card covers most of the app, so an unset `defaultMinimized` starts as the pill. */
const NARROW = 640;
/** How long the tooltip says Done before it flies on, ms. */
const DONE_MS = 720;
const RADIUS: Record<Mode, number> = { card: 16, tip: 12, pill: 999 };

const STYLE = `
@keyframes su-ct-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes su-ct-pop { 0% { scale: .6; opacity: 0; } 60% { scale: 1.08; opacity: 1; } 100% { scale: 1; } }
[data-su-ct-draw] { stroke-dasharray: 1; animation: su-ct-draw var(--su-dur-slow) var(--su-ease-out) both; }
[data-su-ct-pop] { animation: su-ct-pop var(--su-dur-slow) var(--su-ease-out) both; }
@media (prefers-reduced-motion: reduce) { [data-su-ct-draw], [data-su-ct-pop] { animation: none; } }
`;

function Ring({ done, total }: { done: number; total: number }) {
  const c = 2 * Math.PI * 8;
  const frac = total ? done / total : 0;
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="size-5 shrink-0 -rotate-90">
      <circle cx="10" cy="10" r="8" fill="none" strokeWidth="2.5" className="stroke-[color-mix(in_oklab,var(--foreground)_12%,transparent)]" />
      <circle
        cx="10"
        cy="10"
        r="8"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - frac)}
        className={cn("stroke-primary transition-[stroke-dashoffset] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", frac === 0 && "opacity-0")}
      />
    </svg>
  );
}

function Tick({ done, draw }: { done: boolean; draw: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-[18px] shrink-0 place-items-center rounded-full transition-colors duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
        done ? "bg-primary text-primary-foreground" : "border-[1.5px] border-[color-mix(in_oklab,var(--foreground)_28%,transparent)]",
      )}
    >
      {done && (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-3">
          <path pathLength={1} data-su-ct-draw={draw ? "" : undefined} d="m3.8 8.4 2.7 2.7 5.7-6" />
        </svg>
      )}
    </span>
  );
}

const Close = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5">
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);
const Minimise = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5">
    <path d="M4 8h8" />
  </svg>
);
const Arrow = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3 rtl:-scale-x-100">
    <path d="M6 4l4 4-4 4" />
  </svg>
);

/** Plays a FLIP from `from` to the element's current box: the surface scales, its corners stay round. */
function flySurface(el: HTMLElement, from: Box, to: Box, r0: number, r1: number) {
  const sx = from.width / Math.max(1, to.width);
  const sy = from.height / Math.max(1, to.height);
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;
  const rr0 = Math.min(r0, from.height / 2, from.width / 2);
  const rr1 = Math.min(r1, to.height / 2, to.width / 2);
  el.animate(
    [
      { transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, borderRadius: `${rr0 / sx}px / ${rr0 / sy}px` },
      { transformOrigin: "0 0", transform: "none", borderRadius: `${rr1}px` },
    ],
    { duration: MOTION.glide, easing: EASE.glide },
  );
}

/**
 * A checklist card that becomes the tour: see the file header. Put it inside the positioned element that holds the
 * targets (an app shell with `position: relative`).
 */
export function ChecklistTour({
  steps,
  completed,
  defaultCompleted,
  onCompletedChange,
  onSkip,
  onFinish,
  resumeAt,
  title = "Setup checklist",
  corner = "bottom-right",
  defaultMinimized,
  completeOnTargetClick = true,
  announce = true,
  className,
}: ChecklistTourProps) {
  const [own, setOwn] = useState<string[]>(() => defaultCompleted ?? []);
  const doneIds = completed ?? own;
  const isDone = (id: string) => doneIds.includes(id);
  const doneCount = steps.filter((s) => isDone(s.id)).length;
  const allDone = steps.length > 0 && doneCount === steps.length;

  const [mode, setMode] = useState<Mode>(defaultMinimized ? "pill" : "card");
  const [index, setIndex] = useState(0);
  const [resume, setResume] = useState<string | null>(resumeAt ?? null);
  const [flash, setFlash] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  // Ids done when the component mounted draw their check without animation.
  const [seen] = useState(() => new Set(completed ?? defaultCompleted ?? []));

  const shellRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const last = useRef<{ box: Box; mode: Mode } | null>(null);
  const lastSpot = useRef<Box | null>(null);
  const focusNext = useRef<"primary" | "pill" | null>(null);
  const flashTimer = useRef(0);
  const titleId = useId();
  const tipTitleId = useId();

  const safeIndex = Math.min(index, Math.max(0, steps.length - 1));
  const step = steps[safeIndex];
  const firstOpen = steps.findIndex((s) => !isDone(s.id));
  const resumeIndex = resume ? steps.findIndex((s) => s.id === resume && !isDone(s.id)) : -1;

  const say = (text: string) => {
    if (announce) setMessage(text);
  };

  const markDone = (id: string) => {
    if (isDone(id)) return;
    const next = [...doneIds, id];
    if (completed === undefined) setOwn(next);
    onCompletedChange?.(next);
  };

  /** The next step that is not done, after `from`, wrapping round; -1 when every step is done. */
  const nextOpen = (from: number, done: (id: string) => boolean) => {
    for (let k = 1; k <= steps.length; k++) {
      const i = (from + k) % steps.length;
      if (!done(steps[i]!.id)) return i;
    }
    return -1;
  };

  const openTip = (i: number) => {
    setIndex(i);
    setMode("tip");
    setFlash(null);
    focusNext.current = "primary";
    say(`Step ${i + 1} of ${steps.length}: ${steps[i]!.title}. ${steps[i]!.description}`);
  };

  const toCard = (focus: boolean) => {
    window.clearTimeout(flashTimer.current);
    setFlash(null);
    setMode("card");
    if (focus) focusNext.current = "primary";
  };

  const skip = () => {
    if (!step) return;
    // Skipped while Done shows: the step to come back to is the next open one, not the one just ticked.
    const at = isDone(step.id) ? nextOpen(safeIndex, isDone) : safeIndex;
    if (at < 0) return finish(isDone);
    toCard(true);
    const s = steps[at]!;
    setResume(s.id);
    onSkip?.(s.id);
    say(`Walkthrough paused at ${s.title}. Continue it from the checklist.`);
  };

  const finish = (doneNow: (id: string) => boolean) => {
    setResume(null);
    toCard(true);
    onFinish?.();
    say(steps.every((s) => doneNow(s.id)) ? "Every step is done." : "Walkthrough finished. Steps still to do stay in the checklist.");
  };

  // A step got done while its tooltip is up (the target was pressed, or your own event): say Done, then fly on.
  const stepId = mode === "tip" ? step?.id : undefined;
  const stepDone = stepId ? isDone(stepId) : false;
  const [seenStep, setSeenStep] = useState<{ id?: string; done: boolean }>({ id: stepId, done: stepDone });
  if (seenStep.id !== stepId || seenStep.done !== stepDone) {
    setSeenStep({ id: stepId, done: stepDone });
    if (stepId && seenStep.id === stepId && !seenStep.done && stepDone) {
      setFlash(stepId);
      say(`${step?.title ?? "Step"} done.`);
    }
  }
  useEffect(() => {
    if (!flash || mode !== "tip") return;
    // Next and Back give way to Done: focus inside the tooltip waits on the tooltip itself until the next step.
    const tip = shellRef.current?.querySelector<HTMLElement>("[data-su-ct-tip]");
    if (tip && shellRef.current?.contains(document.activeElement)) tip.focus({ preventScroll: true });
    flashTimer.current = window.setTimeout(() => {
      const i = steps.findIndex((x) => x.id === flash);
      const n = nextOpen(i, isDone);
      if (n < 0) finish(isDone);
      else openTip(n);
    }, prefersReducedMotion() ? DONE_MS / 2 : DONE_MS);
    return () => window.clearTimeout(flashTimer.current);
    // Only a new flash schedules the move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash]);

  // Pressing the highlighted control ticks the step.
  useEffect(() => {
    if (mode !== "tip" || !step || !completeOnTargetClick) return;
    const frame = shellRef.current?.offsetParent;
    const el = frame?.querySelector<HTMLElement>(`[data-tour="${CSS.escape(step.target)}"]`);
    if (!el) return;
    const onClick = () => markDone(step.id);
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  });

  // Escape anywhere inside the app shell skips, so it works from the highlighted control too, and after a press on
  // plain app content (text, a card) that left focus on the document.
  const pressedInside = useRef(false);
  useEffect(() => {
    if (mode !== "tip") return;
    const frame = shellRef.current?.offsetParent as HTMLElement | null;
    if (!frame) return;
    const onDown = (e: PointerEvent) => {
      pressedInside.current = frame.contains(e.target as Node);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const t = e.target as Node;
      if (!frame.contains(t) && !(t === document.body && pressedInside.current)) return;
      e.preventDefault();
      skip();
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("keydown", onKey);
    };
  });

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  // Place the surface and the spotlight for the current shape, then glide from where they were.
  const tipTarget = mode === "tip" ? step?.target : undefined;
  useLayoutEffect(() => {
    const shell = shellRef.current;
    const surface = surfaceRef.current;
    const content = contentRef.current;
    const frame = shell?.offsetParent as HTMLElement | null;
    if (!shell || !surface || !content || !frame) return;
    // Unset defaultMinimized on a narrow app: become the pill before the first placement, so the card never shows.
    if (defaultMinimized === undefined && mode === "card" && !last.current && frame.clientWidth < NARROW) {
      setMode("pill");
      return;
    }
    const target = tipTarget ? frame.querySelector<HTMLElement>(`[data-tour="${CSS.escape(tipTarget)}"]`) : null;

    const place = (animate: boolean) => {
      const fw = frame.clientWidth;
      const fh = frame.clientHeight;
      const sx = frame.scrollLeft;
      const sy = frame.scrollTop;
      let box: Box;
      let spot: Box | null = null;
      if (mode === "tip" && target) {
        const w = Math.min(TIP_W, fw - 2 * GAP);
        shell.style.width = `${w}px`;
        const h = shell.offsetHeight;
        const t = localRect(target, frame);
        const tl = t.left + sx;
        const tt = t.top + sy;
        spot = { left: tl - SPOT_PAD, top: tt - SPOT_PAD, width: t.width + 2 * SPOT_PAD, height: t.height + 2 * SPOT_PAD };
        const below = tt + t.height + SPOT_PAD + 10;
        const above = tt - SPOT_PAD - 10 - h;
        const top = below + h <= sy + fh - GAP || above < sy + GAP ? Math.min(below, sy + fh - GAP - h) : above;
        const left = Math.min(Math.max(tl + t.width / 2 - w / 2, sx + GAP), sx + fw - GAP - w);
        box = { left, top: Math.max(sy + GAP, top), width: w, height: h };
      } else {
        // A tooltip whose target is missing rests in the corner at its own width.
        shell.style.width = mode === "pill" ? "" : `${Math.min(mode === "card" ? CARD_W : TIP_W, fw - 2 * INSET)}px`;
        const w = shell.offsetWidth;
        const h = shell.offsetHeight;
        const left = corner === "bottom-left" ? sx + INSET : sx + fw - INSET - w;
        box = { left, top: sy + fh - INSET - h, width: w, height: h };
      }
      shell.style.left = `${box.left}px`;
      shell.style.top = `${box.top}px`;
      shell.dataset.placed = "";

      const reduce = prefersReducedMotion() || typeof surface.animate !== "function";
      const prev = last.current;
      if (animate && prev && !reduce) {
        flySurface(surface, prev.box, box, RADIUS[prev.mode], RADIUS[mode]);
        if (prev.mode !== mode || prev.box.left !== box.left || prev.box.top !== box.top) {
          content.animate(
            [
              { opacity: 0, transform: `translate(${(prev.box.left - box.left) * 0.35}px, ${(prev.box.top - box.top) * 0.35}px)` },
              { opacity: 0, offset: 0.3 },
              { opacity: 1, transform: "none" },
            ],
            { duration: MOTION.glide, easing: EASE.out },
          );
        }
      } else if (animate && prev && prev.mode !== mode) {
        content.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.fast, easing: EASE.out });
      }
      last.current = { box, mode };

      const spotEl = spotRef.current;
      const overlay = overlayRef.current;
      if (spotEl && overlay) {
        if (spot) {
          Object.assign(spotEl.style, { left: `${spot.left}px`, top: `${spot.top}px`, width: `${spot.width}px`, height: `${spot.height}px` });
          overlay.dataset.on = "";
          const was = lastSpot.current;
          if (animate && !reduce) {
            if (was) {
              spotEl.animate(
                [
                  { transformOrigin: "0 0", transform: `translate(${was.left - spot.left}px, ${was.top - spot.top}px) scale(${was.width / spot.width}, ${was.height / spot.height})` },
                  { transformOrigin: "0 0", transform: "none" },
                ],
                { duration: MOTION.glide, easing: EASE.glide },
              );
            } else {
              // The iris: from wide enough to clear the whole frame down onto the target.
              const k = (2 * Math.hypot(fw, fh)) / Math.max(8, Math.min(spot.width, spot.height));
              spotEl.animate([{ transform: `scale(${k})`, opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: MOTION.glide, easing: EASE.glide });
            }
          } else if (animate && !was) {
            spotEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.fast, easing: EASE.out });
          }
          lastSpot.current = spot;
        } else if (lastSpot.current) {
          // The iris opens back out over the whole frame, then the dim goes.
          const was = lastSpot.current;
          lastSpot.current = null;
          if (animate && !reduce) {
            const k = (2 * Math.hypot(fw, fh)) / Math.max(8, Math.min(was.width, was.height));
            const a = spotEl.animate([{ transform: "none", opacity: 1 }, { transform: `scale(${k})`, opacity: 0 }], { duration: MOTION.slow, easing: EASE.out, fill: "forwards" });
            a.onfinish = () => {
              if (!lastSpot.current) delete overlay.dataset.on;
              a.cancel();
            };
          } else delete overlay.dataset.on;
        }
      }
    };

    if (target) target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" });
    place(true);

    // Follow the shell's own size (content changes), the frame and the target; these land instantly.
    const ro = new ResizeObserver(() => place(false));
    ro.observe(frame);
    ro.observe(content);
    if (target) ro.observe(target);
    return () => ro.disconnect();
    // defaultMinimized is read on the first placement only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, tipTarget, safeIndex, corner]);

  // Focus follows the shape: the tooltip's primary button, the card's, or the pill.
  useEffect(() => {
    const want = focusNext.current;
    if (!want) return;
    focusNext.current = null;
    const el = shellRef.current?.querySelector<HTMLElement>(want === "pill" ? "[data-su-ct-pill]" : "[data-su-ct-primary]");
    el?.focus({ preventScroll: true });
  });

  const onTipKey = (e: ReactKeyboardEvent) => {
    if ((e.key !== "ArrowRight" && e.key !== "ArrowLeft") || e.target instanceof HTMLInputElement || flash) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    if ((e.key === "ArrowRight") !== rtl) next();
    else if (safeIndex > 0) openTip(safeIndex - 1);
  };

  function next() {
    if (!step) return;
    const n = safeIndex + 1;
    if (n >= steps.length) finish(isDone);
    else openTip(n);
  }

  const start = () => {
    const i = resumeIndex >= 0 ? resumeIndex : firstOpen;
    if (i >= 0) openTip(i);
  };

  const ctaLabel = resumeIndex >= 0 ? "Continue where I left off" : doneCount > 0 ? "Continue the walkthrough" : "Walk me through it";

  return (
    <>
      <style href="su-checklist-tour" precedence="default">
        {STYLE}
      </style>
      <div
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute inset-0 z-20 overflow-hidden rounded-[inherit] data-[on]:visible"
      >
        <div
          ref={spotRef}
          className="absolute rounded-[10px] shadow-[0_0_0_9999px_color-mix(in_oklab,black_42%,transparent),0_0_0_2px_var(--background),0_0_0_4px_color-mix(in_oklab,var(--primary)_55%,transparent)] forced-colors:outline-2 forced-colors:outline-[Highlight] forced-colors:outline-solid"
        />
      </div>
      <div
        ref={shellRef}
        data-su-ct={mode}
        className={cn("invisible absolute top-0 left-0 z-30 data-[placed]:visible", className)}
      >
        <div
          ref={surfaceRef}
          aria-hidden="true"
          className={cn(
            "absolute inset-0 border border-border bg-popover shadow-[0_12px_40px_-12px_rgb(0_0_0/0.35),0_2px_6px_-2px_rgb(0_0_0/0.12)]",
            mode === "card" ? "rounded-2xl" : mode === "tip" ? "rounded-xl" : "rounded-full",
          )}
        />
        <div ref={contentRef} className="relative text-[13px] leading-5 text-popover-foreground">
          {mode === "pill" ? (
            <button
              type="button"
              data-su-ct-pill=""
              aria-expanded={false}
              aria-label={`${title}, ${doneCount} of ${steps.length} done. Open the checklist`}
              onClick={() => {
                setMode("card");
                focusNext.current = "primary";
              }}
              className={cn("flex h-10 items-center gap-2 rounded-full ps-2.5 pe-4 font-medium whitespace-nowrap pointer-coarse:h-11", focusRing)}
            >
              {allDone ? <span className="grid size-5 place-items-center"><Tick done draw={false} /></span> : <Ring done={doneCount} total={steps.length} />}
              <span>{title}</span>
              <span className="text-muted-foreground tabular-nums">
                {doneCount}/{steps.length}
              </span>
            </button>
          ) : mode === "card" ? (
            <section role="region" aria-labelledby={titleId} className="flex flex-col p-4">
              <div className="flex items-start gap-3">
                {/* A full ring reads as an empty circle: once everything is done it becomes a check. */}
                {allDone ? <span className="grid size-5 place-items-center"><Tick done draw={!steps.every((x) => seen.has(x.id))} /></span> : <Ring done={doneCount} total={steps.length} />}
                <div className="min-w-0 flex-1">
                  <h2 id={titleId} className="text-[14px] font-semibold leading-5">
                    {title}
                  </h2>
                  <p className="text-[12px] text-muted-foreground tabular-nums">{allDone ? "Everything is ready" : `${steps.length - doneCount} ${steps.length - doneCount === 1 ? "step" : "steps"} left`}</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`Minimise ${title}`}
                  icon={<Minimise />}
                  className="-me-1 -mt-1"
                  onClick={() => {
                    setMode("pill");
                    focusNext.current = "pill";
                  }}
                />
              </div>
              <ul className="mt-3 flex flex-col">
                {steps.map((s, i) => {
                  const done = isDone(s.id);
                  return (
                    <li key={s.id} className="flex min-h-9 items-center gap-2.5 pointer-coarse:min-h-11">
                      <Tick done={done} draw={!seen.has(s.id)} />
                      <span className={cn("min-w-0 flex-1 truncate", done && "text-muted-foreground line-through decoration-[color-mix(in_oklab,var(--foreground)_30%,transparent)]")}>
                        {s.title}
                        <span className="sr-only">{done ? ", done" : ", to do"}</span>
                      </span>
                      {!done && (
                        <Button type="button" variant="quiet" size="xs" iconRight={<Arrow />} aria-label={`Take me there: ${s.title}`} onClick={() => openTip(i)}>
                          Take me there
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
              {allDone ? (
                <Button
                  type="button"
                  variant="secondary"
                  data-su-ct-primary=""
                  className="mt-3 w-full"
                  onClick={() => {
                    setMode("pill");
                    focusNext.current = "pill";
                  }}
                >
                  Hide the checklist
                </Button>
              ) : (
                <Button type="button" data-su-ct-primary="" className="mt-3 w-full" onClick={start}>
                  {ctaLabel}
                </Button>
              )}
            </section>
          ) : step ? (
            <div role="dialog" aria-modal="false" aria-labelledby={tipTitleId} tabIndex={-1} data-su-ct-tip="" onKeyDown={onTipKey} className="flex flex-col rounded-xl p-3.5 outline-none">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-muted-foreground tabular-nums">
                  <span aria-hidden="true">
                    {safeIndex + 1}/{steps.length}
                  </span>
                  <span className="sr-only">
                    Step {safeIndex + 1} of {steps.length}
                  </span>
                </span>
                <Button type="button" variant="ghost" size="xs" aria-label="Skip the tour" title="Skip (Esc)" icon={<Close />} className="-me-1" onClick={skip} />
              </div>
              <h2 id={tipTitleId} className="mt-1 text-[14px] font-semibold leading-5">
                {step.title}
              </h2>
              <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{step.description}</p>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span aria-hidden="true" className="flex items-center gap-1">
                  {steps.map((s, i) => (
                    <span
                      key={s.id}
                      className={cn(
                        "h-1.5 rounded-full transition-[width,background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                        i === safeIndex ? "w-4 bg-primary" : isDone(s.id) ? "w-1.5 bg-primary/45" : "w-1.5 bg-[color-mix(in_oklab,var(--foreground)_18%,transparent)]",
                      )}
                    />
                  ))}
                </span>
                {flash === step.id ? (
                  <span data-su-ct-pop="" className={cn("flex h-8 items-center gap-1.5 px-2 font-medium", STATE_TEXT.finished)}>
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5">
                      <path pathLength={1} data-su-ct-draw="" d="m3.5 8.5 3 3 6-6.5" />
                    </svg>
                    Done
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    {safeIndex > 0 && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => openTip(safeIndex - 1)}>
                        Back
                      </Button>
                    )}
                    <Button type="button" size="sm" data-su-ct-primary="" onClick={next}>
                      {safeIndex === steps.length - 1 ? "Finish" : "Next"}
                    </Button>
                  </span>
                )}
              </div>
            </div>
          ) : null}
        </div>
        <span role="status" className="sr-only">
          {message}
        </span>
      </div>
    </>
  );
}
