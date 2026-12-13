"use client";
/** @registry name="easing-curves" type="ui" title="Easing Curves" description="A cubic-bezier editor: drag two handles on the curve (or use the arrow keys or type the numbers), start from a CSS keyword or one of the kit's easings, and watch a dot trace the curve while balls replay it next to linear. Copies the transition as CSS. EasingCompare plays several curves side by side. CSS transitions only; pauses offscreen; still with reduced motion." */

// Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#easing.html @3fe7293.

/**
 * EasingCurves: an editor for one cubic-bezier easing. The graph is time across and progress up; the two handles are the
 * curve's control points, x held to 0..1 (CSS rejects anything else) and y free from -0.6 to 1.6 for an overshoot or a
 * wind-up. Every replay is a plain CSS transition with the curve being edited, so what you see is what the copied CSS
 * does: a dot rides the curve on the graph (an outer layer moves across linearly, an inner one moves up with the
 * easing), and a ball runs it next to a linear ball. The replay loops with a hold at the end, stops offscreen, in a
 * hidden tab and on Pause; with reduced motion everything rests at the end.
 *
 * EasingCompare: the same replay for a list of named curves, one row each.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { Slider } from "../slider";
import { ToggleGroup } from "../toggle-group";
import { NumberField } from "../number-field/number-field";
import { CodeBlock } from "../code-block/code-block";
import { useInView, usePageVisible, useReducedMotion } from "../illustrations/use-in-view";
import { EASING_PRESETS, Y_MAX, Y_MIN, bezierCss, bezierIcon, bezierRange, clampBezier, sameBezier, type Bezier, type EasingPreset } from "./easing-curves-utils";

export * from "./easing-curves-utils";

/** Hold at the end of a replay, and the pause at the start before the next one, ms. */
const HOLD = 700;
const RESET = 350;

/**
 * The replay clock: "start" puts everything at 0 with no transition, "run" sends it to the end with one. Loops while on
 * screen, in a visible tab and not paused; reduced motion stays on "run" with no transition, the finished state.
 */
function useReplay(ref: RefObject<Element | null>, duration: number, paused: boolean) {
  const inView = useInView(ref);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const live = inView && visible && !reduced && !paused;
  const [phase, setPhase] = useState<"start" | "run">("run");
  useEffect(() => {
    if (!live) return;
    let timer = 0;
    const go = (next: "start" | "run") => {
      setPhase(next);
      timer = window.setTimeout(() => go(next === "run" ? "start" : "run"), next === "run" ? duration + HOLD : RESET);
    };
    timer = window.setTimeout(() => go("start"), 0);
    return () => window.clearTimeout(timer);
  }, [live, duration]);
  return { phase: reduced ? "run" : phase, reduced, animate: !reduced && phase === "run" };
}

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

