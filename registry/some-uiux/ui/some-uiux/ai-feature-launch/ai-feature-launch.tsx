"use client";
/** @registry name="ai-feature-launch" type="block" title="AI Feature Launch" description="An in-product card that introduces a new AI feature: a small looping preview per step, a step title with three benefit rows, page dots that advance on their own until the reader takes over, a workspace switch that saves optimistically with cancel and error handling, and Try it and Learn more actions." */

/*
 * AI Feature Launch. One requestAnimationFrame clock owns the loop time of the current step (capped at 64ms a frame,
 * so a background tab never jumps). The preview is a pure function of that time, re-rendered on a 40ms grid; the
 * active dot fills with the same time and autoplay moves on when a loop ends. The clock sleeps off screen, in hidden
 * tabs and with reduced motion, where each step shows its poster frame instead. Any press, key or focus inside the
 * card ends autoplay for good, and a hovering pointer holds the current step. Every step's copy shares one grid cell,
 * so the card keeps the height of its tallest step. The workspace switch flips at once and saves behind the scenes;
 * a second flip aborts that save and puts the old value back, as does a failed save, which also leaves a message.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CalendarDays, Check, CircleAlert, Link2, Lock, MessageSquareText, RefreshCw, ShieldCheck, Table2, Languages, Search, UserCheck } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ColumnFillDemo, NotesToTasksDemo, ReplyDraftDemo } from "./ai-feature-launch-demos";

export interface LaunchBenefit {
  /** A 16px icon. */
  icon?: ReactNode;
  label: string;
}

export interface LaunchStep {
  id: string;
  title: string;
  description: string;
  /** Up to three short rows. */
  benefits: LaunchBenefit[];
  /** The preview above the copy. A function receives the loop time and the loop length in ms. */
  demo?: ReactNode | ((time: number, duration: number) => ReactNode);
  /** Which moment of the loop to freeze on under reduced motion, in ms. Default 60% of the loop. */
  posterTime?: number;
}

export interface AiFeatureLaunchProps {
  steps?: LaunchStep[];
  /** Controlled step index. Pair with onStepChange. */
  step?: number;
  defaultStep?: number;
  /** Fires on every step change: dots, arrow keys and autoplay. */
  onStepChange?: (index: number) => void;
  /** Moves to the next step after each loop until the reader interacts. Off with reduced motion. Default true. */
  autoPlay?: boolean;
  /** One preview loop in ms. Default 6400. */
  stepDuration?: number;
  /** Default "Fernhill". */
  workspaceName?: string;
  /** People the workspace setting applies to. Default 36. */
  memberCount?: number;
  /** false disables the switch and points to an admin; the primary action stays available. Default true. */
  canManage?: boolean;
  /** Controlled workspace setting: update it when onEnabledChange resolves. */
  enabled?: boolean;
  defaultEnabled?: boolean;
  /** Saves the setting. Flipping the switch again aborts `signal`; a rejection reverts with its message. Simulated (900ms) when omitted. */
  onEnabledChange?: (enabled: boolean, signal: AbortSignal) => Promise<void> | void;
  /** The primary action; its button spins until the promise settles. Left out, it is simulated. */
  onTry?: (signal: AbortSignal) => Promise<void> | void;
  /** The secondary action, such as opening the docs. Simulated when omitted. */
  onLearnMore?: () => void;
  /** Credited in the footer. null hides the credit. */
  model?: { name: string; mark?: ReactNode } | null;
  /** The small label above the step title. Default "New". null hides it. */
  badge?: ReactNode;
  /** Switch and button text. Defaults: "Turn on for {workspaceName}", "Try it", "Read the guide". */
  labels?: { enable?: string; try?: string; learnMore?: string };
  className?: string;
}

