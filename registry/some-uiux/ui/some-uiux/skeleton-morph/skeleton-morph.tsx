"use client";
/** @registry name="skeleton-morph" type="ui" title="Skeleton Morph" description="Loading placeholders that turn into the content they stood for. Each block of the layout is a kit skeleton of its own size while loading; when the data lands, every placeholder stretches to the real block's size and fades while the content comes up under it, one block after another in reading order, and the card settles to the loaded height instead of jumping." */

/**
 * SkeletonMorph + MorphBlock.
 *
 * Wrap the loaded layout in <SkeletonMorph loading> and each visible piece in a <MorphBlock>. While loading, a block
 * shows a skeleton (the kit's Skeleton, so it shares the page's one sweep) sized by `width` / `height` or as `lines`
 * of text; its children are not rendered. When loading turns false, every block takes one measurement: a copy of its
 * placeholder is laid over the real block and grows from the placeholder's size to the block's size (clip-path on the
 * glide spring) while it fades, and the content fades up underneath. Blocks go in DOM order, `staggerMs` apart, and
 * the root eases its height (overflow clipped while it does). Turning loading back on is immediate and cancels any
 * morph in flight. Reduced motion: no stretch, no height ease, a short crossfade.
 */
import { createContext, use, useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type ElementType, type ReactNode, type RefObject } from "react";
import { cn, localRect } from "@/lib/some-uiux/utils";
import { SPRING, springEasing } from "@/lib/some-uiux/motion";
import { Skeleton } from "../skeleton";

const GLIDE = springEasing(SPRING.glide);
const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

interface MorphContext {
  loading: boolean;
  staggerMs: number;
  root: RefObject<HTMLElement | null>;
  layer: RefObject<HTMLDivElement | null>;
  /** Animations in flight, cancelled when loading turns back on. */
  running: RefObject<Set<Animation>>;
}

const Ctx = createContext<MorphContext | null>(null);

export interface SkeletonMorphProps {
  /** While true every block shows its skeleton and the region is busy. */
  loading: boolean;
  /** The loaded layout, with a MorphBlock around every piece that should morph. */
  children: ReactNode;
  /** Milliseconds between blocks as they turn, in reading order. Default 45. */
  staggerMs?: number;
  /** What a screen reader hears while it loads. Default "Loading". */
  label?: string;
  /** The root element. Put the card's border and padding on it, so the border follows the height ease. Default "div". */
  as?: "div" | "section" | "article" | "aside" | "li";
  className?: string;
  style?: CSSProperties;
}

export function SkeletonMorph({ loading, children, staggerMs = 45, label = "Loading", as = "div", className, style }: SkeletonMorphProps) {
  const root = useRef<HTMLElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const running = useRef(new Set<Animation>());
  const height = useRef(0);
  const ctx = useMemo<MorphContext>(() => ({ loading, staggerMs, root, layer, running }), [loading, staggerMs, running]);

  // Remember the loading height; when the content lands, ease from it to the new one.
  const was = useRef(loading);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const turned = was.current && !loading;
    was.current = loading;
    if (loading) {
      running.current.forEach((a) => a.cancel());
      running.current.clear();
      layer.current?.replaceChildren();
      height.current = el.offsetHeight;
      return;
    }
    if (!turned || reducedMotion() || typeof el.animate !== "function") return;
    const to = el.offsetHeight;
    const from = height.current;
    if (Math.abs(to - from) < 1) return;
    const a = el.animate({ height: [`${from}px`, `${to}px`], overflow: ["clip", "clip"] }, { duration: GLIDE.ms, easing: GLIDE.css });
    running.current.add(a);
    a.finished.then(() => running.current.delete(a)).catch(() => {});
  }, [loading]);

  useEffect(() => {
    const set = running.current;
    return () => set.forEach((a) => a.cancel());
  }, []);

  const Root = as as ElementType;
  return (
    <Ctx value={ctx}>
      <Root ref={root} aria-busy={loading || undefined} data-slot="skeleton-morph" data-loading={loading || undefined} className={cn("relative", className)} style={style}>
        {children}
        <div ref={layer} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" />
        <span role="status" className="sr-only">
          {loading ? label : ""}
        </span>
      </Root>
    </Ctx>
  );
}

