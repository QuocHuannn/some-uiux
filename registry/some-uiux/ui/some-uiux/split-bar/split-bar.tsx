"use client";
/** @registry name="split-bar" type="ui" title="Split Bar" description="A single bar that always sums to 100%, divided into parts such as channels, spending lines or disk usage. Pointing at a part (or arrowing to it) makes it wider and prints its exact percentage and value while its neighbours make room; legend buttons hide and show parts and the bar springs to the new split. Labels go inside a part when there is room and drop below the bar on a curved leader when there is not." */

/*
 * Split Bar: a part-to-whole bar. Every segment is drawn across the whole width and clipped down to its slice, so reflow never
 * touches layout; one glide spring per segment drives its width and the starts are summed, so the bar always adds up
 * to 100% mid-flight. Labels live inside the clipped layer (they slide with the segment and are cut at its edge) or,
 * when they do not fit, in a lane under the bar, pushed apart and tied to their segment with an S-shaped leader.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { cn, focusRing, onPaper } from "@/lib/some-uiux/utils";
import { MOTION, MotionStyle, Odometer, SwapText, createSpring, prefersReducedMotion, useMotionList, type SpringHandle } from "@/lib/some-uiux/motion";

export interface SplitSegment {
  id: string;
  label: string;
  /** Zero and negative values are left out of the bar and the legend. */
  value: number;
  /** Any CSS colour. Default: the chart palette, then two neutrals for catch-all shares such as Other. */
  color?: string;
}

