"use client";
/** @registry part-of="inspect" */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";
import {
  BODY_CLASS,
  FIGURE_CLASS,
  FIGURE_STYLE,
  Neighbour,
  STAGE_CSS,
  StageBackdrop,
  StageFooter,
  glideMs,
  layoutRect,
  overlaps,
  resolveTarget,
  tiltTransform,
  useAfterFirst,
  useFirstView,
  useFitScale,
  useStageWidth,
  type Rect,
  type StageTarget,
} from "./stage";

/* ── Types ── */

export interface MeasurePart {
  /** A selector, a ref or `(root) => Element`. */
  target: StageTarget;
  /** The layer tag. */
  name: string;
}

export interface InspectMeasureProps {
  /** What to measure, in the order the cursor visits. Elements inside marked data-inspect="Name" are added after them. */
  parts?: MeasurePart[];
  /** The real component. */
  children: ReactNode;
  /** The neighbouring items, shown faded around it (inert, hidden from screen readers). */
  before?: ReactNode;
  after?: ReactNode;
  /** The part measured at rest, in a still frame and under reduced motion. Default 0. */
  hold?: number;
  /** The cursor tours the parts while on screen, until the visitor points, taps or uses the keys. Default true. */
  autoplay?: boolean;
  /** The 3D tilt. Always off under `narrowBelow`. Default true. */
  tilt?: boolean;
  /** Show `before` and `after`. Default true. */
  stack?: boolean;
  /** Tilt the other way, for the left one of a pair. */
  mirror?: boolean;
  /** Wait this long (ms) after first view before the cursor moves, so a pair takes turns. */
  delay?: number;
  /** A still frame for posts and social images: the held part measured, no tour. */
  still?: boolean;
  /** Under this container width: no tilt, no neighbours, a tap measures. Default 640. */
  narrowBelow?: number;
  /** Names the figure; the measured part is read out as text too. */
  label?: string;
  /** Under the stage, on the left. */
  controls?: ReactNode;
  /** Under the stage, on the right. */
  link?: { href: string; label: string };
  className?: string;
}

interface Pad {
  t: number;
  r: number;
  b: number;
  l: number;
}

interface Measure {
  name: string;
  rect: Rect;
  body: Rect;
  pad: Pad;
  fill: boolean;
  /** The label: the parent's gap, or the distance to the neighbour when the parent sets none. Null with no neighbour. */
  gap: number | null;
  gapRect: Rect | null;
  focus: { x: number; y: number };
  /** Text, icons and controls, plus the part's neighbours. */
  obstacles: Rect[];
  /** Only the part's neighbours. */
  boxes: Rect[];
  sig: string;
}

/* ── Measuring ── */

const px = (v: string) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

function collect(body: HTMLElement, parts: MeasurePart[]) {
  const list: { el: HTMLElement; name: string }[] = [];
  for (const p of parts) {
    const el = resolveTarget(body, p.target);
    if (el) list.push({ el, name: p.name });
  }
  body.querySelectorAll<HTMLElement>("[data-inspect]").forEach((el) => {
    if (!list.some((x) => x.el === el)) list.push({ el, name: el.getAttribute("data-inspect") || "Part" });
  });
  return list;
}

function visibleSiblings(el: HTMLElement) {
  const parent = el.parentElement;
  if (!parent) return [];
  return [...parent.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c !== el && c.offsetParent !== null && getComputedStyle(c).position !== "absolute");
}

