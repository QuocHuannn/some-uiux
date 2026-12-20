"use client";
/** @registry name="text-along-path" type="ui" title="Text Along Path" description="A line of type set on a curve: a wave, an arch, a ring or any SVG path of your own. It can run along the curve as an endless ribbon, move with the page scroll, or sit still. The ribbon closes seamlessly on a ring, pauses under the pointer and offscreen, and screen readers hear the words once." */
/* Adapted from danielpetho/fancy (MIT, © 2024 Daniel Petho) src/fancy/components/text/text-along-path.tsx @adde0de. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export type PathShape = "wave" | "arch" | "ring";

/** Ready-made curves, each with the viewBox it was drawn in. A ring is closed, so its ribbon has no seam. */
export const PATH_SHAPES: Record<PathShape, { d: string; viewBox: string }> = {
  wave: { d: "M 10 92 C 90 20, 170 20, 250 76 S 410 140, 490 64 S 570 34, 590 60", viewBox: "0 0 600 150" },
  arch: { d: "M 40 214 A 300 300 0 0 1 560 214", viewBox: "0 0 600 236" },
  ring: { d: "M 150 30 A 120 120 0 1 1 149.99 30 Z", viewBox: "0 0 300 300" },
};

export interface TextAlongPathProps {
  text: string;
  /** A ready-made curve. Default "wave". Ignored when `path` is set. */
  shape?: PathShape;
  /** Your own SVG path data, drawn in `viewBox` units. A path that ends with Z is treated as closed: draw closed paths as circles, because a closed ribbon turns around the centre of the path's box. */
  path?: string;
  /** The coordinate box of `path`. Default "0 0 600 150". */
  viewBox?: string;
  /** "loop" runs the words along the curve as an endless ribbon (default); "scroll" moves them with the page scroll; "none" sets them still. */
  motion?: "loop" | "scroll" | "none";
  /** Ribbon speed in viewBox units per second. Default 40. */
  speed?: number;
  /** Which way the words travel: "forward" follows the path from its start (default), "backward" the other way. */
  direction?: "forward" | "backward";
  /** Placed between repeats of the ribbon. Default " · ". */
  separator?: string;
  /** Where still text sits on the curve. Default "middle". */
  align?: "start" | "middle" | "end";
  /** Font size in viewBox units. Default 28 (wave), 34 (arch), 26 (ring) or 28 (a path of your own). */
  fontSize?: number;
  /** Draw the curve under the words. Default false. */
  showPath?: boolean;
  /** Hold the ribbon while the pointer is over it. Default true. */
  pauseOnHover?: boolean;
  /** Holds the ribbon (and the scroll link). Offscreen, hidden tabs and reduced motion do the same. */
  paused?: boolean;
  /** What screen readers hear. Default the text, once, however many times the ribbon repeats it. */
  label?: string;
  /** On the SVG: size it with a width; the height follows the viewBox. */
  className?: string;
  /** On the words, e.g. a weight, tracking or a fill colour (`fill-primary`). */
  textClassName?: string;
  /** On the drawn curve, e.g. `stroke-border`. */
  pathClassName?: string;
  style?: CSSProperties;
}

const SIZES: Record<PathShape, number> = { wave: 28, arch: 34, ring: 26 };
/** Share of the curve that words set once may take before they shrink. */
const FIT = 0.96;

/**
 * One <textPath> on one <path>. For the ribbon, the text and separator are measured once (and again when the fonts
 * load or the size props change), repeated just enough times to cover the curve plus one more, and the start offset
 * slides by one repeat in a frame loop, so the ribbon never ends. On a closed path the letter spacing is nudged so a
 * whole number of repeats fits exactly, which makes the seam where the path starts invisible. "scroll" maps the root's
 * passage through the viewport onto the curve. Frames run only while live and moving. The SVG is role="img" with the
 * words as its name, so screen readers hear them once; the drawn words stay selectable. Reduced motion sets the words
 * still at `align`.
 */