export interface SplitBarProps {
  /** The shares in display order. Matched by id when the data changes, so a new period reflows instead of redrawing. */
  segments: readonly SplitSegment[];
  /** Heading above the bar; also the accessible name unless `label` is set. */
  title?: string;
  /** One line under the title. */
  description?: string;
  /** Number format for values in the readout (currency for a budget). Shares always read as percent with one decimal. */
  format?: Intl.NumberFormatOptions;
  /** Word after values in the readout: "sessions". */
  unit?: string;
  /** Readout label when nothing is highlighted. Default "Total". */
  totalLabel?: string;
  /** Ids switched off (controlled). */
  hidden?: readonly string[];
  /** Ids switched off at first (uncontrolled). */
  defaultHidden?: readonly string[];
  onHiddenChange?: (hidden: string[]) => void;
  /** Show the legend; each item switches its segment and highlights it on hover. Default true. */
  legend?: boolean;
  /** Formatting locale, fixed so server and client print the same digits. Default "en-US". */
  locale?: string;
  /** Accessible name; defaults to the title. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** The chart palette, then two neutrals meant for catch-all shares. */
export const SPLIT_COLORS = [
  "var(--chart-1, oklch(0.585 0.2 277))",
  "var(--chart-3, oklch(0.66 0.14 160))",
  "var(--chart-4, oklch(0.74 0.15 75))",
  "var(--chart-5, oklch(0.62 0.19 20))",
  "var(--chart-2, oklch(0.62 0 0))",
  "color-mix(in oklab, var(--chart-2, oklch(0.62 0 0)) 55%, var(--background))",
  // Past six segments: two more hues, so a long split never repeats a colour.
  "oklch(0.68 0.12 220)",
  "oklch(0.64 0.17 330)",
];

/** How much a highlighted segment grows, as a fraction of the bar. */
const GROW = 0.045;
/** Inside label padding and the gap between name and share, px. */
const PAD = 10;
const NAME_GAP = 6;
/** Room between labels in the outside lane, px. */
const LANE_GAP = 10;
const LEAVE_MS = MOTION.travel + 120;

const pct = (share: number) => `${(share * 100).toFixed(1)}%`;

/**
 * The target width of every segment: its share of the visible total, or with a highlight, the highlighted one grown
 * by GROW (or enough to fit its label, up to a cap) and the others scaled down in proportion so the sum stays 1.
 */
export function splitTargets(shares: ReadonlyMap<string, number>, highlight: string | null, need = 0): Map<string, number> {
  const out = new Map(shares);
  const base = highlight ? shares.get(highlight) : undefined;
  if (!highlight || base === undefined || base <= 0 || base >= 1) return out;
  const grown = Math.min(Math.max(base + GROW, Math.min(need, base + 0.3)), 0.85, Math.max(base, 1 - 0.02 * (shares.size - 1)));
  const rest = 1 - base;
  for (const [id, s] of shares) out.set(id, id === highlight ? grown : rest > 0 ? (s / rest) * (1 - grown) : 0);
  return out;
}

/** Outside labels pushed apart left to right, then pulled back from the right edge. Returns the left edge of each. */
export function spreadLabels(items: readonly { center: number; width: number }[], width: number, gap = LANE_GAP): number[] {
  const xs = items.map((it) => it.center - it.width / 2);
  for (let i = 0; i < xs.length; i++) xs[i] = Math.max(xs[i]!, i > 0 ? xs[i - 1]! + items[i - 1]!.width + gap : 0);
  for (let i = xs.length - 1; i >= 0; i--) xs[i] = Math.min(xs[i]!, i < xs.length - 1 ? xs[i + 1]! - gap - items[i]!.width : width - items[i]!.width);
  return xs.map((x) => Math.max(0, x));
}

type Mode = "full" | "pct" | "out";

interface Parts {
  layer?: HTMLElement | null;
  label?: HTMLElement | null;
  cap?: HTMLElement | null;
  out?: HTMLElement | null;
  lead?: SVGPathElement | null;
}

/** The imperative half: springs, measured widths and the per-frame paint. Made once per bar. */
function createEngine() {
  const springs = new Map<string, SpringHandle>();
  const parts = new Map<string, Parts>();
  const modes = new Map<string, Mode>();
  const textW = new Map<string, { name: number; share: number; out: number; outShare: number }>();
  let order: string[] = [];
  let width = 0;
  let lane: HTMLElement | null = null;
  let svg: SVGSVGElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  const measure = (text: string, font: string) => {
    ctx ??= document.createElement("canvas").getContext("2d");
    if (!ctx) return text.length * 7;
    ctx.font = font;
    return ctx.measureText(text).width;
  };

  const paint = () => {
    let x = 0;
    const outs: { id: string; center: number; width: number; segCenter: number }[] = [];
    for (const id of order) {
      const w = Math.max(0, springs.get(id)?.value ?? 0);
      const start = x;
      const end = Math.min(1, x + w);
      x = end;
      const p = parts.get(id);
      if (!p) continue;
      const l = start > 0.0005 ? " + 1px" : "";
      const r = end < 0.9995 ? " + 1px" : "";
      if (p.layer) p.layer.style.clipPath = `inset(0 calc(${((1 - end) * 100).toFixed(3)}%${r}) 0 calc(${(start * 100).toFixed(3)}%${l}) round 4px)`;
      if (p.label) p.label.style.transform = `translateX(${(start * 100).toFixed(3)}%)`;
      if (p.cap) p.cap.style.transform = `translateX(calc(${(end * 100).toFixed(3)}% - 4px))`;
      if (modes.get(id) === "out" && w > 0.0001) outs.push({ id, center: ((start + end) / 2) * width, width: textW.get(id)?.out ?? 40, segCenter: ((start + end) / 2) * width });
    }
    // Too many outside labels for the lane: they drop their names and keep the share (the legend names them).
    const compact = outs.reduce((a, o) => a + o.width + LANE_GAP, -LANE_GAP) > width;
    if (compact) for (const o of outs) o.width = textW.get(o.id)?.outShare ?? 36;
    if (lane) lane.dataset.compact = compact ? "true" : "false";
    const lefts = spreadLabels(outs, width);
    outs.forEach((o, i) => {
      const p = parts.get(o.id);
      const left = lefts[i]!;
      if (p?.out) p.out.style.transform = `translateX(${left.toFixed(1)}px)`;
      const lx = left + o.width / 2;
      if (p?.lead) p.lead.setAttribute("d", `M${o.segCenter.toFixed(1)} 0C${o.segCenter.toFixed(1)} 7 ${lx.toFixed(1)} 3 ${lx.toFixed(1)} 10`);
    });
    if (svg) svg.setAttribute("viewBox", `0 0 ${Math.max(1, width)} 10`);
  };

  return {
    springs,
    parts,
    setOrder(next: string[]) {
      order = next;
    },
    setWidth(w: number) {
      width = w;
    },
    get width() {
      return width;
    },
    setLane(el: HTMLElement | null, s: SVGSVGElement | null) {
      lane = el;
      svg = s;
    },
    /** Remeasure label text (font from a label element) for every segment. */
    measureText(items: readonly { id: string; label: string; share: string }[], fontEl: HTMLElement | null, outEl: HTMLElement | null) {
      if (!fontEl) return;
      const cs = getComputedStyle(fontEl);
      const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const os = outEl ? getComputedStyle(outEl) : cs;
      const outFont = `${os.fontWeight} ${os.fontSize} ${os.fontFamily}`;
      for (const it of items) {
        // The share is measured at its widest ("100.0%") so a rolling percentage never flips the mode.
        textW.set(it.id, { name: measure(it.label, font), share: measure("100.0%", font), out: Math.min(150, measure(`${it.label} ${it.share}`, outFont) + 2), outShare: measure(it.share, outFont) + 2 });
      }
    },
    /** The share a highlighted segment needs to show its name and share inside. */
    need(id: string) {
      const t = textW.get(id);
      return t && width > 0 ? (t.name + t.share + NAME_GAP + PAD * 2) / width : 0;
    },
    /** Set every spring's target and pick each label's place from the target widths (stable through the motion). */
    retarget(targets: ReadonlyMap<string, number>, instant: boolean) {
      let anyOut = false;
      for (const id of order) {
        const t = targets.get(id) ?? 0;
        let s = springs.get(id);
        if (!s) {
          s = createSpring(instant ? t : 0, { onUpdate: paint });
          springs.set(id, s);
        }
        if (instant) s.jump(t);
        else s.set(t);
        const px = t * width;
        const m = textW.get(id);
        const mode: Mode = !m || width === 0 ? "full" : px >= m.name + m.share + NAME_GAP + PAD * 2 ? "full" : px >= m.share + PAD * 2 ? "pct" : "out";
        modes.set(id, t > 0 ? mode : modes.get(id) ?? "full");
        const p = parts.get(id);
        if (p?.label) p.label.dataset.mode = mode;
        if (p?.out) p.out.dataset.shown = t > 0 && mode === "out" ? "true" : "false";
        if (t > 0 && mode === "out") anyOut = true;
      }
      if (lane) lane.dataset.open = anyOut ? "true" : "false";
      paint();
    },
    paint,
    drop(id: string) {
      springs.get(id)?.stop();
      springs.delete(id);
      modes.delete(id);
    },
    /** The segment under a point (0..1 across the bar), from where the edges are drawn now. */
    hit(at: number): string | null {
      let x = 0;
      for (const id of order) {
        const w = Math.max(0, springs.get(id)?.value ?? 0);
        if (w > 0.0001 && at >= x && at <= x + w) return id;
        x += w;
      }
      return null;
    },
    stop() {
      springs.forEach((s) => s.stop());
    },
  };
}


export function SplitBar({
  segments,
  title,
  description,
  format,
  unit,
  totalLabel = "Total",
  hidden: hiddenProp,
  defaultHidden = [],
  onHiddenChange,
  legend = true,
  locale = "en-US",
  label,
  className,
  style,
}: SplitBarProps) {
  const uid = useId();
  const [ownHidden, setOwnHidden] = useState<readonly string[]>(defaultHidden);
  const hidden = hiddenProp ?? ownHidden;
  const [hl, setHl] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const legendRef = useRef<HTMLUListElement>(null);
  const [eng] = useState(createEngine);
  const barRef = useRef<HTMLDivElement>(null);
  const laneRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const fontRef = useRef<HTMLSpanElement>(null);
  const outFontRef = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);

