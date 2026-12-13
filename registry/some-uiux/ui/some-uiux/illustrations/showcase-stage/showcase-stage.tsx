"use client";
/** @registry name="showcase-stage" type="ui" title="Showcase stage" description="Any real component on a studio stage in a gentle 3D tilt, with your own comments beside the card and a hairline leader from each to a part. The camera tours comment to comment." */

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
  resolveTarget,
  tiltTransform,
  useAfterFirst,
  useFirstView,
  useFitScale,
  useStageWidth,
  type Rect,
  type StageTarget,
} from "../inspect/stage";

/* ── Types ── */

export interface ShowcaseComment {
  /** A selector inside the component, a ref, `(root) => Element` or the name of an element marked data-inspect="Name". */
  target: StageTarget;
  text: string;
  /** Default: the side nearer the part. */
  side?: "left" | "right";
}

export interface ShowcaseStageProps {
  /** The real component. */
  children: ReactNode;
  /** In tour order. */
  comments: ShowcaseComment[];
  /** The comment in focus, controlled or not. Default 0. */
  active?: number;
  defaultActive?: number;
  /** Called when the tour or the visitor picks a comment. */
  onActiveChange?: (index: number) => void;
  /** The camera tours the comments while on screen, until the visitor points, taps or uses the keys. Default true. */
  autoplay?: boolean;
  /** A still frame for posts and video: the active comment in focus, no tour. */
  still?: boolean;
  /** The 3D tilt. Always off under `narrowBelow`. Default true. */
  tilt?: boolean;
  /** Which sides of the card hold comments. Auto keeps both while the card fits at full size and moves every comment to the side most prefer before it would shrink the card. */
  sides?: "auto" | "both" | "left" | "right";
  /** Tilt the other way. */
  mirror?: boolean;
  /** Wait this long (ms) after first view before the tour starts. */
  delay?: number;
  /** The neighbouring items, shown faded around the card (inert, hidden from screen readers). */
  before?: ReactNode;
  after?: ReactNode;
  /** Under this container width: no tilt, no neighbours, one comment at a time. Default 640. */
  narrowBelow?: number;
  /** Names the figure; the comments are read out as a list. */
  label?: string;
  /** Under the stage: a switch on the left, a link on the right. */
  controls?: ReactNode;
  link?: { href: string; label: string };
  className?: string;
}

const COL = 128;
const GAP = 24;
const TOUR_MS = 3200;

interface Geo {
  parts: (Rect | null)[];
  body: Rect;
  planeW: number;
  heights: number[];
  sig: string;
}

interface Placed {
  part: Rect | null;
  side: "left" | "right";
  x: number;
  y: number;
  h: number;
  /** Leader polyline, null in the narrow layout. */
  path: string | null;
  end: { x: number; y: number } | null;
}

/* ── Layout ── */

