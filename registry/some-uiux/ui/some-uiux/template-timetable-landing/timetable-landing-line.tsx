"use client";

/**
 * Two sections of the Timetable landing page.
 *
 * Signals: three guarantees (Hold, Resume, Relief line) as tabs over one track diagram with five stops. A run (a dot)
 * plays the chosen guarantee once: it waits at a red signal, restarts at the stop that failed, or takes the relief
 * line around an outage. It plays when the section first comes into view and on every tab change or Play again; the
 * clock pauses offscreen and in a hidden tab, and under reduced motion every play lands on its last frame at once.
 *
 * The line: eleven releases as stations on one vertical rail that fills as the page scrolls past them, with a
 * sticky board beside it on wide screens (the station being passed, in split-flap letters, and the running count of
 * additions). Under reduced motion the line is drawn in full.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button } from "@/components/ui/some-uiux/button";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SplitFlapText } from "@/components/ui/some-uiux/split-flap-text/split-flap-text";
import { useScrollStage } from "@/lib/some-uiux/scroll-stage";
import { cn } from "@/lib/some-uiux/utils";
import { NEXT_RELEASE, RELEASES, SIGNALS, addsThrough, type SignalId } from "./timetable-landing-data";

const MONO = "font-mono text-[11px] tracking-[0.16em] uppercase";

/* ── Signals ── */

const STOPS = [
  { name: "Plan", x: 60 },
  { name: "Fetch", x: 190 },
  { name: "Draft", x: 320 },
  { name: "Check", x: 450 },
  { name: "Send", x: 580 },
];
const LINE_Y = 72;
const RELIEF_Y = 138;
const SIGNAL_X = 515;
/** Draft, which the relief line serves from below while the main line is blocked. */
const RELIEF_STOP = 2;
const MAIN_ROUTE = `M60 ${LINE_Y} H580`;
const RELIEF_ROUTE = `M190 ${LINE_Y} C232 ${LINE_Y} 228 ${RELIEF_Y} 270 ${RELIEF_Y} H370 C412 ${RELIEF_Y} 408 ${LINE_Y} 450 ${LINE_Y}`;

/** One play of a guarantee: where the run is (x on its route) at each time, and when each step of the caption starts. */
interface Script {
  route: string;
  keys: { t: number; x: number }[];
  steps: number[];
  /** The run leaves the main line here, so its stop on the main line is never reached. */
  bypass?: number;
}

const SCRIPTS: Record<SignalId, Script> = {
  hold: {
    route: MAIN_ROUTE,
    keys: [
      { t: 0, x: 60 },
      { t: 560, x: 190 },
      { t: 760, x: 190 },
      { t: 1320, x: 320 },
      { t: 1520, x: 320 },
      { t: 2080, x: 450 },
      { t: 2280, x: 450 },
      { t: 2640, x: SIGNAL_X - 14 },
      { t: 3700, x: SIGNAL_X - 14 },
      { t: 4320, x: 580 },
    ],
    steps: [0, 2640, 3700, 4320],
  },
  resume: {
    route: MAIN_ROUTE,
    keys: [
      { t: 0, x: 60 },
      { t: 560, x: 190 },
      { t: 760, x: 190 },
      { t: 1320, x: 320 },
      { t: 1520, x: 320 },
      { t: 2080, x: 450 },
      { t: 3200, x: 450 },
      { t: 3900, x: 580 },
    ],
    steps: [0, 2080, 3040, 3900],
  },
  relief: {
    route: `M60 ${LINE_Y} H190 C232 ${LINE_Y} 228 ${RELIEF_Y} 270 ${RELIEF_Y} H370 C412 ${RELIEF_Y} 408 ${LINE_Y} 450 ${LINE_Y} H580`,
    keys: [
      { t: 0, x: 60 },
      { t: 560, x: 190 },
      { t: 900, x: 190 },
      { t: 1500, x: 320 },
      { t: 1800, x: 320 },
      { t: 2400, x: 450 },
      { t: 2600, x: 450 },
      { t: 3160, x: 580 },
    ],
    steps: [0, 900, 1500, 2400],
    bypass: RELIEF_STOP,
  },
};

const scriptEnd = (s: Script) => s.keys[s.keys.length - 1].t;
const easeInOut = (u: number) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