  const valueFmt = useMemo(() => new Intl.NumberFormat(locale, format ?? { maximumFractionDigits: 0 }), [locale, format]);
  const fmt = (n: number) => valueFmt.format(n);

  // Valid segments with their palette colour (by position in the data, so a hidden one keeps its colour).
  const valid = useMemo(
    () =>
      segments
        .filter((s) => Number.isFinite(s.value) && s.value > 0)
        .map((s, i) => ({ ...s, color: s.color ?? SPLIT_COLORS[i % SPLIT_COLORS.length]! })),
    [segments],
  );
  const hiddenSet = useMemo(() => new Set(hidden), [hidden]);
  const visible = valid.filter((s) => !hiddenSet.has(s.id));
  const total = visible.reduce((a, s) => a + s.value, 0);
  const shares = useMemo(() => {
    const m = new Map<string, number>();
    const sum = valid.reduce((a, s) => a + (hiddenSet.has(s.id) ? 0 : s.value), 0);
    for (const s of valid) m.set(s.id, hiddenSet.has(s.id) || sum <= 0 ? 0 : s.value / sum);
    return m;
  }, [valid, hiddenSet]);
  const shareOf = (id: string) => shares.get(id) ?? 0;

  // Removed segments stay drawn while they close.
  const rows = useMotionList(valid, (s) => s.id, LEAVE_MS);
  const activeHl = hl && shareOf(hl) > 0 ? hl : null;

