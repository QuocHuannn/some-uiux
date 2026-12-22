"use client";
/** @registry part-of="template-property-listings" */

/**
 * RegionMap: the region drawn from paths in the agency's data, with no tiles and no keys. It zooms and pans; the page
 * reads the same view to decide which homes the list shows. The homes are one tab stop, and the arrow keys walk to the
 * nearest one in that direction.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ShutterMark } from "./facade";
import type { Agency, Home, Region } from "./property-listings-data";
import { headline, shortMoney } from "./property-listings-utils";

/** What the map shows: a zoom, and the point of the drawing in the middle. */
export interface MapView {
  k: number;
  x: number;
  y: number;
}
const MOST = 4;
/** Roofs around a home, so a village reads as one when you come close: left, top, width, depth. */
const ROOFS = [[-30, -20, 14, 9], [-10, -30, 11, 12], [12, -26, 16, 9], [28, -6, 9, 15], [22, 16, 15, 10], [-4, 24, 12, 9], [-28, 12, 10, 13], [42, 8, 11, 8], [-46, -4, 12, 9]] as const;

export const wholeMap = (r: Region): MapView => ({ k: 1, x: r.viewBox[0] / 2, y: r.viewBox[1] / 2 });
function hold(v: MapView, [w, h]: Region["viewBox"]): MapView {
  const k = Math.min(MOST, Math.max(1, v.k));
  const mx = w / (2 * k);
  const my = h / (2 * k);
  return { k, x: Math.min(w - mx, Math.max(mx, v.x)), y: Math.min(h - my, Math.max(my, v.y)) };
}
export function inView(v: MapView, r: Region, [x, y]: [number, number]): boolean {
  return Math.abs(x - v.x) <= r.viewBox[0] / (2 * v.k) && Math.abs(y - v.y) <= r.viewBox[1] / (2 * v.k);
}

export interface RegionMapProps {
  agency: Agency;
  /** Homes with their shutters open: the ones that fit. */
  open: Home[];
  /** The rest of the same deal, drawn shut. */
  shut: Home[];
  saved: string[];
  active: string | null;
  onActive: (id: string | null) => void;
  /** A home is about to be opened from the map. */
  onLeave: () => void;
  hrefOf: (h: Home) => string;
  view: MapView;
  onViewChange: (v: MapView) => void;
  className?: string;
}

const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

interface Tag {
  x: number;
  y: number;
  w: number;
}
const TALL = 30;
/**
 * Homes next door to each other would cover one another, so their signs step aside, each pair along the shorter way.
 * Village names stay where they are. All in pixels on the screen; returns how far each sign has moved.
 */
function spread(signs: Tag[], names: Tag[], width: number, height: number): [number, number][] {
  const now = signs.map((s) => ({ ...s }));
  const part = (a: Tag, b: Tag, share: number) => {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const ox = (a.w + b.w) / 2 - Math.abs(dx);
    const oy = TALL - Math.abs(dy);
    if (ox <= 0 || oy <= 0) return false;
    if (ox < oy) a.x += (dx < 0 ? -1 : 1) * ox * share;
    else a.y += (dy < 0 ? -1 : 1) * oy * share;
    return true;
  };
  for (let round = 0, moved = true; moved && round < 80; round++) {
    moved = false;
    now.forEach((a, i) => {
      for (const b of now.slice(i + 1)) {
        const was = { ...a };
        if (part(a, b, 0.5)) {
          part(b, was, 0.5);
          moved = true;
        }
      }
      for (const n of names) moved = part(a, n, 1) || moved;
      // A sign whose home is in the drawing stays in it whole.
      if (signs[i]!.x > 0 && signs[i]!.x < width) a.x = Math.min(width - a.w / 2, Math.max(a.w / 2, a.x));
      if (signs[i]!.y > 0 && signs[i]!.y < height) a.y = Math.min(height - TALL / 2, Math.max(TALL / 2, a.y));
    });
  }
  return now.map((a, i) => [a.x - signs[i]!.x, a.y - signs[i]!.y]);
}

