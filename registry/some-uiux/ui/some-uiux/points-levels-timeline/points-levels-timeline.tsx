"use client";
/** @registry name="points-levels-timeline" type="ui" title="Points Levels Timeline" description="Levels of a points system on a vertical rail: each level with its icon, name, what it unlocks, its point range and its sub-levels, and a summary of your points, your level and the points to the next one, in plain words. The rail fills to exactly where you are, measured from the real rows rather than assumed even; when points arrive the fill grows, a level you reach pops its node, and the new level is read once." */
/* Adapted from trophyso/ui (MIT, © 2026 Trophy) apps/www/registry/trophy/ui/points-levels-timeline.tsx @bf4d489. */

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer } from "@/lib/some-uiux/motion";

export interface PointsSubLevel {
  name: string;
  /** Points where this sub-level starts. */
  points: number;
}

export interface PointsLevel {
  id: string;
  name: string;
  /** Points where this level starts. The first level usually starts at 0. */
  points: number;
  /** What it unlocks or means. */
  description?: ReactNode;
  /** A glyph for the node (an SVG using currentColor). Default a star. */
  icon?: ReactNode;
  /** Steps inside the level, each with the points where it starts. */
  subLevels?: readonly PointsSubLevel[];
}

export interface PointsLevelsTimelineProps {
  /** The levels, in any order; sorted by `points` here. */
  levels: readonly PointsLevel[];
  /** The reader's points. Left out, the timeline is a plain table of levels with no progress. */
  points?: number;
  /** The unit after numbers. Default "XP". */
  unit?: string;
  /** A number as text. Default: grouped integers. */
  format?: (n: number) => string;
  /** Names the list. Default "Levels". */
  label?: string;
  /** The tag on the current level. Default "You are here". */
  currentLabel?: string;
  /** The points, level and next-level line above the rail. Default true when `points` is given. */
  summary?: boolean;
  /** Read a new level or sub-level once when points carry you into it. Never on load. Default true. */
  announce?: boolean;
  className?: string;
}

const intFormat = (n: number) => new Intl.NumberFormat("en-US").format(n);
const Star = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
    <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
    <path d="m3.75 8.5 2.75 2.75 5.75-6.5" />
  </svg>
);

/** Where `points` falls: the level and sub-level indexes (-1 below the first), and how far it is toward the next level, 0 to 1. */
export function levelProgress(levels: readonly PointsLevel[], points: number) {
  let level = -1;
  for (let i = levels.length - 1; i >= 0; i--) {
    if (points >= levels[i]!.points) {
      level = i;
      break;
    }
  }
  const subs = level >= 0 ? (levels[level]!.subLevels ?? []) : [];
  let sub = -1;
  for (let i = subs.length - 1; i >= 0; i--) {
    if (points >= subs[i]!.points) {
      sub = i;
      break;
    }
  }
  const next = levels[level + 1];
  const start = level >= 0 ? levels[level]!.points : 0;
  const toward = next ? Math.min(1, Math.max(0, (points - start) / Math.max(1, next.points - start))) : 1;
  return { level, sub, toward, next: next ?? null };
}

/**
 * The rail is drawn behind the nodes from the first node's centre to the last's. Its fill is one element scaled on Y
 * (a transform, so it can ease): the length is measured from the nodes' real positions, since rows with sub-levels
 * and descriptions are taller than rows without.
 */
