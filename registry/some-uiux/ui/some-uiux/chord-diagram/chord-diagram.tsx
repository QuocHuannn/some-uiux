"use client";
/** @registry name="chord-diagram" type="ui" title="Chord Diagram" description="Exchanges between a handful of groups drawn as bands inside a circle: arc length is what a group sends, and each band is as wide at either end as the amount going that way. Pointing at or focusing a group leaves only its bands, a group can be pinned from the circle or the legend, any band shows what moves each way, and a new matrix reshapes every arc and band on one spring. Arrow keys walk groups and their largest exchanges with a live region and a screen-reader matrix." */

/*
 * Chord Diagram. The matrix becomes a ring layout: each group's arc is sized by its row sum, and its outgoing shares
 * sit in it clockwise from the next group, so a ribbon's two ends carry the two directions of one exchange. Every pair
 * of groups always has a path element (empty when there is no flow), so a new matrix interpolates every arc span and
 * ribbon end from what is on screen to the new layout on one spring, written straight to the path attributes, and a
 * flow that starts or stops grows or thins instead of popping. The first view builds the outer arcs first and fades
 * the bands in after them. Isolation only fades fills (CSS). Reduced motion: the final geometry at once.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { SERIES_COLORS, compact } from "../chart/chart-utils";
import { ChartDataTable, ChartEmpty, ChartTooltip, MORPH_SPRING, PLOT_FOCUS, REVEAL_SPRING, playSpring, useSeen, useWidth } from "../chart/chart-parts";
import { arcPath, chordLayout, mixSpan, ribbonPath, type ChordCategory, type ChordGroup, type Span } from "./chord-diagram-utils";

export type { ChordCategory, ChordGroup } from "./chord-diagram-utils";

export interface ChordDiagramProps {
  /** The groups around the ring, clockwise from the top. */
  groups: ChordGroup[];
  /** Square: row i, column j holds what groups[i] sends to groups[j]; self-flows on the diagonal are skipped. */
  matrix: number[][];
  /** What flows, naming the chart for assistive tech and captioning the matrix table: "Tickets handed between teams". */
  label: string;
  /** Families of groups in order; the first four take the chart hues and a key names them. */
  categories?: ChordCategory[];
  /** Flows and totals. Default: compact numbers. */
  formatValue?: (value: number) => string;
  /** Largest diameter in px, labels included; it shrinks to fit. Default 380. */
  size?: number;
  /** Controlled id of the pinned group. */
  active?: string | null;
  defaultActive?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** Rows of groups with what each sends; they isolate on hover and focus and pin on click. Default true. */
  legend?: boolean;
  /** Shown when every flow is zero. */
  empty?: ReactNode;
  className?: string;
}

const GAP = 0.045;
const BAND = 11;
const LABEL_ROOM = 26;
const FONT = 11.5;
const HUES = [0, 2, 3, 1].map((i) => SERIES_COLORS[i]!);
const NONE: Span = { a0: 0, a1: 0 };

interface Drawn {
  arcs: Map<string, Span>;
  pairs: Map<string, { s: Span; t: Span }>;
}

