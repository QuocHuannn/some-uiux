"use client";
/**
 * Layout Morph: one set of cards that flies between six arrangements (grid, scatter, fan, deck, carousel and a 3D
 * ring). Every card keeps one transform shape in every view (translate3d, rotateY, rotateZ, scale), so a view change is
 * a CSS transition on a spring curve, staggered outward from the card in focus. Any card opens into a dialog that grows
 * out of the card's own rectangle.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { springEasing } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { formatLength, hash, SAMPLE_ITEMS, seeded, type MorphItem } from "./layout-morph-data";

export type { MorphItem } from "./layout-morph-data";
export { SAMPLE_ITEMS, formatLength } from "./layout-morph-data";

export type MorphView = "grid" | "scatter" | "fan" | "deck" | "carousel" | "ring";

export interface LayoutMorphProps {
  title?: string;
  description?: string;
  items?: MorphItem[];
  /** View on first render. */
  defaultView?: MorphView;
  /** Views offered, in order. */
  views?: MorphView[];
  /** Draws a card's picture. Default: a tinted panel with a waveform drawn from the item id. */
  renderArt?: (item: MorphItem) => ReactNode;
  /** Ids marked as favourites on first render. */
  defaultFavourites?: string[];
  onFavouriteChange?: (id: string, favourite: boolean) => void;
  onViewChange?: (view: MorphView) => void;
  /** Names of the three facts in the open view. */
  fieldLabels?: { place: string; length: string; year: string };
  /** Figures under the stage. Default: count, countries (text after the last comma of place) and total length. */
  stats?: { label: string; value: string }[];
  className?: string;
}

const VIEW_LABEL: Record<MorphView, string> = { grid: "Grid", scatter: "Scatter", fan: "Fan", deck: "Deck", carousel: "Carousel", ring: "Ring" };
const ALL_VIEWS: MorphView[] = ["grid", "scatter", "fan", "deck", "carousel", "ring"];
/** Views where one card is in front and the arrow keys turn the set to the next one. */
const TURNING: Record<MorphView, boolean> = { grid: false, scatter: false, fan: false, deck: true, carousel: true, ring: true };
const CARD_W = 132;
const CARD_H = 168;
const TONES = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const FLIGHT = springEasing({ stiffness: 160, damping: 20 });

interface Place {
  x: number;
  y: number;
  z: number;
  ry: number;
  rz: number;
  s: number;
  o: number;
}

const ICONS: Record<MorphView, ReactNode> = {
  grid: <path d="M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z" />,
  scatter: <path d="M2.8 4.2l3.9-1 1 3.9-3.9 1zM9.2 2.6l3.6 1.4-1.4 3.6-3.6-1.4zM5 10l4-.4.4 4-4 .4z" />,
  fan: <path d="M8 14L3.4 5.6 6 3.8 8 14zM8 14V3h3v11zM8 14l4.6-8.4 2 1.6L8 14z" />,
  deck: <path d="M4 5.5h8v8H4zM5.5 3.5h5M6.5 1.8h3" />,
  carousel: <path d="M5.5 3.5h5v9h-5zM2 5v6M14 5v6" />,
  ring: <path d="M2 8c0-2 2.7-3.5 6-3.5S14 6 14 8s-2.7 3.5-6 3.5S2 10 2 8zM6.5 4.6v6.8M9.5 4.6v6.8" />,
};