export interface MorphBlockProps {
  /** The loaded content. Not rendered while loading. */
  children?: ReactNode;
  /** Placeholder width: px or any CSS length. Default "100%". */
  width?: number | string;
  /** Placeholder height. Default 14px, or lines × lineHeight. */
  height?: number | string;
  /** Corner radius of the placeholder in px, or "circle". Default 6. */
  round?: number | "circle";
  /** Draw the placeholder as this many lines of text, the last one shorter. */
  lines?: number;
  /** Line height of the text it stands for, in px, so the placeholder is as tall as the text. Default 20. */
  lineHeight?: number;
  /** The block element. Default "div". */
  as?: "div" | "li" | "header" | "footer" | "section" | "figure";
  className?: string;
  style?: CSSProperties;
}

const len = (v: number | string | undefined) => (typeof v === "number" ? `${v}px` : v);

export function MorphBlock({ children, width = "100%", height, round = 6, lines, lineHeight = 20, as = "div", className, style }: MorphBlockProps) {
  const ctx = use(Ctx);
  if (!ctx) throw new Error("MorphBlock must sit inside a SkeletonMorph");
  const { loading } = ctx;
  const block = useRef<HTMLElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const placeholder = useRef({ w: 0, h: 0 });
  const radius = round === "circle" ? 9999 : round;

  const was = useRef(loading);
  useLayoutEffect(() => {
    const el = block.current;
    if (!el) return;
    const turned = was.current && !loading;
    was.current = loading;
    if (loading) {
      const h = holder.current;
      if (h) placeholder.current = { w: h.offsetWidth, h: h.offsetHeight };
      return;
    }
    if (!turned || typeof el.animate !== "function") return;
    const reduced = reducedMotion();
    const rootEl = ctx.root.current;
    const order = rootEl ? Array.from(rootEl.querySelectorAll("[data-su-morph-block]")).indexOf(el) : 0;
    const delay = reduced ? 0 : Math.max(0, order) * ctx.staggerMs;
    const track = (a: Animation) => {
      ctx.running.current.add(a);
      a.finished.then(() => ctx.running.current.delete(a)).catch(() => {});
      return a;
    };
    const layer = ctx.layer.current;
    // Measured before anything moves: the block's box in the ghost layer's coordinates (inside the root's border).
    const at = !reduced && layer && rootEl ? localRect(el, rootEl) : null;
    // The content comes up under the placeholder.
    track(el.animate({ opacity: [0, 1], transform: reduced ? ["none", "none"] : ["scale(0.985)", "none"] }, { duration: reduced ? 140 : 300, delay: delay + (reduced ? 0 : 60), easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
    if (!at || !layer || !rootEl) return;
    // A copy of the placeholder, laid on the real block, grows to its size and fades.
    const box = { x: at.left - rootEl.clientLeft, y: at.top - rootEl.clientTop, width: at.width, height: at.height };
    const { w, h } = placeholder.current;
    const ghost = document.createElement("div");
    ghost.className = "absolute bg-muted";
    Object.assign(ghost.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
    layer.append(ghost);
    const r = Math.min(radius, box.width / 2, box.height / 2);
    const inset = (dw: number, dh: number) => `inset(0px ${Math.max(0, dw)}px ${Math.max(0, dh)}px 0px round ${Math.min(radius, (box.width - Math.max(0, dw)) / 2, (box.height - Math.max(0, dh)) / 2)}px)`;
    const grow = track(ghost.animate({ clipPath: [inset(box.width - w, box.height - h), `inset(0px 0px 0px 0px round ${r}px)`] }, { duration: GLIDE.ms, delay, easing: GLIDE.css, fill: "both" }));
    const fade = track(ghost.animate({ opacity: [1, 1, 0] }, { duration: GLIDE.ms, delay, easing: "ease-out", fill: "both" }));
    Promise.all([grow.finished, fade.finished])
      .catch(() => {})
      .finally(() => ghost.remove());
    // Measured once per turn; ctx carries refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const Tag = as as ElementType;
  const h = height ?? (lines ? lines * lineHeight : 14);
  return (
    <Tag ref={block} data-su-morph-block="" className={className} style={style}>
      {loading ? (
        <div ref={holder} aria-hidden="true" style={{ width: len(width), maxWidth: "100%" }}>
          {lines ? (
            Array.from({ length: lines }, (_, i) => (
              <div key={i} className="flex items-center" style={{ height: lineHeight }}>
                <Skeleton className="w-full" style={{ height: Math.max(6, Math.round(lineHeight * 0.55)), width: i === lines - 1 && lines > 1 ? "62%" : "100%", borderRadius: Math.min(radius, 6) }} />
              </div>
            ))
          ) : (
            <Skeleton style={{ height: len(h), width: "100%", borderRadius: radius }} />
          )}
        </div>
      ) : (
        children
      )}
    </Tag>
  );
}

export default SkeletonMorph;
