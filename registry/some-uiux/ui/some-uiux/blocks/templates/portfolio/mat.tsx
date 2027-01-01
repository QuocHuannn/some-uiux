"use client";
/** @registry part-of="template-portfolio" */

/**
 * Mat: every piece on one cutting mat, at its true size against the others. One number runs it, the position along the
 * pieces from smallest to largest; between two pieces the camera zooms about a fixed point, so the stamp shrinks to a
 * speck while the poster walks in. The mat's grid is real: its lines are millimetres, centimetres, decimetres or metres,
 * whichever the zoom has room for, and the heights down the side measure the piece in front.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { cn, onPaper } from "@/lib/some-uiux/utils";
import { createSpring, type SpringHandle } from "@/lib/some-uiux/motion";
import type { Work } from "./portfolio-data";

/** "3.5 cm", "84 cm", "2.1 m". */
export function sizeLabel(cm: number): string {
  if (cm >= 100) return `${Number((cm / 100).toFixed(1))} m`;
  return `${cm < 10 ? Number(cm.toFixed(1)) : Math.round(cm)} cm`;
}

/** Everyday things of a known size, printed on the mat in line beside the piece they help to read. */
const COIN = { w: 2.3, h: 2.3, d: "M50 2a48 48 0 1 0 0 96a48 48 0 1 0 0-96ZM50 12a38 38 0 1 0 0 76a38 38 0 1 0 0-76ZM42 34l12-8v48", box: "0 0 100 100" };
const PENCIL = { w: 1.2, h: 17.5, d: "M3 30 10 4 17 30V146H3ZM3 30c5-5 9-5 14 0M10 34V146M3 132h14M8 11h4", box: "0 0 20 148" };
const CHAIR = { w: 42, h: 82, d: "M8 4h28M8 4v154M36 4v74M8 28h28M8 78h66M74 78v80M36 78v80M8 118h28", box: "0 0 82 162" };
const PERSON = {
  w: 48,
  h: 168,
  d: "M48 4a13 13 0 1 0 0 26a13 13 0 1 0 0-26ZM30 40c8-6 28-6 36 0c8 8 12 34 14 62c1 8-9 9-11 1L63 66l2 58l3 96c0 8-14 8-15 0l-5-84l-5 84c-1 8-15 8-15 0l3-96l2-58l-6 37c-2 8-12 7-11-1c2-28 6-54 14-62Z",
  box: "0 0 96 228",
};

/** The reference that reads best next to a piece: the one closest to it in height, up to a bit taller. */
const referenceFor = (cm: number) => (cm < 5 ? COIN : cm < 40 ? PENCIL : cm < 150 ? CHAIR : PERSON);

export interface MatProps {
  works: readonly Work[];
  index: number;
  onIndexChange: (index: number) => void;
  /** A press on the piece in front. */
  onOpen: (work: Work) => void;
  className?: string;
}