export function PointsLevelsTimeline({ levels: levelsProp, points, unit = "XP", format = intFormat, label = "Levels", currentLabel = "You are here", summary, announce = true, className }: PointsLevelsTimelineProps) {
  const levels = useMemo(() => [...levelsProp].sort((a, b) => a.points - b.points), [levelsProp]);
  const tracking = typeof points === "number";
  const safe = tracking ? Math.max(0, points) : 0;
  const at = tracking ? levelProgress(levels, safe) : null;
  const range = (from: number, to: number | undefined) => (to === undefined ? `${format(from)}+ ${unit}` : `${format(from)}–${format(Math.max(from, to - 1))} ${unit}`);

  // A level or sub-level reached after the first render pops its node and is read once.
  const place = at ? `${at.level}:${at.sub}` : "";
  const [seen, setSeen] = useState({ place, level: at?.level ?? -1, sub: at?.sub ?? -1, fresh: new Set<number>(), text: "" });
  if (seen.place !== place && at) {
    const up = at.level > seen.level || (at.level === seen.level && at.sub > seen.sub);
    const fresh = new Set<number>();
    for (let i = seen.level + 1; i <= at.level; i++) fresh.add(i);
    const lvl = levels[at.level];
    const name = lvl ? (at.sub >= 0 ? lvl.subLevels![at.sub]!.name : lvl.name) : "";
    setSeen({ place, level: at.level, sub: at.sub, fresh, text: announce && up && name ? `Reached ${name}.` : "" });
  }

  // Rail geometry from the nodes' centres.
  const list = useRef<HTMLOListElement>(null);
  const [geo, setGeo] = useState<{ top: number; height: number; centres: number[] } | null>(null);
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const measure = () => {
      // The nodes' offset parent is the list, which sits at the top of the rail's box.
      const centres = [...el.querySelectorAll<HTMLElement>("[data-node]")].map((n) => n.offsetTop + n.offsetHeight / 2);
      if (centres.length < 2) return setGeo(null);
      const top = centres[0]!;
      const height = centres[centres.length - 1]! - top;
      setGeo((g) => (g && g.top === top && g.height === height && g.centres.every((c, i) => c === centres[i]) ? g : { top, height, centres }));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    // Each row too: when the "You are here" tag moves, one row can grow as another shrinks, leaving the list's own
    // height unchanged while the nodes below shift.
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const row of el.children) ro.observe(row);
    return () => ro.disconnect();
  }, [levels]);

  let fill = 0;
  if (geo && at && at.level >= 0) {
    const c = geo.centres;
    const here = c[at.level]!;
    const px = at.level >= c.length - 1 ? geo.height : here - geo.top + ((c[at.level + 1] ?? here) - here) * at.toward;
    fill = geo.height ? Math.min(1, px / geo.height) : 0;
  }

  const showSummary = (summary ?? tracking) && at;
  const current = at && at.level >= 0 ? levels[at.level]! : null;
  const currentName = current ? (at!.sub >= 0 ? current.subLevels![at!.sub]!.name : current.name) : null;

  return (
    <div className={cn("w-full min-w-0", className)}>
      <MotionStyle />
      {showSummary && (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <p className="flex items-baseline gap-1.5">
            <span className="text-[28px] font-semibold leading-none tracking-tight tabular-nums">
              <Odometer value={safe} format={format} />
            </span>
            <span className="text-[13px] text-muted-foreground">{unit}</span>
            {currentName && <span className="text-[13px] font-medium">· {currentName}</span>}
          </p>
          <p className="text-[12.5px] tabular-nums text-muted-foreground">
            {at!.next ? (
              <>
                <span className="font-medium text-foreground">{format(at!.next.points - safe)}</span> {unit} to {at!.next.name}
              </>
            ) : (
              "Top level reached"
            )}
          </p>
        </div>
      )}
      <div className="relative">
        {geo && (
          <div aria-hidden="true" className="absolute left-[15px] w-0.5 overflow-hidden rounded-full bg-border" style={{ top: geo.top, height: geo.height }}>
            <div className="size-full origin-top bg-[color:var(--su-accent,var(--primary))] transition-transform duration-(--su-dur-travel) ease-(--su-ease-out) motion-reduce:transition-none" style={{ transform: `scaleY(${fill})` }} />
          </div>
        )}
        <ol ref={list} aria-label={label} className="relative grid gap-5">
          {levels.map((lvl, i) => {
            const reached = !!at && at.level >= i;
            const isCurrent = !!at && at.level === i;
            const next = levels[i + 1];
            return (
              <li key={lvl.id} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-start gap-x-3">
                <span
                  data-node
                  key={reached ? "on" : "off"}
                  data-su-m={reached && seen.fresh.has(i) ? "confirm" : undefined}
                  aria-hidden="true"
                  className={cn(
                    "relative z-[1] grid size-8 place-items-center rounded-full border-2 [&>svg]:size-4",
                    reached ? "border-[color:var(--su-accent,var(--primary))] bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))]" : "border-border bg-card text-muted-foreground",
                    isCurrent && "ring-4 ring-[color-mix(in_oklab,var(--su-accent,var(--primary))_18%,transparent)]",
                  )}
                >
                  {lvl.icon ?? <Star />}
                </span>
                <div className="min-w-0 pt-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={cn("text-[14px] font-semibold leading-tight", !reached && tracking && "text-foreground/80")}>{lvl.name}</span>
                    {/* The range is read with the name; the column on the right is its visual copy. */}
                    <span className="sr-only">{`${tracking ? (isCurrent ? ", your level" : reached ? ", reached" : ", ahead") : ""}, ${range(lvl.points, next?.points)}`}</span>
                    {isCurrent && (
                      <span aria-hidden="true" className="rounded-full bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_12%,transparent)] px-2 py-px text-[11px] font-medium text-[var(--su-accent,var(--primary))]">
                        {currentLabel}
                      </span>
                    )}
                  </p>
                  {lvl.description && <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{lvl.description}</p>}
                  {lvl.subLevels && lvl.subLevels.length > 0 && (
                    <ul className="mt-2 grid gap-1">
                      {lvl.subLevels.map((s, j) => {
                        const subReached = tracking && safe >= s.points;
                        const subCurrent = isCurrent && at!.sub === j;
                        const end = lvl.subLevels![j + 1]?.points ?? next?.points;
                        return (
                          <li key={s.name} className={cn("flex flex-wrap items-center gap-x-1.5 pl-[22px] text-[12.5px] tabular-nums", subCurrent ? "text-foreground" : "text-muted-foreground")}>
                            <span aria-hidden="true" className={cn("-ml-[22px] grid size-4 flex-none place-items-center rounded-full", subReached ? "text-[var(--su-accent,var(--primary))]" : "")}>
                              {subReached ? <Check /> : <span className="size-1.5 rounded-full bg-muted-foreground/40" />}
                            </span>
                            <span className={cn("whitespace-nowrap font-medium", subCurrent ? "text-foreground" : "text-foreground/80")}>{s.name}</span>
                            <span className="whitespace-nowrap">{range(s.points, end)}</span>
                            {tracking && <span className="sr-only">{subCurrent ? ", you are here" : subReached ? ", reached" : ""}</span>}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                <p aria-hidden="true" className="whitespace-nowrap pt-1 text-right text-[12.5px] font-medium tabular-nums text-muted-foreground">{range(lvl.points, next?.points)}</p>
              </li>
            );
          })}
        </ol>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {seen.text}
      </p>
    </div>
  );
}

export default PointsLevelsTimeline;