export const AI_FEATURE_LAUNCH_STEPS: LaunchStep[] = [
  {
    id: "tasks",
    title: "Turn notes into tasks",
    description: "Highlight a meeting note and the assistant lists who does what, and by when.",
    benefits: [
      { icon: <UserCheck />, label: "Assigns each task to the person named" },
      { icon: <CalendarDays />, label: "Understands dates like “next Friday”" },
      { icon: <Link2 />, label: "Links every task back to its note" },
    ],
    demo: NotesToTasksDemo,
    posterTime: 4600,
  },
  {
    id: "reply",
    title: "Draft replies that sound like you",
    description: "It reads the conversation and writes a first draft you can send as is or adjust.",
    benefits: [
      { icon: <MessageSquareText />, label: "Learns the tone of your past replies" },
      { icon: <ShieldCheck />, label: "Nothing is sent until you press Send" },
      { icon: <Languages />, label: "Answers in the customer’s language" },
    ],
    demo: ReplyDraftDemo,
    posterTime: 4900,
  },
  {
    id: "fill",
    title: "Fill a column from a prompt",
    description: "Name a column and every row gets a value from your records, with the source attached.",
    benefits: [
      { icon: <Table2 />, label: "Handles tables of up to 500 rows" },
      { icon: <Search />, label: "Shows where each value came from" },
      { icon: <RefreshCw />, label: "Refreshes when a record changes" },
    ],
    demo: ColumnFillDemo,
    posterTime: 4700,
  },
];

const DEFAULT_MODEL = { name: "Lumen 4 Pro" };
const QUANTUM = 40;

type Save =
  | { kind: "idle" }
  | { kind: "saving"; value: boolean }
  | { kind: "saved"; value: boolean }
  | { kind: "cancelled"; value: boolean }
  | { kind: "error"; value: boolean; message: string };

/** A wait that rejects as soon as `signal` aborts. */
function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const timer = setTimeout(resolve, ms);
  signal.addEventListener(
    "abort",
    () => {
      clearTimeout(timer);
      reject(signal.reason);
    },
    { once: true },
  );
  return promise;
}

