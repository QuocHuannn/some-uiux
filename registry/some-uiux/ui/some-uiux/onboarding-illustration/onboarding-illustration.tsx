"use client";
/**
 * OnboardingIllustration: a small first-run card. A line drawing above each step morphs into the next one (the same
 * nine rounded rectangles change their boxes on springs), with a step count, a title and a sentence, step dots, Back
 * and Next, and a finish button on the last step. Arrow keys move between steps from anywhere in the card.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SwapText } from "@/lib/some-uiux/motion";
import { EASE, MOTION, isSettled, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ONBOARDING_SCENES, SCENE_HEIGHT, SCENE_WIDTH, clampStep, sceneSlots, type OnboardingSceneId, type SceneMark, type SceneShape } from "./onboarding-illustration-scenes";

export * from "./onboarding-illustration-scenes";

export interface OnboardingIllustrationStep {
  id: string;
  /** A built-in scene, or your own: up to nine rounded rectangles in a 240 × 140 box (see SceneShape). */
  scene: OnboardingSceneId | SceneShape[];
  /** A small glyph over a custom scene, as a path in the same box (stroked in the accent's foreground). */
  mark?: SceneMark;
  title: ReactNode;
  description: ReactNode;
  /** What the picture shows, for screen readers. */
  label: string;
}

export interface OnboardingIllustrationProps {
  steps?: OnboardingIllustrationStep[];
  /** The step shown (controlled), 0-based. */
  step?: number;
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  /** The last step's button. A returned promise shows a spinner; a rejection shows its message. Left out, the finish is simulated. */
  onFinish?: () => void | Promise<void>;
  /** Shows Skip in the corner while there are steps left. */
  onSkip?: () => void;
  /** Label of the last step's button. Default "Start now". */
  finishLabel?: string;
  /** Accessible name of the card. Default "Getting started". */
  "aria-label"?: string;
  className?: string;
}

export const ONBOARDING_SAMPLE_STEPS: OnboardingIllustrationStep[] = [
  {
    id: "week",
    scene: "plan",
    title: "Your week, already sketched",
    description: "We filled Monday to Sunday with dinners from your answers. Drag any of them to another day.",
    label: "A week grid with today filled in and ticked",
  },
  {
    id: "household",
    scene: "people",
    title: "Shared with whoever cooks",
    description: "Everyone you add sees the same plan and ticks off the same shopping list.",
    label: "Three people side by side",
  },
  {
    id: "kitchen",
    scene: "workspace",
    title: "The rest lives in one place",
    description: "Recipes, the pantry and past weeks sit in the sidebar whenever you need them.",
    label: "An app window with a sidebar and four panels",
  },
];

/** Soft, nearly without bounce, so the shapes settle into each other instead of wobbling. */
const MORPH: SpringConfig = { stiffness: 210, damping: 25, rest: 0.05 };
const KEYS = ["x", "y", "w", "h", "r", "o", "a"] as const;
type Key = (typeof KEYS)[number];
/** The pointer leans the picture up to this many px on a hover-capable mouse. */
const LEAN = 4;

const shapesOf = (s: OnboardingIllustrationStep) => sceneSlots(typeof s.scene === "string" ? ONBOARDING_SCENES[s.scene].shapes : s.scene);
const markOf = (s: OnboardingIllustrationStep) => s.mark ?? (typeof s.scene === "string" ? ONBOARDING_SCENES[s.scene].mark : undefined);

export function OnboardingIllustration(props: OnboardingIllustrationProps) {
  // Data that comes after the sample starts afresh.
  return <OnboardingIllustrationView key={props.steps ? "data" : "sample"} {...props} />;
}