  // Static targets for the first paint (server render): the plain shares.
  const staticStarts = useMemo(() => {
    let x = 0;
    const m = new Map<string, [number, number]>();
    for (const r of rows) {
      const w = r.exiting ? 0 : (shares.get(r.key) ?? 0);
      m.set(r.key, [x, x + w]);
      x += w;
    }
    return m;
  }, [rows, shares]);

  const setHidden = (next: string[]) => {
    if (hiddenProp === undefined) setOwnHidden(next);
    onHiddenChange?.(next);
  };

  const toggle = (id: string) => {
    const seg = valid.find((s) => s.id === id);
    if (!seg) return;
    const isHidden = hiddenSet.has(id);
    if (!isHidden && visible.length <= 1) {
      // A small shake on the legend item, played on the element so it keeps its identity (and focus).
      const btn = legendRef.current?.querySelector<HTMLElement>(`[data-su-split-id="${CSS.escape(id)}"]`);
      if (btn && typeof btn.animate === "function" && !prefersReducedMotion())
        btn.animate([{ transform: "translateX(0)" }, { transform: "translateX(-3px)", offset: 0.25 }, { transform: "translateX(2.5px)", offset: 0.55 }, { transform: "translateX(-1px)", offset: 0.8 }, { transform: "translateX(0)" }], { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      setLive(`${seg.label} is the last segment shown and cannot be switched off.`);
      return;
    }
    const next = isHidden ? hidden.filter((h) => h !== id) : [...hidden, id];
    setHidden(next);
    if (!isHidden && hl === id) setHl(null);
    setLive(`${seg.label} ${isHidden ? "shown" : "hidden"}.`);
  };

  // Measure the bar's width; label fitting follows it.
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    eng.setLane(laneRef.current, svgRef.current);
    const apply = () => {
      eng.setWidth(el.clientWidth);
      setWidth(el.clientWidth);
    };
    apply();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    const offPaper = onPaper(() => flushSync(apply));
    return () => {
      ro.disconnect();
      offPaper();
    };
  }, [eng]);