function place(geo: Geo, comments: ShowcaseComment[], narrow: boolean, active: number, sides: "left" | "right" | "both"): { placed: Placed[]; padTop: number } {
  const B = geo.body;
  const prefer = (i: number): "left" | "right" => {
    const c = comments[i]!;
    const P = geo.parts[i];
    const nat: "left" | "right" = P && P.x + P.w / 2 < B.x + B.w / 2 ? "left" : "right";
    if (sides === "left" || sides === "right") return sides;
    return c.side ?? nat;
  };
  if (narrow) {
    const maxH = Math.max(36, ...geo.heights);
    const placed = comments.map((_, i): Placed => {
      const P = geo.parts[i];
      const above = !P || P.y + P.h / 2 < B.y + B.h / 2;
      const h = geo.heights[i] ?? 36;
      return { part: P ?? null, side: "left", x: B.x, y: above ? B.y - 12 - h : B.y + B.h + 12, h, path: null, end: null };
    });
    void active;
    return { placed, padTop: Math.max(48, maxH + 12) };
  }
  const side = comments.map((_, i) => prefer(i));
  const placed: Placed[] = comments.map((_, i) => {
    const P = geo.parts[i];
    const h = geo.heights[i] ?? 36;
    const x = side[i] === "left" ? B.x - GAP - COL : B.x + B.w + GAP;
    const cy = P ? P.y + P.h / 2 : B.y + B.h / 2;
    return { part: P ?? null, side: side[i]!, x, y: cy - h / 2, h, path: null, end: null };
  });
  // Never over another comment: push down per side, in order of height.
  for (const s of ["left", "right"] as const) {
    const col = placed.filter((p) => p.side === s).sort((a, b) => a.y - b.y);
    for (let k = 1; k < col.length; k++) {
      const min = col[k - 1]!.y + col[k - 1]!.h + 8;
      if (col[k]!.y < min) col[k]!.y = min;
    }
  }
  for (const p of placed) {
    if (!p.part) continue;
    const cy = p.y + p.h / 2;
    const py = p.part.y + p.part.h / 2;
    const left = p.side === "left";
    const xc = left ? p.x + COL : p.x;
    const xp = left ? p.part.x : p.part.x + p.part.w;
    const xm = left ? xc + 12 : xc - 12;
    p.path = Math.abs(cy - py) < 1 ? `M${xc} ${py}H${xp}` : `M${xc} ${cy}H${xm}V${py}H${xp}`;
    p.end = { x: xp, y: py };
  }
  return { placed, padTop: 48 };
}

/**
 * Any real component on a studio stage in a gentle 3D tilt, with your own comments beside the card and a hairline
 * leader from each to a part. The camera tours comment to comment.
 */