function measurePart(el: HTMLElement, name: string, plane: HTMLElement, bodyEl: HTMLElement): Measure {
  const rect = layoutRect(el, plane);
  const body = layoutRect(bodyEl, plane);
  const cs = getComputedStyle(el);
  const pad = { t: px(cs.paddingTop), r: px(cs.paddingRight), b: px(cs.paddingBottom), l: px(cs.paddingLeft) };

  const parent = el.parentElement;
  let fill = false;
  let gap: number | null = null;
  let gapRect: Rect | null = null;
  const sibs = visibleSiblings(el);
  if (parent) {
    const pcs = getComputedStyle(parent);
    fill = Math.abs(rect.w - (parent.clientWidth - px(pcs.paddingLeft) - px(pcs.paddingRight))) <= 1.5;
    const after = sibs.find((s) => el.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING);
    const before = [...sibs].reverse().find((s) => el.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_PRECEDING);
    const sib = after ?? before;
    if (sib) {
      const sr = layoutRect(sib, plane);
      const isAfter = sib === after;
      const horizontal = (isAfter ? sr.x >= rect.x + rect.w - 1 : sr.x + sr.w <= rect.x + 1) && sr.y < rect.y + rect.h && sr.y + sr.h > rect.y;
      let dist: number;
      if (horizontal) {
        dist = Math.max(0, isAfter ? sr.x - (rect.x + rect.w) : rect.x - (sr.x + sr.w));
        const y = Math.max(rect.y, sr.y);
        gapRect = { x: isAfter ? rect.x + rect.w : sr.x + sr.w, y, w: dist, h: Math.min(rect.y + rect.h, sr.y + sr.h) - y };
      } else {
        dist = Math.max(0, isAfter ? sr.y - (rect.y + rect.h) : rect.y - (sr.y + sr.h));
        const x = Math.max(rect.x, sr.x);
        gapRect = { x, y: isAfter ? rect.y + rect.h : sr.y + sr.h, w: Math.min(rect.x + rect.w, sr.x + sr.w) - x, h: dist };
      }
      const parentGap = px(horizontal ? pcs.columnGap : pcs.rowGap);
      gap = Math.round(parentGap > 0 ? parentGap : dist);
    }
  }

  // What a badge must not cover: text, icons and controls, plus the part's neighbours.
  const obstacles: Rect[] = [];
  bodyEl.querySelectorAll<HTMLElement>("*").forEach((n) => {
    if (n === bodyEl) return;
    const own = [...n.childNodes].some((c) => c.nodeType === 3 && (c.textContent ?? "").trim());
    if (own || n.matches("input,textarea,img") || n.querySelector(":scope > svg")) {
      if (n.offsetWidth > 2 && n.offsetHeight > 2) obstacles.push(layoutRect(n, plane));
    }
  });
  const boxes = sibs.map((s) => layoutRect(s, plane));
  obstacles.push(...boxes);
  if (parent) for (const s of visibleSiblings(parent)) obstacles.push(layoutRect(s, plane));

  const rounded = (r: Rect): Rect => ({ x: Math.round(r.x * 2) / 2, y: Math.round(r.y * 2) / 2, w: r.w, h: r.h });
  const m: Measure = {
    name,
    rect: rounded(rect),
    body,
    pad,
    fill,
    gap,
    gapRect: gapRect ? rounded(gapRect) : null,
    focus: { x: rect.x + rect.w * 0.62, y: rect.y + rect.h * 0.62 },
    obstacles,
    boxes,
    sig: "",
  };
  m.sig = JSON.stringify([name, m.rect, m.body, pad, fill, gap, m.gapRect]);
  return m;
}

/** The sentence a screen reader gets for a measured part. */
function readout(m: Measure) {
  const bits: string[] = [];
  const { t, b, l, r } = m.pad;
  const pads = [t && `top ${t}`, b && `bottom ${b}`, l && `left ${l}`, r && `right ${r}`].filter(Boolean);
  if (pads.length) bits.push(`padding ${pads.join(", ")}`);
  if (m.gap !== null) bits.push(`gap ${m.gap}`);
  return `${m.name}: ${m.rect.w} by ${m.rect.h} pixels, W ${m.fill ? "Fill" : "Hug"} ${m.rect.w}px${bits.length ? ", " + bits.join(", ") : ""}`;
}

/* ── Badge placement ── */

