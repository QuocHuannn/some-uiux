"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */

/**
 * InfiniteMoodboard: a board of photos with no edges. Drag it (it keeps gliding after you let go and slows like a
 * scrolled page), scroll it with two fingers or a mouse wheel, or step it a cell at a time with the arrow keys. Photos lag the camera
 * by their own small depth, so the board loosens while it moves and settles at rest. Press a photo and it grows out of
 * its place to fill the frame while the board blurs behind it; press again or Escape and it flies back.
 * Only the cells around the frame exist in the DOM; each animation frame sets their transforms itself, and React
 * re-renders just when the set of cells in range changes. The loop sleeps whenever the board is at rest.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION } from "@/lib/some-uiux/motion-utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface MoodboardPhoto {
  src: string;
  alt: string;
  /** Intrinsic size: the tile keeps this ratio. */
  width: number;
  height: number;
}

export interface InfiniteMoodboardProps {
  photos: readonly MoodboardPhoto[];
  /** Px per cell, one photo each. Default: frame width / 4, kept between 130 and 240. */
  cellSize?: number;
  /** The photo that opened, or null when it closes. */
  onOpenChange?: (photo: MoodboardPhoto | null) => void;
  /** Names the board. Default "Moodboard". */
  label?: string;
  /** Frame proportions as a CSS aspect-ratio value. Default "16 / 11". */
  aspectRatio?: string;
  className?: string;
}