/** The curve as a small icon. */
export function EasingIcon({ value, className }: { value: Bezier; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={cn("size-3.5", className)}>
      <path d={bezierIcon(value)} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function PauseButton({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  return (
    <Button variant="secondary" size="sm" icon={paused ? <PlayIcon /> : <PauseIcon />} onClick={onToggle}>
      {paused ? "Play" : "Pause"}
    </Button>
  );
}

/**
 * Where progress 0 and 1 sit along every lane of one view, as shares of the track, so the widest overshoot and the
 * deepest wind-up among `curves` still land inside it and all lanes start and end at the same place.
 */
function laneScale(curves: Bezier[]) {
  let lo = 0;
  let hi = 1;
  for (const c of curves) {
    const [a, b] = bezierRange(c);
    lo = Math.min(lo, a);
    hi = Math.max(hi, b);
  }
  return { from: -lo / (hi - lo), to: (1 - lo) / (hi - lo) };
}

/** A ball that runs the track with `easing` on each replay, from `from` to `to` of the way along. */
function Lane({ easing, duration, run, animate, from, to, tone = "accent" }: { easing: string; duration: number; run: boolean; animate: boolean; from: number; to: number; tone?: "accent" | "muted" }) {
  const at = (f: number) => `calc((100cqw - 18px) * ${f.toFixed(4)}) 0`;
  return (
    // An inline-size container, so the ball travels 100cqw less its own size and the 2px insets at any width.
    <div className="relative h-[18px] min-w-0 flex-1 rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] [container-type:inline-size]">
      <span
        className={cn(
          "absolute top-0.5 left-0.5 size-3.5 rounded-full",
          tone === "accent" ? "bg-[color:var(--su-accent,var(--primary))] shadow-[0_1px_3px_rgb(0_0_0/0.2)]" : "bg-card shadow-[0_0_0_1.5px_var(--muted-foreground)]",
        )}
        style={{ translate: at(run ? to : from), transition: animate ? `translate ${duration}ms ${easing}` : "none" }}
      />
    </div>
  );
}

/**
 * Presets in a narrow card: two equal cells a row, and an odd last one spans the row, so none sits alone beside a gap.
 * A plain wrapping row once the card has room.
 */
const PRESET_GRID = "grid w-full grid-cols-2 gap-1 [&>button]:px-2 [&>button:last-child:nth-child(odd)]:col-span-2 @md:flex @md:flex-wrap @md:[&>button]:px-2.5";

/* ── Editor geometry, in viewBox px ── */
const W = 240;
const PAD = 16;
const UX = W - PAD * 2;
const UY = 125;
const H = PAD * 2 + (Y_MAX - Y_MIN) * UY;
const px = (x: number) => PAD + x * UX;
const py = (y: number) => PAD + (Y_MAX - y) * UY;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export interface EasingCurvesProps {
  /** The curve (controlled). */
  value?: Bezier;
  /** The first curve when uncontrolled. Default the kit's open-and-close easing. */
  defaultValue?: Bezier;
  /** Every change from a handle, a number or a preset. */
  onValueChange?: (value: Bezier) => void;
  /** Replay length, ms (controlled). */
  duration?: number;
  /** Default 600. */
  defaultDuration?: number;
  onDurationChange?: (ms: number) => void;
  /** Starting curves as toggles, in labelled rows by `group`. Default EASING_PRESETS. An empty list hides them. */
  presets?: EasingPreset[];
  /** A second ball that runs this curve for comparison, or null for none. Default linear. */
  compare?: { label: string; value: Bezier } | null;
  /** Start paused. */
  defaultPaused?: boolean;
  /** The transition as CSS to copy. Default true. */
  code?: boolean;
  /** Heading. Default "Easing". */
  title?: ReactNode;
  className?: string;
}

const KIT_OUT = EASING_PRESETS.find((p) => p.id === "kit-out")!.value;
const LINEAR = { label: "Linear", value: [0, 0, 1, 1] as Bezier };

export function EasingCurves({
  value,
  defaultValue = KIT_OUT,
  onValueChange,
  duration: durationProp,
  defaultDuration = 600,
  onDurationChange,
  presets = EASING_PRESETS,
  compare = LINEAR,
  defaultPaused = false,
  code = true,
  title = "Easing",
  className,
}: EasingCurvesProps) {
  const [own, setOwn] = useState<Bezier>(() => clampBezier(defaultValue));
  const curve = value !== undefined ? clampBezier(value) : own;
  const latest = useRef(curve);
  useEffect(() => {
    latest.current = curve;
  });
  const set = (next: Bezier) => {
    const c = clampBezier(next);
    if (c.every((v, i) => v === latest.current[i])) return;
    latest.current = c;
    if (value === undefined) setOwn(c);
    onValueChange?.(c);
  };

  const [ownDuration, setOwnDuration] = useState(defaultDuration);
  const duration = durationProp ?? ownDuration;
  const setDuration = (ms: number) => {
    if (durationProp === undefined) setOwnDuration(ms);
    onDurationChange?.(ms);
  };

  const root = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(defaultPaused);
  const { phase, reduced, animate } = useReplay(root, duration, paused);
  const run = phase === "run";
  const easing = bezierCss(curve);
  const titleId = useId();
  const fieldId = useId();
  const lane = laneScale(compare ? [curve, compare.value] : [curve]);

  /* ── Handles: drag (the nearest one jumps to a press on the graph), arrows, Shift for 0.1 ── */
  const plot = useRef<HTMLDivElement>(null);
  const handles = useRef<(HTMLSpanElement | null)[]>([]);
  const dragging = useRef(-1);
  const [active, setActive] = useState(-1);

  const pointAt = (clientX: number, clientY: number) => {
    const r = plot.current!.getBoundingClientRect();
    const x = (((clientX - r.left) / r.width) * W - PAD) / UX;
    const y = Y_MAX - (((clientY - r.top) / r.height) * H - PAD) / UY;
    return [x, y] as const;
  };
  const move = (i: number, x: number, y: number) => {
    const c = latest.current;
    set(i === 0 ? [x, y, c[2], c[3]] : [c[0], c[1], x, y]);
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const [x, y] = pointAt(e.clientX, e.clientY);
    const hit = handles.current.findIndex((h) => h?.contains(e.target as Node));
    const c = latest.current;
    const i = hit >= 0 ? hit : Math.hypot(x - c[0], y - c[1]) <= Math.hypot(x - c[2], y - c[3]) ? 0 : 1;
    dragging.current = i;
    setActive(i);
    e.currentTarget.setPointerCapture(e.pointerId);
    handles.current[i]?.focus({ preventScroll: true });
    if (hit < 0) move(i, x, y);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current < 0) return;
    const [x, y] = pointAt(e.clientX, e.clientY);
    move(dragging.current, x, y);
  };
  const end = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current < 0) return;
    dragging.current = -1;
    setActive(-1);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  /** Arrows move 0.01 (Shift 0.1); Home and End put x at 0 and 1; PageUp and PageDown move y 0.1. */
  const onKey = (e: KeyboardEvent<HTMLSpanElement>, i: number) => {
    const c = latest.current;
    const [x, y] = i === 0 ? [c[0], c[1]] : [c[2], c[3]];
    const d = e.shiftKey ? 0.1 : 0.01;
    const to = (
      {
        ArrowLeft: [x - d, y],
        ArrowRight: [x + d, y],
        ArrowUp: [x, y + d],
        ArrowDown: [x, y - d],
        Home: [0, y],
        End: [1, y],
        PageUp: [x, y + 0.1],
        PageDown: [x, y - 0.1],
      } as Record<string, [number, number]>
    )[e.key];
    if (!to) return;
    e.preventDefault();
    move(i, to[0], to[1]);
  };

  const [x1, y1, x2, y2] = curve;
  const pressed = presets.find((p) => sameBezier(p.value, curve))?.id ?? null;
  const groups = presets.reduce<{ name: string; items: EasingPreset[] }[]>((acc, p) => {
    const name = p.group ?? "Presets";
    const g = acc.find((x) => x.name === name);
    if (g) g.items.push(p);
    else acc.push({ name, items: [p] });
    return acc;
  }, []);
  const fields: { key: string; label: string; index: number; min: number; max: number }[] = [
    { key: "x1", label: "x1", index: 0, min: 0, max: 1 },
    { key: "y1", label: "y1", index: 1, min: Y_MIN, max: Y_MAX },
    { key: "x2", label: "x2", index: 2, min: 0, max: 1 },
    { key: "y2", label: "y2", index: 3, min: Y_MIN, max: Y_MAX },
  ];
  // The progress layer spans the 0..1 box: across is time, up is progress.
  const box = { left: pct(px(0), W), width: pct(UX, W), top: pct(py(1), H), height: pct(UY, H) };

  return (
    <section ref={root} data-slot="easing-curves" aria-labelledby={titleId} className={cn("@container min-w-0 rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <header className="flex items-center justify-between gap-4 border-b px-4 py-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <h3 id={titleId} className="flex-none text-[14px] font-semibold">
            {title}
          </h3>
          <code className="truncate font-mono text-[12px] text-muted-foreground">{easing}</code>
        </div>
        {!reduced && <PauseButton paused={paused} onToggle={() => setPaused((p) => !p)} />}
      </header>

      {/* Phone: graph, numbers, then the rest. Wide: the graph on the left; the numbers head the right column. */}
      <div className="grid gap-5 p-4 @2xl:grid-cols-[minmax(0,280px)_minmax(0,1fr)] @2xl:gap-x-6">
        <div className="mx-auto w-full max-w-[280px] @2xl:row-span-2 @2xl:self-start">
          <div
            ref={plot}
            role="group"
            aria-label="Curve editor"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={end}
            onPointerCancel={end}
            className="relative w-full cursor-crosshair touch-none select-none"
            style={{ aspectRatio: `${W} / ${H}` }}
          >
            <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
              <rect x={px(0)} y={py(1)} width={UX} height={UY} rx="6" className="fill-[color-mix(in_srgb,var(--muted)_70%,transparent)]" />
              {/* The bands outside 0..1 are where a handle makes the curve overshoot or wind up first. */}
              <text x={W / 2} y={(py(Y_MAX) + py(1)) / 2 + 3} textAnchor="middle" className="fill-muted-foreground text-[10px]">
                Overshoot
              </text>
              <text x={W / 2} y={(py(0) + py(Y_MIN)) / 2 + 3} textAnchor="middle" className="fill-muted-foreground text-[10px]">
                Wind-up
              </text>
              <line x1={PAD} x2={W - PAD} y1={py(1)} y2={py(1)} strokeDasharray="3 3" className="stroke-foreground/15" />
              <line x1={PAD} x2={W - PAD} y1={py(0)} y2={py(0)} strokeDasharray="3 3" className="stroke-foreground/15" />
              <line x1={px(0)} y1={py(0)} x2={px(1)} y2={py(1)} strokeDasharray="2 4" className="stroke-foreground/20" />
              <line x1={px(0)} y1={py(0)} x2={px(x1)} y2={py(y1)} strokeWidth="1.5" className="stroke-muted-foreground" />
              <line x1={px(1)} y1={py(1)} x2={px(x2)} y2={py(y2)} strokeWidth="1.5" className="stroke-muted-foreground" />
              <path
                d={`M${px(0)} ${py(0)}C${px(x1)} ${py(y1)} ${px(x2)} ${py(y2)} ${px(1)} ${py(1)}`}
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="stroke-[color:var(--su-accent,var(--primary))]"
              />
              <circle cx={px(0)} cy={py(0)} r="3.5" className="fill-foreground" />
              <circle cx={px(1)} cy={py(1)} r="3.5" className="fill-foreground" />
              <text x={px(0)} y={py(0) + 14} className="fill-muted-foreground text-[10px]">
                0
              </text>
              <text x={px(1) - 10} y={py(1) - 7} textAnchor="end" className="fill-muted-foreground text-[10px]">
                1
              </text>
            </svg>

            {/* The dot that rides the curve: across with linear time, up with the easing. The box is a size container and
                both movers are zero-size, so they travel by 100cqw and 100cqh without ever widening the page. */}
            <span aria-hidden="true" className="pointer-events-none absolute [container-type:size]" style={box}>
              <span className="absolute bottom-0 left-0 size-0" style={{ translate: run ? "100cqw 0" : "0 0", transition: animate ? `translate ${duration}ms linear` : "none" }}>
                <span className="absolute top-0 left-0 size-0" style={{ translate: run ? "0 -100cqh" : "0 0", transition: animate ? `translate ${duration}ms ${easing}` : "none" }}>
                  {/* A small solid dot: progress, not a third handle. */}
                  <span className="absolute -top-1 -left-1 size-2 rounded-full bg-[color:var(--su-accent,var(--primary))]" />
                </span>
              </span>
            </span>

            {[0, 1].map((i) => {
              const hx = i === 0 ? x1 : x2;
              const hy = i === 0 ? y1 : y2;
              return (
                <span
                  key={i}
                  ref={(el) => void (handles.current[i] = el)}
                  role="slider"
                  tabIndex={0}
                  aria-roledescription="2D slider"
                  aria-label={i === 0 ? "First control point" : "Second control point"}
                  aria-valuemin={0}
                  aria-valuemax={1}
                  aria-valuenow={hx}
                  aria-valuetext={`x ${hx.toFixed(2)}, y ${hy.toFixed(2)}`}
                  onKeyDown={(e) => onKey(e, i)}
                  className={cn(
                    "absolute -mt-2 -ml-2 size-4 cursor-grab rounded-full border-2 border-[color:var(--su-accent,var(--primary))] bg-card shadow-[0_1px_3px_rgb(0_0_0/0.2)]",
                    "before:absolute before:-inset-2.5 before:rounded-full pointer-coarse:before:-inset-3.5",
                    "transition-[scale] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                    active === i && "scale-110 cursor-grabbing",
                    focusRing,
                  )}
                  style={{ left: pct(px(hx), W), top: pct(py(hy), H) }}
                />
              );
            })}
          </div>
        </div>

        <div className="mx-auto grid w-full max-w-[280px] grid-cols-4 gap-2 @2xl:col-start-2 @2xl:row-start-1 @2xl:mx-0 @2xl:max-w-[320px]">
          {fields.map((f) => (
            <div key={f.key} className="grid min-w-0 gap-1">
              <label htmlFor={`${fieldId}-${f.key}`} className="font-mono text-[11.5px] text-muted-foreground">
                {f.label}
              </label>
              <NumberField
                id={`${fieldId}-${f.key}`}
                size="sm"
                stepper="none"
                step={0.01}
                largeStep={0.1}
                min={f.min}
                max={f.max}
                formatOptions={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
                value={curve[f.index]}
                onValueChange={(v) => {
                  if (v === null) return;
                  const next = [...latest.current] as Bezier;
                  next[f.index] = v;
                  set(next);
                }}
                className="w-full"
              />
            </div>
          ))}
        </div>

        <div className="grid min-w-0 content-start gap-5 @2xl:col-start-2">
          {groups.map((g) => (
            <div key={g.name} className="grid gap-2">
              <span className="text-[12px] font-medium text-muted-foreground">{g.name}</span>
              <ToggleGroup
                type="single"
                required
                aria-label={`${g.name} easings`}
                size="sm"
                attached={false}
                value={g.items.some((p) => p.id === pressed) ? pressed : null}
                onValueChange={(id) => {
                  const p = g.items.find((x) => x.id === id);
                  if (p) set(p.value);
                }}
                options={g.items.map((p) => ({ value: p.id, label: p.label, icon: <EasingIcon value={p.value} /> }))}
                className={PRESET_GRID}
              />
            </div>
          ))}

          <Slider label="Duration" size="sm" min={100} max={2000} step={50} value={duration} onValueChange={setDuration} formatValue={(v) => `${v} ms`} />

          <div aria-hidden="true" className="grid gap-3 rounded-xl bg-[color-mix(in_srgb,var(--muted)_55%,transparent)] p-4">
            <div className="flex items-center gap-3">
              <span className="w-14 flex-none text-[12px] text-muted-foreground">Curve</span>
              <Lane easing={easing} duration={duration} run={run} animate={animate} {...lane} />
            </div>
            {compare && (
              <div className="flex items-center gap-3">
                <span className="w-14 flex-none truncate text-[12px] text-muted-foreground">{compare.label}</span>
                <Lane easing={bezierCss(compare.value)} duration={duration} run={run} animate={animate} tone="muted" {...lane} />
              </div>
            )}
          </div>
        </div>
      </div>

      {code && (
        <div className="border-t p-4">
          <CodeBlock code={`transition: transform ${duration}ms ${easing};`} language="css" label="CSS" defaultWrap wrapToggle={false} aria-label="The easing as CSS" />
        </div>
      )}
    </section>
  );
}

export interface EasingCompareRow {
  label: string;
  value: Bezier;
  /** A short line under the label. */
  note?: string;
}

export interface EasingCompareProps {
  /** One ball per row, all replayed together. Default linear and the kit's three easings. */
  rows?: EasingCompareRow[];
  /** Replay length, ms. Default 800. */
  duration?: number;
  /** Heading. Default "Easings". */
  title?: ReactNode;
  /** Start paused. */
  defaultPaused?: boolean;
  className?: string;
}

const KIT_NOTES: Record<string, string> = {
  "kit-out": "Enters, leaves, opens",
  "kit-in-out": "Elements moving across the screen",
  "kit-spring": "Success and confirm moments",
};
const COMPARE_ROWS: EasingCompareRow[] = [
  { label: "Linear", value: [0, 0, 1, 1], note: "Progress and loops" },
  ...EASING_PRESETS.filter((p) => p.group === "Kit").map((p) => ({ label: p.label, value: p.value, note: KIT_NOTES[p.id] })),
];

/** Several easings replayed side by side, each with its curve, a name and an optional note. */
export function EasingCompare({ rows = COMPARE_ROWS, duration = 800, title = "Easings", defaultPaused = false, className }: EasingCompareProps) {
  const root = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(defaultPaused);
  const { phase, reduced, animate } = useReplay(root, duration, paused);
  const titleId = useId();
  const lane = laneScale(rows.map((r) => r.value));
  return (
    <section ref={root} data-slot="easing-compare" aria-labelledby={titleId} className={cn("min-w-0 rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <header className="flex items-center justify-between gap-4 border-b px-4 py-3">
        <h3 id={titleId} className="text-[14px] font-semibold">
          {title}
        </h3>
        {!reduced && <PauseButton paused={paused} onToggle={() => setPaused((p) => !p)} />}
      </header>
      <ul className="grid gap-3.5 p-4">
        {rows.map((r) => (
          // On a phone the lane takes its own line under the name, so names and notes are not cut.
          <li key={r.label} className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 sm:grid-cols-[2rem_13.5rem_minmax(0,1fr)]">
            <span className="grid size-8 place-items-center rounded-[8px] bg-[color-mix(in_srgb,var(--muted)_80%,transparent)] text-[color:var(--su-accent,var(--primary))]">
              <EasingIcon value={r.value} className="size-5" />
            </span>
            <span className="grid min-w-0 gap-0.5">
              <span className="truncate text-[13px] font-medium">{r.label}</span>
              {r.note && <span className="truncate text-[12px] text-muted-foreground">{r.note}</span>}
            </span>
            <span className="col-span-2 flex sm:col-span-1">
              <Lane easing={bezierCss(r.value)} duration={duration} run={phase === "run"} animate={animate} {...lane} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default EasingCurves;
