"use client";
/** @registry name="spring-playground" type="ui" title="Spring Playground" description="Tune a spring by stiffness, damping and mass, or start from a preset, and watch it move next to an ease-out of the same length. A graph of position over time, the damping ratio, overshoot and settle time, and the spring as a CSS linear() easing to copy. rAF physics that keeps its speed when interrupted; pauses offscreen; still with reduced motion." */

// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#spring.html @3fe7293.

/**
 * SpringPlayground: three sliders for a spring and a live preview of it. The preview dot is driven by the physics itself
 * in a requestAnimationFrame loop (1 ms steps), so Flip in the middle of a swing turns it around with the speed it had,
 * which a CSS transition cannot do. A second dot runs the kit's ease-out over the same time for comparison. The loop
 * swings back and forth with a hold at each end; it stops offscreen, in a hidden tab and on Pause, and with reduced motion
 * both dots rest at the end. The graph, the numbers and the CSS are computed from the same steps.
 */
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE } from "@/lib/some-uiux/motion-utils";
import { Badge } from "../badge";
import { Button } from "../button";
import { Slider } from "../slider";
import { ToggleGroup } from "../toggle-group";
import { CodeBlock } from "../code-block/code-block";
import { useInView, usePageVisible, useReducedMotion } from "../illustrations/use-in-view";
import {
  DEFAULT_SPRING,
  MAX_MS,
  SPRING_LIMITS,
  SPRING_PRESETS,
  atRest,
  clampSpring,
  cubicBezier,
  sameSpring,
  springEasing,
  springFeel,
  springResponse,
  stepSpring,
  type SpringConfig,
  type SpringPreset,
  type SpringResponse,
} from "./spring-playground-utils";

export * from "./spring-playground-utils";

export interface SpringPlaygroundProps {
  /** The spring (controlled). */
  value?: SpringConfig;
  /** The first spring when uncontrolled. Default DEFAULT_SPRING (170, 14, 1). */
  defaultValue?: SpringConfig;
  /** Every change from a slider or a preset. */
  onValueChange?: (value: SpringConfig) => void;
  /** Starting points shown as toggles; the one that matches the sliders is pressed. Default SPRING_PRESETS. An empty list hides them. */
  presets?: SpringPreset[];
  /** Run the kit's ease-out over the same time under the spring. Default true. */
  compare?: boolean;
  /** Swing back and forth on its own until paused. Default true. */
  autoPlay?: boolean;
  /** Position over time. Default true. */
  graph?: boolean;
  /** The spring as CSS to copy. Default true. */
  code?: boolean;
  /** Heading. Default "Spring". */
  title?: ReactNode;
  className?: string;
}

/** Pause at each end of a swing, ms. */
const HOLD = 700;
const easeOut = cubicBezier(...(EASE.out.match(/[\d.]+/g)!.map(Number) as [number, number, number, number]));

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PlayIcon = () => (
  <svg {...svg}>
    <path d="M5 3.5v9l7.5-4.5L5 3.5Z" />
  </svg>
);
const PauseIcon = () => (
  <svg {...svg}>
    <path d="M5.5 3.5v9M10.5 3.5v9" />
  </svg>
);
const FlipIcon = () => (
  <svg {...svg}>
    <path d="M2.5 5.5h10m0 0L10 3m2.5 2.5L10 8M13.5 10.5h-10m0 0L6 8m-2.5 2.5L6 13" />
  </svg>
);

/** Rounded to 10 ms, the same as the CSS duration. */
const fmtMs = (ms: number | null) => {
  if (ms === null) return `over ${MAX_MS / 1000} s`;
  const r = Math.max(10, Math.round(ms / 10) * 10);
  return r >= 1000 ? `${(r / 1000).toFixed(2)} s` : `${r} ms`;
};

/** The path of the response in a `w` by `h` box, with y from `lo` (bottom) to `hi` (top). */
function curvePath(points: { t: number; x: number }[], total: number, w: number, h: number, lo: number, hi: number) {
  const X = (t: number) => (t / total) * w;
  const Y = (x: number) => ((hi - x) / (hi - lo)) * h;
  return points.map((p, i) => `${i ? "L" : "M"}${X(p.t).toFixed(1)} ${Y(p.x).toFixed(1)}`).join("");
}

