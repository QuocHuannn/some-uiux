"use client";
/**
 * Adapted from leoMirandaa/shadcn-landing-page (MIT, © 2024 Leopoldo Miranda) src/components/HowItWorks.tsx @ae3716d.
 *
 * HowItWorks: the three or four steps from sign-up to value, for a marketing page. "row": numbered steps joined by a
 * line, side by side from tablet width and as a timeline on phones. "split": the steps as a vertical tab list beside a
 * picture or live preview of the active step, optionally advancing on its own with a progress bar (it holds while the
 * pointer or focus is on it, stops for good once the user picks a step, and never runs offscreen, in a hidden tab or with
 * reduced motion).
 */
import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ArrowLink, SectionHeading } from "../blocks/marketing/section-heading";
import type { MarketingAction } from "../blocks/marketing/marketing-utils";

export interface HowItWorksStep {
  title: string;
  text: ReactNode;
  /** A 16px line icon in place of the step number (row). */
  icon?: ReactNode;
  /** How long the step takes, e.g. "2 min". Shown as a small tag. */
  duration?: string;
  /** Split: the picture or live component for the step. Wide, it fills a 4:3 frame; narrow, the frame is as tall as it (240px or more). */
  visual?: ReactNode;
}

export interface HowItWorksProps {
  eyebrow?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  steps: HowItWorksStep[];
  /** "row": numbered steps joined by a line. "split": a step list beside the active step's visual. Default "row". */
  variant?: "row" | "split";
  /** Split: advance to the next step every this many ms, with a progress bar. Off by default. */
  autoAdvance?: number;
  /** The active step of the split variant, controlled. */
  active?: number;
  onActiveChange?: (index: number) => void;
  /** A link under the steps, e.g. "Read the setup guide". */
  action?: MarketingAction;
  /** Heading alignment. Default "center". */
  align?: "start" | "center";
  /** Section padding: "default" 56/80px, "tight" 40/56px. */
  spacing?: "default" | "tight";
  className?: string;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function Duration({ children }: { children: ReactNode }) {
  return <span className="inline-flex h-5 items-center rounded-full border px-2 text-[11.5px] font-medium text-muted-foreground tabular-nums">{children}</span>;
}

/* ── Row ── */

function RowVariant({ steps }: { steps: HowItWorksStep[] }) {
  const cols = steps.length >= 4 ? "@4xl:grid-cols-4" : steps.length === 3 ? "@3xl:grid-cols-3" : "@3xl:grid-cols-2";
  const wide = steps.length >= 4 ? "@4xl" : "@3xl";
  return (
    <ol className={cn("grid grid-cols-1 gap-x-8", cols)}>
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        return (
          <li key={s.title} className={cn("relative flex gap-4 pb-8", wide === "@4xl" ? "@4xl:flex-col @4xl:gap-5 @4xl:pb-0" : "@3xl:flex-col @3xl:gap-5 @3xl:pb-0", last && "pb-0")}>
            {/* The joining line: down to the next step on phones, across to it from tablet width. */}
            {!last && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-10 bottom-2 left-4 w-px -translate-x-1/2 bg-border",
                  wide === "@4xl"
                    ? "@4xl:top-4 @4xl:right-[-1rem] @4xl:bottom-auto @4xl:left-12 @4xl:h-px @4xl:w-auto @4xl:translate-x-0"
                    : "@3xl:top-4 @3xl:right-[-1rem] @3xl:bottom-auto @3xl:left-12 @3xl:h-px @3xl:w-auto @3xl:translate-x-0",
                )}
              />
            )}
            <span
              aria-hidden="true"
              className="relative grid size-8 flex-none place-items-center rounded-full border bg-background font-mono text-[12.5px] font-medium text-foreground tabular-nums [&>svg]:size-4"
            >
              {s.icon ?? pad2(i + 1)}
            </span>
            <div className="flex min-w-0 flex-col gap-2 pt-1">
              <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[16px] leading-6 font-semibold">
                <span className="sr-only">Step {i + 1}: </span>
                {s.title}
                {s.duration && <Duration>{s.duration}</Duration>}
              </h3>
              <p className="text-pretty text-[15px] leading-6 text-muted-foreground">{s.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ── Split ── */

const PlayIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="size-3">
    <path d="M5 3.5v9l7.5-4.5z" />
  </svg>
);
const PauseIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="size-3">
    <rect x="4" y="3.5" width="2.75" height="9" rx="0.75" />
    <rect x="9.25" y="3.5" width="2.75" height="9" rx="0.75" />
  </svg>
);