/** A chord diagram with isolation, pinning and morphing between matrices. */
export function ChordDiagram({ groups, matrix, label, categories, formatValue = compact, size = 380, active, defaultActive = null, onActiveChange, legend = true, empty = "No flows yet", className }: ChordDiagramProps) {
  const uid = useId();
  const figure = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [bodyRef, width] = useWidth<HTMLDivElement>();
  const seen = useSeen(figure);
  const n = groups.length;
  const layout = useMemo(() => chordLayout(groups, matrix, GAP), [groups, matrix]);
  const [ownPinned, setOwnPinned] = useState<string | null>(defaultActive);
  // Ids kept from an earlier `groups` list are ignored, so a removed group can never stay pinned, isolated or read.
  const known = (id: string | null) => (id !== null && groups.some((g) => g.id === id) ? id : null);
  const pinned = known(active !== undefined ? active : ownPinned);
  const pin = (id: string | null) => {
    if (active === undefined) setOwnPinned(id);
    onActiveChange?.(id);
  };

  const D = Math.max(0, Math.min(size, width));
  const c = D / 2;
  const R1 = Math.max(40, c - LABEL_ROOM);
  const R0 = R1 - BAND;
  const r = R0 - 3;

  const catIndex = useMemo(() => new Map((categories ?? []).map((k, i) => [k.id, i])), [categories]);
  const hueOf = (i: number) => {
    const g = groups[i];
    if (!g) return HUES[0]!;
    if (categories?.length) return HUES[catIndex.get(g.category ?? "") ?? 99] ?? "var(--muted-foreground)";
    return n <= HUES.length ? HUES[i]! : HUES[0]!;
  };
  // Every pair of groups, in ring order, whether or not anything flows between them now.
  const pairs = useMemo(() => {
    const out: { key: string; i: number; j: number }[] = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) out.push({ key: `${groups[i]!.id}|${groups[j]!.id}`, i, j });
    return out;
  }, [groups, n]);

  const [hoverGroupRaw, setHoverGroup] = useState<string | null>(null);
  const [keyGroupRaw, setKeyGroup] = useState<string | null>(null);
  const [hoverChordRaw, setHoverChord] = useState<string | null>(null);
  const [keyChordRaw, setKeyChord] = useState<string | null>(null);
  const hoverGroup = known(hoverGroupRaw);
  const keyGroup = known(keyGroupRaw);
  const hoverChord = hoverChordRaw && layout.chords.has(hoverChordRaw) ? hoverChordRaw : null;
  const keyChord = keyChordRaw && layout.chords.has(keyChordRaw) ? keyChordRaw : null;
  const [landed, setLanded] = useState<unknown>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [announce, setAnnounce] = useState("");
  const isolated = hoverGroup ?? keyGroup ?? pinned;
  // A ribbon read by a tap closes when the next tap lands outside the ring.
  useEffect(() => {
    if (!hoverChord) return;
    const close = (e: globalThis.PointerEvent) => {
      if (!stage.current?.contains(e.target as Node)) setHoverChord(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [hoverChord]);
  const chordOn = hoverChord ?? keyChord;
  const isoIndex = isolated ? groups.findIndex((g) => g.id === isolated) : -1;

  const arcEls = useRef(new Map<string, SVGPathElement>());
  const labelEls = useRef(new Map<string, SVGTextElement>());
  const ribbonEls = useRef(new Map<string, SVGPathElement>());
  const ribbonsG = useRef<SVGGElement>(null);
  const widths = useRef(new Map<string, number>());
  const drawn = useRef<Drawn>({ arcs: new Map(), pairs: new Map() });
  const pour = useRef(0);

  const paint = () => {
    if (!D) return;
    for (const g of groups) {
      const s = drawn.current.arcs.get(g.id) ?? NONE;
      const el = arcEls.current.get(g.id);
      if (el) el.setAttribute("d", s.a1 - s.a0 > 1e-4 ? arcPath(c, R0, R1, s) : "");
      const t = labelEls.current.get(g.id);
      if (t) {
        let w = widths.current.get(g.id);
        if (w === undefined) {
          w = t.getComputedTextLength();
          widths.current.set(g.id, w);
        }
        const m = (s.a0 + s.a1) / 2;
        const deg = (m * 180) / Math.PI;
        const flip = deg > 90 && deg < 270;
        const rr = R1 + (flip ? 5 + FONT * 0.78 : 6);
        const x = c + rr * Math.sin(m);
        const y = c - rr * Math.cos(m);
        t.setAttribute("x", x.toFixed(2));
        t.setAttribute("y", y.toFixed(2));
        t.setAttribute("transform", `rotate(${(flip ? deg + 180 : deg).toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)})`);
        t.style.visibility = (s.a1 - s.a0) * (R1 + 6) >= w + 8 ? "visible" : "hidden";
      }
    }
    for (const p of pairs) {
      const el = ribbonEls.current.get(p.key);
      const d = drawn.current.pairs.get(p.key);
      if (!el) continue;
      el.setAttribute("d", d && (d.s.a1 - d.s.a0 > 1e-4 || d.t.a1 - d.t.a0 > 1e-4) ? ribbonPath(c, r, d.s, d.t) : "");
    }
    if (ribbonsG.current) ribbonsG.current.style.opacity = pour.current.toFixed(3);
  };
  const paintRef = useRef(paint);
  useLayoutEffect(() => {
    paintRef.current = paint;
  });

  // The target spans for every group and pair. A pair with no flow keeps zero-width ends at the right place in its arcs.
  const goal = useMemo<Drawn>(() => {
    const arcs = new Map<string, Span>();
    for (const g of groups) {
      const a = layout.arcs.get(g.id)!;
      arcs.set(g.id, { a0: a.a0, a1: a.a1 });
    }
    const out = new Map<string, { s: Span; t: Span }>();
    for (const p of pairs) {
      const ch = layout.chords.get(p.key);
      if (ch) out.set(p.key, { s: ch.s, t: ch.t });
      else {
        const a = arcs.get(groups[p.i]!.id)!;
        const b = arcs.get(groups[p.j]!.id)!;
        out.set(p.key, { s: { a0: a.a1, a1: a.a1 }, t: { a0: b.a1, a1: b.a1 } });
      }
    }
    return { arcs, pairs: out };
  }, [layout, groups, pairs]);

  useLayoutEffect(() => {
    if (!D || !seen) return;
    const first = drawn.current.arcs.size === 0;
    const from: Drawn = { arcs: new Map(), pairs: new Map() };
    for (const [id, s] of goal.arcs) from.arcs.set(id, drawn.current.arcs.get(id) ?? (first ? { a0: s.a0, a1: s.a0 } : { a0: (s.a0 + s.a1) / 2, a1: (s.a0 + s.a1) / 2 }));
    for (const [k, p] of goal.pairs) from.pairs.set(k, drawn.current.pairs.get(k) ?? { s: { a0: p.s.a0, a1: p.s.a0 }, t: { a0: p.t.a0, a1: p.t.a0 } });
    if (first) for (const [k, p] of goal.pairs) drawn.current.pairs.set(k, p);
    return playSpring(
      (t) => {
        const tt = Math.min(1, t);
        if (first) {
          // The ring draws over the first part of the reveal, then the ribbons pour in.
          const ring = Math.min(1, tt / 0.6);
          for (const [id, s] of goal.arcs) drawn.current.arcs.set(id, mixSpan(from.arcs.get(id)!, s, ring));
          pour.current = Math.max(0, Math.min(1, (tt - 0.4) / 0.6));
        } else {
          for (const [id, s] of goal.arcs) drawn.current.arcs.set(id, mixSpan(from.arcs.get(id)!, s, tt));
          for (const [k, p] of goal.pairs) {
            const a = from.pairs.get(k)!;
            drawn.current.pairs.set(k, { s: mixSpan(a.s, p.s, tt), t: mixSpan(a.t, p.t, tt) });
          }
          pour.current = 1;
        }
        paintRef.current();
        if (t >= 1) setLanded(goal);
      },
      first ? REVEAL_SPRING : MORPH_SPRING,
    );
  }, [goal, seen, D > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    widths.current.clear();
  }, [groups, D]);
  useLayoutEffect(() => {
    paintRef.current();
  });

  const nameOf = (i: number) => groups[i]?.label ?? "";
  const chordOf = (key: string | null) => (key ? layout.chords.get(key) : undefined);
  const exchanges = (i: number) => [...layout.chords.values()].filter((ch) => ch.i === i || ch.j === i).sort((a, b) => b.ij + b.ji - (a.ij + a.ji));
  const describeGroup = (i: number) => {
    const a = layout.arcs.get(groups[i]!.id)!;
    const top = exchanges(i)[0];
    const other = top ? (top.i === i ? top.j : top.i) : -1;
    const out = top ? (top.i === i ? top.ij : top.ji) : 0;
    const back = top ? (top.i === i ? top.ji : top.ij) : 0;
    return `${nameOf(i)}: sends ${formatValue(a.sends)}, receives ${formatValue(a.receives)}.${top ? ` Largest exchange with ${nameOf(other)}: ${formatValue(out)} out, ${formatValue(back)} in.` : ""}`;
  };
  const describeChord = (ch: { i: number; j: number; ij: number; ji: number }) => `${nameOf(ch.i)} to ${nameOf(ch.j)}: ${formatValue(ch.ij)}. ${nameOf(ch.j)} to ${nameOf(ch.i)}: ${formatValue(ch.ji)}.`;
  const live = groups.map((g, i) => ({ g, i })).filter(({ g }) => (layout.arcs.get(g.id)?.sends ?? 0) + (layout.arcs.get(g.id)?.receives ?? 0) > 0);

  const moveGroup = (d: number) => {
    if (!live.length) return;
    const at = live.findIndex(({ g }) => g.id === (keyGroup ?? pinned));
    const next = live[at < 0 ? (d > 0 ? 0 : live.length - 1) : (at + d + live.length) % live.length]!;
    setKeyGroup(next.g.id);
    setKeyChord(null);
    setPointer(null);
    setAnnounce(describeGroup(next.i));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      moveGroup(e.key === "ArrowRight" ? 1 : -1);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const gi = groups.findIndex((g) => g.id === (keyGroup ?? pinned));
      if (gi < 0) return moveGroup(1);
      const list = exchanges(gi);
      if (!list.length) return;
      const at = list.findIndex((ch) => ch.key === keyChord);
      const next = list[at < 0 ? (e.key === "ArrowDown" ? 0 : list.length - 1) : Math.min(list.length - 1, Math.max(0, at + (e.key === "ArrowDown" ? 1 : -1)))]!;
      setKeyGroup(groups[gi]!.id);
      setKeyChord(next.key);
      setPointer(null);
      setAnnounce(describeChord(next));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const id = keyGroup ?? pinned;
      if (!id) return moveGroup(1);
      const next = pinned === id ? null : id;
      pin(next);
      setAnnounce(next ? `${groups.find((g) => g.id === id)?.label} kept isolated.` : "Isolation released.");
    } else if (e.key === "Escape") {
      if (keyChord) {
        e.preventDefault();
        setKeyChord(null);
        const gi = groups.findIndex((g) => g.id === keyGroup);
        if (gi >= 0) setAnnounce(describeGroup(gi));
      } else if (keyGroup || pinned) {
        e.preventDefault();
        setKeyGroup(null);
        pin(null);
        setAnnounce("Isolation cleared.");
      }
    }
  };
  const localPoint = (e: PointerEvent<Element>) => {
    const rect = stage.current?.getBoundingClientRect();
    return rect ? { x: e.clientX - rect.left, y: e.clientY - rect.top } : null;
  };

  // Tooltip: at the pointer over a ribbon, or at the arc or ribbon read by keyboard.
  const pt = (rad: number, a: number) => ({ x: c + rad * Math.sin(a), y: c - rad * Math.cos(a) });
  const tipChord = chordOf(chordOn);
  const tipGroup = !tipChord && isoIndex >= 0 && (hoverGroup || keyGroup) ? isoIndex : -1;
  let anchor: { x: number; y: number } | null = null;
  if (tipChord) {
    if (hoverChord && pointer) anchor = pointer;
    else {
      const ps = pt(r, (tipChord.s.a0 + tipChord.s.a1) / 2);
      const pq = pt(r, (tipChord.t.a0 + tipChord.t.a1) / 2);
      anchor = { x: 0.25 * ps.x + 0.5 * c + 0.25 * pq.x, y: 0.25 * ps.y + 0.5 * c + 0.25 * pq.y };
    }
  } else if (tipGroup >= 0) {
    const a = layout.arcs.get(groups[tipGroup]!.id)!;
    anchor = pt(R0 - 18, (a.a0 + a.a1) / 2);
  }

  const ribbonOpacity = (key: string, i: number, j: number) => {
    if (chordOn) return key === chordOn ? 0.8 : 0.06;
    if (isoIndex >= 0) return i === isoIndex || j === isoIndex ? 0.62 : 0.06;
    return 0.34;
  };
  const dominant = (i: number, j: number, key: string) => {
    const ch = layout.chords.get(key);
    return ch && ch.ji > ch.ij ? hueOf(j) : hueOf(i);
  };

  if (!layout.total) {
    return (
      <figure ref={figure} className={cn("m-0 min-w-0", className)}>
        <ChartEmpty label={label} height={Math.min(size, 200)}>
          {empty}
        </ChartEmpty>
      </figure>
    );
  }

  return (
    <figure
      ref={figure}
      data-slot="chord-diagram"
      className={cn("relative m-0 grid min-w-0 gap-4", className)}
      aria-label={label}
      onKeyDown={(e) => {
        // Escape anywhere in the figure (a legend row too) releases the pin and clears the reading; the ring handles its own keys first.
        if (e.key !== "Escape" || e.defaultPrevented || !(keyChord || keyGroup || pinned)) return;
        e.preventDefault();
        setKeyChord(null);
        setKeyGroup(null);
        pin(null);
        setAnnounce("Isolation cleared.");
      }}
    >
      <div ref={bodyRef} className="flex min-w-0 justify-center">
        <div
          ref={stage}
          role="group"
          tabIndex={0}
          aria-roledescription="chord diagram"
          aria-label={`${label}. ${live.length} groups. Left and Right move between groups, Up and Down walk a group's exchanges, Enter keeps a group isolated, Escape steps back.`}
          className={cn("relative flex-none touch-manipulation rounded-full select-none", PLOT_FOCUS)}
          style={{ width: D || size, height: D || size }}
          onKeyDown={onKeyDown}
          onFocus={(e) => e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && !keyGroup && moveGroup(1)}
          onBlur={() => {
            setKeyGroup(null);
            setKeyChord(null);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType !== "mouse") return;
            setHoverGroup(null);
            setHoverChord(null);
            setPointer(null);
          }}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget || (e.target as Element).tagName === "svg") {
              setHoverChord(null);
              setHoverGroup(null);
            }
          }}
        >
          {D > 0 && (
            <svg aria-hidden="true" width={D} height={D} viewBox={`0 0 ${D} ${D}`} className="block overflow-visible">
              <g ref={ribbonsG} style={{ opacity: 0 }}>
                {pairs.map((p) => (
                  <path
                    key={p.key}
                    ref={(el) => {
                      if (el) ribbonEls.current.set(p.key, el);
                      else ribbonEls.current.delete(p.key);
                    }}
                    fill={dominant(p.i, p.j, p.key)}
                    stroke={dominant(p.i, p.j, p.key)}
                    strokeOpacity={0.35}
                    strokeWidth={0.6}
                    style={{ fillOpacity: ribbonOpacity(p.key, p.i, p.j) }}
                    className="cursor-pointer transition-[fill-opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"
                    onPointerMove={(e) => {
                      if (!layout.chords.has(p.key)) return;
                      setPointer(localPoint(e));
                      setHoverChord(p.key);
                      setHoverGroup(null);
                    }}
                    onPointerDown={(e) => {
                      if (e.pointerType === "mouse" || !layout.chords.has(p.key)) return;
                      setPointer(localPoint(e));
                      setHoverChord(p.key);
                    }}
                    onPointerLeave={(e) => e.pointerType === "mouse" && setHoverChord(null)}
                  />
                ))}
              </g>
              {groups.map((g, i) => (
                <path
                  key={g.id}
                  ref={(el) => {
                    if (el) arcEls.current.set(g.id, el);
                    else arcEls.current.delete(g.id);
                  }}
                  fill={hueOf(i)}
                  className={cn("cursor-pointer transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", isoIndex >= 0 && isoIndex !== i && !(tipChord && (tipChord.i === i || tipChord.j === i)) && "opacity-35")}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "mouse") return;
                    setHoverGroup(g.id);
                    setHoverChord(null);
                    setPointer(null);
                  }}
                  onPointerLeave={(e) => e.pointerType === "mouse" && setHoverGroup(null)}
                  onClick={() => pin(pinned === g.id ? null : g.id)}
                />
              ))}
              {keyGroup && !keyChord && landed === goal && (() => {
                const a = layout.arcs.get(keyGroup);
                return a && a.a1 - a.a0 > 1e-4 ? <path d={arcPath(c, R0 - 2.5, R1 + 2.5, { a0: a.a0 - 0.01, a1: a.a1 + 0.01 })} fill="none" stroke="var(--foreground)" strokeWidth={1.5} pointerEvents="none" /> : null;
              })()}
              <g pointerEvents="none">
                {groups.map((g, i) => (
                  <text
                    key={g.id}
                    ref={(el) => {
                      if (el) labelEls.current.set(g.id, el);
                      else labelEls.current.delete(g.id);
                    }}
                    textAnchor="middle"
                    fontSize={FONT}
                    fill={isoIndex === i ? "var(--foreground)" : "var(--muted-foreground)"}
                    fontWeight={isoIndex === i ? 500 : 400}
                    style={{ visibility: "hidden" }}
                  >
                    {g.label}
                  </text>
                ))}
              </g>
            </svg>
          )}
          <ChartTooltip anchor={anchor} bounds={{ width: D, height: D }} placement="above" instant={!hoverChord} className="min-w-44">
            {tipChord && (
              <>
                <div className="mb-1 font-medium">Exchange</div>
                {[
                  { from: tipChord.i, to: tipChord.j, v: tipChord.ij },
                  { from: tipChord.j, to: tipChord.i, v: tipChord.ji },
                ].map((row) => (
                  <div key={row.from} className="flex min-w-0 items-center gap-1.5">
                    <span className="size-2 flex-none rounded-[3px]" style={{ background: hueOf(row.from) }} />
                    <span className="min-w-0 truncate text-muted-foreground">
                      {nameOf(row.from)} → {nameOf(row.to)}
                    </span>
                    <span className="ml-auto flex-none pl-3 font-medium tabular-nums">{formatValue(row.v)}</span>
                  </div>
                ))}
              </>
            )}
            {tipGroup >= 0 && (
              <>
                <div className="mb-1 flex items-center gap-1.5 font-medium">
                  <span className="size-2 flex-none rounded-[3px]" style={{ background: hueOf(tipGroup) }} />
                  <span className="min-w-0 truncate">{nameOf(tipGroup)}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">Sends</span>
                  <span className="font-medium tabular-nums">{formatValue(layout.arcs.get(groups[tipGroup]!.id)!.sends)}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">Receives</span>
                  <span className="font-medium tabular-nums">{formatValue(layout.arcs.get(groups[tipGroup]!.id)!.receives)}</span>
                </div>
              </>
            )}
          </ChartTooltip>
        </div>
      </div>

      {legend && (
        <ul aria-label="Groups" className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-0.5 p-0 sm:grid-cols-3" onPointerLeave={() => setHoverGroup(null)}>
          {groups.map((g, i) => {
            const a = layout.arcs.get(g.id)!;
            const on = pinned === g.id;
            return (
              <li key={g.id} className="min-w-0">
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`${g.label}, sends ${formatValue(a.sends)}`}
                  onClick={() => pin(on ? null : g.id)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHoverGroup(g.id)}
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHoverGroup(g.id)}
                  onBlur={() => setHoverGroup(null)}
                  className={cn(
                    "flex min-h-8 w-full min-w-0 cursor-pointer items-center gap-2 rounded-[9px] px-2 text-[13px] transition-[background-color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) active:scale-[.98]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted",
                    on && "bg-muted",
                    isoIndex >= 0 && isoIndex !== i && "opacity-55",
                  )}
                >
                  <span aria-hidden="true" className={cn("size-2.5 flex-none rounded-[3px]", on && "ring-2 ring-foreground/60 ring-offset-1 ring-offset-card")} style={{ background: hueOf(i) }} />
                  <span className="min-w-0 flex-1 truncate text-left">{g.label}</span>
                  <span className="flex-none font-medium tabular-nums">{formatValue(a.sends)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {categories && categories.length > 0 && (
        <ul aria-label="Categories" className="m-0 flex list-none flex-wrap justify-center gap-x-4 gap-y-1 p-0 text-[12.5px] text-muted-foreground">
          {categories.map((k, i) => (
            <li key={k.id} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full" style={{ background: HUES[i] ?? "var(--muted-foreground)" }} />
              {k.label}
            </li>
          ))}
        </ul>
      )}

      <p id={`${uid}-live`} className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <ChartDataTable
        caption={`${label}: rows send to columns`}
        head={["From", ...groups.map((g) => g.label)]}
        rows={groups.map((g, i) => ({ key: g.id, cells: [g.label, ...groups.map((_, j) => (i === j ? "–" : formatValue(Math.max(0, Number(matrix[i]?.[j]) || 0))))] }))}
      />
    </figure>
  );
}

export default ChordDiagram;