/** Where every card sits for a view, around the stage centre, in px. `turn` is the front card (fractional while dragging). */
function arrange(view: MorphView, n: number, vw: number, vh: number, turn: number, scatterSeed: number): Place[] {
  const pad = vw < 480 ? 14 : 24;
  const out: Place[] = [];
  const fitH = (vh - pad * 2) / CARD_H;
  if (view === "grid") {
    let best = { s: 0, c: 1 };
    for (let c = 2; c <= 10; c++) {
      const r = Math.ceil(n / c);
      const gap = vw < 480 ? 8 : 12;
      const s = Math.min(1, (vw - pad * 2 - (c - 1) * gap) / (c * CARD_W), (vh - pad * 2 - (r - 1) * gap) / (r * CARD_H));
      if (s > best.s) best = { s, c };
    }
    const { s, c } = best;
    const r = Math.ceil(n / c);
    const gap = vw < 480 ? 8 : 12;
    const cw = CARD_W * s + gap;
    const ch = CARD_H * s + gap;
    for (let i = 0; i < n; i++) {
      const col = i % c;
      const row = Math.floor(i / c);
      const inRow = row === r - 1 ? n - row * c : c;
      out.push({ x: (col - (inRow - 1) / 2) * cw, y: (row - (r - 1) / 2) * ch, z: 0, ry: 0, rz: 0, s, o: 1 });
    }
    return out;
  }
  if (view === "scatter") {
    const rand = seeded(scatterSeed);
    const s = Math.min(0.78, fitH * 0.42, vw / (CARD_W * 4.2));
    const hw = vw / 2 - pad - (CARD_W * s) / 2;
    const hh = vh / 2 - pad - (CARD_H * s) / 2;
    for (let i = 0; i < n; i++) out.push({ x: (rand() * 2 - 1) * hw, y: (rand() * 2 - 1) * hh, z: i * 0.6, ry: 0, rz: (rand() * 2 - 1) * 16, s, o: 1 });
    return out;
  }
  if (view === "fan") {
    const s = Math.min(0.9, fitH * 0.5, vw / (CARD_W * 4));
    const spread = Math.min(120, 40 + n * 4);
    const radius = Math.min(vw * 0.9, vh * 1.25);
    for (let i = 0; i < n; i++) {
      const a = (n < 2 ? 0 : i / (n - 1) - 0.5) * spread;
      const r = a * (Math.PI / 180);
      out.push({ x: Math.sin(r) * radius * 0.5, y: radius * 0.5 * (1 - Math.cos(r)) - vh * 0.08, z: i * 0.6, ry: 0, rz: a, s, o: 1 });
    }
    return out;
  }
  if (view === "deck") {
    const s = Math.min(1.25, fitH * 0.72, (vw * 0.62) / CARD_W);
    for (let i = 0; i < n; i++) {
      const k = i - turn;
      if (k < -0.5) {
        // Cards already dealt leave to the left.
        out.push({ x: -vw * 0.5 - CARD_W * s, y: 30, z: 200, ry: 0, rz: -14, s, o: 0 });
      } else {
        const d = Math.max(0, k);
        out.push({ x: d * 6, y: -d * 10, z: -d * 30, ry: 0, rz: d * 1.6, s: s * (1 - Math.min(d, 6) * 0.035), o: d > 5 ? 0 : 1 });
      }
    }
    return out;
  }
  if (view === "carousel") {
    const s = Math.min(1.1, fitH * 0.64, (vw * 0.4) / CARD_W);
    const step = CARD_W * s * 0.62;
    for (let i = 0; i < n; i++) {
      const k = i - turn;
      const ak = Math.abs(k);
      const side = Math.sign(k);
      // The front card faces you; its neighbours turn away and close up behind it.
      const x = side * (Math.min(ak, 1) * CARD_W * s * 0.8 + Math.max(0, ak - 1) * step * 0.7);
      out.push({ x, y: 0, z: -Math.min(ak, 1) * 150 - Math.max(0, ak - 1) * 24, ry: -side * Math.min(ak, 1) * 50, rz: 0, s, o: ak > 5.5 ? 0 : 1 });
    }
    return out;
  }
  // ring
  const s = Math.min(0.95, fitH * 0.6, (vw * 0.3) / CARD_W);
  const arc = (Math.PI * 2) / n;
  const radius = Math.max((CARD_W * s + 14) / (2 * Math.sin(arc / 2)), CARD_W);
  for (let i = 0; i < n; i++) {
    const a = (i - turn) * arc;
    const z = Math.cos(a);
    out.push({ x: Math.sin(a) * radius, y: Math.sin(a * 0.5) * 0, z: (z - 1) * radius, ry: (a * 180) / Math.PI, rz: 0, s, o: z < -0.2 ? 0.25 + 0.5 * (z + 1) : 1 });
  }
  return out;
}