export function TextAlongPath({
  text,
  shape = "wave",
  path,
  viewBox,
  motion = "loop",
  speed = 40,
  direction = "forward",
  separator = " · ",
  align = "middle",
  fontSize,
  showPath = false,
  pauseOnHover = true,
  paused,
  label,
  className,
  textClassName,
  pathClassName,
  style,
}: TextAlongPathProps) {
  const id = `su-tap-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const svg = useRef<SVGSVGElement>(null);
  const curve = useRef<SVGPathElement>(null);
  const probe = useRef<SVGTextElement>(null);
  const tp = useRef<SVGTextPathElement>(null);
  const words = useRef<SVGTextElement>(null);
  const [hover, setHover] = useState(false);
  const { live, reduced } = useLive(svg, paused || (pauseOnHover && hover && motion === "loop"));
  const d = path ?? PATH_SHAPES[shape].d;
  const box = viewBox ?? (path ? "0 0 600 150" : PATH_SHAPES[shape].viewBox);
  const size = fontSize ?? (path ? 28 : SIZES[shape]);
  const closed = /z\s*$/i.test(d.trim());
  const still = motion === "none" || reduced;
  const unitText = text + separator;
  // How many repeats the ribbon needs, the extra spacing that makes a closed ribbon fit, and the unit length.
  const [fit, setFit] = useState({ copies: 1, spacing: 0, unit: 0, length: 0, textLength: 0, cx: 0, cy: 0 });
  const offset = useRef(0);

  useLayoutEffect(() => {
    const measure = () => {
      const p = curve.current;
      const t = probe.current;
      if (!p || !t) return;
      const length = p.getTotalLength();
      t.textContent = unitText;
      const unit = t.getComputedTextLength();
      t.textContent = text;
      const textLength = t.getComputedTextLength();
      if (!length || !unit) return;
      if (!closed) {
        setFit({ copies: Math.ceil(length / unit) + 1, spacing: 0, unit, length, textLength, cx: 0, cy: 0 });
        return;
      }
      // A whole number of repeats around the ring, exactly: spread the difference over every character of one repeat,
      // on top of any tracking the text already has (the measurement includes it). The last separator then ends where
      // the first word starts, so no glyph straddles the start of the path (a unit short in all, for rounding).
      const n = Math.max(1, Math.round(length / unit));
      const tracking = parseFloat(getComputedStyle(t).letterSpacing) || 0;
      const b = p.getBBox();
      setFit({ copies: n, spacing: tracking + (length / n - unit - 1 / n) / Math.max(1, Array.from(unitText).length), unit: length / n, length, textLength, cx: b.x + b.width / 2, cy: b.y + b.height / 2 });
    };
    measure();
    let gone = false;
    document.fonts?.ready.then(() => !gone && measure()).catch(() => {});
    return () => {
      gone = true;
    };
  }, [d, unitText, text, size, closed, textClassName]);

  // The ribbon, forever, while live. Open path: slide the start offset by one repeat. Closed path: turn the words around
  // the centre (a transform), so the seam where the path starts never drops a glyph.
  useEffect(() => {
    const t = tp.current;
    const group = words.current;
    if (group && (!closed || motion !== "loop")) {
      group.removeAttribute("transform");
      offset.current = 0;
    }
    if (!t || !group || motion !== "loop" || still || !fit.unit) return;
    const sign = direction === "forward" ? 1 : -1;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, now - (last || now));
      last = now;
      if (closed) {
        offset.current = (offset.current + (sign * speed * dt) / 1000) % fit.length;
        group.setAttribute("transform", `rotate(${((offset.current / fit.length) * 360).toFixed(3)} ${fit.cx.toFixed(2)} ${fit.cy.toFixed(2)})`);
      } else {
        offset.current = (offset.current + (sign * speed * dt) / 1000) % fit.unit;
        // Forward runs from -unit up to 0, backward from 0 down to -unit: the text always covers the start of the path.
        const at = sign > 0 ? offset.current - fit.unit : offset.current;
        t.setAttribute("startOffset", (at > 0 ? at - fit.unit : at).toFixed(2));
      }
      if (live) raf = requestAnimationFrame(tick);
    };
    if (live) raf = requestAnimationFrame(tick);
    else tick(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [live, motion, still, fit, speed, direction, closed]);

  // Scroll: the root's way through the viewport, from entering at the bottom to leaving at the top, moves the words
  // from the start of the curve to its end.
  useEffect(() => {
    const t = tp.current;
    const el = svg.current;
    if (!t || !el || motion !== "scroll" || still || !live) return;
    let raf = 0;
    const place = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const u = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      const room = Math.max(0, fit.length - Math.min(fit.textLength, fit.length * FIT));
      const at = (direction === "forward" ? u : 1 - u) * room;
      t.setAttribute("startOffset", at.toFixed(2));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(place);
    };
    place();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [live, motion, still, fit.length, fit.textLength, direction]);

  // A closed path always wears the whole ribbon (still too, as a badge); an open one only while it loops.
  const ribbon = closed ? motion !== "scroll" : motion === "loop" && !still;
  const anchor = still && !ribbon ? (align === "start" ? "start" : align === "end" ? "end" : "middle") : "start";
  // Words set once (still, scroll, reduced motion) that are longer than the curve shrink to fit it rather than lose their ends.
  const shrink = !ribbon && fit.length && fit.textLength > fit.length * FIT ? (fit.length * FIT) / fit.textLength : 1;
  const stillOffset = align === "start" ? "0%" : align === "end" ? "100%" : "50%";
  // The words on the curve. A ribbon repeats the text and separator; anything else is the text once.
  const body = ribbon ? Array.from({ length: fit.copies }, () => unitText).join("") : text;

  return (
    <svg
      ref={svg}
      role="img"
      aria-label={label ?? text}
      data-su-text-path=""
      data-live={live}
      viewBox={box}
      className={cn("block h-auto w-full overflow-visible", className)}
      style={style}
      onPointerEnter={(e) => e.pointerType !== "touch" && setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <path ref={curve} id={id} d={d} fill="none" stroke={showPath ? "currentColor" : "none"} className={cn(showPath && "opacity-30", pathClassName)} vectorEffect="non-scaling-stroke" />
      {/* A hidden twin of the words in the same font, only for measuring. Both keep every space (xml:space): SVG
          would otherwise collapse runs of spaces and drop trailing ones, and the ribbon would measure short. Both
          lay out left to right whatever the page direction: in a right-to-left page the anchor would flip and the
          words would hang off the start of the path. Right-to-left words keep their own order through bidi. */}
      <text ref={probe} xmlSpace="preserve" aria-hidden="true" className={cn("invisible", textClassName)} style={{ fontSize: size, direction: "ltr" }} x={0} y={0}>
        {text}
      </text>
      <text ref={words} xmlSpace="preserve" aria-hidden="true" className={cn("fill-current", textClassName)} style={{ fontSize: size * shrink, letterSpacing: ribbon && fit.spacing ? fit.spacing : undefined, direction: "ltr" }} textAnchor={anchor} dominantBaseline="middle">
        <textPath ref={tp} href={`#${id}`} startOffset={ribbon ? (closed ? 0 : -fit.unit) : motion === "scroll" && !still ? 0 : stillOffset}>
          {body}
        </textPath>
      </text>
    </svg>
  );
}

export default TextAlongPath;