export function RegionMap({ agency: a, open, shut, saved, active, onActive, onLeave, hrefOf, view, onViewChange, className }: RegionMapProps) {
  const r = a.region;
  const [W, H] = r.viewBox;
  const frame = useRef<HTMLDivElement>(null);
  const grab = useRef<{ px: number; py: number; from: MapView; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [stop, setStop] = useState<string | null>(null);
  const near = view.k >= 1.8;
  const tab = open.some((h) => h.id === stop) ? stop : (open[0]?.id ?? null);

  const [wide, setWide] = useState(0);
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWide(Math.round(e!.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const aside = useMemo(() => {
    if (!wide) return null;
    const unit = (wide / W) * view.k;
    const on = ([x, y]: [number, number], w: number): Tag => ({ x: (x - view.x) * unit + wide / 2, y: (y - view.y) * unit + (wide * H) / W / 2, w });
    const signs = open.map((h) => on(h.map, near ? 38 + shortMoney(headline(h, a.loan), a).length * 8 : 30));
    return spread(signs, a.places.map((p) => on(p.at, p.name.length * 8 + 12)), wide, (wide * H) / W);
  }, [a, open, near, wide, W, H, view]);

  const go = (next: MapView) => onViewChange(hold(next, r.viewBox));

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || view.k === 1 || (e.target as HTMLElement).closest("a,button")) return;
    grab.current = { px: e.clientX, py: e.clientY, from: view, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (!g || !frame.current) return;
    const unit = W / (frame.current.getBoundingClientRect().width * g.from.k);
    go({ k: g.from.k, x: g.from.x - (e.clientX - g.px) * unit, y: g.from.y - (e.clientY - g.py) * unit });
  };
  const up = () => {
    grab.current = null;
    setDragging(false);
  };

  const buttons = useRef<HTMLDivElement>(null);
  const zoom = (k: number) => {
    go(k === 1 ? wholeMap(r) : { ...view, k });
    // The button that was pressed may have just gone, or have nothing left to do: the other one takes the focus.
    if (k === 1 || k >= MOST) requestAnimationFrame(() => buttons.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus());
  };

  const walk = (e: KeyboardEvent<HTMLUListElement>) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const from = open.find((h) => h.id === (e.target as HTMLElement).dataset.home);
    if (!way || !from) return;
    e.preventDefault();
    let best: Home | null = null;
    let least = Infinity;
    for (const h of open) {
      const dx = h.map[0] - from.map[0];
      const dy = h.map[1] - from.map[1];
      const along = dx * way[0]! + dy * way[1]!;
      if (h === from || along <= 0) continue;
      const cost = along + 2.2 * Math.abs(dx * way[1]! + dy * way[0]!);
      if (cost < least) [best, least] = [h, cost];
    }
    if (!best) return;
    setStop(best.id);
    frame.current?.querySelector<HTMLElement>(`[data-home="${best.id}"]`)?.focus({ preventScroll: true });
    if (!inView(view, r, best.map)) go({ ...view, x: best.map[0], y: best.map[1] });
  };

  const at = ([x, y]: [number, number]): CSSProperties => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });
  const upright = "scale-[calc(1/var(--k))] transition-transform duration-300 motion-reduce:transition-none";

  return (
    <div className={cn("relative isolate overflow-hidden rounded-[6px] bg-(--land)", className)}>
      <div
        ref={frame}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className={cn("relative overflow-hidden", view.k > 1 ? (dragging ? "cursor-grabbing touch-none select-none" : "cursor-grab touch-none") : "touch-pan-y")}
        style={{ aspectRatio: `${W} / ${H}` }}
      >
        <div
          className={cn("absolute inset-0 origin-top-left", !dragging && "transition-transform duration-300 ease-out motion-reduce:transition-none")}
          style={{ "--k": view.k, transform: `translate(${(0.5 - (view.x / W) * view.k) * 100}%, ${(0.5 - (view.y / H) * view.k) * 100}%) scale(${view.k})` } as CSSProperties}
        >
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={r.alt} className="absolute inset-0 size-full">
            {r.hills.map((d, i) => (
              <path key={d} d={d} fill={i % 2 ? "var(--land-3)" : "var(--land-2)"} />
            ))}
            {a.homes.map((h, i) => (
              <g key={h.id} fill="var(--roofs)" transform={`translate(${h.map.join(" ")}) rotate(${((i * 37) % 50) - 25})`}>
                {ROOFS.map(([x, y, w, d]) => (
                  <rect key={`${x}${y}`} x={x} y={y} width={w} height={d} rx="1" />
                ))}
              </g>
            ))}
            {r.water.map((d) => (
              <g key={d}>
                <path d={d} fill="none" stroke="var(--shore)" strokeWidth="22" strokeLinejoin="round" />
                <path d={d} fill="var(--lake)" />
                <path d={d} fill="none" stroke="var(--lake-line)" strokeWidth="2" transform={`translate(${W * 0.514} ${H * 0.5}) scale(.88 .97) translate(${-W * 0.514} ${-H * 0.5})`} opacity=".7" />
              </g>
            ))}
            {r.roads.map((d) => (
              <path key={d} d={d} fill="none" stroke="var(--road)" strokeWidth={7 / Math.sqrt(view.k)} strokeLinecap="round" />
            ))}
            {r.rail && (
              <>
                <path d={r.rail} fill="none" stroke="var(--rail)" strokeWidth="2.5" />
                <path d={r.rail} fill="none" stroke="var(--rail)" strokeWidth="9" strokeDasharray="2 12" />
              </>
            )}
            {r.ferry && <path d={r.ferry.d} fill="none" stroke="var(--lake-line)" strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />}
          </svg>

          <span aria-hidden="true" className={cn("pointer-events-none absolute -translate-1/2", near && "opacity-60")} style={at(r.waterLabel.at)}>
            <span className={cn("block text-[17px] tracking-[0.12em] whitespace-nowrap text-(--lake-ink) italic", upright)} style={{ rotate: `${r.waterLabel.turn ?? 0}deg` }}>
              {r.waterLabel.text}
            </span>
          </span>

          {/* Shut homes keep their place, so you can see what the filters took away. */}
          {shut.map((h) => (
            <span key={h.id} className="absolute -translate-1/2 text-(--shut)" style={at(h.map)}>
              <ShutterMark open={false} className={cn("size-3", upright)} />
            </span>
          ))}

          {a.places.map((p) => {
            const n = open.filter((h) => h.place === p.id).length;
            const there = a.homes.filter((h) => h.place === p.id);
            const mid = (i: 0 | 1) => (there.length ? there.reduce((s, h) => s + h.map[i], 0) / there.length : p.at[i]);
            return (
              <div key={p.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={at([p.at[0], p.at[1]])}>
                <button
                  type="button"
                  onClick={() => go({ k: 2.7, x: (mid(0) * 2 + p.at[0]) / 3, y: (mid(1) * 2 + p.at[1]) / 3 })}
                  aria-label={`Zoom in on ${p.name}, ${n} ${n === 1 ? "home fits" : "homes fit"}`}
                  className={cn("rounded-[4px] px-1.5 py-1 text-[15px] leading-5 font-semibold whitespace-nowrap text-(--map-ink) underline-offset-4 [text-shadow:0_0_3px_var(--land),0_0_3px_var(--land),0_0_6px_var(--land)] hover:underline", near ? "opacity-70" : "", upright, focusRing)}
                >
                  {p.name}
                </button>
              </div>
            );
          })}

          <ul aria-label="Homes on the map. Arrow keys move between them." onKeyDown={walk}>
            {open.map((h, i) => {
              const [dx, dy] = aside?.[i] ?? [0, 0];
              const on = active === h.id;
              const price = shortMoney(headline(h, a.loan), a);
              return (
                <li key={h.id} className={cn("absolute", on && "z-10")} style={{ ...at(h.map), translate: `calc(-50% + ${dx / view.k}px) calc(-50% + ${dy / view.k}px)` }}>
                  <a
                    href={hrefOf(h)}
                    data-home={h.id}
                    tabIndex={h.id === tab ? 0 : -1}
                    aria-label={`${h.title}, ${price}${h.reserved ? ", under offer" : ""}${saved.includes(h.id) ? ", saved" : ""}`}
                    onClick={onLeave}
                    onPointerEnter={() => onActive(h.id)}
                    onPointerLeave={() => onActive(null)}
                    onFocus={() => {
                      setStop(h.id);
                      onActive(h.id);
                    }}
                    onBlur={() => onActive(null)}
                    className={cn(
                      "flex h-7 items-center gap-1 rounded-[5px] px-[5px] text-[14px] font-semibold whitespace-nowrap tabular-nums shadow-[0_1px_2px_rgb(0_0_0/.3)] outline-2 outline-offset-2 outline-transparent focus-visible:outline-solid focus-visible:outline-ring",
                      on ? "bg-(--marker-on) text-(--marker-on-ink)" : saved.includes(h.id) ? "bg-(--sun) text-[#2a1e00]" : "bg-(--marker) text-(--marker-ink)",
                      upright,
                    )}
                  >
                    <ShutterMark open className="size-[18px]" />
                    {(near || on) && <span className="pr-0.5">{price}</span>}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div ref={buttons} className="absolute right-3 bottom-3 grid gap-1.5">
        <Button variant="secondary" icon={<Glyph d="M8 3.5v9M3.5 8h9" />} aria-label="Zoom in" disabled={view.k >= MOST} onClick={() => zoom(view.k * 1.6)} />
        <Button variant="secondary" icon={<Glyph d="M3.5 8h9" />} aria-label="Zoom out" disabled={view.k <= 1} onClick={() => zoom(view.k / 1.6 < 1.1 ? 1 : view.k / 1.6)} />
      </div>
      {view.k > 1 && (
        <Button variant="secondary" size="sm" className="absolute top-3 left-3" onClick={() => zoom(1)}>
          Whole map
        </Button>
      )}
      {r.ferry && !near && (
        <span className="pointer-events-none absolute text-[13px] text-(--lake-ink) -translate-x-1/2" style={at(r.ferry.at)}>
          {r.ferry.label}
        </span>
      )}
    </div>
  );
}
