"use client";
/** @registry name="squircle" type="ui" title="Squircle" description="Gives any element superellipse corners instead of circular ones: the curve eases out of the straight edge, the way app icons are drawn. A clip-path traced from the element's real size, kept in step with a ResizeObserver, with a smoothing amount from a plain radius to a full squircle and an optional hairline that follows the same curve." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/squircle/index.tsx @dae24ee. */

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface SquircleProps extends HTMLAttributes<HTMLElement> {
  /** The element to render. Default "div". */
  as?: ElementType;
  /** Corner size in px, capped at half the shorter side. Default 24. */
  radius?: number;
  /** 0 draws a plain circular corner (the same as border-radius); higher values fill out the corner while the curve leaves the straight edge without a kink. Default 0.6. */
  smoothing?: number;
  /** A hairline in the border colour that follows the curve. A CSS border would be cut off at the corners. */
  border?: boolean;
  children?: ReactNode;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** One quarter of the corner, from the top edge (t = 0) round to the side edge (t = 1), centred on the corner's origin. */
function quarter(r: number, smoothing: number): [number, number][] {
  // Superellipse |x|^n + |y|^n = r^n; n = 2 is a circle, larger n is squarer.
  const n = 2 + clamp(smoothing, 0, 1) * 4;
  // More points on bigger corners, so a 96px corner is as smooth as a 24px one.
  const count = Math.round(clamp(r * 0.5, 12, 48));
  const pts: [number, number][] = [];
  for (let i = 1; i < count; i++) {
    const t = (Math.PI / 2) * (i / count);
    pts.push([r * Math.pow(Math.sin(t), 2 / n), r * Math.pow(Math.cos(t), 2 / n)]);
  }
  return pts;
}

const f = (n: number) => (Math.round(n * 100) / 100).toString();

/**
 * An SVG path of a `width` × `height` box with superellipse corners, for `clip-path: path(…)`, an SVG `<path d>` or a
 * mask. Returns "" for an empty box.
 */
export function squirclePath(width: number, height: number, radius = 24, smoothing = 0.6): string {
  if (!(width > 0) || !(height > 0)) return "";
  const r = clamp(radius, 0, Math.min(width, height) / 2);
  if (r <= 0) return `M0,0H${f(width)}V${f(height)}H0Z`;
  const q = quarter(r, smoothing);
  const d: string[] = [`M${f(r)},0`, `H${f(width - r)}`];
  // Top right: x grows towards the side, y grows down from the top.
  for (const [a, b] of q) d.push(`L${f(width - r + a)},${f(r - b)}`);
  d.push(`L${f(width)},${f(r)}`, `V${f(height - r)}`);
  for (const [a, b] of q) d.push(`L${f(width - r + b)},${f(height - r + a)}`);
  d.push(`L${f(width - r)},${f(height)}`, `H${f(r)}`);
  for (const [a, b] of q) d.push(`L${f(r - a)},${f(height - r + b)}`);
  d.push(`L0,${f(height - r)}`, `V${f(r)}`);
  for (const [a, b] of q) d.push(`L${f(r - b)},${f(r - a)}`);
  d.push("Z");
  return d.join("");
}

// Measure before paint on the client; useEffect on the server (no warning, nothing to measure).
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Squircle({ as: Tag = "div", radius = 24, smoothing = 0.6, border = false, className, style, children, ...rest }: SquircleProps) {
  const ref = useRef<HTMLElement | null>(null);
  const line = useRef<SVGPathElement | null>(null);
  const svg = useRef<SVGSVGElement | null>(null);
  const shape = useRef({ radius, smoothing });
  const redraw = useRef<() => void>(() => {});

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let w = 0;
    let h = 0;
    // Written straight to the element: a resize never re-renders the children.
    const apply = () => {
      if (!w || !h) return;
      const { radius: r, smoothing: s } = shape.current;
      const d = squirclePath(w, h, r, s);
      el.style.clipPath = d ? `path("${d}")` : "";
      if (line.current) line.current.setAttribute("d", d);
      if (svg.current) svg.current.setAttribute("viewBox", `0 0 ${f(w)} ${f(h)}`);
    };
    const read = () => {
      // Layout size, not the on-screen box, so a scale transform or zoom on an ancestor does not skew the path.
      w = el.offsetWidth;
      h = el.offsetHeight;
      apply();
    };
    read();
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.borderBoxSize?.[0];
      if (box) {
        w = box.inlineSize;
        h = box.blockSize;
        apply();
      } else read();
    });
    ro.observe(el);
    redraw.current = apply;
    return () => {
      ro.disconnect();
      redraw.current = () => {};
    };
    // A new `as` is a new element: observe and clip that one.
  }, [Tag]);

  // A new radius or smoothing redraws with the size already known.
  useIsoLayoutEffect(() => {
    shape.current = { radius, smoothing };
    redraw.current();
  }, [radius, smoothing, border]);

  // Until the first measure (and on the server) a plain radius stands in.
  const css: CSSProperties = { borderRadius: Math.max(0, radius), ...style };

  return (
    <Tag ref={ref} data-su-squircle="" className={cn(border && "relative", className)} style={css} {...rest}>
      {children}
      {border ? (
        <svg ref={svg} aria-hidden="true" focusable="false" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible" data-su-squircle-line="">
          {/* Twice the hairline: the clip keeps the inner half, so 1px shows. */}
          <path ref={line} fill="none" vectorEffect="non-scaling-stroke" strokeWidth={2} className="stroke-border" />
        </svg>
      ) : null}
    </Tag>
  );
}

export default Squircle;
