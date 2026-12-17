"use client";
/** @registry name="gesture-onboarding" type="ui" title="Gesture Onboarding" description="A first-run tour that teaches touch gestures by having people do them. Each slide puts a small piece of interface on a stage (a delivery list, a chat, a to-do list, a notes grid) while a touch dot plays the gesture on a loop; the slide is done when the person pulls, double taps, swipes or holds for real, and the scene answers physically. Steps, Back and Next, a summary, and a keyboard equivalent for every gesture." */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Check, Minus } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { stepSpring, type SpringState } from "@/lib/some-uiux/motion-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { SCENES, type Gesture } from "./gesture-onboarding-scenes";

export type { Gesture } from "./gesture-onboarding-scenes";

export interface GestureStep {
  id: string;
  gesture: Gesture;
  /** Short name for the step bar. */
  label: string;
  title: string;
  description: string;
  /** What to do, shown until the gesture is done. */
  prompt: string;
  /** Shown (and announced) once it is done. */
  success: string;
  /** How to do it from a keyboard; added to the practice surface's description. */
  keys: string;
}

export interface GestureOnboardingLabels {
  skip: string;
  back: string;
  next: string;
  finish: string;
  again: string;
  doneTitle: string;
  /** Line under the summary title. */
  doneLine: (tried: number, total: number) => string;
}

export interface GestureOnboardingProps {
  /** Slides in order; three to five work best. Defaults to pull, double tap, swipe and hold. */
  steps?: GestureStep[];
  /** Slide to open on. Default 0. */
  defaultStep?: number;
  /** Move on by itself 1.5s after a gesture is done. Default true. */
  autoAdvance?: boolean;
  /** Pace of the touch-dot demonstration; 0 freezes it mid-gesture. Default 1. */
  hintSpeed?: number;
  /** Freezes every demonstration mid-gesture; real gestures still work. */
  paused?: boolean;
  /** Visible words, for localisation. */
  labels?: Partial<GestureOnboardingLabels>;
  /** Accessible name of the carousel. Default "Gesture tour". */
  label?: string;
  /** Runs one time per step, when its gesture succeeds. */
  onStepComplete?: (step: GestureStep, index: number) => void;
  /** Fires once the summary appears, after the last step or Skip. */
  onComplete?: () => void;
  className?: string;
  style?: CSSProperties;
}

export const DEFAULT_GESTURE_STEPS: GestureStep[] = [
  { id: "pull", gesture: "pull", label: "Pull", title: "Pull down to sync", description: "Drag a list down from its top edge and let go to fetch anything new.", prompt: "Pull the deliveries list down and let go", success: "Synced: one new parcel", keys: "With a keyboard, press Down arrow, Enter or Space." },
  { id: "react", gesture: "double-tap", label: "Double tap", title: "Double tap to react", description: "Tap a message twice in quick succession to give it a thumbs up without opening a menu.", prompt: "Tap Noor's message twice", success: "Thumbs up sent", keys: "With a keyboard, press Enter or Space twice." },
  { id: "finish", gesture: "swipe", label: "Swipe", title: "Swipe right to finish", description: "Slide a task to the right to tick it off. Finished tasks wait under Done until the end of the day.", prompt: "Swipe “Return library books” to the right", success: "Ticked off", keys: "With a keyboard, press Right arrow, Enter or Space." },
  { id: "peek", gesture: "hold", label: "Hold", title: "Hold to peek", description: "Keep a finger on a note to read it in a preview, then tap anywhere to go back where you were.", prompt: "Hold the Packing list note until the ring closes", success: "Preview open", keys: "With a keyboard, hold Enter or Space; press again or Escape to close." },
];

const LABELS: GestureOnboardingLabels = {
  skip: "Skip tour",
  back: "Back",
  next: "Next",
  finish: "Finish",
  again: "Start over",
  doneTitle: "Tour complete",
  doneLine: (tried, total) => `You tried ${tried} of ${total} gestures. Each one works everywhere in the app.`,
};
const ADVANCE_MS = 1500;
/** The carousel spring: critically damped, so fast taps on Next never overshoot. */
const SLIDE = { stiffness: 260, damping: 32.2, rest: 0.001 };