function SplitVariant({ steps, autoAdvance = 0, active: activeProp, onActiveChange }: Pick<HowItWorksProps, "autoAdvance" | "active" | "onActiveChange"> & { steps: HowItWorksStep[] }) {
  const [own, setOwn] = useState(0);
  const active = Math.min(activeProp ?? own, steps.length - 1);
  const base = useId();
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  // Auto-advance: "playing" is the user's choice (Pause / Play); the tour also holds while the pointer is over the steps or
  // the visual ("hover") or focus is inside them ("focused"); "live" is on screen, tab visible and motion allowed. The
  // Pause/Play button sits outside the held area, so pressing Play from the keyboard resumes at once.
  const [playing, setPlaying] = useState(autoAdvance > 0);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const [live, setLive] = useState(false);
  const auto = autoAdvance > 0;

  useEffect(() => {
    const el = root.current;
    if (!el || !auto) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let seen = false;
    const update = () => setLive(seen && !document.hidden && !mq.matches);
    const io = new IntersectionObserver((e) => {
      seen = e.some((x) => x.isIntersecting);
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    mq.addEventListener("change", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      mq.removeEventListener("change", update);
    };
  }, [auto]);

  const select = (i: number) => {
    if (activeProp === undefined) setOwn(i);
    onActiveChange?.(i);
  };
  // A step the user picks stops the tour for good: they are reading now.
  const pick = (i: number) => {
    setPlaying(false);
    select(i);
  };
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    const to = e.key === "Home" ? 0 : e.key === "End" ? steps.length - 1 : d ? (active + d + steps.length) % steps.length : -1;
    if (to < 0) return;
    e.preventDefault();
    pick(to);
    list.current?.querySelector<HTMLButtonElement>(`[data-step="${to}"]`)?.focus();
  };

  const running = auto && playing && live && !hover && !focused;
  const holdProps = {
    onPointerEnter: (e: PointerEvent) => e.pointerType === "mouse" && setHover(true),
    onPointerLeave: () => setHover(false),
    onFocus: () => setFocused(true),
    onBlur: (e: FocusEvent) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setFocused(false),
  };
  const current = steps[active];

  return (
    <div ref={root} className="grid items-start gap-6 @4xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @4xl:gap-10">
      <div className="flex flex-col gap-3">
        <div ref={list} role="tablist" aria-orientation="vertical" aria-label="Steps" onKeyDown={onKey} {...holdProps} className="flex flex-col gap-1">
          {steps.map((s, i) => {
            const on = i === active;
            return (
              <button
                key={s.title}
                type="button"
                role="tab"
                id={`${base}-tab-${i}`}
                aria-selected={on}
                aria-controls={`${base}-panel`}
                data-step={i}
                tabIndex={on ? 0 : -1}
                onClick={() => pick(i)}
                className={cn(
                  "relative flex gap-3.5 overflow-hidden rounded-xl px-4 py-3.5 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                  on ? "bg-muted/70" : "hover:bg-muted/40",
                  focusRing,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-7 flex-none place-items-center rounded-full border font-mono text-[12px] font-medium tabular-nums transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                    on ? "border-foreground bg-foreground text-background" : "bg-background text-muted-foreground",
                  )}
                >
                  {pad2(i + 1)}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] leading-6 font-semibold">
                    {s.title}
                    {s.duration && <Duration>{s.duration}</Duration>}
                  </span>
                  <span className={cn("text-pretty text-[14px] leading-[22px] text-muted-foreground", !on && "line-clamp-1 @4xl:line-clamp-2")}>{s.text}</span>
                </span>
                {auto && on && (
                  <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-0.5 overflow-hidden rounded-full bg-border">
                    <span
                      key={`${active}-${playing}`}
                      onAnimationEnd={() => select((active + 1) % steps.length)}
                      style={{ animationDuration: `${autoAdvance}ms`, animationPlayState: running ? "running" : "paused" }}
                      className={cn("block h-full origin-left bg-foreground/70", playing ? "animate-[su-step-progress_linear_both]" : "scale-x-0")}
                    />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {auto && (
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className={cn("ml-4 inline-flex w-fit items-center gap-1.5 rounded-md text-[12.5px] font-medium text-muted-foreground hover:text-foreground", focusRing)}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
            {playing ? "Pause the tour" : "Play the tour"}
          </button>
        )}
      </div>
      <div
        id={`${base}-panel`}
        role="tabpanel"
        aria-labelledby={`${base}-tab-${active}`}
        {...holdProps}
        // Narrow: as tall as the visual needs. Wide: a fixed 4:3 frame, so switching steps never shifts the list.
        className="relative grid min-h-60 w-full overflow-hidden rounded-2xl border bg-muted/40 @4xl:block @4xl:aspect-[4/3] @4xl:min-h-0"
      >
        {/* Keyed by step, so each visual rises in once when it becomes active. */}
        <div key={active} className="relative @4xl:absolute @4xl:inset-0 animate-[su-rise_var(--su-dur-slow)_var(--su-ease-out)_both,su-fade-in_var(--su-dur-slow)_var(--su-ease-out)_both] motion-reduce:animate-none">
          {current?.visual}
        </div>
      </div>
    </div>
  );
}

export function HowItWorks({ eyebrow, title, lead, steps, variant = "row", autoAdvance, active, onActiveChange, action, align = "center", spacing = "default", className }: HowItWorksProps) {
  return (
    <section data-slot="how-it-works" className={cn("@container mx-auto w-full max-w-6xl px-4 sm:px-6", spacing === "tight" ? "py-10 sm:py-14" : "py-14 sm:py-20", className)}>
      <SectionHeading eyebrow={eyebrow} title={title} lead={lead} align={align} className="mb-10 sm:mb-12" />
      {variant === "split" ? (
        <SplitVariant steps={steps} autoAdvance={autoAdvance} active={active} onActiveChange={onActiveChange} />
      ) : (
        <RowVariant steps={steps} />
      )}
      {action && (
        <div className={cn("mt-10 flex", align === "center" ? "justify-center" : "justify-start")}>
          <ArrowLink action={action} />
        </div>
      )}
    </section>
  );
}