export function Mat({ works, index, onIndexChange, onOpen, className }: MatProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pieces = useRef<(HTMLDivElement | null)[]>([]);
  const refs = useRef<(SVGSVGElement | null)[]>([]);
  const heights = useRef<(HTMLSpanElement | null)[]>([]);
  const [size, setSize] = useState({ w: 1200, h: 560 });
  const spring = useRef<SpringHandle | null>(null);
  const at = useRef(index);

  const narrow = size.w < 700;
  const floor = size.h - (narrow ? 34 : 44);

  /* Where everything stands, in centimetres along one floor line; and the zoom that shows each piece whole. */
  const world = useMemo(() => {
    const room = narrow ? { w: 0.66, h: 0.56 } : { w: 0.46, h: 0.8 };
    const places: { x: number; ref: ReturnType<typeof referenceFor>; zoom: number; centre: number }[] = [];
    for (const [i, w] of works.entries()) {
      const before = works[i - 1];
      const ref = referenceFor(w.height);
      const x = before ? places[i - 1]!.x + before.width * 1.3 + w.width * 0.12 + ref.w * 1.25 : 0;
      places.push({ x, ref, zoom: Math.min((size.h * room.h) / w.height, (size.w * room.w) / w.width), centre: x + w.width / 2 });
    }
    return places;
  }, [works, size, narrow]);

  const paint = useCallback(
    (p: number) => {
      at.current = p;
      const i = Math.min(works.length - 1, Math.max(0, Math.floor(p)));
      const j = Math.min(works.length - 1, i + 1);
      const a = world[i]!;
      const b = world[j]!;
      const t = Math.min(1, Math.max(0, p - i));
      const zoom = Math.exp(Math.log(a.zoom) * (1 - t) + Math.log(b.zoom) * t);
      // The centre moves with the width in view, not with time: that is what makes it a zoom about one point.
      const share = a.zoom === b.zoom ? t : (1 / zoom - 1 / a.zoom) / (1 / b.zoom - 1 / a.zoom);
      const centre = a.centre + (b.centre - a.centre) * share;
      const middle = size.w * (narrow ? 0.5 : 0.6);
      const screen = (cm: number) => middle + (cm - centre) * zoom;

      works.forEach((w, n) => {
        const el = pieces.current[n];
        const ref = refs.current[n];
        const place = world[n]!;
        const left = screen(place.x);
        const width = w.width * zoom;
        const seen = left < size.w + 4 && left + width > -4 && width > 1.5;
        if (el) {
          el.style.visibility = seen ? "visible" : "hidden";
          if (seen) el.style.transform = `translate(${left.toFixed(2)}px, ${floor}px) scale(${(zoom / place.zoom).toFixed(5)})`;
        }
        if (ref) {
          const rw = place.ref.w * zoom;
          const rx = left - w.width * 0.06 * zoom - rw * 1.1;
          const rh = place.ref.h * zoom;
          // Only while it is close to its own size on screen: a coin is no help beside a wall.
          const show = rx < size.w && rx + rw > 0 && rh > 14 && rh < size.h * 1.2 && Math.abs(p - n) < 0.98;
          ref.style.visibility = show ? "visible" : "hidden";
          if (show) {
            ref.style.width = `${rw}px`;
            ref.style.height = `${rh}px`;
            ref.style.transform = `translate(${rx.toFixed(2)}px, ${(floor - rh).toFixed(2)}px)`;
            ref.style.opacity = String(Math.max(0, 1 - Math.abs(p - n) * 1.3) * 0.75);
          }
        }
      });

      /* The grid. */
      const c = canvas.current;
      const ctx = c?.getContext("2d");
      if (!c || !ctx) return;
      const dpr = c.width / size.w;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      const ink = getComputedStyle(c).color;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1;
      const first = Math.ceil(Math.log10(9 / zoom));
      for (let level = first; level < first + 3; level++) {
        const step = 10 ** level;
        const px = step * zoom;
        const alpha = Math.min(1, (px - 9) / 60) * 0.34;
        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        const from = Math.floor((centre - middle / zoom) / step);
        for (let k = from; screen(k * step) < size.w; k++) {
          const x = Math.round(screen(k * step)) + 0.5;
          ctx.moveTo(x, 0);
          ctx.lineTo(x, floor);
        }
        for (let y = floor; y > 0; y -= px) {
          ctx.moveTo(0, Math.round(y) + 0.5);
          ctx.lineTo(size.w, Math.round(y) + 0.5);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, Math.round(floor) + 0.5);
      ctx.lineTo(size.w, Math.round(floor) + 0.5);
      ctx.stroke();
      ctx.globalAlpha = 1;

      /* Heights down the right edge, at the finest round step that leaves room to read them. */
      const fine = [0.5, 1, 2, 5].map((m) => m * 10 ** Math.ceil(Math.log10(20 / zoom))).find((s) => s * zoom >= 52) ?? 10 ** (Math.ceil(Math.log10(20 / zoom)) + 1);
      heights.current.forEach((el, n) => {
        if (!el) return;
        const cm = fine * (n + 1);
        const y = floor - cm * zoom;
        const show = y > 24;
        el.style.visibility = show ? "visible" : "hidden";
        if (show) {
          el.textContent = sizeLabel(cm);
          el.style.transform = `translateY(${(y - 9).toFixed(1)}px)`;
        }
      });
    },
    [works, world, size, floor, narrow],
  );

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const offPaper = onPaper(
      () => flushSync(read),
      () => el.querySelectorAll("canvas"),
    );
    return () => {
      ro.disconnect();
      offPaper();
    };
  }, []);

  useLayoutEffect(() => {
    const c = canvas.current;
    if (c) {
      const dpr = Math.min(2, devicePixelRatio || 1);
      c.width = Math.round(size.w * dpr);
      c.height = Math.round(size.h * dpr);
    }
    paint(at.current);
  }, [size, paint]);

  // The grid takes its colour from the theme, and a canvas does not repaint itself.
  useEffect(() => {
    const mo = new MutationObserver(() => paint(at.current));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    // The page can also keep a theme of its own.
    const page = root.current?.closest("[data-palette]");
    if (page) mo.observe(page, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return () => mo.disconnect();
  }, [paint]);

  // The spring outlives a resize: it always paints through the newest layout.
  const latest = useRef(paint);
  useLayoutEffect(() => {
    latest.current = paint;
  });
  useEffect(() => {
    const layers = (on: boolean) => {
      for (const el of pieces.current) if (el) el.style.willChange = on ? "transform" : "";
    };
    const s = createSpring(at.current, {
      // Critically damped, and at rest within a two-thousandth of a step: a zoom that wobbles reads as a mistake.
      config: { stiffness: 70, damping: 17, rest: 0.0005 },
      onUpdate: (v) => {
        layers(true);
        latest.current(v);
      },
      // At rest the layers are dropped, so the vectors are drawn again at full sharpness.
      onRest: () => layers(false),
    });
    spring.current = s;
    return () => s.stop();
  }, []);
  useEffect(() => {
    if (Math.abs(at.current - index) > 0.0005) spring.current?.set(index);
  }, [index]);

  const swipe = useRef<{ x: number; y: number; done: boolean } | null>(null);
  const onPointerMove = (e: PointerEvent) => {
    const s = swipe.current;
    if (!s || s.done) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(e.clientY - s.y)) return;
    s.done = true;
    onIndexChange(Math.min(works.length - 1, Math.max(0, index + (dx < 0 ? 1 : -1))));
  };

  return (
    <div
      ref={root}
      dir="ltr"
      aria-hidden="true"
      className={cn("relative touch-pan-y overflow-hidden bg-(--mat) text-(--mat-line) select-none", className)}
      onPointerDown={(e) => {
        swipe.current = { x: e.clientX, y: e.clientY, done: false };
      }}
      onPointerMove={onPointerMove}
      onPointerUp={() => requestAnimationFrame(() => (swipe.current = null))}
      onPointerCancel={() => (swipe.current = null)}
      onPointerLeave={() => (swipe.current = null)}
    >
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      {works.map((w, n) => (
        <svg
          key={w.id}
          ref={(el) => {
            refs.current[n] = el;
          }}
          viewBox={world[n]!.ref.box}
          preserveAspectRatio="none"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          className="invisible absolute top-0 left-0 overflow-visible [&_path]:[vector-effect:non-scaling-stroke]"
        >
          <path d={world[n]!.ref.d} />
        </svg>
      ))}
      {works.map((w, n) => {
        const Art = w.art;
        const zoom = world[n]!.zoom;
        return (
          <div
            key={w.id}
            ref={(el) => {
              pieces.current[n] = el;
            }}
            onClick={() => {
              if (swipe.current?.done) return;
              if (n === index) onOpen(w);
              else onIndexChange(n);
            }}
            className={cn("absolute top-0 left-0 origin-top-left cursor-pointer", n === index && "cursor-zoom-in")}
            style={{ width: w.width * zoom, height: 0 }}
          >
            <Art className="absolute bottom-0 left-0 block h-auto w-full" />
          </div>
        );
      })}
      {/* Last, so a large neighbour passes under the figures. */}
      {Array.from({ length: 12 }, (_, n) => (
        <span
          key={n}
          ref={(el) => {
            heights.current[n] = el;
          }}
          className="pointer-events-none invisible absolute top-0 right-3 bg-(--mat) px-1 text-[12px] leading-[18px] tabular-nums"
        />
      ))}
    </div>
  );
}