function OnboardingIllustrationView({
  steps = ONBOARDING_SAMPLE_STEPS,
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  onFinish,
  onSkip,
  finishLabel = "Start now",
  "aria-label": ariaLabel = "Getting started",
  className,
}: OnboardingIllustrationProps) {
  const ids = { title: useId(), copy: useId() };
  const reduced = useReducedMotion();
  const [own, setOwn] = useState(() => clampStep(defaultStep, steps.length));
  const index = clampStep(stepProp ?? own, steps.length);
  const current = steps[index];
  const last = index === steps.length - 1;
  const [finish, setFinish] = useState<{ state: "idle" | "busy" | "done" | "error"; message?: string }>({ state: "idle" });

  const rects = useRef<(SVGRectElement | null)[]>([]);
  const lean = useRef<SVGGElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const skipButton = useRef<HTMLButtonElement>(null);
  const alive = useRef(true);

  // Spring state per slot and property, the targets they pull toward, and the pointer lean. Written to the DOM each frame.
  const springs = useRef<Record<Key, SpringState>[] | null>(null);
  const targets = useRef<Required<SceneShape>[]>([]);
  const leanState = useRef({ x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, tx: 0, ty: 0 });
  const raf = useRef(0);
  const last_ = useRef(0);
  // The first scene goes into the markup, so the server render already shows the picture. Later frames write the DOM.
  const [first] = useState(() => (current ? shapesOf(current) : sceneSlots([])));

  const paint = () => {
    const s = springs.current;
    if (!s) return;
    s.forEach((slot, i) => {
      const el = rects.current[i];
      if (!el) return;
      const w = Math.max(0, slot.w.x);
      const h = Math.max(0, slot.h.x);
      el.setAttribute("x", slot.x.x.toFixed(2));
      el.setAttribute("y", slot.y.x.toFixed(2));
      el.setAttribute("width", w.toFixed(2));
      el.setAttribute("height", h.toFixed(2));
      el.setAttribute("rx", Math.min(Math.max(0, slot.r.x), w / 2, h / 2).toFixed(2));
      el.style.opacity = String(Math.min(1, Math.max(0, slot.o.x)));
      const a = Math.round(Math.min(1, Math.max(0, slot.a.x)) * 100);
      el.style.fill = `color-mix(in srgb, var(--primary) ${a}%, var(--card))`;
      el.style.stroke = `color-mix(in srgb, var(--primary) ${a}%, var(--muted-foreground))`;
    });
    const l = leanState.current;
    lean.current?.setAttribute("transform", `translate(${l.x.x.toFixed(2)} ${l.y.x.toFixed(2)})`);
  };

  const tick = (now: number) => {
    // A hidden tab pauses frames; cap the step so the shapes do not jump when it comes back.
    const dt = Math.min(64, now - last_.current);
    last_.current = now;
    let moving = false;
    springs.current?.forEach((slot, i) => {
      const t = targets.current[i];
      for (const k of KEYS) {
        slot[k] = stepSpring(slot[k], t[k], dt, MORPH);
        if (isSettled(slot[k], t[k], MORPH)) slot[k] = { x: t[k], v: 0 };
        else moving = true;
      }
    });
    const l = leanState.current;
    l.x = stepSpring(l.x, l.tx, dt, MORPH);
    l.y = stepSpring(l.y, l.ty, dt, MORPH);
    if (!isSettled(l.x, l.tx, MORPH) || !isSettled(l.y, l.ty, MORPH)) moving = true;
    paint();
    raf.current = moving && alive.current ? requestAnimationFrame(tick) : 0;
  };

  const run = () => {
    if (raf.current) return;
    last_.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  };

  // Retarget on every step change. The first paint and reduced motion land at once.
  useLayoutEffect(() => {
    if (!current) return;
    const next = shapesOf(current);
    targets.current = next;
    if (!springs.current || reduced) {
      springs.current = next.map((t) => Object.fromEntries(KEYS.map((k) => [k, { x: t[k], v: 0 }])) as Record<Key, SpringState>);
      if (raf.current) cancelAnimationFrame(raf.current);
      raf.current = 0;
      const l = leanState.current;
      l.tx = l.ty = 0;
      l.x = { x: 0, v: 0 };
      l.y = { x: 0, v: 0 };
      paint();
      return;
    }
    run();
  }, [current, reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, []);

  // A step change is a new screen: a finish message from before does not carry over.
  const go = (to: number) => {
    const next = clampStep(to, steps.length);
    if (next === index) return;
    // Back disappears on the first step: hand its focus to Next so the keyboard never drops to the page.
    if (next === 0 && document.activeElement === backButton.current) nextButton.current?.focus();
    // Skip disappears on the last step: hand its focus to the finish button first.
    if (next === steps.length - 1 && document.activeElement === skipButton.current) nextButton.current?.focus();
    setFinish({ state: "idle" });
    if (stepProp === undefined) setOwn(next);
    onStepChange?.(next);
  };

  const done = async () => {
    if (finish.state === "busy") return;
    if (!onFinish) return setFinish({ state: "done", message: "Simulated: nothing was created." });
    try {
      const r = onFinish();
      if (r && typeof (r as Promise<void>).then === "function") {
        setFinish({ state: "busy" });
        await r;
      }
      if (alive.current) setFinish({ state: "done" });
    } catch (e) {
      if (alive.current) setFinish({ state: "error", message: e instanceof Error && e.message ? e.message : "That did not work. Try again." });
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, select, [contenteditable=true]") || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      go(index + (e.key === "ArrowRight" ? 1 : -1));
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || reduced || !window.matchMedia?.("(hover: hover)").matches) return;
    const box = e.currentTarget.getBoundingClientRect();
    const l = leanState.current;
    l.tx = ((e.clientX - box.left) / box.width - 0.5) * 2 * LEAN;
    l.ty = ((e.clientY - box.top) / box.height - 0.5) * 2 * LEAN;
    run();
  };
  const onPointerLeave = () => {
    const l = leanState.current;
    if (l.tx === 0 && l.ty === 0) return;
    l.tx = l.ty = 0;
    run();
  };

  if (!current) return null;
  const mark = markOf(current);
  const finishText = finish.state === "done" ? (finish.message ?? "All set.") : finish.state === "error" ? finish.message : "";

  return (
    <section
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={cn("@container w-full max-w-[420px] rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm", className)}
    >
      <div className="relative">
        <div
          role="img"
          aria-label={current.label}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          className="overflow-hidden rounded-xl bg-muted/50 ring-1 ring-border/60 ring-inset"
        >
          <svg viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`} className="block h-auto w-full" aria-hidden="true">
            <g ref={lean}>
              {first.map((s, i) => (
                <rect
                  key={i}
                  ref={(el) => void (rects.current[i] = el)}
                  x={s.x}
                  y={s.y}
                  width={s.w}
                  height={s.h}
                  rx={Math.min(s.r, s.w / 2, s.h / 2)}
                  style={{ opacity: s.o, fill: `color-mix(in srgb, var(--primary) ${s.a * 100}%, var(--card))`, stroke: `color-mix(in srgb, var(--primary) ${s.a * 100}%, var(--muted-foreground))` }}
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {mark && <Mark key={`${index}-${mark.d}`} d={mark.d} reduced={reduced} />}
            </g>
          </svg>
        </div>
        {onSkip && !last && (
          <button
            ref={skipButton}
            type="button"
            onClick={() => {
              nextButton.current?.focus();
              onSkip();
            }}
            className={cn("absolute top-2 right-2 rounded-md bg-card/80 px-2 py-1 text-[12px] font-medium text-muted-foreground backdrop-blur-sm transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground", focusRing)}
          >
            Skip
          </button>
        )}
      </div>

      <div id={ids.copy} aria-live="polite" className="mt-5 grid min-h-[104px] content-start gap-1.5 @[340px]:min-h-[96px]">
        <p className="text-[12px] font-medium text-muted-foreground tabular-nums">
          Step {index + 1} of {steps.length}
        </p>
        <h2 id={ids.title} className="text-[17px] font-semibold tracking-[-0.01em] text-balance">
          <SwapText value={index}>{current.title}</SwapText>
        </h2>
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">
          <SwapText value={index}>{current.description}</SwapText>
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <Button
          ref={backButton}
          variant="ghost"
          size="sm"
          onClick={() => go(index - 1)}
          aria-hidden={index === 0 || undefined}
          tabIndex={index === 0 ? -1 : undefined}
          aria-label="Back"
          className={cn("-ml-2 gap-1.5", index === 0 && "invisible")}
          icon={<ArrowLeft className="size-4" />}
        >
          <span className="hidden @[340px]:inline">Back</span>
        </Button>

        {steps.length > 1 && (
          <div className="flex items-center gap-0.5" role="group" aria-label="Steps">
            {steps.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Step ${i + 1}: ${typeof s.title === "string" ? s.title : s.label}`}
                aria-current={i === index ? "step" : undefined}
                className={cn("group grid size-6 place-items-center rounded-full", focusRing)}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "block h-1.5 rounded-full transition-[width,background-color] duration-(--su-dur) ease-(--su-ease-out)",
                    i === index ? "w-4 bg-foreground" : "w-1.5 bg-muted-foreground/40 group-hover:bg-muted-foreground/70",
                  )}
                />
              </button>
            ))}
          </div>
        )}

        <Button
          ref={nextButton}
          size="sm"
          loading={finish.state === "busy"}
          onClick={() => (last ? void done() : go(index + 1))}
          iconRight={last ? undefined : <ArrowRight className="size-4" />}
          className="min-w-[96px]"
        >
          <SwapText value={last}>{last ? finishLabel : "Next"}</SwapText>
        </Button>
      </div>

      {/* Always mounted so the result is announced; the visible copy below appears only once there is one. */}
      <p role="status" aria-live="polite" className="sr-only">
        {finishText}
      </p>
      {finishText && (
        <p aria-hidden="true" className={cn("mt-3 text-[12.5px]", finish.state === "error" ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
          {finishText}
        </p>
      )}
    </section>
  );
}

/** The scene's glyph, fading in once the shapes have mostly arrived. */
function Mark({ d, reduced }: { d: string; reduced: boolean }) {
  const el = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    const p = el.current;
    if (!p || reduced || typeof p.animate !== "function") return;
    const a = p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, delay: MOTION.slow, easing: EASE.out, fill: "backwards" });
    return () => a.cancel();
  }, [reduced]);
  return <path ref={el} d={d} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="stroke-primary-foreground" />;
}