const HATCH = "bg-[repeating-linear-gradient(135deg,color-mix(in_srgb,var(--suin-m)_45%,transparent)_0_1px,transparent_1px_5px)] bg-[color-mix(in_srgb,var(--suin-m)_10%,transparent)]";
const BADGE = "absolute top-0 left-0 z-10 rounded-[4px] font-medium whitespace-nowrap tabular-nums";
/** Light: a pale accent chip with deep accent text; dark: a deep accent chip with pale text. Both clear 4.5:1. */
const BADGE_SOFT =
  "bg-[color-mix(in_srgb,var(--suin-m)_9%,white)] text-[color-mix(in_oklab,var(--suin-m)_62%,black)] shadow-[0_0_0_1px_color-mix(in_srgb,var(--suin-m)_38%,transparent)] dark:bg-[color-mix(in_srgb,var(--suin-m)_26%,#0b0b12)] dark:text-[color-mix(in_srgb,var(--suin-m)_30%,white)] dark:shadow-[0_0_0_1px_color-mix(in_srgb,var(--suin-m)_45%,transparent)]";
const BADGE_RED = "bg-[#fef2f2] text-[#b91c1c] shadow-[0_0_0_1px_rgb(248_113_113/0.6)] dark:bg-[#3b0d12] dark:text-[#fca5a5] dark:shadow-[0_0_0_1px_rgb(248_113_113/0.55)]";

interface Bounds {
  lo: number;
  hi: number;
}

function placeBadges(layer: HTMLElement, m: Measure, bounds: Bounds) {
  const P = m.rect;
  const B = m.body;
  const placed: Rect[] = [];
  const get = (key: string) => layer.querySelector<HTMLElement>(`[data-inspect-badge="${key}"]`);
  /** `text: false` candidates may cover text, but never a neighbour of the part. */
  type Cand = { x: number; y: number; text?: boolean };
  const put = (key: string, cands: (w: number, h: number) => Cand[], obstacles = true) => {
    const el = get(key);
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const rects = cands(w, h).map((c) => ({ r: { x: Math.round(c.x * 2) / 2, y: Math.round(c.y * 2) / 2, w, h }, text: c.text !== false }));
    const inside = (r: Rect) => r.x >= bounds.lo && r.x + r.w <= bounds.hi;
    const clear = (r: Rect) => !placed.some((p) => overlaps(p, r, 0.5));
    const free = (c: { r: Rect; text: boolean }) => clear(c.r) && (!obstacles || !(c.text ? m.obstacles : m.boxes).some((o) => overlaps(o, c.r, 1)));
    let pick = rects.find((c) => inside(c.r) && free(c))?.r ?? rects.find((c) => inside(c.r) && clear(c.r))?.r ?? rects.find((c) => inside(c.r))?.r;
    if (!pick) {
      const r = rects[0]!.r;
      pick = { ...r, x: Math.max(bounds.lo, Math.min(r.x, bounds.hi - r.w)) };
    }
    el.style.translate = `${pick.x}px ${pick.y}px`;
    placed.push(pick);
  };

  put("tag", (w, h) => [
    { x: P.x, y: P.y - h - 3 },
    { x: B.x + B.w + 7, y: P.y },
    { x: P.x, y: P.y + P.h + 3 },
    { x: B.x - w - 7, y: P.y },
  ]);
  put("size", (w, h) => [
    { x: P.x + P.w - w, y: P.y + P.h + 6, text: false },
    { x: P.x + P.w - w, y: P.y - h - 4 },
    { x: B.x - w - 7, y: P.y + P.h / 2 - h / 2 },
    { x: B.x + B.w + 7, y: P.y + P.h / 2 - h / 2 },
  ]);
  if (m.gapRect) {
    const G = m.gapRect;
    put("gap", (w, h) => {
      const cy = G.y + G.h / 2 - h / 2;
      const above = { x: B.x, y: B.y - h - 6 };
      const below = { x: B.x + B.w - w, y: B.y + B.h + 4 };
      const nearAbove = Math.abs(G.y - above.y) <= Math.abs(G.y - below.y);
      const aboveHigher = { x: B.x, y: B.y - 2 * h - 9 };
      const belowLower = { x: B.x + B.w - w, y: B.y + B.h + h + 7 };
      return [{ x: B.x + B.w + 7, y: cy }, { x: B.x - w - 7, y: cy }, ...(nearAbove ? [above, aboveHigher, below, belowLower] : [below, belowLower, above, aboveHigher])];
    });
  }
  put("p-top", (w, h) => [
    { x: P.x + P.w / 2 - w / 2, y: P.y - h - 3 },
    { x: P.x + P.w / 2 - w / 2, y: P.y + P.h + 3 },
  ]);
  put("p-left", (w, h) => [{ x: P.x, y: P.y + P.h / 2 - h / 2 }], false);
  put("p-right", (w, h) => {
    const band = m.pad.r;
    if (band >= 16) return [{ x: P.x + P.w - w, y: P.y + P.h / 2 - h / 2 }];
    return [
      { x: P.x + P.w - w - 1, y: P.y - h - 3 },
      { x: P.x + P.w - w - 1, y: P.y + P.h + 3 },
    ];
  });
}