  // Retarget the springs after every change of data, visibility, highlight or width. The first pass lands at once.
  const first = useRef(true);
  useLayoutEffect(() => {
    eng.setOrder(rows.map((r) => r.key));
    eng.measureText(
      valid.map((s) => ({ id: s.id, label: s.label, share: pct(shareOf(s.id)) })),
      fontRef.current,
      outFontRef.current,
    );
    const base = new Map<string, number>();
    for (const r of rows) base.set(r.key, r.exiting ? 0 : (shares.get(r.key) ?? 0));
    const targets = splitTargets(base, activeHl, activeHl ? eng.need(activeHl) : 0);
    eng.retarget(targets, first.current || prefersReducedMotion());
    first.current = false;
  }); // No deps on purpose: cheap, and it must follow every commit (new part refs, width, highlight).

  // Springs of segments that left are dropped.
  useEffect(() => {
    const keys = new Set(rows.map((r) => r.key));
    for (const id of [...eng.springs.keys()]) if (!keys.has(id)) eng.drop(id);
  }, [rows, eng]);
  useEffect(() => () => eng.stop(), [eng]);

  // A tap elsewhere clears a touch highlight.
  useEffect(() => {
    if (!hl) return;
    const onDown = (e: PointerEvent) => {
      if (barRef.current?.contains(e.target as Node)) return;
      if ((e.target as Element | null)?.closest?.(`[data-su-split-legend="${uid}"]`)) return;
      setHl(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [hl, uid]);

  const pickAt = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width <= 0) return;
    const id = eng.hit((e.clientX - r.left) / r.width);
    if (id && id !== hl) setHl(id);
  };

  const announce = (id: string) => {
    const s = valid.find((v) => v.id === id);
    if (s) setLive(`${s.label}, ${pct(shareOf(id))}, ${fmt(s.value)}${unit ? ` ${unit}` : ""}.`);
  };

  const onBarKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const ids = visible.map((s) => s.id);
    if (!ids.length) return;
    const at = activeHl ? ids.indexOf(activeHl) : -1;
    let next: string | null | undefined;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = ids[at < 0 ? 0 : Math.min(ids.length - 1, at + 1)];
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = ids[at < 0 ? ids.length - 1 : Math.max(0, at - 1)];
    else if (e.key === "Home") next = ids[0];
    else if (e.key === "End") next = ids[ids.length - 1];
    else if (e.key === "Escape") {
      if (!activeHl) return;
      e.preventDefault();
      setHl(null);
      return;
    } else if ((e.key === "Enter" || e.key === " ") && activeHl) {
      e.preventDefault();
      toggle(activeHl);
      return;
    } else return;
    e.preventDefault();
    if (next && next !== activeHl) {
      setHl(next);
      announce(next);
    }
  };

  const name = label ?? title ?? "Split bar";
  const groupName = `${name}: ${visible.map((s) => `${s.label} ${pct(shareOf(s.id))}`).join(", ") || "nothing shown"}. Use the arrow keys to read each segment, Enter to switch it off.`;
  const hlSeg = activeHl ? valid.find((s) => s.id === activeHl) : undefined;

