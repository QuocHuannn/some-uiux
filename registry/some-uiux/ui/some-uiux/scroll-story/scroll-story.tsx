"use client";
/**
 * Scroll Story: a walkthrough block in which reading moves the product. The copy for each step scrolls past a product
 * card that stays put, and the card is scrubbed by the scroll position rather than switched: the waveform grows while
 * the upload runs, the transcript writes itself under a moving playhead, and filler words are struck out as their
 * stretch of audio fades and the running time counts down.
 *
 * Scrolling happens in its own focusable box. The position is smoothed by a spring and written to the card as three
 * CSS custom properties (one 0..1 value per step), which the card's styles read with calc(); text that has to change
 * per frame is written to its node directly. React re-renders only when the current step changes.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { createSpring, MotionStyle, type SpringHandle } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface ScrollStoryStep {
  id: string;
  /** Short name in the step counter ("Upload"). */
  label: string;
  title: string;
  body: string;
}

export interface ScrollStoryProps {
  steps?: ScrollStoryStep[];
  /**
   * The product card, drawn from the scroll. Gets `step` (the current index) and reads the CSS custom properties
   * --su-s0, --su-s1, … (each 0 to 1, how far that step has played). `setText(id, text)` targets are elements with
   * data-su-text="id" for per-frame text. The sample editor shows only with the sample steps; your own steps without a card read as text alone.
   */
  renderProduct?: (step: number) => ReactNode;
  /** Per-frame text for your own card: called with the overall progress (0 to steps.length); return { [data-su-text id]: text }. */
  frameText?: (progress: number) => Record<string, string>;
  /** Accessible name of the scroll box. */
  label?: string;
  onStepChange?: (index: number) => void;
  className?: string;
}

export const SAMPLE_STEPS: ScrollStoryStep[] = [
  { id: "upload", label: "Upload", title: "Drop in the whole recording", body: "Two hours off a field recorder or a call. Editing can start before the upload bar is even full." },
  {
    id: "transcript",
    label: "Transcript",
    title: "Read it instead of scrubbing",
    body: "Every word lands in the text with who said it, so the good part is found by reading, not by dragging a playhead.",
  },
  { id: "trim", label: "Trim", title: "Cut a word, cut the sound", body: "Strike the ums and false starts in the text and the audio closes up around them. The running time drops as you go." },
];

/** Portion of each step's scroll during which its animation plays; the rest holds the finished state. */
const PLAY = 0.72;
/**
 * Offset (in step heights) between the text and the card: a step's text crosses the reading line midway through its
 * animation, so the first step's text is just below the line at the top and the last is just above it at the end.
 */
const LEAD = (1 - PLAY) / 2;
const SPRING_CFG = { stiffness: 150, damping: 24, rest: 0.0005 };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/* ── Sample product: an interview editor ── */

// Rounded so the server and the browser print the same style strings.
const BARS = Array.from({ length: 44 }, (_, i) => Math.round((0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))) * 1000) / 1000);
/** How many bars wide the upload front is drawn, in bar units per unit of progress. */
const FRONT = 62;
/** Bars that hold filler words; they fade out in the trim step. */
const FILLER_BARS = new Set([9, 10, 23, 31, 32]);
const LINES: { who: string; words: [string, boolean][] }[] = [
  {
    who: "Maren",
    words: [
      ["So", false],
      ["um,", true],
      ["the first", false],
      ["kiln", false],
      ["we built", false],
      ["cracked", false],
      ["in a week.", false],
    ],
  },
  {
    who: "Joss",
    words: [
      ["And you", false],
      ["you know,", true],
      ["kept going?", false],
    ],
  },
  {
    who: "Maren",
    words: [
      ["We", false],
      ["sort of", true],
      ["had to. The orders", false],
      ["were already", false],
      ["paid for.", false],
    ],
  },
  {
    who: "Joss",
    words: [
      ["Like,", true],
      ["how many?", false],
    ],
  },
];