/** A small integer hash of a cell, as a number in [0, 1). Same on every machine. */
function cellHash(i: number, j: number, salt: number) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(salt, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;
/** Step between rows in the photo pattern: neighbours (across, down and diagonal) differ by 1, 5, 4 or 6 places. */
const ROW_STEP = 5;
/** How far the deepest photo trails the camera while it moves (share of the camera's lead). */
const TRAIL = 0.32;

type Range = { i0: number; i1: number; j0: number; j1: number };
type Open = { i: number; j: number; photo: MoodboardPhoto };

export function InfiniteMoodboard({ photos, cellSize, onOpenChange, label = "Moodboard", aspectRatio = "16 / 11", className }: InfiniteMoodboardProps) {
  const n = photos.length;
  const frameRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const tiles = useRef(new Map<string, HTMLButtonElement>());
  const openRef = useRef<HTMLButtonElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [range, setRange] = useState<Range | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [closing, setClosing] = useState(false);
  const cell = size ? (cellSize ?? Math.round(Math.min(240, Math.max(130, size.w / 4)))) : 0;

  // Camera (top-left of the frame in board px), the trailing camera, velocity in px/ms, and an optional glide target.
  const cam = useRef({ x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, gx: null as number | null, gy: null as number | null, raf: 0, last: 0 });
  const dragRef = useRef<{ id: number; x: number; y: number; moved: boolean; samples: { x: number; y: number; t: number }[] } | null>(null);
  const suppress = useRef(false);
  const onOpenRef = useRef(onOpenChange);
  useLayoutEffect(() => {
    onOpenRef.current = onOpenChange;
  });

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (e) setSize({ w: e.contentRect.width, h: e.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** Where a cell's photo sits on the board and its depth. */
  const place = useCallback(
    (i: number, j: number) => {
      const p = photos[mod(i + j * ROW_STEP, n)];
      const pad = cell * 0.12;
      const box = cell - pad * 2;
      const ratio = p ? p.width / p.height : 1;
      const w = ratio >= 1 ? box : box * Math.max(0.62, ratio);
      const h = ratio >= 1 ? box / Math.min(1.6, ratio) : box;
      const jx = (cellHash(i, j, 1) - 0.5) * (box - w + pad);
      const jy = (cellHash(i, j, 2) - 0.5) * (box - h + pad);
      return { p, x: i * cell + (cell - w) / 2 + jx, y: j * cell + (cell - h) / 2 + jy, w, h, depth: cellHash(i, j, 3) };
    },
    [photos, n, cell],
  );

  const write = useCallback(() => {
    const c = cam.current;
    tiles.current.forEach((el) => {
      const x = Number(el.dataset.x);
      const y = Number(el.dataset.y);
      const d = Number(el.dataset.depth) * TRAIL;
      const ox = c.x + (c.tx - c.x) * d;
      const oy = c.y + (c.ty - c.y) * d;
      el.style.transform = `translate3d(${(x - ox).toFixed(2)}px, ${(y - oy).toFixed(2)}px, 0)`;
    });
    if (!size || !cell) return;
    const r = { i0: Math.floor(c.x / cell) - 1, i1: Math.floor((c.x + size.w) / cell) + 1, j0: Math.floor(c.y / cell) - 1, j1: Math.floor((c.y + size.h) / cell) + 1 };
    setRange((old) => (old && old.i0 === r.i0 && old.i1 === r.i1 && old.j0 === r.j0 && old.j1 === r.j1 ? old : r));
  }, [size, cell]);

  // One animation frame of the camera; kept in a ref so the loop always runs the current version.
  const frame = useRef<(now: number) => void>(() => {});
  const loop = useCallback((now: number) => frame.current(now), []);
  useLayoutEffect(() => {
    frame.current = (now: number) => {
      const c = cam.current;
      const dt = Math.min(64, now - c.last);
      c.last = now;
      const reduced = prefersReducedMotion();
      if (c.gx !== null && c.gy !== null) {
        // Glide (keys, focus): ease toward the target.
        const k = reduced ? 1 : 1 - Math.exp(-dt / 90);
        c.x += (c.gx - c.x) * k;
        c.y += (c.gy - c.y) * k;
        if (Math.abs(c.gx - c.x) < 0.3 && Math.abs(c.gy - c.y) < 0.3) {
          c.x = c.gx;
          c.y = c.gy;
          c.gx = c.gy = null;
        }
      } else if (!dragRef.current) {
        // Momentum after a throw: decays like a scrolled page.
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        const decay = Math.exp(-dt / 325);
        c.vx *= decay;
        c.vy *= decay;
        if (Math.hypot(c.vx, c.vy) < 0.01) c.vx = c.vy = 0;
      }
      // The trailing camera follows the real one.
      const kt = reduced ? 1 : 1 - Math.exp(-dt / 110);
      c.tx += (c.x - c.tx) * kt;
      c.ty += (c.y - c.ty) * kt;
      write();
      const moving = c.gx !== null || c.vx !== 0 || c.vy !== 0 || Math.abs(c.x - c.tx) > 0.2 || Math.abs(c.y - c.ty) > 0.2 || !!dragRef.current;
      if (moving) c.raf = requestAnimationFrame(loop);
      else {
        c.tx = c.x;
        c.ty = c.y;
        write();
        c.raf = 0;
      }
    };
  });

  const wake = useCallback(() => {
    const c = cam.current;
    if (c.raf) return;
    c.last = performance.now();
    c.raf = requestAnimationFrame(loop);
  }, [loop]);

  useEffect(() => {
    const c = cam.current;
    return () => cancelAnimationFrame(c.raf);
  }, []);

  // Place freshly mounted tiles (new range, new size) before they paint. A focused tile that left the range has just
  // unmounted: the board itself takes focus, so the arrow keys keep working.
  const [stop, setStop] = useState<{ i: number; j: number } | null>(null);
  const lostFocus = useRef(false);
  useLayoutEffect(() => {
    if (lostFocus.current) {
      lostFocus.current = false;
      // Refs also detach and re-attach on plain re-renders: act only when focus really fell to the page.
      if (!document.activeElement || document.activeElement === document.body) frameRef.current?.focus({ preventScroll: true });
    }
    if (!size || !cell) return;
    write();
    // The photos can come after mount or change, and other photos are other tiles.
  }, [size, cell, range, write, photos]);
  // Runs after the one above on every commit, so a flag a plain re-render raised never outlives its commit.
  useLayoutEffect(() => {
    lostFocus.current = false;
  });

  /* ── Drag, throw, wheel ── */

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.pointerType === "mouse" && e.button !== 0) || open) return;
    const c = cam.current;
    c.vx = c.vy = 0;
    c.gx = c.gy = null;
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, samples: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved) {
      const s0 = d.samples[0];
      if (s0 && Math.hypot(e.clientX - s0.x, e.clientY - s0.y) < 5) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    d.x = e.clientX;
    d.y = e.clientY;
    d.samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    while (d.samples.length > 2 && e.timeStamp - (d.samples[0]?.t ?? 0) > 90) d.samples.shift();
    const c = cam.current;
    c.x -= dx;
    c.y -= dy;
    if (prefersReducedMotion()) {
      c.tx = c.x;
      c.ty = c.y;
    }
    wake();
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    if (!d.moved) return;
    suppress.current = true;
    window.setTimeout(() => (suppress.current = false), 0);
    const a = d.samples[0];
    const b = d.samples.at(-1);
    const c = cam.current;
    if (a && b && b.t - a.t > 0 && e.timeStamp - b.t < 90 && !prefersReducedMotion()) {
      c.vx = -(b.x - a.x) / (b.t - a.t);
      c.vy = -(b.y - a.y) / (b.t - a.t);
    }
    wake();
  };

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const c = cam.current;
      c.gx = c.gy = null;
      c.vx = c.vy = 0;
      c.x += e.deltaX;
      c.y += e.deltaY;
      wake();
    };
    // Focus inside an overflow-hidden frame can scroll it; the camera does the moving, so undo that.
    const onScroll = () => {
      el.scrollLeft = 0;
      el.scrollTop = 0;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("scroll", onScroll);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("scroll", onScroll);
    };
  }, [wake]);

  const glideBy = (dx: number, dy: number) => {
    const c = cam.current;
    c.vx = c.vy = 0;
    c.gx = (c.gx ?? c.x) + dx;
    c.gy = (c.gy ?? c.y) + dy;
    wake();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (open) {
      if (e.key === "Escape") {
        e.preventDefault();
        closePhoto();
      }
      return;
    }
    const step: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const s = step[e.key];
    if (!s || !cell) return;
    e.preventDefault();
    // On a photo, the arrows go to the one beside it, which glides into view as it takes focus. On the board itself they pan.
    const on = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.cell?.split(":").map(Number) : undefined;
    const next = on && tiles.current.get(`${on[0]! + s[0]}:${on[1]! + s[1]}`);
    if (next) next.focus({ preventScroll: true });
    else glideBy(s[0] * cell, s[1] * cell);
  };

  // A tile that takes focus partly outside the frame glides into view.
  const onTileFocus = (x: number, y: number, w: number, h: number) => {
    if (!size || dragRef.current) return;
    const c = cam.current;
    const m = 12;
    const sx = x - (c.gx ?? c.x);
    const sy = y - (c.gy ?? c.y);
    let dx = 0;
    let dy = 0;
    if (sx < m) dx = sx - m;
    else if (sx + w > size.w - m) dx = sx + w - (size.w - m);
    if (sy < m) dy = sy - m;
    else if (sy + h > size.h - m) dy = sy + h - (size.h - m);
    if (dx || dy) glideBy(dx, dy);
  };

  /* ── Open a photo ── */

  const returnTo = useRef<string | null>(null);
  const openPhoto = (i: number, j: number, photo: MoodboardPhoto | undefined) => {
    if (suppress.current || !photo) return;
    const c = cam.current;
    c.vx = c.vy = 0;
    c.gx = c.gy = null;
    setClosing(false);
    setOpen({ i, j, photo });
    onOpenRef.current?.(photo);
  };

  const fromTile = (o: Open) => {
    const tile = tiles.current.get(`${o.i}:${o.j}`);
    const big = openRef.current;
    if (!tile || !big) return null;
    const a = tile.getBoundingClientRect();
    const b = big.getBoundingClientRect();
    if (!b.width) return null;
    return `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width})`;
  };

  useLayoutEffect(() => {
    if (!open || closing) return;
    const big = openRef.current;
    big?.focus({ preventScroll: true });
    if (!big) return;
    if (prefersReducedMotion()) {
      big.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base });
      return;
    }
    const from = fromTile(open);
    if (from) big.animate([{ transform: from }, { transform: "none" }], { duration: MOTION.travel, easing: EASE.glide });
    // Only when a photo opens; fromTile reads the layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.i, open?.j, closing]);

  const closePhoto = () => {
    if (!open || closing) return;
    onOpenRef.current?.(null);
    const key = `${open.i}:${open.j}`;
    const done = () => {
      returnTo.current = key;
      setOpen(null);
      setClosing(false);
    };
    const big = openRef.current;
    if (!big) return done();
    setClosing(true);
    const to = prefersReducedMotion() ? null : fromTile(open);
    const run = to ? big.animate([{ transform: "none" }, { transform: to }], { duration: MOTION.slow, easing: EASE.glide, fill: "forwards" }) : big.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.base, fill: "forwards" });
    run.onfinish = done;
  };

  useEffect(() => {
    if (open || !returnTo.current) return;
    tiles.current.get(returnTo.current)?.focus({ preventScroll: true });
    returnTo.current = null;
  }, [open]);

  /* ── Render ── */

  const cells: { i: number; j: number }[] = [];
  if (range && n)
    for (let j = range.j0; j <= range.j1; j++)
      for (let i = range.i0; i <= range.i1; i++) cells.push({ i, j });

  // The board has no end, so Tab stops on one photo only and then leaves: the last one focused, or the one in the middle.
  const inRange = range && stop && stop.i >= range.i0 && stop.i <= range.i1 && stop.j >= range.j0 && stop.j <= range.j1;
  const tabStop = inRange ? stop : range ? { i: Math.round((range.i0 + range.i1) / 2), j: Math.round((range.j0 + range.j1) / 2) } : null;

  const big = open ? (() => {
    if (!size) return null;
    const pad = 24;
    const r = open.photo.width / open.photo.height;
    const w = Math.min(size.w - pad * 2, (size.h - pad * 2) * r);
    return { w, h: w / r };
  })() : null;

  return (
    <div
      ref={frameRef}
      data-slot="infinite-moodboard"
      role="region"
      aria-roledescription="pannable board"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      style={{ aspectRatio } as CSSProperties}
      className={cn("relative isolate w-full touch-none overflow-hidden rounded-2xl border border-border bg-muted/40 select-none", open ? "cursor-default" : "cursor-grab active:cursor-grabbing", focusRing, className)}
    >
      <div
        ref={boardRef}
        inert={open ? true : undefined}
        className={cn("absolute inset-0 transition-[filter,transform,opacity] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", open && !closing && "scale-[0.97] opacity-60 blur-[6px]")}
      >
        {cells.map(({ i, j }) => {
          const t = place(i, j);
          if (!t.p) return null;
          const key = `${i}:${j}`;
          const hidden = open && open.i === i && open.j === j;
          return (
            <button
              key={key}
              ref={(el) => {
                if (el) tiles.current.set(key, el);
                else {
                  // Refs detach before the node leaves the DOM, so focus can still be read here.
                  if (tiles.current.get(key) === document.activeElement) lostFocus.current = true;
                  tiles.current.delete(key);
                }
              }}
              type="button"
              data-x={t.x}
              data-y={t.y}
              data-depth={t.depth}
              data-cell={key}
              tabIndex={tabStop?.i === i && tabStop.j === j ? 0 : -1}
              aria-label={t.p.alt}
              onClick={() => openPhoto(i, j, t.p)}
              onFocus={() => {
                setStop({ i, j });
                onTileFocus(t.x, t.y, t.w, t.h);
              }}
              style={{ width: t.w, height: t.h }}
              className={cn("absolute top-0 left-0 overflow-hidden rounded-xl bg-muted shadow-[0_8px_24px_-14px_rgb(0_0_0/0.45)] will-change-transform", hidden && "opacity-0", focusRing)}
            >
              <img src={t.p.src} alt="" draggable={false} decoding="async" className="size-full object-cover" />
            </button>
          );
        })}
      </div>
      {open && big && (
        <div
          className="absolute inset-0 z-10 flex items-center justify-center"
          onClick={(e) => {
            // A press beside the photo flies it back too.
            if (e.target === e.currentTarget) closePhoto();
          }}
        >
          <button
            ref={openRef}
            type="button"
            aria-label={`${open.photo.alt}. Close`}
            onClick={closePhoto}
            style={{ width: big.w, height: big.h }}
            className={cn("overflow-hidden rounded-2xl bg-muted shadow-2xl will-change-transform cursor-zoom-out", focusRing)}
          >
            <img src={open.photo.src} alt="" draggable={false} decoding="async" className="size-full object-cover" />
          </button>
        </div>
      )}
    </div>
  );
}