function DefaultArt({ item }: { item: MorphItem }) {
  const bars = useMemo(() => {
    const rand = seeded(hash(item.id));
    return Array.from({ length: 22 }, (_, i) => 0.18 + 0.82 * Math.abs(Math.sin(i * (0.5 + rand() * 0.4) + rand() * 3)) * (0.5 + rand() * 0.5));
  }, [item.id]);
  const tone = TONES[item.tone % TONES.length];
  return (
    <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, color-mix(in srgb, ${tone} 34%, var(--card)), color-mix(in srgb, ${tone} 12%, var(--card)))` }}>
      <svg viewBox="0 0 110 60" preserveAspectRatio="none" className="absolute inset-x-3 top-1/2 h-[38%] -translate-y-1/2" style={{ width: "calc(100% - 24px)" }} aria-hidden="true">
        {bars.map((b, i) => (
          <rect key={i} x={i * 5 + 0.5} y={(30 - b * 28).toFixed(2)} width="3" height={Math.max(2, b * 56).toFixed(2)} rx="1.5" fill={`color-mix(in srgb, ${tone} 78%, var(--foreground))`} />
        ))}
      </svg>
    </div>
  );
}

export function LayoutMorph(props: LayoutMorphProps) {
  // The sample recordings show when no data is given.
  const data = orSample(props, { items: SAMPLE_ITEMS, stats: undefined });
  return <LayoutMorphView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function LayoutMorphView({ data, sample }: { data: LayoutMorphProps; sample: boolean }) {
  const {
    title = sample ? "A year of field recordings" : "Collection",
    description = sample ? "Twenty sounds recorded on five continents. Pick a view to rearrange the cards, then open any card for the details." : "Pick a view to rearrange the cards, then open any card for the details.",
    items = NONE,
    defaultView = "grid",
    views = ALL_VIEWS,
    renderArt,
    defaultFavourites = [],
    onFavouriteChange,
    onViewChange,
    fieldLabels = { place: "Place", length: "Length", year: "Recorded" },
    stats,
    className,
  } = data;
  const uid = useId();
  const reduced = useReducedMotion();
  const n = items.length;
  const [view, setView] = useState<MorphView>(views.includes(defaultView) ? defaultView : (views[0] ?? "grid"));
  const [cursor, setCursor] = useState(0);
  const [turn, setTurn] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [instant, setInstant] = useState(true);
  const [origin, setOrigin] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [favourites, setFavourites] = useState<Set<string>>(() => new Set(defaultFavourites));
  const [announce, setAnnounce] = useState("");
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<number | null>(null);
  const drag = useRef<{ x: number; start: number; id: number; moved: number } | null>(null);

  // Props shrinking under the cursor: clamp.
  const safeCursor = Math.min(cursor, Math.max(0, n - 1));
  const safeTurn = Math.min(Math.max(turn, 0), Math.max(0, n - 1));

  useLayoutEffect(() => {
    const st = stageRef.current;
    if (!st) return;
    const measure = () => setSize({ w: st.clientWidth, h: st.clientHeight });
    measure();
    const ro = new ResizeObserver(() => {
      setInstant(true);
      measure();
    });
    ro.observe(st);
    return () => ro.disconnect();
  }, []);
  // After a placement without travel (first paint, a resize), later changes fly again.
  useEffect(() => {
    if (!instant || !size) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setInstant(false)));
    return () => cancelAnimationFrame(id);
  }, [instant, size]);

  const scatterSeed = useMemo(() => hash(items.map((i) => i.id).join("|")), [items]);
  const places = useMemo(() => (size ? arrange(view, n, size.w, size.h, safeTurn, scatterSeed) : null), [view, n, size, safeTurn, scatterSeed]);

  const focusCard = (i: number) => cardRefs.current[i]?.focus({ preventScroll: true });

  const pickView = (v: string) => {
    const next = v as MorphView;
    if (next === view) return;
    setOrigin(safeCursor);
    setView(next);
    if (TURNING[next]) setTurn(safeCursor);
    setAnnounce(`${VIEW_LABEL[next]} view.`);
    onViewChange?.(next);
  };

  const moveTo = (i: number, focus = true) => {
    const j = Math.max(0, Math.min(n - 1, i));
    setCursor(j);
    if (TURNING[view]) {
      setOrigin(j);
      setTurn(j);
    }
    if (focus) focusCard(j);
  };

  const onCardKey = (e: ReactKeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") moveTo(i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") moveTo(i - 1);
    else if (e.key === "Home") moveTo(0);
    else if (e.key === "End") moveTo(n - 1);
    else return;
    e.preventDefault();
  };

  const openCard = (i: number) => {
    // In a turning view a card behind the front one comes forward first; the front one opens.
    if (TURNING[view] && Math.round(safeTurn) !== i) {
      moveTo(i);
      return;
    }
    setCursor(i);
    returnTo.current = i;
    setOpen(items[i].id);
  };

  const close = useCallback(() => {
    setOpen(null);
    const i = returnTo.current;
    // Back to the card, unless the press that closed the panel already put focus on another control.
    if (i !== null)
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if (!active || active === document.body || panelRef.current?.contains(active)) cardRefs.current[i]?.focus({ preventScroll: true });
      });
  }, []);

  // The open view grows out of the card's rectangle. An id that is no longer in `items` simply shows nothing.
  const openIndex = open ? items.findIndex((x) => x.id === open) : -1;
  useLayoutEffect(() => {
    if (openIndex < 0) return;
    const panel = panelRef.current;
    const card = cardRefs.current[openIndex];
    closeRef.current?.focus({ preventScroll: true });
    if (!panel || !card || reduced) return;
    const a = card.getBoundingClientRect();
    const b = panel.getBoundingClientRect();
    if (!b.width || !b.height) return;
    panel.animate(
      [
        { transform: `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width}, ${a.height / b.height})`, opacity: 0.6 },
        { transform: "none", opacity: 1 },
      ],
      { duration: FLIGHT.ms * 0.8, easing: FLIGHT.css },
    );
  }, [openIndex, reduced]);

  // A press anywhere outside the panel closes it, on the dimmed stage or elsewhere on the page.
  useEffect(() => {
    if (openIndex < 0) return;
    const onDown = (e: PointerEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [openIndex, close]);

  const onDialogKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = [...(panelRef.current?.querySelectorAll<HTMLElement>("button") ?? [])];
    if (!nodes.length) return;
    const first = nodes[0];
    const lastNode = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      lastNode.focus();
    } else if (!e.shiftKey && document.activeElement === lastNode) {
      e.preventDefault();
      first.focus();
    }
  };

  const toggleFavourite = (id: string, name: string) => {
    const on = !favourites.has(id);
    setFavourites((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
    setAnnounce(on ? `${name} added to favourites.` : `${name} removed from favourites.`);
    onFavouriteChange?.(id, on);
  };

  // Dragging turns the set in the turning views.
  const turning = TURNING[view];
  const onStageDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!turning || e.button !== 0 || openIndex >= 0) return;
    drag.current = { x: e.clientX, start: safeTurn, id: e.pointerId, moved: 0 };
  };
  const onStageMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    d.moved = Math.max(d.moved, Math.abs(dx));
    if (d.moved < 6) return;
    if (!dragging) {
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const per = view === "ring" ? 90 : 120;
    setTurn(Math.max(0, Math.min(n - 1, d.start - dx / per)));
  };
  const onStageUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId || !dragging) return;
    setDragging(false);
    const j = Math.max(0, Math.min(n - 1, Math.round(turn)));
    setOrigin(j);
    setTurn(j);
    setCursor(j);
  };
  // A click right after a drag must not open the card under the pointer.
  const swallowClick = (e: ReactMouseEvent) => {
    if (dragging) e.preventDefault();
  };

  const totalSeconds = items.reduce((a, x) => a + x.seconds, 0);
  const countries = new Set(items.map((x) => x.place.split(",").pop()?.trim())).size;
  const openItem = openIndex >= 0 ? items[openIndex] : null;

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container w-full", className)}>
      <div className="flex flex-col gap-4">
        <div>
          <h2 id={`${uid}-title`} className="text-2xl font-semibold tracking-tight text-balance @[720px]:text-3xl">
            {title}
          </h2>
          <p className="mt-1.5 max-w-[60ch] text-sm text-pretty text-muted-foreground @[720px]:text-[15px]">{description}</p>
        </div>
        <SegmentedControl
          aria-label="View"
          value={view}
          onValueChange={pickView}
          className="w-full @[720px]:w-auto @[720px]:self-start"
          options={views.map((v) => ({
            value: v,
            icon: (
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                {ICONS[v]}
              </svg>
            ),
            label: <span className="@max-[720px]:sr-only">{VIEW_LABEL[v]}</span>,
          }))}
        />
        <div
          ref={stageRef}
          onPointerDown={onStageDown}
          onPointerMove={onStageMove}
          onPointerUp={onStageUp}
          onPointerCancel={onStageUp}
          onClickCapture={swallowClick}
          className={cn(
            "relative h-[560px] overflow-hidden rounded-2xl border bg-[color-mix(in_srgb,var(--foreground)_2.5%,var(--card))] [perspective:1400px] @max-[720px]:h-[500px] @max-[480px]:h-[460px]",
            turning ? "touch-pan-y" : "",
            dragging && "cursor-grabbing",
          )}
        >
          <div
            role="group"
            aria-roledescription="gallery"
            aria-label={`${title}, ${VIEW_LABEL[view]} view. Arrow keys move between cards, Enter opens one.`}
            inert={openIndex >= 0}
            aria-hidden={openIndex >= 0 ? true : undefined}
            className="pointer-events-none absolute inset-0 [transform-style:preserve-3d] [&>button]:pointer-events-auto"
          >
            {items.map((item, i) => {
              const p = places?.[i];
              const delay = instant || reduced || dragging ? 0 : Math.min(320, Math.abs(i - origin) * 22);
              const style: CSSProperties = p
                ? {
                    transform: `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, ${p.z.toFixed(2)}px) rotateY(${p.ry.toFixed(2)}deg) rotateZ(${p.rz.toFixed(2)}deg) scale(${p.s.toFixed(4)})`,
                    opacity: p.o,
                    transition: instant || reduced || dragging ? "none" : `transform ${FLIGHT.ms}ms ${FLIGHT.css} ${delay}ms, opacity 240ms ease-out ${delay}ms`,
                    pointerEvents: p.o < 0.05 ? "none" : undefined,
                  }
                : { opacity: 0 };
              const front = turning && Math.round(safeTurn) === i;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  type="button"
                  tabIndex={i === safeCursor ? 0 : -1}
                  aria-label={`${item.title}, ${item.place}, ${formatLength(item.seconds)}${favourites.has(item.id) ? ", favourite" : ""}`}
                  aria-haspopup="dialog"
                  onFocus={() => setCursor(i)}
                  onKeyDown={(e) => onCardKey(e, i)}
                  onClick={() => openCard(i)}
                  style={{ ...style, width: CARD_W, height: CARD_H, marginLeft: -CARD_W / 2, marginTop: -CARD_H / 2 }}
                  className={cn(
                    "absolute top-1/2 left-1/2 cursor-pointer overflow-hidden rounded-2xl border border-border bg-card text-left shadow-[0_1px_2px_color-mix(in_srgb,var(--foreground)_6%,transparent),0_8px_20px_-12px_color-mix(in_srgb,var(--foreground)_30%,transparent)] [backface-visibility:hidden] will-change-transform select-none",
                    front && "ring-2 ring-[color-mix(in_srgb,var(--foreground)_14%,transparent)]",
                    focusRing,
                  )}
                >
                  {renderArt ? renderArt(item) : <DefaultArt item={item} />}
                  <span className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 bg-[color-mix(in_srgb,var(--card)_90%,transparent)] px-2.5 pt-2 pb-2.5">
                    <span className="line-clamp-2 text-[12.5px] leading-[15px] font-semibold text-foreground">{item.title}</span>
                    <span className="flex justify-between gap-1 text-[10.5px] text-muted-foreground tabular-nums">
                      <span className="truncate">{item.place}</span>
                      <span>{formatLength(item.seconds)}</span>
                    </span>
                  </span>
                  {favourites.has(item.id) && (
                    <span aria-hidden="true" className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-card/90 text-foreground">
                      <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
                        <path d="M8 13.6 2.9 8.7a3.1 3.1 0 0 1 4.4-4.4l.7.7.7-.7a3.1 3.1 0 1 1 4.4 4.4z" />
                      </svg>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {openItem && (
            <div className="absolute inset-0 z-10 grid place-items-center p-3 @[720px]:p-8">
              <div aria-hidden="true" className="absolute inset-0 bg-[color-mix(in_srgb,var(--background)_70%,transparent)] backdrop-blur-[2px] motion-safe:animate-[su-layout-morph-fade_200ms_ease-out]" />
              <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={`${uid}-open-title`}
                onKeyDown={onDialogKey}
                className="relative grid w-full max-w-[560px] overflow-hidden rounded-2xl border bg-card shadow-[0_24px_60px_-20px_color-mix(in_srgb,var(--foreground)_40%,transparent)] @[560px]:grid-cols-[220px_minmax(0,1fr)]"
              >
                <div className="relative h-36 @[560px]:h-auto @[560px]:min-h-[260px]">{renderArt ? renderArt(openItem) : <DefaultArt item={openItem} />}</div>
                <div className="flex min-w-0 flex-col gap-3 p-5 motion-safe:animate-[su-layout-morph-in_260ms_ease-out_80ms_both]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[12px] text-muted-foreground">{openItem.kind}</p>
                      <h3 id={`${uid}-open-title`} className="mt-0.5 text-lg font-semibold tracking-tight text-balance">
                        {openItem.title}
                      </h3>
                    </div>
                    <button ref={closeRef} type="button" onClick={close} aria-label="Close" className={cn("-mt-1 -mr-1 grid size-8 flex-none place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground", focusRing)}>
                      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                        <path d="M4 4l8 8M12 4l-8 8" />
                      </svg>
                    </button>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 text-[12.5px]">
                    <div>
                      <dt className="text-muted-foreground">{fieldLabels.place}</dt>
                      <dd className="mt-0.5 font-medium">{openItem.place}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{fieldLabels.length}</dt>
                      <dd className="mt-0.5 font-medium tabular-nums">{formatLength(openItem.seconds)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{fieldLabels.year}</dt>
                      <dd className="mt-0.5 font-medium tabular-nums">{openItem.year}</dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      aria-pressed={favourites.has(openItem.id)}
                      onClick={() => toggleFavourite(openItem.id, openItem.title)}
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-[background-color,transform] duration-(--su-dur-fast) active:scale-[0.97] motion-reduce:active:scale-100",
                        favourites.has(openItem.id) ? "border-foreground bg-foreground text-background" : "hover:bg-muted",
                        focusRing,
                      )}
                    >
                      <svg viewBox="0 0 16 16" className="size-4" fill={favourites.has(openItem.id) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                        <path d="M8 13.6 2.9 8.7a3.1 3.1 0 0 1 4.4-4.4l.7.7.7-.7a3.1 3.1 0 1 1 4.4 4.4z" strokeLinejoin="round" />
                      </svg>
                      {favourites.has(openItem.id) ? "Favourite" : "Add to favourites"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>
        <dl style={{ gridTemplateColumns: `repeat(${(stats ?? [0, 0, 0]).length}, minmax(0, 1fr))` }} className="grid divide-x overflow-hidden rounded-xl border text-[12px] [&>div]:border-border">
          {(
            stats ?? [
              { label: sample ? "Recordings" : "Items", value: String(n) },
              { label: "Countries", value: String(countries) },
              { label: "Total length", value: `${Math.floor(totalSeconds / 3600) ? `${Math.floor(totalSeconds / 3600)} h ` : ""}${Math.round((totalSeconds % 3600) / 60)} min` },
            ]
          ).map((s) => (
            <div key={s.label} className="min-w-0 px-3 py-2.5 @[720px]:px-4">
              <dt className="text-muted-foreground">{s.label}</dt>
              <dd className="mt-0.5 truncate text-[17px] font-semibold tracking-tight tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export default LayoutMorph;
