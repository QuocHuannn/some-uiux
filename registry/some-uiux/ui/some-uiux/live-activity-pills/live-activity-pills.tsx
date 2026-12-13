"use client";
/** @registry name="live-activity-pills" type="ui" title="Live Activity Pills" description="Seven tactile obsidian micro-telemetry pills (uptime dot matrix, throughput wave, run timer, context strip, region clocks, quota track, cluster health) and a three-column opposing marquee wall that pauses on hover and goes still with reduced motion." */

import { useEffect, useId, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

/* ------------------------------------------------------------------------------------------------------------------ */
/* Shared surface                                                                                                     */
/* ------------------------------------------------------------------------------------------------------------------ */

const fmtInt = (n: number) => Math.round(n).toLocaleString("en-US");
/** 5200 → "5.2k", 128000 → "128k". */
export function compactNumber(n: number): string {
  if (Math.abs(n) < 1000) return String(Math.round(n));
  const k = n / 1000;
  return `${k >= 100 || Number.isInteger(k) ? Math.round(k) : k.toFixed(1)}k`;
}

/** Arrow keys over a row-major grid of `count` items, `cols` wide: the next index, or null for other keys. */
function rove(key: string, i: number, count: number, cols = count): number | null {
  if (key === "ArrowRight") return Math.min(count - 1, i + 1);
  if (key === "ArrowLeft") return Math.max(0, i - 1);
  if (key === "ArrowDown") return i + cols < count ? i + cols : i;
  if (key === "ArrowUp") return i - cols >= 0 ? i - cols : i;
  if (key === "Home") return Math.floor(i / cols) * cols;
  if (key === "End") return Math.min(count - 1, Math.floor(i / cols) * cols + cols - 1);
  return null;
}

function focusSibling(e: KeyboardEvent<HTMLElement>, next: number) {
  e.preventDefault();
  e.currentTarget.querySelectorAll<HTMLElement>("[data-rove]")[next]?.focus();
}

export interface PillShellProps {
  children: ReactNode;
  /** Colour of the soft glow on the left, e.g. "rgba(45,212,191,0.16)". */
  tint?: string;
  className?: string;
}

/** The obsidian surface every pill shares: near-black body, specular top hairline, soft drop shadow. */
export function PillShell({ children, tint, className }: PillShellProps) {
  return (
    <div
      style={{
        backgroundImage: `${tint ? `radial-gradient(circle at 17% 50%, ${tint}, transparent 52%), ` : ""}linear-gradient(180deg, rgba(255,255,255,0.05) 0%, rgba(9,9,11,0) 44%, #09090b 100%)`,
      }}
      className={cn(
        "relative flex min-h-[96px] w-full overflow-hidden rounded-[24px] bg-[#09090b] px-4 py-3 text-zinc-100 tabular-nums select-none",
        "shadow-[0_0_0_1px_rgba(255,255,255,0.11),inset_0_1px_0_rgba(255,255,255,0.11),0_16px_38px_rgba(0,0,0,0.34)]",
        "transition-shadow duration-(--su-dur-fast) ease-(--su-ease-out) hover:shadow-[0_0_0_1px_rgba(255,255,255,0.19),inset_0_1px_0_rgba(255,255,255,0.14),0_18px_42px_rgba(0,0,0,0.4)] motion-reduce:transition-none",
        className,
      )}
    >
      {children}
    </div>
  );
}

const Pulse = ({ className }: { className?: string }) => <span aria-hidden="true" className={cn("inline-block size-1.5 flex-none rounded-full animate-[su-lap-pulse_2s_var(--su-ease-inout)_infinite] motion-reduce:animate-none", className)} />;

/** Centre dot and two rings of dots: the halo of the timer and the cluster sensor. */
function DotHalo({ size, inner, outer, center, spin, className }: { size: number; inner: string[]; outer: string[]; center: string; spin?: boolean; className?: string }) {
  const c = size / 2;
  const ring = (colors: string[], radius: number, r: number) =>
    colors.map((fill, i) => {
      const a = (i / colors.length) * Math.PI * 2 - Math.PI / 2;
      // Rounded: trig can differ in the last bits between the server and the browser.
      return <circle key={`${radius}-${i}`} cx={Math.round((c + Math.cos(a) * radius) * 100) / 100} cy={Math.round((c + Math.sin(a) * radius) * 100) / 100} r={r} fill={fill} />;
    });
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      aria-hidden="true"
      className={cn("flex-none origin-center", spin && "animate-[su-lap-halo_2.2s_var(--su-ease-inout)_infinite] motion-reduce:animate-none", className)}
    >
      {ring(outer, size * 0.42, size * 0.04)}
      {ring(inner, size * 0.24, size * 0.045)}
      <circle cx={c} cy={c} r={size * 0.09} fill={center} />
    </svg>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* DotMatrixBudgetPill                                                                                                */
/* ------------------------------------------------------------------------------------------------------------------ */

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const MATRIX_COLS = 38;
const MATRIX_ROWS = 6;

export type DotPalette = "spectrum" | "budget" | ((column: number, columns: number) => string);

/** A small deterministic hash in [0, 1), so the dot texture is the same on server and client. */
const noise = (a: number, b: number) => {
  // Integer hash, not trig: Math.sin may differ in the last bits between the server and the browser.
  let h = Math.imul(Math.round(a * 1000) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.round(b * 1000) + 0x632be5ab, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};

function paletteHue(palette: DotPalette, col: number, cols: number): string | number {
  const t = cols > 1 ? col / (cols - 1) : 0;
  if (typeof palette === "function") return palette(col, cols);
  // Spectrum: indigo → violet → pink → red → amber → green → teal → blue. Budget: green → amber → orange.
  return palette === "budget" ? 152 - t * 122 : (252 + t * 330) % 360;
}

export interface DotMatrixBudgetPillProps {
  year?: number;
  /** Week of the year shown in the footer. */
  week?: number;
  /** Day of the year shown in the footer. */
  day?: number;
  /** Share used or met, 0–100: lights that share of the 38 columns. */
  percent?: number;
  /** Word before the percentage. Default "uptime". */
  label?: string;
  /** Colour across the columns. Default "spectrum". */
  palette?: DotPalette;
  /** Value of each column (0–100); default: a gentle texture around percent. */
  values?: number[];
  className?: string;
}

/** A 38×6 LED matrix of the year: lit columns are spent or met, hover or focus a column to read its week, click to pin it. */
export function DotMatrixBudgetPill({ year = 2026, week = 50, day = 342, percent = 93.7, label = "uptime", palette = "spectrum", values, className }: DotMatrixBudgetPillProps) {
  const active = Math.round((Math.min(100, Math.max(0, percent)) / 100) * MATRIX_COLS);
  const [pinned, setPinned] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [focusAt, setFocusAt] = useState(0);
  const shown = hover ?? pinned;
  const colValue = (i: number) => values?.[i] ?? Math.min(99.99, percent + (noise(i, percent) - 0.35) * 8);
  const weekOf = (i: number) => Math.max(1, Math.round(((i + 0.5) * 52) / MATRIX_COLS));

  return (
    <PillShell className={cn("min-h-[106px] flex-col justify-between gap-1", className)}>
      <div aria-hidden="true" className="flex justify-between px-[5px] text-[8.5px] leading-none text-zinc-500">
        {MONTHS.map((m, i) => (
          <span key={i}>{m}</span>
        ))}
      </div>
      <div
        role="group"
        aria-label={`${label} by week, ${year}`}
        onKeyDown={(e) => {
          const n = rove(e.key, focusAt, MATRIX_COLS);
          if (n === null) return;
          setFocusAt(n);
          focusSibling(e, n);
        }}
        className="grid grid-cols-[repeat(38,minmax(0,1fr))]"
      >
        {Array.from({ length: MATRIX_COLS }, (_, i) => {
          const lit = i < active;
          const hue = paletteHue(palette, i, MATRIX_COLS);
          const on = shown === i;
          return (
            <button
              key={i}
              type="button"
              data-rove=""
              tabIndex={i === focusAt ? 0 : -1}
              aria-label={`Column ${i + 1} of ${MATRIX_COLS}: ${lit ? `week ${weekOf(i)}, ${colValue(i).toFixed(1)}% ${label}` : "remaining"}`}
              aria-pressed={pinned === i}
              onClick={() => setPinned((p) => (p === i ? null : i))}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => {
                setFocusAt(i);
                setHover(i);
              }}
              onBlur={() => setHover(null)}
              className={cn("flex flex-col items-center gap-[3px] rounded-[3px] py-px", focusRing)}
            >
              {Array.from({ length: MATRIX_ROWS }, (_, r) => {
                // Rounded so the server and the client write the same style strings.
                const level = Math.round((0.5 + noise(i + 1, r + 1) * 0.5 - r * 0.03) * 100) / 100;
                const color = typeof hue === "string" ? hue : `hsl(${Math.round(hue)} ${on ? 95 : 78}% ${on ? 76 : Math.round(48 + level * 18)}%)`;
                return (
                  <span
                    key={r}
                    style={lit ? { backgroundColor: color, opacity: on ? 1 : level, boxShadow: on ? `0 0 6px ${color}` : undefined } : undefined}
                    className={cn("size-[5px] rounded-full transition-opacity duration-(--su-dur-fast)", !lit && "bg-white/[0.07]")}
                  />
                );
              })}
            </button>
          );
        })}
      </div>
      <div className="flex items-baseline justify-between gap-2" aria-live="polite">
        <span className="flex items-baseline gap-1.5 truncate">
          <span className="text-[14px] font-semibold text-zinc-50">{year}</span>
          {shown !== null && shown < active ? (
            <span className="text-[12px] text-zinc-300">
              W{String(weekOf(shown)).padStart(2, "0")} · {colValue(shown).toFixed(1)}% {label}
            </span>
          ) : shown !== null ? (
            <span className="text-[12px] text-zinc-400">W{String(weekOf(shown)).padStart(2, "0")} · remaining</span>
          ) : (
            <>
              <span className="text-[12px] text-zinc-400">W{week}</span>
              <span className="text-[11px] text-zinc-500">D{day}</span>
            </>
          )}
        </span>
        <span className="flex flex-none items-center gap-1.5">
          <Pulse className="bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
          <span className="text-[12px] text-zinc-400">{label}</span>
          <span className="text-[14px] font-semibold text-zinc-50">{percent}%</span>
        </span>
      </div>
    </PillShell>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* ThroughputWavePill                                                                                                 */
/* ------------------------------------------------------------------------------------------------------------------ */

export const DEFAULT_WAVE = [24, 32, 44, 54, 62, 72, 78, 88, 96, 100, 94, 88, 96, 92, 82, 74, 64, 56, 46, 36, 28, 22];

export interface ThroughputWavePillProps {
  /** Average latency in ms. Default 45. */
  averageLatency?: number;
  /** Requests per minute. Default 5200. */
  throughput?: number;
  /** Bar heights, 0–100. Default 22 samples. */
  bars?: number[];
  /** p99 latency in ms. Default 112. */
  p99?: number;
  /** Load in percent. Default 76. */
  load?: number;
  /** Success rate in percent. Default 99.9. */
  okRate?: number;
  /** Stops the shimmer. */
  still?: boolean;
  className?: string;
}

/** Golden capsule bars with a slow shimmer; hover or focus a bar to read that sample's latency and throughput. */
export function ThroughputWavePill({ averageLatency = 45, throughput = 5200, bars = DEFAULT_WAVE, p99 = 112, load = 76, okRate = 99.9, still, className }: ThroughputWavePillProps) {
  const [hover, setHover] = useState<number | null>(null);
  const [focusAt, setFocusAt] = useState(0);
  const mean = bars.reduce((a, b) => a + b, 0) / Math.max(1, bars.length) || 1;
  // A sample's share of the mean, damped by half, scales the averages: tall bars read a little slower and busier.
  const scale = hover === null ? 1 : 1 + ((bars[hover] ?? mean) / mean - 1) * 0.5;
  return (
    <PillShell className={cn("min-h-[106px] flex-col justify-between gap-1", className)}>
      <div className="flex items-baseline justify-between gap-2" aria-live="polite">
        <span className="text-[14px] font-semibold text-zinc-50">
          {Math.round(averageLatency * scale)} ms{hover === null && " avg"}
        </span>
        <span className="text-[13px] text-zinc-400">{compactNumber(throughput * scale)} req/m</span>
      </div>
      <div
        role="group"
        aria-label="Throughput samples"
        onKeyDown={(e) => {
          const n = rove(e.key, focusAt, bars.length);
          if (n === null) return;
          setFocusAt(n);
          focusSibling(e, n);
        }}
        className="flex h-9 items-end justify-between gap-[3px]"
      >
        {bars.map((v, i) => (
          <button
            key={i}
            type="button"
            data-rove=""
            tabIndex={i === focusAt ? 0 : -1}
            aria-label={`Throughput sample ${i + 1}: ${v}%`}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => {
              setFocusAt(i);
              setHover(i);
            }}
            onBlur={() => setHover(null)}
            style={{ height: `${Math.max(18, v)}%`, animationDelay: `${-i * 0.13}s` }}
            className={cn(
              "w-full max-w-[7px] flex-1 origin-bottom rounded-full bg-gradient-to-t from-amber-500 via-amber-400 to-yellow-200 shadow-[0_0_6px_rgba(251,191,36,0.22)] transition-[opacity,filter] duration-(--su-dur-fast) ease-(--su-ease-out)",
              !still && "animate-[su-lap-wave_2.8s_var(--su-ease-inout)_infinite] motion-reduce:animate-none",
              hover === null ? "opacity-90" : hover === i ? "opacity-100 shadow-[0_0_10px_rgba(253,224,71,0.85)]" : "opacity-55",
              focusRing,
            )}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 text-[12px] text-zinc-400">
        <span className="flex items-center gap-1">
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3 text-amber-400">
            <path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" fill="currentColor" />
          </svg>
          p99 {p99}ms
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-orange-400" />
          {load}% load
        </span>
        <span className="flex items-center gap-1">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3 text-emerald-400">
            <path d="M1.5 8h3l1.5-3.5 3 7L10.5 8h4" />
          </svg>
          {okRate}% ok
        </span>
      </div>
    </PillShell>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* RunTimerPill                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------------ */

const clock = (s: number) => [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
const TEAL_INNER = Array(8).fill("rgba(94,234,212,0.75)");
const TEAL_OUTER = Array(12).fill("rgba(45,212,191,0.5)");

export interface RunTimerPillProps {
  /** Countdown start in seconds. Default 1200 (00:20:00). */
  initialSeconds?: number;
  /** Default "Agent Run". */
  label?: string;
  defaultRunning?: boolean;
  onToggle?: (running: boolean) => void;
  className?: string;
}

/** A live countdown: dotted halo, tabular clock and a Play/Pause button. Starting again at zero restarts it. */
export function RunTimerPill({ initialSeconds = 1200, label = "Agent Run", defaultRunning = false, onToggle, className }: RunTimerPillProps) {
  const [left, setLeft] = useState(initialSeconds);
  const [running, setRunning] = useState(defaultRunning);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => {
    if (left === 0 && running) setRunning(false);
  }, [left, running]);
  const done = left === 0;
  const toggle = () => {
    const next = !running;
    if (next && done) setLeft(initialSeconds);
    setRunning(next);
    onToggle?.(next);
  };
  return (
    <PillShell tint="rgba(45,212,191,0.16)" className={cn("items-center gap-3", className)}>
      <DotHalo size={34} center="#ccfbf1" inner={TEAL_INNER} outer={TEAL_OUTER} spin={running} className="ml-1" />
      <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
        <span role="timer" aria-label={`${label}, ${clock(left)} left`} className="text-[22px] font-semibold leading-7 tracking-[-0.01em] text-teal-50">
          {clock(left)}
        </span>
        <span className="flex items-center gap-1.5 text-[13px] text-teal-300/85">
          {running ? <Pulse className="bg-teal-300 shadow-[0_0_8px_rgba(94,234,212,0.8)]" /> : <span aria-hidden="true" className="size-1.5 rounded-full bg-zinc-500" />}
          {label}
          {running ? " · Live" : done ? " · Done" : ""}
        </span>
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-label={`${running ? "Pause" : done ? "Restart" : "Start"} ${label}`}
        className={cn(
          "grid size-11 flex-none place-items-center rounded-full border border-teal-500/50 bg-teal-950/50 text-teal-300 transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-teal-900/60",
          running && "shadow-[0_0_0_3px_rgba(45,212,191,0.14),0_0_18px_rgba(45,212,191,0.3)]",
          focusRing,
        )}
      >
        {running ? (
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
            <rect x="4" y="3" width="2.6" height="10" rx="1" fill="currentColor" />
            <rect x="9.4" y="3" width="2.6" height="10" rx="1" fill="currentColor" />
          </svg>
        ) : (
          <svg viewBox="0 0 16 16" aria-hidden="true" className="ml-0.5 size-3.5">
            <path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8.2-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5z" fill="currentColor" />
          </svg>
        )}
      </button>
    </PillShell>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* ContextStripPill                                                                                                   */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface ContextSegment {
  label: string;
  tokens: number;
  color: string;
}

export const DEFAULT_CONTEXT: ContextSegment[] = [
  { label: "System", tokens: 18_000, color: "#5b9cf0" },
  { label: "Tools", tokens: 20_000, color: "#ece08c" },
  { label: "Memory", tokens: 28_000, color: "#efb52f" },
  { label: "Output", tokens: 16_000, color: "#ee8e47" },
];

export interface ContextStripPillProps {
  /** The window size in tokens. Default 128000. */
  window?: number;
  /** Label before the percentage. Default from window, e.g. "128k ctx". */
  windowLabel?: string;
  /** Default "Context". */
  label?: string;
  segments?: ContextSegment[];
  /** Scale marks in tokens. Default five even steps of the window. */
  ticks?: number[];
  onSelectSegment?: (segment: ContextSegment | null) => void;
  className?: string;
}

/** The context window as coloured shares with a playhead at the fill; click a share to read it, again to clear. */
export function ContextStripPill({ window: size = 128_000, windowLabel, label = "Context", segments = DEFAULT_CONTEXT, ticks, onSelectSegment, className }: ContextStripPillProps) {
  const [sel, setSel] = useState<number | null>(null);
  const used = segments.reduce((a, s) => a + s.tokens, 0);
  const pct = (n: number) => (n / size) * 100;
  const marks = ticks ?? [0, 0.25, 0.5, 0.75, 1].map((f) => f * size);
  const picked = sel === null ? null : segments[sel];
  return (
    <PillShell className={cn("flex-col justify-between gap-1", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="flex items-baseline gap-1.5">
          <span className="text-[14px] font-semibold text-zinc-50">{windowLabel ?? `${compactNumber(size)} ctx`}</span>
          <span className="text-[12px] text-zinc-400">· {Math.round(pct(used))}%</span>
        </span>
        <span aria-live="polite" className="truncate text-[13px] text-zinc-200">
          {picked ? `${picked.label} · ${compactNumber(picked.tokens)} (${Math.round(pct(picked.tokens))}%)` : label}
        </span>
      </div>
      <div className="relative">
        <div className="flex h-[26px] overflow-hidden rounded-[9px] bg-black/70 p-[2px] shadow-[inset_0_1px_2px_rgba(0,0,0,0.6),0_0_0_1px_rgba(255,255,255,0.08)]">
          {segments.map((s, i) => (
            <button
              key={s.label}
              type="button"
              aria-pressed={sel === i}
              aria-label={`${s.label}: ${compactNumber(s.tokens)}, ${Math.round(pct(s.tokens))}% of context`}
              onClick={() => {
                const next = sel === i ? null : i;
                setSel(next);
                onSelectSegment?.(next === null ? null : s);
              }}
              style={{ width: `${pct(s.tokens)}%`, backgroundColor: s.color }}
              className={cn(
                "h-full border-r border-black/25 transition-[opacity,filter] duration-(--su-dur-fast) ease-(--su-ease-out) first:rounded-l-[7px] motion-reduce:transition-none",
                sel !== null && sel !== i && "opacity-35",
                sel === i && "brightness-110",
                focusRing,
                "focus-visible:-outline-offset-2",
              )}
            />
          ))}
        </div>
        <span aria-hidden="true" style={{ left: `calc(${Math.min(100, pct(used))}% - 1px)` }} className="absolute -top-[5px] -bottom-[5px] w-[2px] rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.7)]" />
      </div>
      <div aria-hidden="true" className="flex justify-between text-[11px] text-zinc-500">
        {marks.map((m) => (
          <span key={m}>{compactNumber(m)}</span>
        ))}
      </div>
    </PillShell>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* RegionMatrixPill                                                                                                   */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface RegionRow {
  /** Short code, e.g. "NYC". */
  code: string;
  /** IANA time zone for the live clock, e.g. "America/New_York". */
  timeZone: string;
  /** Load per slot, 0–100. 16 slots. */
  load: number[];
}

export const DEFAULT_REGIONS: RegionRow[] = [
  { code: "NYC", timeZone: "America/New_York", load: [10, 12, 15, 25, 52, 78, 92, 100, 96, 88, 82, 65, 42, 20, 12, 10] },
  { code: "SGN", timeZone: "Asia/Ho_Chi_Minh", load: [68, 85, 95, 92, 78, 56, 30, 18, 12, 14, 22, 45, 72, 90, 96, 84] },
  { code: "TYO", timeZone: "Asia/Tokyo", load: [82, 95, 100, 88, 64, 35, 18, 14, 15, 22, 40, 68, 88, 95, 86, 72] },
];

function loadColor(v: number): string {
  if (v < 20) return "#1a2030";
  if (v < 35) return "#222b3e";
  if (v < 50) return "#2b3b58";
  if (v < 65) return "#38bdf8";
  if (v < 80) return "#7dd3fc";
  if (v < 90) return "#a6e1fb";
  return "#c9edfd";
}

/** HH:MM in a time zone, refreshed each minute; empty before mount so server and client agree. */
function useZoneClocks(zones: string[]) {
  const key = zones.join("|");
  const [times, setTimes] = useState<string[]>(() => zones.map(() => "--:--"));
  useEffect(() => {
    const list = key.split("|");
    const tick = () =>
      setTimes(
        list.map((timeZone) => {
          try {
            return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date());
          } catch {
            return "--:--";
          }
        }),
      );
    tick();
    const t = setInterval(tick, 15_000);
    return () => clearInterval(t);
  }, [key]);
  return times;
}

export interface RegionMatrixPillProps {
  regions?: RegionRow[];
  /** Slot of the bright now line (0-based). Default 7. */
  nowIndex?: number;
  className?: string;
}

/** Regional live clocks on a 16-slot load grid with a now line; hover or focus a cell to light its column. */
export function RegionMatrixPill({ regions = DEFAULT_REGIONS, nowIndex = 7, className }: RegionMatrixPillProps) {
  const slots = Math.max(...regions.map((r) => r.load.length), 1);
  const times = useZoneClocks(regions.map((r) => r.timeZone));
  const [hover, setHover] = useState<number | null>(null);
  const [focusAt, setFocusAt] = useState(0);
  const col = hover === null ? null : hover % slots;
  return (
    <PillShell className={cn("items-center gap-3", className)}>
      <div className="flex flex-none flex-col gap-[5px]">
        {regions.map((r, i) => (
          <span key={r.code} className="flex h-4 items-center gap-1.5 text-[12px] leading-none">
            <span className="w-[34px] font-semibold text-zinc-100">{times[i]}</span>
            <span className="text-zinc-400">{r.code}</span>
          </span>
        ))}
      </div>
      <div className="relative min-w-0 flex-1">
        <div
          role="group"
          aria-label="Load by region and slot"
          onKeyDown={(e) => {
            const n = rove(e.key, focusAt, regions.length * slots, slots);
            if (n === null) return;
            setFocusAt(n);
            focusSibling(e, n);
          }}
          className="grid gap-x-[3px] gap-y-[5px]"
          style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}
        >
          {regions.flatMap((r, ri) =>
            Array.from({ length: slots }, (_, si) => {
              const i = ri * slots + si;
              const v = r.load[si] ?? 0;
              return (
                <button
                  key={i}
                  type="button"
                  data-rove=""
                  tabIndex={i === focusAt ? 0 : -1}
                  aria-label={`${r.code} slot ${si + 1}: ${v}% load`}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => {
                    setFocusAt(i);
                    setHover(i);
                  }}
                  onBlur={() => setHover(null)}
                  style={{ backgroundColor: loadColor(v) }}
                  className={cn(
                    "h-4 rounded-[4px] transition-[filter,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)",
                    col === si && "brightness-[1.35]",
                    hover === i && "shadow-[0_0_0_1.5px_rgba(255,255,255,0.9)]",
                    focusRing,
                  )}
                />
              );
            }),
          )}
        </div>
        <span
          aria-hidden="true"
          style={{ left: `calc(${((nowIndex + 0.5) / slots) * 100}% - 1px)` }}
          className="pointer-events-none absolute -top-1.5 -bottom-1.5 w-[2px] rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.6)] before:absolute before:-top-0.5 before:-left-[2px] before:size-1.5 before:rounded-full before:bg-white after:absolute after:-bottom-0.5 after:-left-[2px] after:size-1.5 after:rounded-full after:bg-white"
        />
      </div>
    </PillShell>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* QuotaTrackPill                                                                                                     */
/* ------------------------------------------------------------------------------------------------------------------ */

export interface QuotaTrackPillProps {
  defaultValue?: number;
  value?: number;
  /** Default 10000. */
  max?: number;
  /** Default 250. */
  step?: number;
  /** Default "calls". */
  unit?: string;
  onValueChange?: (value: number) => void;
  className?: string;
}

/** A quota you can scrub: glowing fill, round thumb and a percentage badge that follow the value. Arrow keys step it. */
export function QuotaTrackPill({ defaultValue = 5000, value: valueProp, max = 10_000, step = 250, unit = "calls", onValueChange, className }: QuotaTrackPillProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const id = useId();
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const thumb = { left: `calc(${pct}% - ${(pct / 100) * 22}px)` } satisfies CSSProperties;
  return (
    <PillShell className={cn("flex-col justify-between gap-1", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="flex items-baseline gap-1.5">
          <span className="text-[17px] font-semibold text-zinc-50">{fmtInt(value)}</span>
          <span className="text-[14px] text-zinc-400">{unit}</span>
        </label>
        <span className="rounded-full bg-lime-400 px-2.5 py-0.5 text-[12px] font-semibold text-lime-950 shadow-[0_0_14px_rgba(163,230,53,0.55)]">{Math.round(pct)}%</span>
      </div>
      <div className="relative h-[26px]">
        <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 overflow-hidden rounded-full bg-white/[0.08] shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]">
          <div
            style={{ width: `${pct}%` }}
            className="h-full rounded-full bg-[linear-gradient(90deg,#0b5bff,#08b3e6_70%,#67e8f9)] shadow-[0_0_12px_rgba(34,211,238,0.45)] transition-[width] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"
          />
        </div>
        <input
          id={id}
          type="range"
          min={0}
          max={max}
          step={step}
          value={value}
          aria-valuetext={`${fmtInt(value)} ${unit}, ${Math.round(pct)}%`}
          onChange={(e) => {
            const v = Number(e.target.value);
            setOwn(v);
            onValueChange?.(v);
          }}
          className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0"
        />
        <span
          aria-hidden="true"
          style={thumb}
          className="absolute top-1/2 size-[22px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff,#bae6fd_55%,#7dd3fc)] shadow-[0_0_0_2px_rgba(125,211,252,0.65),0_0_14px_rgba(56,189,248,0.7)] transition-[left] duration-(--su-dur-fast) ease-(--su-ease-out) peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-focus-visible:outline-solid motion-reduce:transition-none"
        />
      </div>
      <div aria-hidden="true" className="flex justify-between text-[11px] text-zinc-500">
        <span>0</span>
        <span>{fmtInt(max / 2)}</span>
        <span>{fmtInt(max)}</span>
      </div>
    </PillShell>
  );
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* HealthRingPill                                                                                                     */
/* ------------------------------------------------------------------------------------------------------------------ */

const HEALTH_INNER = ["#fbbf24", "#34d399", "#fde047", "#a3e635", "#fbbf24", "#34d399", "#fde047", "#4ade80"];
const HEALTH_OUTER = ["#f59e0b", "#a3e635", "#34d399", "#fbbf24", "#f97316", "#facc15", "#4ade80", "#f59e0b", "#f97316", "#34d399", "#a3e635", "#fbbf24"];
const EQ = [45, 85, 65, 100, 70];

export interface HealthRingPillProps {
  /** Default "Cluster Health". */
  category?: string;
  /** Default "Nominal State". */
  status?: string;
  /** Default 50. */
  latencyMs?: number;
  /** Default "60 rps". */
  rpsLabel?: string;
  className?: string;
}

/** A radial cluster sensor with a status headline, latency and a live requests-per-second mark. */
export function HealthRingPill({ category = "Cluster Health", status = "Nominal State", latencyMs = 50, rpsLabel = "60 rps", className }: HealthRingPillProps) {
  return (
    <PillShell tint="rgba(245,158,11,0.16)" className={cn("items-center gap-4", className)}>
      <DotHalo size={42} center="#fef08a" inner={HEALTH_INNER} outer={HEALTH_OUTER} className="ml-1" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-[12.5px] leading-4 text-zinc-400">{category}</span>
        <span className="truncate text-[16px] font-semibold leading-6 text-amber-300">{status}</span>
        <span className="flex items-baseline gap-1">
          <span className="text-[24px] font-semibold leading-7 text-zinc-50">{latencyMs}</span>
          <span className="text-[13px] text-zinc-400">ms</span>
        </span>
      </div>
      <div className="flex flex-none flex-col items-end justify-between self-stretch py-0.5">
        <span className="flex items-center gap-1.5 text-[12.5px] text-zinc-300">
          <Pulse className="bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.85)]" />
          {rpsLabel}
        </span>
        <span aria-hidden="true" className="flex h-4 items-end gap-[3px]">
          {EQ.map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}%`, animationDelay: `${-i * 0.35}s` }}
              className="w-[3px] origin-bottom rounded-full bg-amber-400/85 animate-[su-lap-wave_2.8s_var(--su-ease-inout)_infinite] motion-reduce:animate-none"
            />
          ))}
        </span>
      </div>
    </PillShell>
  );
}