export function AiFeatureLaunch({
  steps = AI_FEATURE_LAUNCH_STEPS,
  step,
  defaultStep = 0,
  onStepChange,
  autoPlay = true,
  stepDuration = 6400,
  workspaceName = "Fernhill",
  memberCount = 36,
  canManage = true,
  enabled,
  defaultEnabled = false,
  onEnabledChange,
  onTry,
  onLearnMore,
  model = DEFAULT_MODEL,
  badge = "New",
  labels,
  className,
}: AiFeatureLaunchProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const count = steps.length;
  const duration = Math.max(1000, stepDuration);

  const [internal, setInternal] = useState(defaultStep);
  const index = count ? Math.min(Math.max(0, Math.round(step ?? internal)), count - 1) : 0;
  const current = steps[index];

  // Ends for good on the first press, key or focus inside the card.
  const [touched, setTouched] = useState(false);
  const autoOn = autoPlay && !touched && !reduced && count > 1;
  const running = inView && visible && !reduced && count > 0;

  // Loop time on a 40ms grid; the precise time lives in `pos`, which every step change resets.
  const [t, setT] = useState(0);
  const [seen, setSeen] = useState({ index, swaps: 0 });
  const [leaving, setLeaving] = useState<{ index: number; t: number } | null>(null);
  if (seen.index !== index) {
    setSeen({ index, swaps: seen.swaps + 1 });
    setLeaving(reduced || seen.index >= count ? null : { index: seen.index, t });
    setT(0);
  }
  const pos = useRef(0);
  useLayoutEffect(() => {
    pos.current = 0;
  }, [index]);
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(null), 120);
    return () => clearTimeout(timer);
  }, [leaving]);

  const go = (next: number) => {
    if (!count) return;
    const i = ((next % count) + count) % count;
    if (i === index) return;
    if (step === undefined) setInternal(i);
    onStepChange?.(i);
  };

  const hover = useRef(false);
  // A hovered card keeps its step; the dot then shows full instead of refilling.
  const [held, setHeld] = useState(false);
  const latest = useRef({ autoOn, go });
  useEffect(() => {
    latest.current = { autoOn, go };
  });

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    let lastQ = -1;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      let p = pos.current + dt;
      if (p >= duration) {
        // A parent that controls `step` may ignore the request; the loop simply carries on until the index changes.
        if (latest.current.autoOn && !hover.current) latest.current.go(index + 1);
        else if (hover.current) setHeld(true);
        p %= duration;
      }
      pos.current = p;
      const q = Math.floor(p / QUANTUM) * QUANTUM;
      if (q !== lastQ) {
        lastQ = q;
        setT(q);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, index, duration]);

  const frameOf = (s: LaunchStep, time: number) => (typeof s.demo === "function" ? s.demo(time, duration) : s.demo);
  const poster = (s: LaunchStep) => Math.min(duration, Math.max(0, s.posterTime ?? duration * 0.6));
  const shownT = reduced && current ? poster(current) : t;

  /* ── Workspace setting ── */

  const [own, setOwn] = useState(defaultEnabled);
  const committed = enabled ?? own;
  const [save, setSave] = useState<Save>({ kind: "idle" });
  const [live, setLive] = useState("");
  const saveCtl = useRef<AbortController | null>(null);
  const tryCtl = useRef<AbortController | null>(null);
  const [trying, setTrying] = useState(false);
  useEffect(
    () => () => {
      saveCtl.current?.abort();
      tryCtl.current?.abort();
    },
    [],
  );
  const members = `${memberCount.toLocaleString("en-US")} ${memberCount === 1 ? "member" : "members"}`;
  // "all 36 members", or "the only member" for a workspace of one.
  const everyone = memberCount === 1 ? "the only member" : `all ${members}`;
  const simulatedSave = !onEnabledChange;

  const toggle = () => {
    if (!canManage) return;
    if (save.kind === "saving") {
      saveCtl.current?.abort();
      saveCtl.current = null;
      setSave({ kind: "cancelled", value: committed });
      setLive(`Save cancelled. AI stays ${committed ? "on" : "off"} for ${workspaceName}.`);
      return;
    }
    const next = !committed;
    const ctl = new AbortController();
    saveCtl.current = ctl;
    setSave({ kind: "saving", value: next });
    setLive(`Turning AI ${next ? "on" : "off"} for ${members}.`);
    (async () => {
      if (onEnabledChange) await onEnabledChange(next, ctl.signal);
      else await wait(900, ctl.signal);
    })().then(
      () => {
        if (ctl.signal.aborted) return;
        saveCtl.current = null;
        if (enabled === undefined) setOwn(next);
        setSave({ kind: "saved", value: next });
        setLive(`${next ? `AI is on for ${everyone}` : `AI is off for ${workspaceName}`}.${simulatedSave ? " Simulated, nothing was saved." : ""}`);
      },
      (error: unknown) => {
        if (ctl.signal.aborted) return;
        saveCtl.current = null;
        const message = error instanceof Error && error.message ? error.message : "Something went wrong.";
        setSave({ kind: "error", value: committed, message });
        setLive(`Couldn't save the setting. ${message}`);
      },
    );
  };

  const shownOn = save.kind === "saving" ? save.value : committed;

  const tryIt = () => {
    if (trying) return;
    const ctl = new AbortController();
    tryCtl.current = ctl;
    setTrying(true);
    (async () => {
      if (onTry) await onTry(ctl.signal);
      else await wait(700, ctl.signal);
    })().then(
      () => {
        if (ctl.signal.aborted) return;
        setTrying(false);
        setLive(onTry ? `Opened ${current?.title ?? "the feature"}.` : `Would open ${current?.title.toLowerCase() ?? "the feature"}. Simulated.`);
      },
      (error: unknown) => {
        if (ctl.signal.aborted) return;
        setTrying(false);
        setLive(`Couldn't open it. ${error instanceof Error ? error.message : ""}`.trim());
      },
    );
  };

  const learnMore = () => {
    if (onLearnMore) onLearnMore();
    else setLive("Would open the feature guide. Simulated.");
  };

  /* ── Dots ── */

  const dots = useRef<(HTMLButtonElement | null)[]>([]);
  const onDotKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, number> = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: count - 1 };
    const target = moves[e.key];
    if (target === undefined) return;
    e.preventDefault();
    const i = ((target % count) + count) % count;
    go(i);
    dots.current[i]?.focus();
  };

  const note: { key: string; tone: "muted" | "ok" | "error"; icon?: ReactNode; text: ReactNode } = !canManage
    ? { key: "locked", tone: "muted", icon: <Lock />, text: "Ask a workspace admin to change this. You can still try it." }
    : save.kind === "saving"
      ? { key: "saving", tone: "muted", text: <ShimmerText text={`Turning ${save.value ? "on" : "off"} for ${members}`} variant="sweep" duration={1.4} /> }
      : save.kind === "error"
        ? { key: "error", tone: "error", icon: <CircleAlert />, text: `Couldn't save. ${save.message}` }
        : save.kind === "cancelled"
          ? { key: "cancelled", tone: "muted", text: `Cancelled. It stays ${committed ? "on" : "off"}.` }
          : committed
            ? { key: "on", tone: "ok", icon: <Check />, text: `On for ${everyone}.` }
            : { key: "off", tone: "muted", text: `Applies to ${everyone} of ${workspaceName}.` };

  const switchId = `${uid}-switch`;
  const titleId = `${uid}-title-${index}`;

  return (
    <section
      ref={root}
      aria-labelledby={current ? titleId : undefined}
      aria-label={current ? undefined : "New AI feature"}
      onPointerDownCapture={() => setTouched(true)}
      onKeyDownCapture={() => setTouched(true)}
      onFocusCapture={() => setTouched(true)}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") hover.current = true;
      }}
      onPointerLeave={() => {
        hover.current = false;
        setHeld(false);
      }}
      className={cn("@container w-full max-w-[520px] rounded-[14px] bg-card p-2 text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      {count > 0 && (
        <div aria-hidden="true" className="relative grid h-[188px] overflow-hidden rounded-[10px] bg-muted p-3 @min-[440px]:h-[196px] @min-[440px]:p-4">
          {leaving && steps[leaving.index] && (
            <div key={`out-${seen.swaps}`} className="pointer-events-none [grid-area:1/1] animate-[su-ai-feature-launch-out_100ms_ease-out_forwards]">
              {frameOf(steps[leaving.index]!, leaving.t)}
            </div>
          )}
          {current && (
            <div key={`in-${index}`} className={cn("[grid-area:1/1]", seen.swaps > 0 && "animate-[su-ai-feature-launch-in_160ms_var(--su-ease-out)_both] motion-reduce:animate-none")}>
              {frameOf(current, shownT)}
            </div>
          )}
        </div>
      )}

      <div className="px-3 pb-3 pt-4 @min-[440px]:px-4 @min-[440px]:pb-4">
        {count > 0 && (
          <div className="flex h-6 items-center gap-3">
            {badge !== null && <span className="inline-flex h-5 items-center rounded-full bg-primary/10 px-2 text-[11.5px] font-medium text-primary">{badge}</span>}
            {count > 1 && (
              <div role="group" aria-label="Tour steps" className="relative ml-auto flex">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0.5 top-[9px] h-1.5 w-4 overflow-hidden rounded-full bg-foreground/20 transition-transform duration-[240ms] ease-(--su-ease-out) motion-reduce:transition-none"
                  style={{ transform: `translateX(${index * 20}px)` }}
                >
                  <span className="block h-full origin-left rounded-full bg-foreground" style={{ transform: `scaleX(${autoOn && running && !held ? Math.min(1, t / duration) : 1})` }} />
                </span>
                {steps.map((s, i) => (
                  <button
                    key={s.id}
                    ref={(el) => {
                      dots.current[i] = el;
                    }}
                    type="button"
                    tabIndex={i === index ? 0 : -1}
                    aria-current={i === index ? "step" : undefined}
                    aria-label={`Step ${i + 1} of ${count}: ${s.title}`}
                    onClick={() => go(i)}
                    onKeyDown={onDotKey}
                    className={cn("group flex h-6 w-5 items-center justify-center rounded-[6px]", focusRing)}
                  >
                    <span className={cn("size-1.5 rounded-full bg-foreground/25 transition-opacity duration-150 group-hover:bg-foreground/45", i === index && "opacity-0")} />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-2 grid">
          {steps.map((s, i) => {
            const active = i === index;
            const out = leaving?.index === i;
            return (
              <div
                key={s.id}
                aria-hidden={active ? undefined : true}
                inert={!active}
                className={cn(
                  "[grid-area:1/1]",
                  active ? (seen.swaps > 0 ? "animate-[su-ai-feature-launch-in_160ms_var(--su-ease-out)_both] motion-reduce:animate-none" : "") : out ? "animate-[su-ai-feature-launch-out_100ms_ease-out_forwards]" : "invisible",
                )}
              >
                <h3 id={`${uid}-title-${i}`} className="text-balance text-[16px] font-semibold leading-6 tracking-[-0.01em]">
                  {s.title}
                </h3>
                <p className="mt-1 text-pretty text-[13.5px] leading-5 text-muted-foreground">{s.description}</p>
                <ul className="mt-3 space-y-2">
                  {s.benefits.slice(0, 3).map((b) => (
                    <li key={b.label} className="flex min-w-0 items-center gap-2.5 text-[13.5px] leading-5">
                      <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4 [&_svg]:stroke-[1.75]">
                        {b.icon}
                      </span>
                      <span className="min-w-0">{b.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className={cn(count > 0 && "mt-4 border-t border-border pt-4")}>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor={switchId} className={cn("text-[13.5px] font-medium leading-5", !canManage && "text-muted-foreground")}>
              {labels?.enable ?? `Turn on for ${workspaceName}`}
            </label>
            <Switch id={switchId} checked={shownOn} onCheckedChange={toggle} disabled={!canManage} />
          </div>
          <div className="mt-1 flex min-h-5 items-start gap-1.5 text-[12.5px] leading-5">
            <SwapText value={note.key} className="min-w-0 max-w-full">
              <span className={cn("flex min-w-0 items-start gap-1.5", note.tone === "ok" ? "text-emerald-700 dark:text-emerald-400" : note.tone === "error" ? "text-red-700 dark:text-red-400" : "text-muted-foreground")}>
                {note.icon && (
                  <span aria-hidden="true" className="flex h-5 shrink-0 items-center [&_svg]:size-3.5">
                    {note.icon}
                  </span>
                )}
                <span className="min-w-0">{note.text}</span>
              </span>
            </SwapText>
          </div>
        </div>

        <div className="mt-4 flex flex-col-reverse gap-3 @min-[440px]:flex-row @min-[440px]:items-center">
          {model && (
            <p className="flex min-w-0 items-center justify-center gap-1.5 text-[12.5px] text-muted-foreground @min-[440px]:justify-start">
              <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center text-primary [&_svg]:size-3.5">
                {model.mark ?? <SparkGlyph />}
              </span>
              <span className="truncate">Built on {model.name}</span>
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 @min-[440px]:ml-auto @min-[440px]:flex">
            <Button variant="secondary" onClick={learnMore}>
              {labels?.learnMore ?? "Read the guide"}
            </Button>
            <Button onClick={tryIt} loading={trying}>
              {labels?.try ?? "Try it"}
            </Button>
          </div>
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {live}
      </p>
    </section>
  );
}

/** The default model mark: a neutral four-point spark. */
function SparkGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5c.3 2.9 1.6 4.2 4.5 4.5-2.9.3-4.2 1.6-4.5 4.5-.3-2.9-1.6-4.2-4.5-4.5 2.9-.3 4.2-1.6 4.5-4.5Z" />
      <path d="M12.5 10c.15 1.3.7 1.85 2 2-1.3.15-1.85.7-2 2-.15-1.3-.7-1.85-2-2 1.3-.15 1.85-.7 2-2Z" opacity=".6" />
    </svg>
  );
}