function Graph({ response, compare }: { response: SpringResponse; compare: boolean }) {
  const W = 320;
  const H = 112;
  const total = response.settleMs ?? MAX_MS;
  const lo = Math.min(0, response.min) - 0.12;
  const hi = response.max + 0.12;
  const Y = (x: number) => ((hi - x) / (hi - lo)) * H;
  const spring = curvePath(response.samples, total, W, H, lo, hi);
  const ease = useMemo(() => {
    if (!compare) return "";
    const pts = Array.from({ length: 41 }, (_, i) => ({ t: (i / 40) * total, x: easeOut(i / 40) }));
    return curvePath(pts, total, W, H, lo, hi);
  }, [compare, total, lo, hi]);
  const label = `Position over time: ${response.overshoot > 0.0005 ? `passes the target by ${Math.round(response.overshoot * 100)}%` : "no overshoot"}, at rest after ${fmtMs(response.settleMs)}.`;

  return (
    <figure className="m-0 grid gap-1.5">
      <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-28 w-full overflow-visible">
        <line x1="0" x2={W} y1={Y(1)} y2={Y(1)} vectorEffect="non-scaling-stroke" strokeDasharray="3 3" className="stroke-foreground/25" />
        <line x1="0" x2={W} y1={Y(0)} y2={Y(0)} vectorEffect="non-scaling-stroke" className="stroke-foreground/15" />
        {ease && <path d={ease} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1.5" strokeDasharray="4 3" className="stroke-muted-foreground/70" />}
        <path d={spring} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="2" strokeLinejoin="round" className="stroke-[color:var(--su-accent,var(--primary))]" />
      </svg>
      <figcaption aria-hidden="true" className="flex justify-between text-[11.5px] tabular-nums text-muted-foreground">
        <span>0 ms</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full bg-[color:var(--su-accent,var(--primary))]" />
            Spring
          </span>
          {compare && (
            <span className="flex items-center gap-1.5">
              <span className="w-3 border-t-[1.5px] border-dashed border-muted-foreground/70" />
              Ease-out
            </span>
          )}
        </span>
        <span>{fmtMs(response.settleMs)}</span>
      </figcaption>
    </figure>
  );
}

function Track({ label, dot, tone }: { label: string; dot: (el: HTMLSpanElement | null) => void; tone: "spring" | "ease" }) {
  return (
    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3">
      <span className="text-[12px] text-muted-foreground">{label}</span>
      {/* An inline-size container, so the dot travels 60cqw: from the 20% mark to the 80% mark at any width. */}
      <div className="relative h-2 rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] [container-type:inline-size]">
        <span className="absolute -inset-y-1.5 left-[20%] border-l border-dashed border-foreground/25" />
        <span className="absolute -inset-y-1.5 left-[80%] border-l border-dashed border-foreground/25" />
        <span
          ref={dot}
          className={cn(
            "absolute top-1/2 left-[20%] -mt-[7px] -ml-[7px] size-3.5 rounded-full will-change-transform",
            tone === "spring"
              ? "bg-[color:var(--su-accent,var(--primary))] shadow-[0_1px_3px_rgb(0_0_0/0.2)]"
              : "bg-card shadow-[0_0_0_1.5px_var(--muted-foreground),0_1px_2px_rgb(0_0_0/0.12)]",
          )}
        />
      </div>
    </div>
  );
}

export function SpringPlayground({
  value,
  defaultValue = DEFAULT_SPRING,
  onValueChange,
  presets = SPRING_PRESETS,
  compare = true,
  autoPlay = true,
  graph = true,
  code = true,
  title = "Spring",
  className,
}: SpringPlaygroundProps) {
  const [own, setOwn] = useState(() => clampSpring(defaultValue));
  // Keyed on the three numbers, not the object: a parent that passes a fresh object each render (or a Play/Pause or
  // in-view change here) must not re-run the 10,000-step simulation below.
  const vs = value?.stiffness;
  const vd = value?.damping;
  const vm = value?.mass;
  const config = useMemo(
    () => (vs === undefined || vd === undefined || vm === undefined ? own : clampSpring({ stiffness: vs, damping: vd, mass: vm })),
    [vs, vd, vm, own],
  );
  const set = (next: SpringConfig) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const response = useMemo(() => springResponse(config), [config]);
  const css = useMemo(() => springEasing(config, response), [config, response]);
  const titleId = useId();

  const root = useRef<HTMLElement>(null);
  const inView = useInView(root);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(autoPlay);
  const live = inView && visible && !reduced;

  /* ── The motion: one state object, read and written by the frame loop and the buttons. ── */
  const dots = useRef<{ spring: HTMLSpanElement | null; ease: HTMLSpanElement | null }>({ spring: null, ease: null });
  const sim = useRef({ x: 0, v: 0, target: 1, ease: { from: 0, to: 1, at: 0 }, easeY: 0, raf: 0, hold: 0, last: 0 });
  const cfg = useRef(config);
  const duration = useRef(response.settleMs ?? MAX_MS);
  const loop = useRef({ playing, live });
  useEffect(() => {
    cfg.current = config;
    duration.current = response.settleMs ?? MAX_MS;
    loop.current = { playing, live };
  });

  const engine = useMemo(() => {
    const s = sim.current;
    function draw() {
      // 60cqw is the distance between the two marks on the track.
      if (dots.current.spring) dots.current.spring.style.transform = `translate3d(calc(${s.x.toFixed(4)} * 60cqw), 0, 0)`;
      if (dots.current.ease) dots.current.ease.style.transform = `translate3d(calc(${s.easeY.toFixed(4)} * 60cqw), 0, 0)`;
    }
    function stop() {
      cancelAnimationFrame(s.raf);
      window.clearTimeout(s.hold);
      s.raf = 0;
      s.hold = 0;
    }
    function hold() {
      window.clearTimeout(s.hold);
      s.hold = window.setTimeout(flip, HOLD);
    }
    function frame(now: number) {
      const dt = Math.min(0.032, Math.max(0, (now - s.last) / 1000));
      s.last = now;
      stepSpring(s, s.target, cfg.current, dt);
      const springDone = atRest(s, s.target);
      if (springDone) {
        s.x = s.target;
        s.v = 0;
      }
      const p = Math.min(1, (now - s.ease.at) / duration.current);
      s.easeY = s.ease.from + (s.ease.to - s.ease.from) * easeOut(p);
      draw();
      if (!springDone || p < 1) {
        s.raf = requestAnimationFrame(frame);
        return;
      }
      s.raf = 0;
      if (loop.current.playing) hold();
    }
    function start() {
      if (s.raf) return;
      s.last = performance.now();
      s.raf = requestAnimationFrame(frame);
    }
    function flip() {
      window.clearTimeout(s.hold);
      s.hold = 0;
      s.target = s.target === 1 ? 0 : 1;
      s.ease = { from: s.easeY, to: s.target, at: performance.now() };
      if (!loop.current.live) {
        // Reduced motion (or offscreen): no frames, go straight to the end.
        s.x = s.easeY = s.target;
        s.v = 0;
        s.ease.at = -Infinity;
        draw();
        return;
      }
      start();
    }
    /** Picks up where it was: a swing in progress continues, at rest the loop waits for its hold. */
    function resume() {
      if (!loop.current.live) return;
      const now = performance.now();
      // The first swing starts now, not at page load.
      if (s.ease.at === 0) s.ease.at = now;
      if (!atRest(s, s.target) || now - s.ease.at < duration.current) start();
      else if (loop.current.playing && !s.hold) hold();
    }
    return { draw, stop, flip, resume };
  }, []);

  useEffect(() => {
    const s = sim.current;
    if (reduced) {
      engine.stop();
      s.x = s.easeY = s.target;
      s.v = 0;
      s.ease.at = -Infinity;
      engine.draw();
      return;
    }
    if (!live) {
      engine.stop();
      return;
    }
    if (!playing) {
      window.clearTimeout(s.hold);
      s.hold = 0;
    }
    engine.resume();
  }, [engine, live, playing, reduced]);

  useEffect(() => () => engine.stop(), [engine]);

  const pressed = presets.find((p) => sameSpring(p.config, config))?.id ?? null;
  const L = SPRING_LIMITS;
  const overshoot = Math.round(response.overshoot * 100);
  const snippet = `transition: transform ${css.duration}ms ${css.easing};`;

  return (
    <section
      ref={root}
      data-slot="spring-playground"
      aria-labelledby={titleId}
      className={cn("@container min-w-0 rounded-2xl border bg-card text-card-foreground shadow-xs", className)}
    >
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <h3 id={titleId} className="truncate text-[14px] font-semibold">
            {title}
          </h3>
          <Badge size="sm" tone="neutral">
            {springFeel(response.ratio)}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {!reduced && (
            <Button variant="secondary" size="sm" icon={playing ? <PauseIcon /> : <PlayIcon />} onClick={() => setPlaying((p) => !p)}>
              {playing ? "Pause" : "Play"}
            </Button>
          )}
          <Button variant="secondary" size="sm" icon={<FlipIcon />} onClick={engine.flip}>
            Flip
          </Button>
        </div>
      </header>

      <div className="grid gap-5 p-4 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] @2xl:gap-6">
        <div className="grid content-start gap-5">
          {presets.length > 0 && (
            <ToggleGroup
              type="single"
              required
              aria-label="Presets"
              size="sm"
              attached={false}
              value={pressed}
              onValueChange={(id) => {
                const p = presets.find((x) => x.id === id);
                if (p) set(clampSpring(p.config));
              }}
              options={presets.map((p) => ({ value: p.id, label: p.label }))}
              // Narrow card: three equal cells a row, so none sits alone on a line. A plain wrapping row once there is room.
              className="grid w-full grid-cols-3 gap-1 [&>button]:px-2 @md:flex @md:flex-wrap @md:[&>button]:px-2.5"
            />
          )}
          <Slider
            label="Stiffness"
            size="sm"
            min={L.stiffness.min}
            max={L.stiffness.max}
            step={L.stiffness.step}
            value={config.stiffness}
            onValueChange={(v) => set({ ...config, stiffness: v })}
            hint="Pull towards the target. Higher is quicker."
          />
          <Slider
            label="Damping"
            size="sm"
            min={L.damping.min}
            max={L.damping.max}
            step={L.damping.step}
            value={config.damping}
            formatValue={(v) => v.toFixed(1)}
            onValueChange={(v) => set({ ...config, damping: v })}
            hint="Friction. Higher settles with less bounce."
          />
          <Slider
            label="Mass"
            size="sm"
            min={L.mass.min}
            max={L.mass.max}
            step={L.mass.step}
            value={config.mass}
            formatValue={(v) => v.toFixed(1)}
            onValueChange={(v) => set({ ...config, mass: v })}
            hint="Weight. Heavier is slower and swings further."
          />
        </div>

        <div className="grid min-w-0 content-start gap-4">
          {/* overflow-clip: a very loose spring may swing past the card's edge; it is clipped, never scrolls the page. */}
          <div aria-hidden="true" className="grid gap-3.5 overflow-clip rounded-xl bg-[color-mix(in_srgb,var(--muted)_55%,transparent)] px-4 py-4">
            <Track label="Spring" tone="spring" dot={(el) => void (dots.current.spring = el)} />
            {compare && <Track label="Ease-out" tone="ease" dot={(el) => void (dots.current.ease = el)} />}
          </div>
          {graph && <Graph response={response} compare={compare} />}
          <dl className="grid grid-cols-3 gap-3 text-[12px]">
            <div className="grid gap-0.5">
              <dt className="text-muted-foreground">Damping ratio</dt>
              <dd className="text-[14px] font-medium tabular-nums">{response.ratio.toFixed(2)}</dd>
            </div>
            <div className="grid gap-0.5">
              <dt className="text-muted-foreground">Overshoot</dt>
              <dd className="text-[14px] font-medium tabular-nums">{overshoot}%</dd>
            </div>
            <div className="grid gap-0.5">
              <dt className="text-muted-foreground">Settles in</dt>
              <dd className="text-[14px] font-medium tabular-nums">{fmtMs(response.settleMs)}</dd>
            </div>
          </dl>
        </div>
      </div>

      {code && (
        <div className="border-t p-4">
          {response.settleMs === null && (
            <p className="mb-2 text-[12px] text-muted-foreground">Not at rest after {MAX_MS / 1000} s, so the CSS stops there and jumps to the end.</p>
          )}
          {/* A loose spring needs hundreds of stops: the block keeps its height and scrolls inside. */}
          <CodeBlock code={snippet} language="css" label="CSS" defaultWrap wrapToggle={false} maxHeight={168} aria-label="The spring as CSS" />
        </div>
      )}
    </section>
  );
}

export default SpringPlayground;