  return (
    <div className={cn("w-full min-w-0 text-foreground", className)} style={style}>
      <MotionStyle />

      {/* Heading on the left, figures on the right; on a phone the figures drop to their own line. */}
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        {(title || description) && (
          <div className="min-w-0">
            {title && <h3 className="truncate text-[14.5px] font-semibold tracking-[-0.01em]">{title}</h3>}
            {description && <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{description}</p>}
          </div>
        )}
        <div aria-hidden="true" className="ms-auto flex h-7 min-w-0 items-baseline justify-end">
          <SwapText value={hlSeg?.id ?? "__total"} className="min-w-0">
            <span className="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap">
            {hlSeg ? (
              <>
                <span className="size-2 flex-none -translate-y-px self-center rounded-[3px]" style={{ background: hlSeg.color }} />
                <span className="truncate text-[12.5px] text-muted-foreground">{hlSeg.label}</span>
                <Odometer value={shareOf(hlSeg.id) * 100} format={(n) => `${n.toFixed(1)}%`} className="text-[18px] leading-7 font-semibold tracking-tight" />
                <span className="text-[12.5px] text-muted-foreground tabular-nums">
                  {fmt(hlSeg.value)}
                  {unit ? ` ${unit}` : ""}
                </span>
              </>
            ) : (
              <>
                <span className="text-[12.5px] text-muted-foreground">{totalLabel}</span>
                <Odometer value={total} format={fmt} className="text-[18px] leading-7 font-semibold tracking-tight" />
                {unit && <span className="text-[12.5px] text-muted-foreground">{unit}</span>}
              </>
            )}
            </span>
          </SwapText>
        </div>
      </div>

      {/* The bar. */}
      <div
        ref={barRef}
        role="group"
        aria-roledescription="split bar"
        aria-label={groupName}
        tabIndex={0}
        onKeyDown={onBarKey}
        onBlur={() => setHl(null)}
        onPointerMove={(e) => e.pointerType === "mouse" && pickAt(e)}
        onPointerDown={(e) => e.pointerType !== "mouse" && pickAt(e)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHl(null)}
        className={cn("relative mt-2.5 h-10 w-full touch-pan-y overflow-hidden rounded-[10px] bg-muted outline-none select-none", focusRing)}
      >
        {rows.map((r) => {
          const s = r.item;
          const [a, b] = staticStarts.get(r.key) ?? [0, 0];
          const set = (k: keyof Parts) => (el: HTMLElement | SVGPathElement | null) => {
            const p = eng.parts.get(r.key) ?? {};
            (p as Record<string, unknown>)[k] = el;
            eng.parts.set(r.key, p);
          };
          return (
            <div
              key={r.key}
              ref={set("layer")}
              aria-hidden="true"
              data-dim={activeHl && activeHl !== r.key ? "" : undefined}
              className="absolute inset-0 transition-opacity duration-(--su-dur) ease-(--su-ease-out) data-[dim]:opacity-45 motion-reduce:transition-none"
              style={{
                background: `color-mix(in oklab, ${s.color} 30%, var(--card))`,
                clipPath: `inset(0 ${((1 - b) * 100).toFixed(3)}% 0 ${(a * 100).toFixed(3)}% round 4px)`,
              }}
            >
              <span ref={set("cap")} className="absolute inset-0" style={{ transform: `translateX(calc(${(b * 100).toFixed(3)}% - 4px))` }}>
                <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: s.color }} />
              </span>
              <span
                ref={set("label")}
                data-mode="full"
                className="group/label absolute inset-0 flex items-center transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) data-[mode=out]:opacity-0 motion-reduce:transition-none"
                style={{ transform: `translateX(${(a * 100).toFixed(3)}%)`, paddingInlineStart: PAD }}
              >
                <span className="flex items-center text-[12.5px] font-medium whitespace-nowrap">
                  <span className="inline-grid grid-cols-[0fr] opacity-0 transition-[grid-template-columns,opacity,margin] duration-(--su-dur-glide) ease-(--su-ease-glide) group-data-[mode=full]/label:me-1.5 group-data-[mode=full]/label:grid-cols-[1fr] group-data-[mode=full]/label:opacity-100 motion-reduce:transition-none">
                    <span className="min-w-0 overflow-hidden whitespace-nowrap">{s.label}</span>
                  </span>
                  <Odometer value={r.exiting ? 0 : shareOf(r.key) * 100} format={(n) => `${n.toFixed(1)}%`} />
                </span>
              </span>
            </div>
          );
        })}
      </div>

      {/* Outside labels and their leaders. */}
      <div ref={laneRef} aria-hidden="true" data-open="false" className="group/lane grid grid-rows-[0fr] transition-[grid-template-rows] duration-(--su-dur-glide) ease-(--su-ease-glide) data-[open=true]:grid-rows-[1fr] motion-reduce:transition-none">
        <div className="min-h-0 overflow-hidden">
          <div className="relative h-[30px]">
            <svg ref={svgRef} className="absolute inset-x-0 top-0 h-2.5 w-full overflow-visible" preserveAspectRatio="none" viewBox={`0 0 ${Math.max(1, width)} 10`}>
              {rows.map((r) => (
                <path
                  key={r.key}
                  ref={(el) => {
                    const p = eng.parts.get(r.key) ?? {};
                    p.lead = el;
                    eng.parts.set(r.key, p);
                  }}
                  fill="none"
                  stroke="color-mix(in srgb, var(--foreground) 38%, transparent)"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                  className={cn("transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", (r.exiting || shareOf(r.key) === 0) && "opacity-0")}
                />
              ))}
            </svg>
            {rows.map((r) => (
              <span
                key={r.key}
                ref={(el) => {
                  const p = eng.parts.get(r.key) ?? {};
                  p.out = el;
                  eng.parts.set(r.key, p);
                }}
                data-shown="false"
                className="absolute top-[12px] left-0 flex max-w-[150px] items-baseline gap-1 text-[12px] whitespace-nowrap text-muted-foreground opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) data-[shown=true]:opacity-100 motion-reduce:transition-none"
              >
                <span className="min-w-0 truncate group-data-[compact=true]/lane:hidden">{r.item.label}</span>
                <Odometer value={r.exiting ? 0 : shareOf(r.key) * 100} format={(n) => `${n.toFixed(1)}%`} className="font-medium text-foreground" />
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Font probes for label fitting (canvas metrics need the computed font). */}
      <span ref={fontRef} aria-hidden="true" className="pointer-events-none invisible absolute text-[12.5px] font-medium" />
      <span ref={outFontRef} aria-hidden="true" className="pointer-events-none invisible absolute text-[12px] font-medium" />

      {legend && valid.length > 0 && (
        <ul ref={legendRef} data-su-split-legend={uid} className="mt-3 flex flex-wrap gap-x-1 gap-y-1">
          {valid.map((s) => {
            const off = hiddenSet.has(s.id);
            return (
              <li key={s.id} className="min-w-0">
                <button
                  type="button"
                  aria-pressed={!off}
                  aria-label={`${s.label}, ${off ? "off" : pct(shareOf(s.id))}`}
                  onClick={() => toggle(s.id)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && !off && setHl(s.id)}
                  onPointerLeave={(e) => e.pointerType === "mouse" && setHl((h) => (h === s.id ? null : h))}
                  onFocus={() => !off && setHl(s.id)}
                  onBlur={() => setHl((h) => (h === s.id ? null : h))}
                  data-su-split-id={s.id}
                  className={cn(
                    "flex h-7 max-w-full min-w-0 items-center gap-2 rounded-lg px-2 text-[12.5px] transition-colors duration-(--su-dur-fast) hover:bg-muted motion-reduce:transition-none",
                    focusRing,
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="relative size-2.5 flex-none overflow-hidden rounded-[3px]"
                    style={off ? { boxShadow: `inset 0 0 0 1.5px ${s.color}` } : { background: `color-mix(in oklab, ${s.color} 30%, var(--card))`, boxShadow: `inset -3px 0 0 ${s.color}` }}
                  />
                  <span className={cn("min-w-0 truncate", off ? "text-muted-foreground line-through" : "text-foreground")}>{s.label}</span>
                  {off ? <span className="text-[11.5px] text-muted-foreground">Off</span> : <Odometer value={shareOf(s.id) * 100} format={(n) => `${n.toFixed(1)}%`} className="font-medium" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {valid.length === 0 && <p className="mt-2 text-[12.5px] text-muted-foreground">No data to split yet.</p>}

      <div role="status" aria-live="polite" className="sr-only">
        {live}
      </div>
    </div>
  );
}

export default SplitBar;