export function ShowcaseStage({
  children,
  comments,
  active,
  defaultActive = 0,
  onActiveChange,
  autoplay = true,
  still = false,
  tilt = true,
  sides = "auto",
  mirror = false,
  delay = 0,
  before,
  after,
  narrowBelow = 640,
  label,
  controls,
  link,
  className,
}: ShowcaseStageProps) {
  const figureRef = useRef<HTMLElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const noteRefs = useRef<(HTMLDivElement | null)[]>([]);
  const width = useStageWidth(figureRef);
  const narrow = width === null || width < narrowBelow;
  const tilted = !narrow && tilt;
  const showStack = !narrow;
  const { live, reduced } = useLive(figureRef);
  const seen = useFirstView(figureRef);

  const [own, setOwn] = useState(defaultActive);
  const count = comments.length;
  const cur = Math.min(Math.max(active ?? own, 0), Math.max(0, count - 1));
  const curRef = useRef(cur);
  curRef.current = cur;
  const [stopped, setStopped] = useState(false);
  const [announce, setAnnounce] = useState("");
  const commentsRef = useRef(comments);
  commentsRef.current = comments;
  const onChangeRef = useRef(onActiveChange);
  onChangeRef.current = onActiveChange;
  const controlled = active !== undefined;

  const set = useCallback(
    (i: number) => {
      if (i === curRef.current) return;
      if (!controlled) setOwn(i);
      onChangeRef.current?.(i);
    },
    [controlled],
  );

  const [geo, setGeo] = useState<Geo | null>(null);
  const refresh = useCallback(() => {
    const plane = planeRef.current;
    const body = bodyRef.current;
    if (!plane || !body) return;
    const parts = commentsRef.current.map((c) => {
      const el = resolveTarget(body, c.target);
      return el ? layoutRect(el, plane) : null;
    });
    const heights = commentsRef.current.map((_, i) => noteRefs.current[i]?.offsetHeight ?? 36);
    const next: Geo = { parts, body: layoutRect(body, plane), planeW: plane.offsetWidth, heights, sig: "" };
    next.sig = JSON.stringify([parts, next.body, next.planeW, heights]);
    setGeo((prev) => (prev && prev.sig === next.sig ? prev : next));
  }, []);

  useLayoutEffect(() => {
    refresh();
  }, [refresh, narrow, comments, children, width]);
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

  // Which sides hold comments: both while the card fits at full size, else the side most prefer.
  let used: "left" | "right" | "both" = sides === "auto" ? "both" : sides;
  if (sides === "auto" && !narrow && geo && width !== null) {
    const need = geo.body.w + 2 * (COL + GAP);
    if (width - 32 < need) {
      const lefts = comments.filter((c, i) => {
        const P = geo.parts[i];
        return (c.side ?? (P && P.x + P.w / 2 < geo.body.x + geo.body.w / 2 ? "left" : "right")) === "left";
      }).length;
      used = lefts * 2 >= count ? "left" : "right";
    }
  }
  const layout = geo && count ? place(geo, comments, narrow, cur, used === "both" ? "both" : used) : null;
  const usesLeft = layout ? layout.placed.some((p) => p.side === "left") : true;
  const usesRight = layout ? layout.placed.some((p) => p.side === "right") : true;

  const scale = useFitScale(figureRef, planeRef, tilted, `${usesLeft}${usesRight}${geo?.sig ?? ""}`, 16);

  // The camera tour.
  const tourOn = autoplay && !still && !reduced && live && seen && !stopped && count > 1;
  useEffect(() => {
    if (!tourOn) return;
    let t = window.setTimeout(function step() {
      set((curRef.current + 1) % commentsRef.current.length);
      t = window.setTimeout(step, TOUR_MS);
    }, delay + TOUR_MS);
    return () => window.clearTimeout(t);
  }, [tourOn, delay, set]);

  const take = (i: number) => {
    setStopped(true);
    if (i !== curRef.current) {
      set(i);
      setAnnounce(`${commentsRef.current[i]!.text}, ${i + 1} of ${commentsRef.current.length}`);
    }
  };
  const onPointer = (e: PointerEvent) => {
    if (e.type === "pointermove" && (e.pointerType !== "mouse" || narrow)) return;
    const body = bodyRef.current;
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    if (!body || !hit || !body.contains(hit)) return;
    let best = -1;
    let area = Infinity;
    commentsRef.current.forEach((c, i) => {
      const el = resolveTarget(body, c.target);
      if (el && el.contains(hit)) {
        const a = el.offsetWidth * el.offsetHeight;
        if (a < area) {
          area = a;
          best = i;
        }
      }
    });
    if (best >= 0) take(best);
  };
  const onKey = (e: KeyboardEvent) => {
    if (!count) return;
    let k = curRef.current;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") k = (k + 1) % count;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") k = (k - 1 + count) % count;
    else if (e.key === "Home") k = 0;
    else if (e.key === "End") k = count - 1;
    else return;
    e.preventDefault();
    take(k);
  };

  const P = layout?.placed[cur]?.part ?? null;
  const focus = P ? { x: P.x + P.w / 2, y: P.y + P.h / 2 } : { x: 0, y: 0 };
  const prevFocus = useRef(focus);
  const settled = useAfterFirst(geo !== null);
  const glide = !settled || reduced ? 0 : glideMs(Math.hypot(focus.x - prevFocus.current.x, focus.y - prevFocus.current.y));
  useEffect(() => {
    prevFocus.current = focus;
  });

  const padTop = layout?.padTop ?? 48;
  const planeW = geo?.planeW ?? 0;
  const planeStyle = {
    ["--suin-glide" as string]: `${glide}ms`,
    ["--suin-fx" as string]: `${focus.x}px`,
    ["--suin-fy" as string]: `${focus.y}px`,
    paddingTop: padTop,
    paddingBottom: narrow ? padTop : 48,
    ...(narrow ? null : { paddingLeft: usesLeft ? COL + GAP : 16, paddingRight: usesRight ? COL + GAP : 16 }),
    ...(tilted ? { transform: tiltTransform(mirror, scale), transformOrigin: `calc((var(--suin-fx) + ${(planeW / 2).toFixed(1)}px) / 2) var(--suin-fy)` } : null),
  } as CSSProperties;
  const maskIt = tilted && showStack && (before || after);

  return (
    <div className={cn("w-full", className)}>
      <style>{STAGE_CSS}</style>
      <figure
        ref={figureRef}
        aria-label={label ?? "Component, with notes"}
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
              maskIt && "[mask-image:linear-gradient(to_bottom,transparent_calc(var(--suin-fy)-240px),black_calc(var(--suin-fy)-80px),black_calc(var(--suin-fy)+80px),transparent_calc(var(--suin-fy)+240px))]",
            )}
            style={planeStyle}
          >
            {showStack && before && <Neighbour edge="before">{before}</Neighbour>}
            <div ref={bodyRef} data-inspect-body="" className={BODY_CLASS}>
              {children}
            </div>
            {showStack && after && <Neighbour edge="after">{after}</Neighbour>}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <svg className="absolute inset-0 size-full overflow-visible text-[color-mix(in_oklab,var(--suin-m)_75%,black)] dark:text-white" fill="none">
                {layout?.placed.map((p, i) =>
                  p.path && p.end ? (
                    <g key={i} style={{ opacity: i === cur ? 1 : 0.35, transition: reduced ? undefined : "opacity 120ms" }}>
                      <path
                        d={p.path}
                        pathLength={1}
                        stroke="currentColor"
                        strokeOpacity={i === cur ? 0.85 : 0.5}
                        strokeWidth={1}
                        strokeDasharray={1}
                        strokeLinejoin="round"
                        style={i === cur && !reduced ? { animation: "su-suin-draw 180ms ease-out both" } : undefined}
                      />
                      <circle cx={p.end.x} cy={p.end.y} r={2.5} fill="currentColor" fillOpacity={i === cur ? 1 : 0.6} />
                    </g>
                  ) : null,
                )}
              </svg>
              {layout?.placed.map((p, i) =>
                p.part ? (
                  <div
                    key={i}
                    data-showcase-mark=""
                    className="absolute top-0 left-0 rounded-[7px] shadow-[0_0_0_1.5px_var(--suin-m)]"
                    style={{
                      translate: `${p.part.x - 3}px ${p.part.y - 3}px`,
                      width: p.part.w + 6,
                      height: p.part.h + 6,
                      opacity: i === cur ? 1 : 0,
                      transition: reduced ? undefined : "opacity 120ms",
                    }}
                  />
                ) : null,
              )}
              {comments.map((c, i) => {
                const p = layout?.placed[i];
                const on = i === cur;
                const hidden = narrow && !on;
                return (
                  <div
                    key={i}
                    ref={(el) => {
                      noteRefs.current[i] = el;
                    }}
                    data-showcase-comment=""
                    data-active={on || undefined}
                    onPointerEnter={() => !narrow && take(i)}
                    className={cn(
                      "absolute top-0 left-0 flex gap-2 rounded-xl bg-white px-3 py-2 text-[12.5px] leading-[18px] font-medium text-[#18181b] dark:bg-[#17171f] dark:text-white/90",
                      narrow ? "" : "pointer-events-auto",
                      on
                        ? "shadow-[0_0_0_1px_color-mix(in_srgb,var(--suin-m)_70%,transparent),0_8px_24px_rgb(0_0_0/0.08)] dark:shadow-[0_0_0_1px_color-mix(in_srgb,var(--suin-m)_55%,transparent),0_8px_24px_rgb(0_0_0/0.35)]"
                        : "shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_8px_24px_rgb(0_0_0/0.06)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_8px_24px_rgb(0_0_0/0.35)]",
                    )}
                    style={{
                      translate: p ? `${p.x}px ${p.y}px` : "0px",
                      width: narrow ? (geo?.body.w ?? COL) : COL,
                      opacity: hidden ? 0 : on ? 1 : 0.5,
                      transition: reduced ? undefined : "opacity 120ms",
                    }}
                  >
                    <span className="mt-[6px] size-1.5 shrink-0 rounded-full bg-[var(--suin-m)] dark:bg-[color-mix(in_srgb,var(--suin-m)_70%,white)]" />
                    <span className="min-w-0">{c.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <ol className="sr-only">
          {comments.map((c, i) => (
            <li key={i}>{c.text}</li>
          ))}
        </ol>
        <p aria-live="polite" className="sr-only">
          {announce}
        </p>
      </figure>
      <StageFooter controls={controls} link={link} />
    </div>
  );
}

export default ShowcaseStage;
