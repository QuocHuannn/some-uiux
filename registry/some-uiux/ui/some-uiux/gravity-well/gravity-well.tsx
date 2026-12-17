"use client";
/** @registry name="gravity-well" type="ui" title="Gravity Well" description="A grid of tiles that sags toward the pointer like a sheet with a weight on it: nearby tiles lean in, shrink, dim and slip under their neighbours, each on its own loose spring so a quick move leaves a wobble behind. A click, a tap or Space sends a shockwave rolling out through the grid." */

import { Children, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface GravityWellProps {
  /** One tile per child: avatars, photos, icons or any small square content. Each keeps its own semantics. */
  children: ReactNode;
  /** Fixed column count. Without it, as many columns fit as minTileSize allows. */
  columns?: number;
  /** Narrowest a tile may get, in px, when columns is left out. Default 64. */
  minTileSize?: number;
  /** Gap between tiles in px. Default 10. */
  gap?: number;
  /** Reach of the well in px. Default 170. */
  radius?: number;
  /** Pull strength, 0 to 1.5. Default 1. */
  strength?: number;
  /** A click, tap, Space or Enter sent a shockwave: its origin in px from the grid's top left, and the tile nearest to it. */
  onPulse?: (origin: { x: number; y: number }, index: number) => void;
  /** Accessible name of the grid. Default "Tiles". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** Tile springs: loose enough to overshoot a little, so a sweep leaves a jelly wake. */
const K = 230;
const C = 17;
/** The well itself: critically damped, so it trails the pointer without overshoot. */
const WELL = 22;
/** Shockwave: px per second and the width of its front in px. */
const WAVE_SPEED = 720;
const WAVE_BAND = 60;
const MAX_WAVES = 4;

interface TileState {
  cx: number;
  cy: number;
  x: number;
  y: number;
  s: number;
  vx: number;
  vy: number;
  vs: number;
  /** Last written values, so unchanged styles are skipped. */
  w: string;
  z: number;
}

/**
 * Each tile keeps its grid slot (reading and tab order never change) and moves only by transform, opacity and
 * z-index, written straight to the DOM by one frame loop. The loop wakes on pointer, key or pulse and sleeps when every
 * spring is at rest; it holds offscreen and in hidden tabs. Reduced motion keeps the grid still: the keyboard well
 * then only shows as a ring on the current tile and clicks send no wave.
 */
export function GravityWell({ children, columns, minTileSize = 64, gap = 10, radius = 170, strength = 1, onPulse, label = "Tiles", className, style }: GravityWellProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(root);
  const visible = usePageVisible();
  const live = inView && visible && !reduced;
  const tiles = Children.toArray(children);
  const count = tiles.length;
  const [cursor, setCursor] = useState(-1);
  const [keyed, setKeyed] = useState(false);
  const cursorAt = Math.min(cursor, count - 1);

  const cfg = useRef({ live, reduced, radius, strength, onPulse });
  useLayoutEffect(() => {
    cfg.current = { live, reduced, radius: Math.max(40, radius), strength: Math.min(1.5, Math.max(0, strength)), onPulse };
  });
  const api = useRef<{ wake: () => void; aim: (x: number, y: number, on: boolean, jump?: boolean) => void; pulse: (x: number, y: number) => void; center: (i: number) => [number, number] | null }>({
    wake: () => {},
    aim: () => {},
    pulse: () => {},
    center: () => null,
  });

  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    const cells = Array.from(el.children) as HTMLElement[];
    const st: TileState[] = cells.map(() => ({ cx: 0, cy: 0, x: 0, y: 0, s: 1, vx: 0, vy: 0, vs: 0, w: "", z: 0 }));
    const well = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, amp: 0, on: false, placed: false };
    const waves: { x: number; y: number; age: number }[] = [];
    let size = 64;
    let raf = 0;
    let last = 0;

    const measure = () => {
      cells.forEach((c, i) => {
        const t = st[i]!;
        t.cx = c.offsetLeft + c.offsetWidth / 2;
        t.cy = c.offsetTop + c.offsetHeight / 2;
        size = c.offsetWidth || size;
      });
    };

    const write = (i: number, x: number, y: number, s: number, dim: number, z: number) => {
      const t = st[i]!;
      const tr = Math.abs(x) + Math.abs(y) < 0.05 && Math.abs(s - 1) < 0.001 ? "" : `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
      const op = dim > 0.995 ? "" : dim.toFixed(3);
      const key = `${tr}|${op}`;
      if (key !== t.w) {
        const c = cells[i]!;
        c.style.transform = tr;
        c.style.opacity = op;
        t.w = key;
      }
      if (z !== t.z) {
        cells[i]!.style.zIndex = z ? String(z) : "";
        t.z = z;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(64, last ? now - last : 16) / 1000;
      last = now;
      const o = cfg.current;
      const R = o.radius;
      // Well: critically damped follow, and an amount that eases in and out with presence.
      const e = Math.exp(-WELL * dt);
      const dx0 = well.x - well.tx;
      const dy0 = well.y - well.ty;
      const bx = well.vx + WELL * dx0;
      const by = well.vy + WELL * dy0;
      well.x = well.tx + (dx0 + bx * dt) * e;
      well.y = well.ty + (dy0 + by * dt) * e;
      well.vx = (bx - WELL * (dx0 + bx * dt)) * e;
      well.vy = (by - WELL * (dy0 + by * dt)) * e;
      well.amp += ((well.on ? 1 : 0) - well.amp) * (1 - Math.exp(-dt * (well.on ? 8 : 4)));
      if (!well.on && well.amp < 0.003) well.amp = 0;
      for (const w of waves) w.age += dt;
      while (waves.length && waves[0]!.age * WAVE_SPEED > Math.hypot(el.offsetWidth, el.offsetHeight) + WAVE_BAND * 3) waves.shift();
      let moving = well.amp > 0 || waves.length > 0 || Math.hypot(well.vx, well.vy) > 1;
      const pull = o.strength * size * 0.42;
      const sub = Math.max(1, Math.ceil(dt / (1 / 120)));
      const h = dt / sub;
      for (let i = 0; i < st.length; i++) {
        const t = st[i]!;
        let tx = 0;
        let ty = 0;
        let ts = 1;
        let depth = 0;
        if (well.amp > 0) {
          const dx = well.x - t.cx;
          const dy = well.y - t.cy;
          const d = Math.hypot(dx, dy);
          if (d < R) {
            const u = 1 - d / R;
            const f = u * u * (3 - 2 * u) * well.amp;
            // Lean toward the centre, but never past it: tiles close to the well fall in only part of the way.
            const reach = Math.min(pull * f, d * 0.55);
            if (d > 0.01) {
              tx = (dx / d) * reach;
              ty = (dy / d) * reach;
            }
            ts = 1 - 0.3 * f * Math.min(1, o.strength);
            depth = f;
          }
        }
        for (const w of waves) {
          const dx = t.cx - w.x;
          const dy = t.cy - w.y;
          const d = Math.hypot(dx, dy) || 0.01;
          const q = (d - w.age * WAVE_SPEED) / WAVE_BAND;
          if (q > -2 && q < 2) {
            const k = Math.exp(-q * q) * Math.max(0, 1 - w.age / 2.2);
            tx += (dx / d) * k * size * 0.22;
            ty += (dy / d) * k * size * 0.22;
            ts += 0.1 * k;
          }
        }
        for (let n = 0; n < sub; n++) {
          t.vx += (K * (tx - t.x) - C * t.vx) * h;
          t.vy += (K * (ty - t.y) - C * t.vy) * h;
          t.vs += (K * (ts - t.s) - C * t.vs) * h;
          t.x += t.vx * h;
          t.y += t.vy * h;
          t.s += t.vs * h;
        }
        if (Math.abs(t.x - tx) + Math.abs(t.y - ty) < 0.03 && Math.abs(t.s - ts) < 0.0005 && Math.abs(t.vx) + Math.abs(t.vy) < 0.05 && Math.abs(t.vs) < 0.002) {
          t.x = tx;
          t.y = ty;
          t.s = ts;
          t.vx = t.vy = t.vs = 0;
        } else moving = true;
        // Deeper tiles slide under their neighbours.
        write(i, t.x, t.y, t.s, 1 - 0.38 * depth, depth > 0.02 ? Math.max(1, 20 - Math.round(depth * 19)) : 0);
      }
      raf = moving && cfg.current.live ? requestAnimationFrame(tick) : 0;
      if (!raf) last = 0;
    };

    const wake = () => {
      if (!cfg.current.live || raf) return;
      raf = requestAnimationFrame(tick);
    };
    const aim = (x: number, y: number, on: boolean, jump = false) => {
      well.tx = x;
      well.ty = y;
      if (on && (!well.placed || jump)) {
        well.x = x;
        well.y = y;
        well.vx = well.vy = 0;
      }
      well.placed = on;
      well.on = on;
      wake();
    };
    const pulse = (x: number, y: number) => {
      if (!cfg.current.live) return;
      if (waves.length >= MAX_WAVES) waves.shift();
      waves.push({ x, y, age: 0 });
      wake();
    };
    const center = (i: number): [number, number] | null => {
      const t = st[i];
      return t ? [t.cx, t.cy] : null;
    };
    api.current = { wake, aim, pulse, center };

    measure();
    const ro = new ResizeObserver(() => {
      measure();
      wake();
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      api.current = { wake: () => {}, aim: () => {}, pulse: () => {}, center: () => null };
      for (const c of cells) {
        c.style.transform = "";
        c.style.opacity = "";
        c.style.zIndex = "";
      }
    };
  }, [count, columns, minTileSize, gap]);

  // Back on screen or in a visible tab: let anything mid-flight settle. Reduced motion: put every tile back.
  useEffect(() => {
    api.current.wake();
  }, [live]);
  useEffect(() => {
    if (!reduced || !grid.current) return;
    for (const c of Array.from(grid.current.children) as HTMLElement[]) {
      c.style.transform = "";
      c.style.opacity = "";
      c.style.zIndex = "";
    }
  }, [reduced]);

  const local = useCallback((clientX: number, clientY: number) => {
    const el = grid.current!;
    const r = el.getBoundingClientRect();
    const z = el.offsetWidth ? r.width / el.offsetWidth : 1;
    return [(clientX - r.left) / z, (clientY - r.top) / z] as const;
  }, []);

  const nearest = (x: number, y: number) => {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < count; i++) {
      const c = api.current.center(i);
      if (!c) continue;
      const d = Math.hypot(c[0] - x, c[1] - y);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  };

  const fire = (x: number, y: number) => {
    api.current.pulse(x, y);
    cfg.current.onPulse?.({ x: Math.round(x), y: Math.round(y) }, nearest(x, y));
  };

  const moveCursor = (i: number) => {
    const n = Math.max(0, Math.min(count - 1, i));
    setCursor(n);
    const c = api.current.center(n);
    if (c) api.current.aim(c[0], c[1], true);
  };

  const cols = () => {
    const el = grid.current;
    return el ? Math.max(1, getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length) : 1;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || !count) return;
    const at = cursorAt < 0 ? 0 : cursorAt;
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols(), ArrowDown: cols() };
    if (e.key in step) {
      e.preventDefault();
      setKeyed(true);
      moveCursor(at + step[e.key]!);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setKeyed(true);
      moveCursor(e.key === "Home" ? 0 : count - 1);
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setKeyed(true);
      const c = api.current.center(at);
      if (c) fire(c[0], c[1]);
    }
  };

  const gridCols = columns ? `repeat(${Math.max(1, Math.round(columns))}, minmax(0, 1fr))` : `repeat(auto-fill, minmax(${Math.max(24, minTileSize)}px, 1fr))`;

  return (
    <div ref={root} className={cn("relative", className)} style={style}>
      <div
        role="group"
        aria-roledescription="gravity well"
        aria-label={label}
        aria-describedby={`${uid}-hint`}
        tabIndex={0}
        onFocus={(e) => {
          if (e.target !== e.currentTarget || !e.currentTarget.matches(":focus-visible")) return;
          setKeyed(true);
          moveCursor(cursorAt < 0 ? Math.floor((count - 1) / 2) : cursorAt);
        }}
        onBlur={(e) => {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
          setKeyed(false);
          api.current.aim(0, 0, false);
        }}
        onKeyDown={onKeyDown}
        onPointerMove={(e) => {
          if (e.pointerType === "touch" && e.buttons === 0) return;
          const [x, y] = local(e.clientX, e.clientY);
          if (keyed) setKeyed(false);
          api.current.aim(x, y, true);
        }}
        onPointerLeave={() => api.current.aim(0, 0, false)}
        onPointerUp={(e) => {
          if (e.pointerType === "touch") api.current.aim(0, 0, false);
        }}
        onPointerCancel={() => api.current.aim(0, 0, false)}
        onClick={(e) => {
          if (e.detail === 0) return;
          const [x, y] = local(e.clientX, e.clientY);
          fire(x, y);
        }}
        className="rounded-xl touch-pan-y outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        <p id={`${uid}-hint`} className="sr-only">
          Arrows carry the well across the tiles. Space or Enter fires a pulse from there.
        </p>
        <div ref={grid} role="list" className="relative grid select-none" style={{ gridTemplateColumns: gridCols, gap }}>
          {tiles.map((child, i) => (
            <div
              key={i}
              role="listitem"
              className={cn("relative aspect-square overflow-hidden rounded-[22%] [&>img]:size-full [&>img]:object-cover", keyed && cursorAt === i && "outline-2 outline-offset-2 outline-ring outline-solid")}
              style={{ willChange: reduced ? undefined : "transform, opacity" }}
            >
              {child}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