function Details({ m, bounds, out }: { m: Measure; bounds: Bounds; out: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (ref.current) placeBadges(ref.current, m, bounds);
  }, [m, bounds]);
  const P = m.rect;
  const { t, r, b, l } = m.pad;
  const narrowBand = (v: number) => v > 0 && v < 16;
  const bandsEqualNarrow = narrowBand(l) && narrowBand(r) && l === r;
  const vert = t > 0 ? t : b;
  const showTop = vert > 0;
  const showLeft = l > 0 && !bandsEqualNarrow && !narrowBand(l);
  const showRight = r > 0;
  const gapZero = m.gap === 0;
  const bandW = (v: number) => (v < 16 ? Math.max(10, v) : 16);
  const area = (rc: Rect): CSSProperties => ({ left: rc.x, top: rc.y, width: rc.w, height: rc.h });
  const bodyTop = m.body.y;
  const guideTop = bodyTop - 9;
  const guideH = m.body.h + 6;
  return (
    <div
      ref={ref}
      data-su-stage-fade=""
      className="absolute inset-0"
      style={{ animation: out ? "su-suin-out 120ms forwards" : "su-suin-in 120ms both" }}
    >
      <div className="absolute inset-0">
        {t > 0 && <div className={cn("absolute", HATCH)} style={area({ x: P.x, y: P.y, w: P.w, h: t })} />}
        {b > 0 && <div className={cn("absolute", HATCH)} style={area({ x: P.x, y: P.y + P.h - b, w: P.w, h: b })} />}
        {l > 0 && <div className={cn("absolute", HATCH)} style={area({ x: P.x, y: P.y + t, w: l, h: Math.max(0, P.h - t - b) })} />}
        {r > 0 && <div className={cn("absolute", HATCH)} style={area({ x: P.x + P.w - r, y: P.y + t, w: r, h: Math.max(0, P.h - t - b) })} />}
        {m.gapRect && m.gapRect.w > 0 && m.gapRect.h > 0 && (
          <div className="absolute bg-[repeating-linear-gradient(45deg,rgb(244_114_182/0.5)_0_1px,transparent_1px_4px)]" style={area(m.gapRect)} />
        )}
        {P.w >= m.body.w * 0.6 && <div className="absolute w-0 border-l border-dashed border-[rgb(244_114_182/0.9)]" style={{ left: P.x - 0.5, top: guideTop, height: guideH }} />}
        <div className="absolute w-0 border-l border-dashed border-[rgb(244_114_182/0.9)]" style={{ left: P.x + P.w - 0.5, top: guideTop, height: guideH }} />
      </div>
      {/* The accent, deepened in oklab (hue kept) so white text clears 4.5:1 for any accent, even yellow. */}
      <span data-inspect-badge="tag" className={cn(BADGE, "bg-[color-mix(in_oklab,var(--suin-m)_65%,black)] px-1 py-px text-[11px] text-white")}>
        {m.name}
      </span>
      <span data-inspect-badge="size" className={cn(BADGE, BADGE_SOFT, "px-1 py-px text-[10.5px] leading-[14px]")}>
        W {m.fill ? "Fill" : "Hug"} {P.w}px
      </span>
      {m.gap !== null && (
        <span data-inspect-badge="gap" className={cn(BADGE, gapZero ? BADGE_RED : BADGE_SOFT, "px-1 py-px text-[10.5px] leading-[14px]")}>
          Gap {m.gap}
        </span>
      )}
      {showTop && (
        <span data-inspect-badge="p-top" className={cn(BADGE, BADGE_SOFT, "overflow-hidden px-0 py-px text-center text-[10px] leading-[13px]")} style={{ width: 16, height: 15 }}>
          {vert}
        </span>
      )}
      {showLeft && (
        <span data-inspect-badge="p-left" className={cn(BADGE, BADGE_SOFT, "overflow-hidden px-0 py-px text-center text-[10px] leading-[13px]")} style={{ width: bandW(l), height: 15 }}>
          {l}
        </span>
      )}
      {showRight && (
        <span data-inspect-badge="p-right" className={cn(BADGE, BADGE_SOFT, "overflow-hidden px-0 py-px text-center text-[10px] leading-[13px]")} style={{ width: bandW(r), height: 15 }}>
          {r}
        </span>
      )}
    </div>
  );
}

