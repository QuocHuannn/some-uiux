"use client";
/** @registry part-of="goo-share" */

import { useId, useImperativeHandle, useRef, type Ref } from "react";
import { MAX_BEADS, MAX_DROPS, MAX_THREADS, type GooReading } from "./goo-sim";

export interface GooFlatHandle {
  draw: (reading: GooReading, view: { w: number; h: number; scale: number }) => void;
}

const SPOTS = MAX_DROPS + MAX_BEADS;

/** The same drops without WebGL2: circles and threads in SVG, moved by hand so that React does not render per frame. */
export function GooFlat({ ref }: { ref?: Ref<GooFlatHandle> }) {
  const svg = useRef<SVGSVGElement>(null);
  const id = useId();
  useImperativeHandle(
    ref,
    () => ({
      draw({ drops, beads, threads }, { w, h, scale }) {
        const el = svg.current;
        if (!el) return;
        const px = (x: number) => (w / 2 + x * scale).toFixed(2);
        const py = (y: number) => (h / 2 - y * scale).toFixed(2);
        const spots = [...drops.map((d) => ({ ...d, mix: d.color })), ...beads.map((b) => ({ x: b.x, y: b.y, r: b.r, dim: 0, mix: b.taken > 0 ? b.to.color : b.from.color }))];
        el.querySelectorAll<SVGCircleElement>("circle").forEach((c, at) => {
          const spot = spots[at >> 1];
          c.setAttribute("r", ((spot?.r ?? 0) * scale).toFixed(2));
          if (!spot) return;
          c.setAttribute("cx", px(spot.x));
          c.setAttribute("cy", py(spot.y));
          c.style.opacity = String(1 - spot.dim * 0.6);
          if (at % 2 === 0) c.style.fill = spot.mix;
        });
        el.querySelectorAll<SVGPathElement>("path").forEach((path, at) => {
          const t = threads[at];
          if (!t || t.waist <= 0) {
            path.setAttribute("d", "");
            return;
          }
          const len = Math.hypot(t.x2 - t.x1, t.y2 - t.y1) || 1;
          const nx = (-(t.y2 - t.y1) / len) * t.width;
          const ny = ((t.x2 - t.x1) / len) * t.width;
          const mx = (t.x1 + t.x2) / 2;
          const my = (t.y1 + t.y2) / 2;
          // A quadratic curve reaches half way to its handle, so the handle goes past the waist.
          const k = t.waist * 2 - 1;
          path.setAttribute("d", `M${px(t.x1 + nx)},${py(t.y1 + ny)}Q${px(mx + nx * k)},${py(my + ny * k)},${px(t.x2 + nx)},${py(t.y2 + ny)}L${px(t.x2 - nx)},${py(t.y2 - ny)}Q${px(mx - nx * k)},${py(my - ny * k)},${px(t.x1 - nx)},${py(t.y1 - ny)}Z`);
          path.style.fill = t.a.r > t.b.r ? t.b.color : t.a.color;
        });
      },
    }),
    [],
  );
  return (
    <svg ref={svg} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible forced-color-adjust-none">
      <defs>
        <radialGradient id={`${id}l`} cx="0.36" cy="0.26" r="0.8">
          <stop offset="0" stopColor="white" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="white" stopOpacity="0.06" />
          <stop offset="0.85" stopColor="black" stopOpacity="0.05" />
          <stop offset="1" stopColor="white" stopOpacity="0.1" />
        </radialGradient>
      </defs>
      {Array.from({ length: MAX_THREADS }, (_, i) => (
        <path key={i} />
      ))}
      {Array.from({ length: SPOTS * 2 }, (_, i) => (
        <circle key={i} r="0" fill={i % 2 ? `url(#${id}l)` : undefined} />
      ))}
    </svg>
  );
}