function sampleFrameText(p: number): Record<string, string> {
  const up = clamp01(p / PLAY);
  const trim = clamp01((p - 2) / PLAY);
  const secs = Math.round(2530 - trim * 203);
  return {
    upload: up < 1 ? `Uploading ${Math.round(up * 100)}%` : "Uploaded",
    time: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`,
  };
}

function SampleProduct({ step }: { step: number }) {
  let filler = 0;
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">ep-41-maren-and-joss.wav</p>
          <p className="text-xs text-muted-foreground" data-su-text="upload">
            Uploading 0%
          </p>
        </div>
        <p className="flex-none font-mono text-sm tabular-nums" data-su-text="time">
          42:10
        </p>
      </div>
      <div className="relative mx-4 mt-4 flex h-16 flex-none items-center gap-[3px]">
        {BARS.map((h, i) => (
          <span
            key={i}
            className="h-full flex-1 origin-center rounded-full bg-[var(--chart-1)]"
            style={
              {
                scale: `1 calc(${h} * clamp(0.06, calc(var(--su-s0, 0) * ${FRONT} - ${i}), 1))`,
                opacity: FILLER_BARS.has(i) ? "calc(1 - var(--su-s2, 0) * 0.85)" : undefined,
                background: FILLER_BARS.has(i) ? "color-mix(in oklab, var(--chart-1) calc((1 - var(--su-s2, 0)) * 100%), var(--destructive))" : undefined,
              } as CSSProperties
            }
          />
        ))}
        <span aria-hidden="true" className="absolute inset-y-[-4px] left-0 w-full" style={{ translate: "calc(var(--su-s1, 0) * 100%) 0", opacity: "clamp(0, calc(var(--su-s1, 0) * 8), 1)" }}>
          <span className="absolute inset-y-0 left-0 w-0.5 rounded-full bg-foreground" />
        </span>
      </div>
      <div className="mt-4 flex-1 space-y-2.5 overflow-hidden border-t px-4 py-3 text-[13px] leading-relaxed">
        {LINES.map((line, li) => (
          <p
            key={li}
            style={{ opacity: `clamp(0, calc(var(--su-s1, 0) * ${LINES.length + 1} - ${li}), 1)`, translate: `0 calc((1 - clamp(0, calc(var(--su-s1, 0) * ${LINES.length + 1} - ${li}), 1)) * 6px)` }}
          >
            <span className="mr-2 text-xs font-medium text-muted-foreground">{line.who}</span>
            {line.words.map(([w, isFiller], wi) => {
              if (!isFiller) return <span key={wi}>{w} </span>;
              const k = filler++;
              return (
                <span key={wi} className="relative" style={{ color: "color-mix(in oklab, var(--foreground), var(--destructive) calc(var(--su-s2, 0) * 100%))" }}>
                  {w}
                  <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px origin-left bg-destructive" style={{ scale: `clamp(0, calc(var(--su-s2, 0) * 6 - ${k}), 1) 1` }} />{" "}
                </span>
              );
            })}
          </p>
        ))}
      </div>
      <p className="border-t px-4 py-2 text-xs text-muted-foreground">{step === 2 ? "5 filler words marked" : step === 1 ? "2 speakers found" : "Waiting for audio"}</p>
    </div>
  );
}

export function ScrollStory(props: ScrollStoryProps) {
  // The sample editor plays when neither steps nor a card is given. Steps without a card read as text alone.
  const data = orSample(props, { steps: SAMPLE_STEPS, renderProduct: undefined });
  return <ScrollStoryView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function ScrollStoryView({ data, sample }: { data: ScrollStoryProps; sample: boolean }) {
  const { steps = NONE, renderProduct, frameText, label = sample ? "Interview editor walkthrough" : "Walkthrough", onStepChange, className } = data;
  const uid = useId();
  const region = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const pinned = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  const stepRef = useRef(0);
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [announce, setAnnounce] = useState("");
  const n = steps.length;
  const text = frameText ?? (sample ? sampleFrameText : undefined);
  // Callback props are read through a ref, so an inline frameText or onStepChange does not rebuild the spring (which
  // would snap the card to the scroll position mid-glide).
  const latest = useRef({ text, steps, onStepChange });
  useLayoutEffect(() => {
    latest.current = { text, steps, onStepChange };
  });

  // The reading line sits in the middle of the space the text can use (below the pinned card on narrow layouts).
  // Progress is how many step heights have crossed it (less LEAD); the padding above the first step and below the
  // last makes the scroll start at 0 and end exactly as the last step finishes playing.
  const geometry = useCallback(() => {
    const rg = region.current;
    const list = listRef.current;
    const pin = pinned.current;
    if (!rg || !list || !pin) return null;
    const stacked = getComputedStyle(pin).position === "sticky" && pin.offsetLeft === list.offsetLeft;
    const cardH = stacked ? pin.offsetHeight : 0;
    return { rg, list, cardH, line: (cardH + rg.clientHeight) / 2, pad: (rg.clientHeight - cardH) / 2 };
  }, []);

  const progressOf = useCallback(() => {
    const g = geometry();
    const first = g?.list.firstElementChild as HTMLElement | null;
    if (!g || !first || !first.offsetHeight) return 0;
    return Math.max(0, Math.min(n, (g.rg.scrollTop + g.line - first.offsetTop) / first.offsetHeight - LEAD));
  }, [geometry, n]);

  const fit = useCallback(() => {
    const g = geometry();
    if (!g) return;
    const h = (g.list.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
    const top = `${Math.max(24, Math.round(g.pad - LEAD * h))}px`;
    const bottom = `${Math.max(24, Math.ceil(g.pad + LEAD * h - (1 - PLAY) * h) + 4)}px`;
    if (g.list.style.paddingTop !== top || g.list.style.paddingBottom !== bottom) {
      g.list.style.paddingTop = top;
      g.list.style.paddingBottom = bottom;
    }
  }, [geometry]);

  const draw = useCallback(
    (p: number) => {
      const c = card.current;
      if (!c) return;
      for (let i = 0; i < n; i++) c.style.setProperty(`--su-s${i}`, clamp01((p - i) / PLAY).toFixed(4));
      if (bar.current) bar.current.style.scale = `${Math.min(1, p / (n - 1 + PLAY)).toFixed(4)} 1`;
      const { text, steps, onStepChange } = latest.current;
      if (text) {
        const out = text(p);
        for (const key of Object.keys(out)) {
          const el = c.querySelector<HTMLElement>(`[data-su-text="${key}"]`);
          if (el && el.textContent !== out[key]) el.textContent = out[key];
        }
      }
      const now = Math.min(n - 1, Math.floor(p + 0.0001));
      if (now !== stepRef.current) {
        stepRef.current = now;
        setStep(now);
        setAnnounce(`Step ${now + 1} of ${n}: ${steps[now]?.title ?? ""}`);
        onStepChange?.(now);
      }
    },
    [n],
  );

  // Reduced motion shows each step finished: progress snaps to the end of the step being read.
  const target = useCallback((p: number) => (reduced ? Math.min(n - 1, Math.floor(p + 0.0001)) + PLAY : p), [reduced, n]);

  useLayoutEffect(() => {
    fit();
    const sp = createSpring(target(progressOf()), { config: SPRING_CFG, onUpdate: draw });
    spring.current = sp;
    draw(sp.value);
    return () => {
      sp.stop();
      spring.current = null;
    };
  }, [draw, progressOf, target, fit]);

  useEffect(() => {
    const rg = region.current;
    if (!rg) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        spring.current?.set(target(progressOf()));
      });
    };
    rg.addEventListener("scroll", onScroll, { passive: true });
    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            fit();
            onScroll();
          });
    ro?.observe(rg);
    return () => {
      rg.removeEventListener("scroll", onScroll);
      ro?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [progressOf, target, fit]);

  const goTo = (i: number) => {
    const g = geometry();
    const first = g?.list.firstElementChild as HTMLElement | null;
    if (!g || !first) return;
    // Land just past the point where the step's animation has finished playing.
    const k = Math.max(0, Math.min(n - 1, i));
    const at = k + PLAY + (k < n - 1 ? 0.04 : 0);
    g.rg.scrollTo({ top: Math.ceil(first.offsetTop + (at + LEAD) * first.offsetHeight - g.line), behavior: reduced ? "auto" : "smooth" });
  };

  const current = Math.max(0, Math.min(step, n - 1));
  const hasCard = sample || !!renderProduct;
  return (
    <section aria-labelledby={`${uid}-name`} className={cn("@container w-full overflow-hidden rounded-2xl border bg-muted/30", className)}>
      <MotionStyle />
      <span id={`${uid}-name`} className="sr-only">
        {label}
      </span>
      <div
        ref={region}
        tabIndex={0}
        role="region"
        aria-label={`${label}, scroll to read`}
        className="relative h-[clamp(500px,80vh,640px)] overflow-y-auto outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div className={cn("relative grid grid-cols-1 @3xl:px-10", hasCard && "@3xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @3xl:gap-10")}>
          {/* The card: pinned at the top on narrow containers, pinned in the right column on wide ones. */}
          <div
            ref={pinned}
            className={cn("sticky top-0 z-10 order-1 bg-[color-mix(in_oklab,var(--muted)_30%,var(--background))] px-4 pt-4 pb-3 @3xl:px-0", hasCard && "@3xl:order-2 @3xl:flex @3xl:h-[clamp(500px,80vh,640px)] @3xl:flex-col @3xl:justify-center @3xl:bg-transparent @3xl:py-8")}
          >
            <div ref={card} aria-hidden="true" className={hasCard ? "h-[260px] @3xl:h-[400px]" : undefined}>
              {renderProduct ? renderProduct(current) : sample && <SampleProduct step={current} />}
            </div>
            {n > 0 && <div className={cn("flex items-center gap-2", hasCard && "mt-3")}>
              <button
                type="button"
                aria-label="Previous step"
                aria-disabled={current === 0 || undefined}
                onClick={() => current > 0 && goTo(current - 1)}
                className={cn(stepBtn, current === 0 && "opacity-40", focusRing)}
              >
                <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m4 10 4-4 4 4" />
                </svg>
              </button>
              <button
                type="button"
                aria-label="Next step"
                aria-disabled={current === n - 1 || undefined}
                onClick={() => current < n - 1 && goTo(current + 1)}
                className={cn(stepBtn, current === n - 1 && "opacity-40", focusRing)}
              >
                <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m4 6 4 4 4-4" />
                </svg>
              </button>
              <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-border">
                <span ref={bar} className="absolute inset-0 origin-left rounded-full bg-foreground" style={{ scale: "0 1" }} />
              </span>
              <span className="text-right font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                {current + 1}/{n} {steps[current]?.label}
              </span>
            </div>}
          </div>

          <ol ref={listRef} className={cn("order-2 px-5 @3xl:px-0", hasCard && "@3xl:order-1")}>
            {steps.map((s, i) => (
              <li
                key={s.id}
                aria-current={i === current ? "step" : undefined}
                className={cn(
                  "flex min-h-[clamp(190px,26vh,210px)] flex-col justify-center py-6 transition-opacity duration-(--su-dur-slow) @3xl:min-h-[clamp(300px,48vh,360px)]",
                  i === current ? "opacity-100" : "opacity-40",
                )}
              >
                <p className="font-mono text-xs text-muted-foreground">
                  {String(i + 1).padStart(2, "0")} {s.label}
                </p>
                <h3 className="mt-2 text-xl font-semibold tracking-tight text-balance @3xl:text-2xl">{s.title}</h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-pretty text-muted-foreground @3xl:text-base">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}

const stepBtn = "grid size-8 flex-none cursor-pointer place-items-center rounded-lg border bg-background text-muted-foreground hover:text-foreground pointer-coarse:size-10";

export default ScrollStory;