/**
 * One spring moves every slide (a translate with a slight depth scale on the slides beside the current one); it runs
 * only while it moves. Slides other than the current one are inert, and those more than one away are hidden. Each
 * practice scene animates only while it is the current slide on screen in a visible tab. Focus never falls on
 * something that disappears: auto-advance and Skip move it to the next practice surface or the summary heading, and
 * Back, Next and the step bar keep it where it is.
 */
export function GestureOnboarding({ steps = DEFAULT_GESTURE_STEPS, defaultStep = 0, autoAdvance = true, hintSpeed = 1, paused = false, labels, label = "Gesture tour", onStepComplete, onComplete, className, style }: GestureOnboardingProps) {
  const uid = useId();
  const L = { ...LABELS, ...labels };
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const summaryHeading = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const n = steps.length;
  const [index, setIndex] = useState(() => Math.min(Math.max(0, defaultStep), Math.max(0, n - 1)));
  const [done, setDone] = useState<string[]>([]);
  const [run, setRun] = useState(0);
  const [message, setMessage] = useState("");
  const at = Math.min(index, n);
  const onSummary = at === n;
  // Server and first paint place slides by CSS from the opening index; after that only the spring writes transforms.
  const [first] = useState(at);
  const atRef = useRef(at);
  useLayoutEffect(() => {
    atRef.current = at;
  });
  const still = reduced || paused || hintSpeed <= 0;

  const cb = useRef({ onStepComplete, onComplete });
  useLayoutEffect(() => {
    cb.current = { onStepComplete, onComplete };
  });
  const announce = useCallback((m: string) => setMessage((x) => (x === m ? `${m}\u00a0` : m)), []);

  /* ── Slide spring ── */
  const pos = useRef<SpringState>({ x: at, v: 0 });
  const raf = useRef(0);
  const target = useRef(at);
  const writeTrack = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const x = pos.current.x;
    Array.from(el.children).forEach((c, i) => {
      const d = i - x;
      const s = 1 - Math.min(1, Math.abs(d)) * 0.06;
      (c as HTMLElement).style.transform = `translateX(${(d * 100).toFixed(3)}%) scale(${s.toFixed(4)})`;
      (c as HTMLElement).style.opacity = Math.max(0, 1 - Math.abs(d) * 0.55).toFixed(3);
    });
  }, []);
  useLayoutEffect(() => {
    target.current = at;
    if (reduced) {
      pos.current = { x: at, v: 0 };
      writeTrack();
      return;
    }
    if (raf.current) return;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, last ? now - last : 16);
      last = now;
      pos.current = stepSpring(pos.current, target.current, dt, SLIDE);
      const settled = Math.abs(pos.current.x - target.current) < 0.0008 && Math.abs(pos.current.v) < 0.01;
      if (settled) pos.current = { x: target.current, v: 0 };
      writeTrack();
      raf.current = settled ? 0 : requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [at, reduced, writeTrack, n]);
  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    },
    [],
  );

  /* ── Navigation ── */
  // Focus moves once the new slide has committed and its inert is gone (a frame callback can run too early).
  const pendingFocus = useRef<{ to: "practice" | "summary"; i: number } | null>(null);
  useLayoutEffect(() => {
    const p = pendingFocus.current;
    if (!p || p.i !== at) return;
    pendingFocus.current = null;
    const el = p.to === "summary" ? summaryHeading.current : (track.current?.children[p.i]?.querySelector("[data-practice]") as HTMLElement | null);
    // A page-wide reduced-motion rule can leave `visibility` mid-transition for a frame, which refuses focus: retry briefly.
    let tries = 0;
    let raf = 0;
    const attempt = () => {
      el?.focus({ preventScroll: true });
      if (el && document.activeElement !== el && ++tries < 6) raf = requestAnimationFrame(attempt);
    };
    attempt();
    return () => cancelAnimationFrame(raf);
  }, [at]);
  const focusPractice = (i: number) => {
    pendingFocus.current = { to: "practice", i };
  };
  const go = (i: number, opts: { say?: boolean; focus?: "practice" | "summary" } = {}) => {
    const next = Math.max(0, Math.min(n, i));
    setIndex(next);
    if (next === n) {
      cb.current.onComplete?.();
      if (opts.say !== false) announce(`${L.doneTitle}. ${L.doneLine(doneCount(), n)}`);
      if (opts.focus === "summary") pendingFocus.current = { to: "summary", i: n };
      return;
    }
    if (opts.say !== false) announce(`Step ${next + 1} of ${n}: ${steps[next]!.title}. ${steps[next]!.prompt}.`);
    if (opts.focus === "practice") focusPractice(next);
  };
  const doneRef = useRef(done);
  useLayoutEffect(() => {
    doneRef.current = done;
  });
  const doneCount = () => doneRef.current.length;

  // Auto-advance after a success; any navigation in between cancels it.
  const advance = useRef(0);
  useEffect(() => () => window.clearTimeout(advance.current), []);
  const complete = (i: number) => {
    const step = steps[i];
    if (!step || doneRef.current.includes(step.id)) return;
    const next = [...doneRef.current, step.id];
    doneRef.current = next;
    setDone(next);
    cb.current.onStepComplete?.(step, i);
    announce(`${step.success}. Step done.`);
    if (!autoAdvance) return;
    window.clearTimeout(advance.current);
    advance.current = window.setTimeout(() => {
      // Only if they are still on that slide; focus follows if it was inside it.
      if (atRef.current !== i) return;
      const inside = !!track.current?.children[i]?.contains(document.activeElement);
      go(i + 1, { focus: inside ? (i + 1 === n ? "summary" : "practice") : undefined });
    }, ADVANCE_MS);
  };
  const nav = (i: number, opts?: { focus?: "practice" | "summary" }) => {
    window.clearTimeout(advance.current);
    go(i, opts);
  };

  const startOver = () => {
    window.clearTimeout(advance.current);
    doneRef.current = [];
    setDone([]);
    setRun((r) => r + 1);
    setIndex(0);
    announce(`Starting over. Step 1 of ${n}: ${steps[0]!.title}.`);
  };

  const onTabKey = (e: ReactKeyboardEvent<HTMLButtonElement>, i: number) => {
    const map: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const j = (map[e.key]! + n) % n;
    tabs.current[j]?.focus();
    nav(j);
  };

  const live = inView && visible;
  const selectedTab = onSummary ? -1 : at;
  const rovingTab = selectedTab < 0 ? 0 : selectedTab;

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("@container w-full overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)}
      style={style}
    >
      {/* Step bar */}
      <div className="flex items-center gap-3 px-4 pt-4">
        <div role="tablist" aria-label="Steps" className="flex flex-1 gap-1.5">
          {steps.map((s, i) => {
            const isDone = done.includes(s.id);
            return (
              <button
                key={s.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${uid}-tab-${i}`}
                aria-selected={selectedTab === i}
                aria-controls={`${uid}-slide-${i}`}
                aria-label={`${s.label}${isDone ? ", done" : ""}`}
                tabIndex={rovingTab === i ? 0 : -1}
                onClick={() => nav(i)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={cn("group flex min-w-0 flex-1 flex-col gap-1.5 rounded-md py-1 text-left", focusRing)}
              >
                <span aria-hidden="true" className={cn("h-1 w-full rounded-full transition-colors duration-200", isDone ? "bg-emerald-500" : selectedTab === i ? "bg-foreground" : "bg-muted-foreground/25 group-hover:bg-muted-foreground/40")} />
                <span aria-hidden="true" className={cn("hidden items-center gap-1 truncate text-[11.5px] @[30rem]:flex", selectedTab === i ? "font-medium text-foreground" : "text-muted-foreground")}>
                  {isDone ? <Check className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400" /> : null}
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => nav(n, { focus: "summary" })}
          className={cn("shrink-0 rounded-md px-1.5 py-1 text-[12.5px] font-medium text-muted-foreground hover:text-foreground", onSummary && "invisible", focusRing)}
          tabIndex={onSummary ? -1 : 0}
          aria-hidden={onSummary || undefined}
        >
          {L.skip}
        </button>
      </div>

      {/* Slides */}
      <div className="relative mt-3 overflow-hidden">
        <div ref={track} className="relative grid">
          {steps.map((s, i) => {
            const Scene = SCENES[s.gesture];
            const isDone = done.includes(s.id);
            const current = at === i;
            const near = Math.abs(at - i) <= 1;
            return (
              <div
                key={`${s.id}-${run}`}
                id={`${uid}-slide-${i}`}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${n}: ${s.label}`}
                inert={!current}
                className={cn("col-start-1 row-start-1 px-4", !near && "invisible")}
                style={{ transform: `translateX(${(i - first) * 100}%)` }}
              >
                <div className="relative aspect-[6/5] max-h-[22rem] w-full overflow-hidden rounded-xl bg-muted @[36rem]:aspect-[16/9]">
                  <Scene active={current && live && !onSummary} still={still} reduced={reduced} hintSpeed={hintSpeed} done={isDone} onDone={() => complete(i)} name={`${s.title}: practice here`} describedBy={`${uid}-p-${i}`} />
                </div>
                <h3 className="mt-4 text-[16px] leading-6 font-semibold">{s.title}</h3>
                <p className="mt-1 text-[13px] leading-5 text-pretty text-muted-foreground">{s.description}</p>
                <p id={`${uid}-p-${i}`} className={cn("mt-3 flex min-h-8 items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium", isDone ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-muted text-foreground")}>
                  {isDone ? <Check aria-hidden="true" className="size-3.5 shrink-0" /> : <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-[var(--su-accent,var(--chart-1))]" />}
                  <span>{isDone ? s.success : s.prompt}</span>
                  <span className="sr-only">. {s.keys}</span>
                </p>
              </div>
            );
          })}
          {/* Summary */}
          <div
            key={`summary-${run}`}
            role="group"
            aria-roledescription="slide"
            aria-label={L.doneTitle}
            inert={!onSummary}
            className={cn("col-start-1 row-start-1 px-4", at < n - 1 && "invisible")}
            style={{ transform: `translateX(${(n - first) * 100}%)` }}
          >
            <div className="flex aspect-[6/5] max-h-[22rem] w-full flex-col justify-center gap-2 rounded-xl bg-muted p-4 @[36rem]:aspect-[16/9]">
              {steps.map((s) => {
                const ok = done.includes(s.id);
                return (
                  <div key={s.id} className="flex items-center gap-2.5 rounded-lg bg-background px-3 py-2 text-[13px] shadow-[0_0_0_1px_var(--border)]">
                    <span aria-hidden="true" className={cn("grid size-5 shrink-0 place-items-center rounded-full", ok ? "bg-emerald-500 text-white dark:text-emerald-950" : "bg-muted text-muted-foreground")}>
                      {ok ? <Check className="size-3" /> : <Minus className="size-3" />}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">{s.label}</span>
                    <span className={cn("text-[12px]", ok ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>{ok ? "Tried" : "Skipped"}</span>
                  </div>
                );
              })}
            </div>
            <h3 ref={summaryHeading} tabIndex={-1} className="mt-4 text-[16px] leading-6 font-semibold outline-none">
              {L.doneTitle}
            </h3>
            <p className="mt-1 text-[13px] leading-5 text-pretty text-muted-foreground">{L.doneLine(done.length, n)}</p>
            <p aria-hidden="true" className="mt-3 min-h-8" />
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border px-4 py-3">
        <Button variant="ghost" size="sm" aria-disabled={at === 0 || undefined} onClick={() => at > 0 && nav(at - 1)} className={cn(at === 0 && "opacity-50")}>
          {L.back}
        </Button>
        <span aria-hidden="true" className="text-[12px] text-muted-foreground tabular-nums">
          {onSummary ? `${done.length}/${n}` : `${at + 1} / ${n}`}
        </span>
        <Button size="sm" onClick={() => (onSummary ? startOver() : nav(at + 1))}>
          {onSummary ? L.again : at === n - 1 ? L.finish : L.next}
        </Button>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {message}
      </p>
    </section>
  );
}