/** The run's x at time t: eased between keys, so it slows into and out of each stop. */
function xAt(s: Script, t: number) {
  const k = s.keys;
  if (t <= k[0].t) return k[0].x;
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i].t) {
      const span = k[i].t - k[i - 1].t;
      return k[i - 1].x + (k[i].x - k[i - 1].x) * easeInOut(span ? (t - k[i - 1].t) / span : 1);
    }
  }
  return k[k.length - 1].x;
}

/** Points along a route by x, sampled from the drawn path (every route only moves rightwards). */
function sampleRoute(path: SVGPathElement): [number, number][] {
  const len = path.getTotalLength();
  const out: [number, number][] = [];
  for (let i = 0; i <= 160; i++) {
    const p = path.getPointAtLength((len * i) / 160);
    out.push([p.x, p.y]);
  }
  return out;
}

function yOnRoute(samples: [number, number][], x: number) {
  for (let i = 1; i < samples.length; i++) {
    const [x1, y1] = samples[i];
    if (x <= x1) {
      const [x0, y0] = samples[i - 1];
      return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return samples.length ? samples[samples.length - 1][1] : LINE_Y;
}

export function Signals() {
  const [mode, setMode] = useState<SignalId>("hold");
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const routeRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGGElement>(null);
  const stopRefs = useRef<(SVGCircleElement | null)[]>([]);
  const reliefStopRef = useRef<SVGCircleElement>(null);
  const clock = useRef({ t: 0, mode: "hold" as SignalId });
  const samples = useRef<[number, number][]>([]);
  const started = useRef(false);
  const inView = useInView(rootRef, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const ids = { tabs: useId(), panel: useId() };
  const sig = SIGNALS.find((s) => s.id === mode)!;
  const script = SCRIPTS[mode];

  // Draws the run at the clock's time: the dot straight to the DOM, the stops it has reached, and the caption's step.
  const draw = () => {
    const s = SCRIPTS[clock.current.mode];
    const x = xAt(s, clock.current.t);
    const y = yOnRoute(samples.current, x);
    dotRef.current?.setAttribute("transform", `translate(${x} ${y})`);
    stopRefs.current.forEach((c, i) => c?.setAttribute("data-reached", String(i !== s.bypass && x >= STOPS[i].x - 0.5)));
    reliefStopRef.current?.setAttribute("data-reached", String(s.bypass !== undefined && x >= STOPS[s.bypass].x - 0.5));
    let n = 0;
    s.steps.forEach((at, i) => clock.current.t >= at && (n = i));
    setStep(n);
  };

  const play = (next: SignalId) => {
    clock.current = { t: 0, mode: next };
    started.current = true;
    if (reduced) {
      clock.current.t = scriptEnd(SCRIPTS[next]);
      setPlaying(false);
      draw();
    } else setPlaying(true);
  };

  // The route path changes with the mode: sample it once it is in the DOM, then redraw.
  useLayoutEffect(() => {
    if (routeRef.current) samples.current = sampleRoute(routeRef.current);
    draw();

  }, [mode]);

  // First time in view: play the current guarantee once. Under reduced motion show its last frame.
  useEffect(() => {
    if (started.current || !inView) return;
    play(mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the first entry matters
  }, [inView]);

  // Reduced motion arriving mid-play (it is read after hydration): land on the last frame.
  useEffect(() => {
    if (!reduced || !playing) return;
    clock.current.t = scriptEnd(SCRIPTS[clock.current.mode]);
    draw();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- ends the play the media query just cancelled
    setPlaying(false);

  }, [reduced, playing]);

  // The clock: capped steps so a hidden tab never jumps; paused offscreen and in a hidden tab.
  useEffect(() => {
    if (!playing || !inView || !visible || reduced) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      clock.current.t += Math.min(64, now - last);
      last = now;
      const end = scriptEnd(SCRIPTS[clock.current.mode]);
      if (clock.current.t >= end) {
        clock.current.t = end;
        draw();
        setPlaying(false);
        return;
      }
      draw();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);

  }, [playing, inView, visible, reduced]);

  const held = mode === "hold" && step >= 1 && step < 2;
  const failed = mode === "resume" && step === 1;
  const restarted = mode === "resume" && step >= 2;

  return (
    // Tabs, then the diagram, then the words: on a phone the run plays right under the tab that started it.
    <div ref={rootRef} className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-5">
      <div className="lg:col-start-1 lg:row-start-1">
        <SegmentedControl
          role="tablist"
          aria-label="Guarantee"
          size="sm"
          options={SIGNALS.map((s) => ({ value: s.id, label: s.label, id: `${ids.tabs}-${s.id}`, controls: ids.panel }))}
          value={mode}
          onValueChange={(v) => {
            setMode(v as SignalId);
            play(v as SignalId);
          }}
        />
      </div>
      <div id={ids.panel} role="tabpanel" aria-labelledby={`${ids.tabs}-${mode}`} className="lg:col-start-1 lg:row-start-2">
        <h3 className="max-w-[22ch] text-[22px] leading-tight font-semibold tracking-[-0.015em] text-balance">{sig.title}</h3>
        <p className="mt-2.5 max-w-[52ch] text-[14.5px] leading-relaxed text-pretty text-muted-foreground">{sig.body}</p>
        <ol className="mt-5 grid gap-2">
          {sig.steps.map((label, i) => (
            <li key={label} aria-current={i === step ? "step" : undefined} className={cn("flex items-start gap-3 text-[13.5px] transition-colors duration-(--su-dur-fast)", i <= step ? "text-foreground" : "text-muted-foreground")}>
              <span
                aria-hidden="true"
                className={cn(
                  "mt-[3px] grid size-4 shrink-0 place-items-center rounded-full border font-mono text-[9px] tabular-nums transition-colors duration-(--su-dur-fast)",
                  i < step || (i === step && !playing) ? "border-[var(--su-tt-line)] bg-[var(--su-tt-line)] text-[var(--su-tt-on-line)]" : i === step ? "border-[var(--su-tt-line)] text-foreground" : "border-[var(--border)]",
                )}
              >
                {i + 1}
              </span>
              {label}
            </li>
          ))}
        </ol>
      </div>

      <div className="row-start-2 flex flex-col rounded-[20px] border border-[var(--border)] bg-card p-3 sm:p-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="flex items-center justify-between gap-3 px-1">
          <p className={cn(MONO, "text-muted-foreground")}>Run · five stops</p>
          <Button variant="secondary" size="sm" onClick={() => play(mode)}>
            Play again
          </Button>
        </div>
        <svg viewBox="0 0 640 176" className="mt-3 block h-auto w-full overflow-visible" role="img" aria-label={`Track diagram: ${sig.steps.join(", then ")}.`}>
          {/* Sleepers under the main line. */}
          <path d={`M40 ${LINE_Y} H600`} className="stroke-[var(--su-tt-rail)]" strokeWidth="9" strokeDasharray="1.5 9" />
          <path d={`M40 ${LINE_Y} H600`} className="stroke-[var(--su-tt-track)]" strokeWidth="2.5" strokeLinecap="round" />
          <path d={RELIEF_ROUTE} fill="none" className={cn("transition-[stroke] duration-(--su-dur-base)", mode === "relief" ? "stroke-[var(--su-tt-line)]" : "stroke-[var(--su-tt-rail)]")} strokeWidth="2.5" strokeDasharray={mode === "relief" ? undefined : "5 6"} />
          <text x="320" y="164" textAnchor="middle" className="fill-muted-foreground font-mono text-[19px] tracking-[0.12em] uppercase sm:text-[11px]">
            Relief line
          </text>
          <path ref={routeRef} d={script.route} fill="none" stroke="none" />

          {mode === "relief" && (
            <>
              <g transform={`translate(255 ${LINE_Y})`} className="stroke-red-600 dark:stroke-red-400" strokeWidth="2.5" strokeLinecap="round">
                <circle r="11" className="fill-card" />
                <path d="M-5 -5 5 5M5 -5-5 5" />
              </g>
              {/* Draft, served on the relief line while the main line is blocked. */}
              <circle
                ref={reliefStopRef}
                cx={STOPS[RELIEF_STOP].x}
                cy={RELIEF_Y}
                r="6.5"
                strokeWidth="2.5"
                className="fill-card stroke-[var(--su-tt-line)] transition-[fill] duration-(--su-dur-fast) data-[reached=true]:fill-[var(--su-tt-line)]"
              />
            </>
          )}

          {/* The signal before Send. */}
          <g transform={`translate(${SIGNAL_X} 0)`}>
            <path d={`M0 ${LINE_Y - 8} V24`} className="stroke-[var(--su-tt-track)]" strokeWidth="2" />
            <rect x="-9" y="6" width="18" height="30" rx="9" className="fill-[var(--su-tt-board)]" />
            <circle cy="14" r="4.5" className={cn("transition-[fill] duration-(--su-dur-fast)", mode === "hold" && step < 2 ? "fill-red-500" : "fill-white/15")} />
            <circle cy="28" r="4.5" className={cn("transition-[fill] duration-(--su-dur-fast)", mode === "hold" && step < 2 ? "fill-white/15" : "fill-emerald-400")} />
          </g>

          {STOPS.map((s, i) => {
            const fail = s.name === "Check" && failed;
            const bypassed = script.bypass === i;
            return (
              <g key={s.name} transform={`translate(${s.x} ${LINE_Y})`}>
                <circle
                  ref={(el) => {
                    stopRefs.current[i] = el;
                  }}
                  r="8"
                  strokeWidth="2.5"
                  strokeDasharray={bypassed ? "3 3.3" : undefined}
                  className={cn(
                    "fill-card transition-[fill,stroke] duration-(--su-dur-fast) data-[reached=true]:fill-[var(--su-tt-line)]",
                    fail ? "stroke-red-600 dark:stroke-red-400" : bypassed ? "stroke-muted-foreground" : "stroke-[var(--su-tt-track)]",
                  )}
                />
                {s.name === "Check" && restarted && <circle r="13" fill="none" strokeWidth="1.5" className="stroke-[var(--su-tt-line)]" strokeDasharray="3 3" />}
                <text y="-20" textAnchor="middle" className={cn("text-[24px] font-medium sm:text-[12.5px]", fail ? "fill-red-700 dark:fill-red-400" : bypassed ? "fill-muted-foreground" : "fill-foreground")}>
                  {s.name}
                </text>
                {s.name === "Send" && held && (
                  <text y="34" textAnchor="middle" className="fill-muted-foreground font-mono text-[19px] tracking-[0.1em] uppercase sm:text-[10.5px]">
                    held
                  </text>
                )}
              </g>
            );
          })}

          <g ref={dotRef} transform={`translate(60 ${LINE_Y})`}>
            <circle r="11" className={cn("fill-[var(--su-tt-line)] opacity-25 motion-safe:transition-opacity", held && "opacity-40")} />
            <circle r="5.5" className="fill-foreground" />
          </g>
        </svg>
        <p aria-hidden="true" className="mt-auto flex items-baseline justify-between gap-4 border-t border-[var(--border)] px-1 pt-3 text-[13.5px]">
          <span className="min-w-0 truncate">{step >= 0 ? sig.steps[step] : sig.steps[0]}</span>
          <span className="shrink-0 font-mono text-[11px] tracking-[0.1em] text-muted-foreground tabular-nums">
            {Math.max(0, step) + 1} / {sig.steps.length}
          </span>
        </p>
      </div>
    </div>
  );
}

/* ── The line ── */

/** Keeps a station list's offsets (as fractions of its height) and height, read only on resize. */
function useStationLayout(listRef: RefObject<HTMLOListElement | null>) {
  const layout = useRef({ height: 1, stops: [] as number[] });
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const measure = () => {
      const h = Math.max(1, el.offsetHeight);
      layout.current = { height: h, stops: [...el.querySelectorAll<HTMLElement>("[data-station]")].map((s) => (s.offsetTop + 10) / h) };
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [listRef]);
  return layout;
}

export function ReleaseLine() {
  const listRef = useRef<HTMLOListElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const [index, setIndex] = useState(0);
  const last = useRef(0);
  const layout = useStationLayout(listRef);

  useScrollStage(
    listRef,
    (p, { reduced, el }) => {
      const { height, stops } = layout.current;
      let f = 1;
      if (!reduced) {
        const view = window.innerHeight;
        // Where the list's top is, from the pass progress: then how far a reading line at 55% of the view has come.
        const top = view - p * (height + view);
        f = Math.min(1, Math.max(0, (view * 0.55 - top) / height));
      }
      if (fillRef.current) fillRef.current.style.transform = `scaleY(${f})`;
      let n = 0;
      el.querySelectorAll<HTMLElement>("[data-station]").forEach((s, i) => {
        const reached = f >= (stops[i] ?? 1) - 0.0001;
        s.dataset.reached = String(reached);
        if (reached) n = i;
      });
      if (n !== last.current) {
        last.current = n;
        setIndex(n);
      }
    },
    { mode: "pass" },
  );

  const r = RELEASES[index];

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12">
      {/* The sticky board repeats what the list says, for sighted readers on wide screens. */}
      <div aria-hidden="true" className="hidden lg:block">
        <div className="sticky top-28 rounded-[20px] border border-[var(--border)] bg-card p-5">
          <p className={cn(MONO, "text-muted-foreground")}>Now passing</p>
          <div className="dark mt-3 inline-flex rounded-[12px] bg-[var(--su-tt-board)] px-3 py-2.5">
            <SplitFlapText text={`V${r.version}`} length={5} label="" tileClassName="bg-[var(--su-tt-tile)] text-[var(--su-tt-board-line)]" className="text-[30px]" />
          </div>
          <p className="mt-4 text-[17px] font-semibold tracking-[-0.01em]">{r.title}</p>
          <p className="mt-1 text-[13.5px] text-muted-foreground">{r.month} 2026 · station {index + 1} of {RELEASES.length}</p>
          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-4">
            <div>
              <dt className="text-[12px] text-muted-foreground">Breaking changes</dt>
              <dd className="mt-0.5 text-[26px] font-semibold tabular-nums">0</dd>
            </div>
            <div>
              <dt className="text-[12px] text-muted-foreground">Additions so far</dt>
              <dd className="mt-0.5 text-[26px] font-semibold tabular-nums">
                <AnimatedNumber value={addsThrough(index)} />
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="relative">
        <ol ref={listRef} className="relative">
          {/* The rail: a quiet track, and the line that fills down it with the scroll (a transform, origin top). */}
          <span aria-hidden="true" className="absolute top-2 bottom-0 left-[11px] w-[3px] rounded-full bg-[var(--su-tt-rail)]" />
          <span ref={fillRef} aria-hidden="true" className="absolute top-2 bottom-0 left-[11px] w-[3px] origin-top rounded-full bg-[var(--su-tt-line)] [transform:scaleY(0)]" />
          {RELEASES.map((rel) => (
            <li key={rel.version} data-station="" className="group relative pb-9 pl-11">
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-[5px] left-[3px] size-[19px] rounded-full border-[3px] border-[var(--su-tt-rail)] bg-background transition-[background-color,border-color] duration-(--su-dur-base) group-data-[reached=true]:border-[var(--su-tt-line)]",
                  rel.interchange ? "group-data-[reached=true]:bg-background" : "scale-[.74] group-data-[reached=true]:bg-[var(--su-tt-line)]",
                )}
              />
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11.5px] tracking-[0.08em] text-muted-foreground uppercase">
                <span className="text-foreground">v{rel.version}</span>
                <span>{rel.month} 2026</span>
                {rel.interchange && <span className="rounded-full border border-[var(--border)] px-2 py-px tracking-[0.06em] normal-case">Change here for {rel.interchange}</span>}
              </p>
              <h3 className="mt-1.5 text-[17px] font-semibold tracking-[-0.01em]">{rel.title}</h3>
              <p className="mt-1 max-w-[54ch] text-[14px] leading-relaxed text-pretty text-muted-foreground">{rel.body}</p>
              <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Added">
                {rel.adds.map((a) => (
                  <li key={a} className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11.5px] text-foreground">
                    <span className="text-[var(--su-tt-line-ink)]" aria-hidden="true">
                      +{" "}
                    </span>
                    {a}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <div className="relative pl-11">
          <span aria-hidden="true" className="absolute -top-9 left-[11px] h-9 w-[3px] bg-[repeating-linear-gradient(to_bottom,var(--su-tt-rail)_0_5px,transparent_5px_10px)]" />
          <span aria-hidden="true" className="absolute top-[5px] left-[3px] size-[19px] scale-[.74] rounded-full border-[3px] border-dashed border-[var(--su-tt-rail)] bg-background" />
          <p className="font-mono text-[11.5px] tracking-[0.08em] text-muted-foreground uppercase">
            Next stop · v{NEXT_RELEASE.version} · due {NEXT_RELEASE.month}
          </p>
          <p className="mt-1.5 text-[17px] font-semibold tracking-[-0.01em]">{NEXT_RELEASE.title}</p>
          <p className="mt-1 max-w-[54ch] text-[14px] leading-relaxed text-muted-foreground">{NEXT_RELEASE.body}</p>
        </div>
      </div>
    </div>
  );
}