/* ── The overlay and the stage ── */

interface Layer {
  id: number;
  m: Measure;
  out: boolean;
}

/**
 * Real components seen like a selection in a design tool: tilted on a studio stage, a cursor measuring one part at a time
 * live from the DOM, padding, gap, size and a guide. Mark parts of your own UI with `data-inspect="Name"`.
 */
export function InspectMeasure({
  parts,
  children,
  before,
  after,
  hold = 0,
  autoplay = true,
  tilt = true,
  stack = true,
  mirror = false,
  delay = 0,
  still = false,
  narrowBelow = 640,
  label,
  controls,
  link,
  className,
}: InspectMeasureProps) {
  const figureRef = useRef<HTMLElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const width = useStageWidth(figureRef);
  const narrow = width === null || width < narrowBelow;
  const tilted = !narrow && tilt;
  const showStack = !narrow && stack;
  const scale = useFitScale(figureRef, planeRef, tilted, children);
  const { live, reduced } = useLive(figureRef);
  const seen = useFirstView(figureRef);

  const partsRef = useRef<MeasurePart[]>(parts ?? []);
  const partsKey = (parts ?? []).map((p) => p.name).join("|");

  const [idx, setIdx] = useState(hold);
  // Other parts or another hold: back to the held part.
  const holdKey = `${hold}:${partsKey}`;
  const [heldFor, setHeldFor] = useState(holdKey);
  if (heldFor !== holdKey) {
    setHeldFor(holdKey);
    setIdx(hold);
  }
  const idxRef = useRef(idx);
  const [stopped, setStopped] = useState(false);
  const [view, setView] = useState<{ m: Measure; glide: number } | null>(null);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [bounds, setBounds] = useState<Bounds>({ lo: -Infinity, hi: Infinity });
  const [announce, setAnnounce] = useState("");
  const narrowRef = useRef(narrow);
  const settled = useAfterFirst(view !== null);

  // Before the layout effect below, which measures with these.
  useLayoutEffect(() => {
    partsRef.current = parts ?? [];
    idxRef.current = idx;
    narrowRef.current = narrow;
  });

  const refresh = useCallback(() => {
    const plane = planeRef.current;
    const body = bodyRef.current;
    if (!plane || !body) return;
    const list = collect(body, partsRef.current);
    if (!list.length) {
      setView(null);
      return;
    }
    const i = Math.min(idxRef.current, list.length - 1);
    const next = measurePart(list[i]!.el, list[i]!.name, plane, body);
    setView((prev) => {
      if (prev && prev.m.sig === next.sig) return prev;
      const dist = prev ? Math.hypot(next.focus.x - prev.m.focus.x, next.focus.y - prev.m.focus.y) : 0;
      return { m: next, glide: prev ? glideMs(dist) : 0 };
    });
    const fig = figureRef.current;
    if (fig) {
      const fr = fig.getBoundingClientRect();
      const pr = plane.getBoundingClientRect();
      const nb: Bounds = narrowRef.current ? { lo: fr.left - pr.left + 6, hi: fr.right - pr.left - 6 } : { lo: -Infinity, hi: Infinity };
      setBounds((b) => (b.lo === nb.lo && b.hi === nb.hi ? b : nb));
    }
  }, []);
  // Re-measure when the part changes, the layout changes or the component inside changes.
  useLayoutEffect(() => {
    refresh();
  }, [refresh, idx, partsKey, narrow, children]);
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    let raf = 0;
    const later = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(refresh);
    };
    const ro = new ResizeObserver(later);
    ro.observe(body);
    ro.observe(figureRef.current!);
    const mo = new MutationObserver(later);
    mo.observe(body, { subtree: true, childList: true, characterData: true, attributes: true });
    document.fonts?.ready.then(later);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
    };
  }, [refresh]);

  // Crossfade the details (padding, gap, badges) when the measured part changes.
  const sig = view?.m.sig;
  const [drawn, setDrawn] = useState<{ sig?: string; reduced: boolean }>({ reduced });
  if (drawn.sig !== sig || drawn.reduced !== reduced) {
    setDrawn({ sig, reduced });
    if (!view) setLayers([]);
    else
      setLayers((ls) => {
        const next: Layer = { id: (ls[ls.length - 1]?.id ?? 0) + 1, m: view.m, out: false };
        return reduced ? [next] : [...ls.map((l) => ({ ...l, out: true })), next];
      });
  }
  useEffect(() => {
    if (!sig || reduced) return;
    const t = setTimeout(() => setLayers((ls) => ls.filter((l) => !l.out)), 170);
    return () => clearTimeout(t);
  }, [sig, reduced]);

  // The cursor tour.
  const tourOn = autoplay && !still && !reduced && live && seen && !stopped;
  useEffect(() => {
    if (!tourOn) return;
    let t = 0;
    const step = () => {
      const body = bodyRef.current;
      const n = body ? collect(body, partsRef.current).length : 0;
      if (n > 1) setIdx((i) => (i + 1) % n);
      t = window.setTimeout(step, 1900);
    };
    t = window.setTimeout(step, delay + 1300);
    return () => clearTimeout(t);
  }, [tourOn, delay]);

  const take = (i: number) => {
    setStopped(true);
    if (i !== idxRef.current) setIdx(i);
  };
  const partAt = (x: number, y: number) => {
    const body = bodyRef.current;
    const hit = document.elementFromPoint(x, y);
    if (!body || !hit || !body.contains(hit)) return -1;
    let best = -1;
    let area = Infinity;
    collect(body, partsRef.current).forEach((p, k) => {
      if (p.el.contains(hit)) {
        const a = p.el.offsetWidth * p.el.offsetHeight;
        if (a < area) {
          area = a;
          best = k;
        }
      }
    });
    return best;
  };
  const onPointer = (e: PointerEvent) => {
    if (e.type === "pointermove" && (e.pointerType !== "mouse" || narrow)) return;
    const k = partAt(e.clientX, e.clientY);
    if (k >= 0) {
      take(k);
      const body = bodyRef.current;
      if (body && k !== idxRef.current) setAnnounce(`${collect(body, partsRef.current)[k]!.name}`);
    }
  };
  const onKey = (e: KeyboardEvent) => {
    const body = bodyRef.current;
    if (!body) return;
    const n = collect(body, partsRef.current).length;
    if (!n) return;
    let k = idxRef.current;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") k = (k + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") k = (k - 1 + n) % n;
    else if (e.key === "Home") k = 0;
    else if (e.key === "End") k = n - 1;
    else return;
    e.preventDefault();
    take(k);
    setAnnounce(`${collect(body, partsRef.current)[k]!.name}, ${k + 1} of ${n}`);
  };

  const m = view?.m;
  const glide = !settled || reduced ? 0 : (view?.glide ?? 0);
  const planeStyle = {
    ["--suin-glide" as string]: `${glide}ms`,
    ["--suin-fx" as string]: `${m?.focus.x ?? 0}px`,
    ["--suin-fy" as string]: `${m?.focus.y ?? 0}px`,
    ...(tilted ? { transform: tiltTransform(mirror, scale), transformOrigin: "var(--suin-fx) var(--suin-fy)" } : null),
  } as CSSProperties;
  const overlayStyle = m
    ? ({
        ["--suin-x" as string]: `${m.rect.x}px`,
        ["--suin-y" as string]: `${m.rect.y}px`,
        ["--suin-w" as string]: `${m.rect.w}px`,
        ["--suin-h" as string]: `${m.rect.h}px`,
      } as CSSProperties)
    : undefined;
  const showCursor = !narrow && !still && !reduced;
  const maskIt = tilted && showStack && (before || after);

  return (
    <div className={cn("w-full", className)}>
      <style>{STAGE_CSS}</style>
      <figure
        ref={figureRef}
        aria-label={label ?? "Component, inspected"}
        data-su-ill=""
        data-live={live ? "true" : "false"}
        tabIndex={0}
        className={FIGURE_CLASS}
        style={FIGURE_STYLE}
        onPointerMove={onPointer}
        onPointerDown={onPointer}
        onKeyDown={onKey}
      >
        <StageBackdrop />
        <div className="flex w-full min-w-0 justify-center [perspective:1400px]">
          <div
            ref={planeRef}
            data-su-stage-plane=""
            data-inspect-plane=""
            className={cn(
              "relative flex min-w-0 max-w-full flex-col gap-4 transform-3d",
              !narrow && "px-24",
              maskIt && "[mask-image:linear-gradient(to_bottom,transparent_calc(var(--suin-fy)-240px),black_calc(var(--suin-fy)-80px),black_calc(var(--suin-fy)+80px),transparent_calc(var(--suin-fy)+240px))]",
            )}
            style={planeStyle}
          >
            {showStack && before && <Neighbour edge="before">{before}</Neighbour>}
            <div ref={bodyRef} data-inspect-body="" className={BODY_CLASS}>
              {children}
            </div>
            {showStack && after && <Neighbour edge="after">{after}</Neighbour>}
            <div aria-hidden="true" data-su-stage-measure="" data-inspect-overlay="" className="pointer-events-none absolute inset-0" style={overlayStyle}>
              {m && (
                <>
                  {layers.map((l) => (
                    <Details key={l.id} m={l.m} bounds={bounds} out={l.out} />
                  ))}
                  <div
                    className="absolute top-0 left-0 w-0 border-l border-dashed border-[rgb(248_113_113/0.75)]"
                    style={{ translate: "calc(var(--suin-x) - 0.5px) 0", top: m.body.y, height: m.body.h }}
                  />
                  <div className="absolute top-0 left-0 shadow-[0_0_0_1.5px_var(--suin-m)]" style={{ translate: "var(--suin-x) var(--suin-y)", width: "var(--suin-w)", height: "var(--suin-h)" }}>
                    {["-left-[3.5px] -top-[3.5px]", "-right-[3.5px] -top-[3.5px]", "-left-[3.5px] -bottom-[3.5px]", "-right-[3.5px] -bottom-[3.5px]"].map((c) => (
                      <span key={c} className={cn("absolute size-[7px] rounded-[1px] bg-white shadow-[0_0_0_1.5px_var(--suin-m)]", c)} />
                    ))}
                  </div>
                </>
              )}
              {showCursor && m && (
                <span data-inspect-cursor="" className="pointer-events-none absolute top-0 left-0 z-20" style={{ translate: "var(--suin-fx) var(--suin-fy)" }}>
                  <svg viewBox="0 0 20 20" className="size-5 drop-shadow-[0_2px_3px_rgb(0_0_0/0.5)]" aria-hidden="true">
                    <path d="M3 2.5v13.2l3.6-3.4 2.3 5.2 2.3-1-2.3-5.1 5-.3Z" fill="#0b0b12" stroke="white" strokeWidth="1.2" strokeLinejoin="round" className="dark:fill-white dark:stroke-[#0b0b12]" />
                  </svg>
                </span>
              )}
            </div>
          </div>
        </div>
        <p aria-live="polite" className="sr-only">
          {announce}
        </p>
        {m && <p className="sr-only">{readout(m)}</p>}
      </figure>
      <StageFooter controls={controls} link={link} />
    </div>
  );
}

export default InspectMeasure;

export type { StageTarget };
