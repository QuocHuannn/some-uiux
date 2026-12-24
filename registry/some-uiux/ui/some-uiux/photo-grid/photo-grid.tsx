"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */

/**
 * PhotoGrid: a photo library you zoom through column counts with a pinch, Ctrl + scroll, the +/- keys or the size
 * buttons. Cells glide to their new places (FLIP: translate and scale from the old box) while the photo under the
 * fingers, the pointer or focus stays where it was on screen. Pressing a photo grows it out of its cell into a viewer
 * inside the same frame, with favourites, a filmstrip, swipe between photos and a pull down to close.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { decideRelease, EASE, MOTION, releaseVelocity, rubberBand } from "@/lib/some-uiux/motion-utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface GridPhoto {
  id: string;
  src: string;
  srcSet?: string;
  /** What the photo shows; names its cell. */
  alt: string;
  /** Intrinsic size: fits the photo in the viewer without a jump. */
  width: number;
  height: number;
  /** Shown in the viewer and the filmstrip's value. */
  title: string;
  /** Optional subtitle under the title in the viewer (a date, a place). */
  detail?: string;
}

export interface PhotoGridProps {
  photos: readonly GridPhoto[];
  /** Heading for the library: an album, a trip, a month. */
  title: string;
  /** Column counts the zoom steps through, most columns first. Default [5, 3, 2]. */
  zoomLevels?: readonly number[];
  /** First column count. Default 3 (or the nearest level). */
  defaultColumns?: number;
  onColumnsChange?: (columns: number) => void;
  /** Ids favourited at mount. */
  defaultFavorites?: readonly string[];
  onFavoriteChange?: (id: string, favorite: boolean) => void;
  /** The photo id as the viewer opens, null as it starts to close. */
  onViewerChange?: (id: string | null) => void;
  className?: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const G = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const HEART = "M8 13.5s-5-3-5-6.75A2.75 2.75 0 0 1 8 5a2.75 2.75 0 0 1 5 1.75C13 10.5 8 13.5 8 13.5Z";

const ICON_BTN = cn(
  "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
  "hover:bg-muted disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none",
  focusRing,
);

/** A small square of dots standing for a column count in the size buttons. */
function DensityGlyph({ n }: { n: number }) {
  const k = clamp(n, 2, 5);
  const cell = 12 / k;
  return (
    <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
      {Array.from({ length: k * k }, (_, i) => (
        <rect key={i} x={2 + (i % k) * cell + 0.6} y={2 + Math.floor(i / k) * cell + 0.6} width={cell - 1.2} height={cell - 1.2} rx={k > 3 ? 0.4 : 0.8} fill="currentColor" />
      ))}
    </svg>
  );
}

const DEFAULT_LEVELS = [5, 3, 2] as const;
const FALLBACK_LEVELS = [3] as const;

export function PhotoGrid({ photos, title, zoomLevels = DEFAULT_LEVELS, defaultColumns = 3, onColumnsChange, defaultFavorites, onFavoriteChange, onViewerChange, className }: PhotoGridProps) {
  const levels: readonly number[] = zoomLevels.length ? zoomLevels : FALLBACK_LEVELS;
  const n = photos.length;
  const [level, setLevel] = useState(() => {
    let best = 0;
    levels.forEach((c, i) => {
      if (Math.abs(c - defaultColumns) < Math.abs((levels[best] ?? 3) - defaultColumns)) best = i;
    });
    return best;
  });
  const lvl = clamp(level, 0, levels.length - 1);
  const cols = levels[lvl] ?? 3;
  const [favs, setFavs] = useState(() => new Set(defaultFavorites ?? []));
  const [focusIdx, setFocusIdx] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const [said, setSaid] = useState("");
  const [popped, setPopped] = useState<string | null>(null);
  const uid = useId();
  const titleId = `${uid}-title`;
  const viewerTitleId = `${uid}-vtitle`;

  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const viewerRef = useRef<HTMLDivElement>(null);
  const stageImgRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const flip = useRef<{ boxes: Map<number, DOMRect>; anchor: number; anchorTop: number } | null>(null);
  const runs = useRef<Animation[]>([]);
  const returnTo = useRef<number | null>(null);
  const cbs = useRef({ onColumnsChange, onFavoriteChange, onViewerChange });
  useLayoutEffect(() => {
    cbs.current = { onColumnsChange, onFavoriteChange, onViewerChange };
  });

  const fIdx = clamp(focusIdx, 0, Math.max(0, n - 1));
  const vIdx = viewer !== null && viewer < n ? viewer : null;
  const vPhoto = vIdx !== null ? photos[vIdx] : undefined;

  /* ── Zoom ── */

  const zoomTo = useCallback(
    (nextLevel: number, anchor: number) => {
      const to = clamp(nextLevel, 0, levels.length - 1);
      if (to === lvl) return;
      const scroller = scrollRef.current;
      if (scroller) {
        const top = scroller.getBoundingClientRect().top;
        const boxes = new Map<number, DOMRect>();
        cellRefs.current.forEach((el, i) => {
          if (!el) return;
          const r = el.getBoundingClientRect();
          if (r.bottom > top - 200 && r.top < top + scroller.clientHeight + 200) boxes.set(i, r);
        });
        const a = cellRefs.current[anchor]?.getBoundingClientRect();
        flip.current = { boxes, anchor, anchorTop: a ? a.top - top : 0 };
      }
      setLevel(to);
      const c = levels[to] ?? 3;
      setSaid(`${c} columns`);
      cbs.current.onColumnsChange?.(c);
    },
    [levels, lvl],
  );

  // After a zoom: keep the anchor photo where it was, then glide every nearby cell from its old box.
  useLayoutEffect(() => {
    const f = flip.current;
    const scroller = scrollRef.current;
    if (!f || !scroller) return;
    flip.current = null;
    const top = scroller.getBoundingClientRect().top;
    const a = cellRefs.current[f.anchor];
    if (a) scroller.scrollTop += a.getBoundingClientRect().top - top - f.anchorTop;
    runs.current.forEach((r) => r.cancel());
    runs.current = [];
    if (prefersReducedMotion()) return;
    f.boxes.forEach((was, i) => {
      const el = cellRefs.current[i];
      if (!el || typeof el.animate !== "function") return;
      const now = el.getBoundingClientRect();
      if (!now.width) return;
      const run = el.animate(
        [{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px) scale(${was.width / now.width})` }, { transform: "none" }],
        { duration: MOTION.travel, easing: EASE.glide },
      );
      run.finished?.catch(() => {});
      runs.current.push(run);
    });
  }, [cols]);

  useEffect(() => () => runs.current.forEach((r) => r.cancel()), []);

  // Zoom in (+1) adds size: fewer columns, a later level. A ref so wheel and pinch handlers see the current level.
  const zoomRef = useRef<(dir: 1 | -1, anchor: number) => void>(() => {});
  useLayoutEffect(() => {
    zoomRef.current = (dir, anchor) => zoomTo(lvl + dir, anchor);
  });

  // Ctrl + wheel (and trackpad pinch, which arrives as one) zooms around the photo under the pointer.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let acc = 0;
    let timer = 0;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      acc += e.deltaY;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => (acc = 0), 200);
      if (Math.abs(acc) < 40) return;
      const hit = (document.elementFromPoint(e.clientX, e.clientY) as Element | null)?.closest<HTMLElement>("[data-su-pg-cell]");
      const anchor = hit ? Number(hit.dataset.suPgCell) : fIdx;
      zoomRef.current(acc > 0 ? -1 : 1, anchor);
      acc = 0;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(timer);
    };
  }, [fIdx]);

  // Two-finger pinch on touch screens: live scale for feedback, one level per clear pinch.
  const pinch = useRef<{ d0: number; anchor: number } | null>(null);
  const dist = (m: Map<number, { x: number; y: number }>) => {
    const [a, b] = [...m.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const pinchPts = useRef(new Map<number, { x: number; y: number }>());
  const onGridPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "touch") return;
    pinchPts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinchPts.current.size === 2) {
      const [a, b] = [...pinchPts.current.values()];
      const mx = ((a?.x ?? 0) + (b?.x ?? 0)) / 2;
      const my = ((a?.y ?? 0) + (b?.y ?? 0)) / 2;
      const hit = (document.elementFromPoint(mx, my) as Element | null)?.closest<HTMLElement>("[data-su-pg-cell]");
      pinch.current = { d0: dist(pinchPts.current), anchor: hit ? Number(hit.dataset.suPgCell) : fIdx };
      const grid = gridRef.current;
      const box = scrollRef.current?.getBoundingClientRect();
      if (grid && box) grid.style.transformOrigin = `${mx - box.left}px ${my - box.top + (scrollRef.current?.scrollTop ?? 0)}px`;
    }
  };
  const onGridPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pinchPts.current.has(e.pointerId)) return;
    pinchPts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = pinch.current;
    const grid = gridRef.current;
    if (!p || !grid || !p.d0) return;
    const ratio = dist(pinchPts.current) / p.d0;
    if (ratio > 1.3 || ratio < 0.77) {
      grid.style.transform = "";
      zoomRef.current(ratio > 1 ? 1 : -1, p.anchor);
      p.d0 = dist(pinchPts.current);
      return;
    }
    if (!prefersReducedMotion()) grid.style.transform = `scale(${clamp(ratio, 0.85, 1.18)})`;
  };
  const onGridPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pinchPts.current.delete(e.pointerId);
    if (pinchPts.current.size < 2 && pinch.current) {
      pinch.current = null;
      const grid = gridRef.current;
      if (grid) {
        grid.style.transform = "";
        grid.style.transformOrigin = "";
      }
    }
  };

  /* ── Grid keyboard ── */

  const focusCell = (i: number) => {
    const to = clamp(i, 0, n - 1);
    setFocusIdx(to);
    const el = cellRefs.current[to];
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest" });
  };

  const onGridKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const i = fIdx;
    const map: Record<string, number> = {
      ArrowRight: i + 1,
      ArrowLeft: i - 1,
      ArrowDown: i + cols,
      ArrowUp: i - cols,
      PageDown: i + cols * 3,
      PageUp: i - cols * 3,
      Home: 0,
      End: n - 1,
    };
    if (e.key in map) {
      e.preventDefault();
      const to = map[e.key] ?? i;
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && (to < 0 || to > n - 1)) return;
      focusCell(to);
      return;
    }
    if (e.key === "+" || e.key === "=" || e.key === "-" || e.key === "_") {
      e.preventDefault();
      zoomTo(lvl + (e.key === "+" || e.key === "=" ? 1 : -1), i);
    }
  };

  /* ── Viewer ── */

  const openViewer = (i: number) => {
    setFocusIdx(i);
    setClosing(false);
    setViewer(i);
    const p = photos[i];
    if (p) {
      setSaid(`${i + 1} of ${n}: ${p.title}`);
      cbs.current.onViewerChange?.(p.id);
    }
  };

  // Grow the photo out of its cell when the viewer opens.
  useLayoutEffect(() => {
    if (viewer === null || closing || prefersReducedMotion()) return;
    const img = stageImgRef.current?.querySelector("img");
    const cell = cellRefs.current[viewer];
    const bd = backdropRef.current;
    bd?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base, easing: EASE.out });
    if (!img || !cell) return;
    const c = cell.getBoundingClientRect();
    const r = img.getBoundingClientRect();
    if (!r.width) return;
    img.animate(
      [{ transform: `translate(${c.left + c.width / 2 - (r.left + r.width / 2)}px, ${c.top + c.height / 2 - (r.top + r.height / 2)}px) scale(${Math.max(c.width / r.width, c.height / r.height)})`, opacity: 0.6 }, { transform: "none", opacity: 1 }],
      { duration: MOTION.travel, easing: EASE.glide },
    );
    // Runs once per opening; switching photos inside the viewer does not re-grow.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewer === null, closing]);

  const closeViewer = useCallback(() => {
    if (vIdx === null || closing) return;
    const i = vIdx;
    cbs.current.onViewerChange?.(null);
    const finish = () => {
      returnTo.current = i;
      setViewer(null);
      setClosing(false);
    };
    const img = stageImgRef.current?.querySelector("img");
    const cell = cellRefs.current[i];
    if (prefersReducedMotion() || !img || !cell) return finish();
    setClosing(true);
    cell.scrollIntoView({ block: "nearest" });
    const c = cell.getBoundingClientRect();
    const r = img.getBoundingClientRect();
    const from = getComputedStyle(img).transform;
    backdropRef.current?.animate([{ opacity: Number(getComputedStyle(backdropRef.current).opacity) || 1 }, { opacity: 0 }], { duration: MOTION.slow, easing: EASE.out, fill: "forwards" });
    const run = img.animate(
      [{ transform: from === "none" ? "none" : from }, { transform: `translate(${c.left + c.width / 2 - (r.left + r.width / 2)}px, ${c.top + c.height / 2 - (r.top + r.height / 2)}px) scale(${Math.max(c.width / r.width, c.height / r.height)})`, opacity: 0.6 }],
      { duration: MOTION.slow, easing: EASE.glide, fill: "forwards" },
    );
    run.onfinish = finish;
  }, [vIdx, closing]);

  // Focus: the close button when the viewer opens (not on every photo change: Next, Favourite and the filmstrip keep
  // their focus), the photo's cell when it has closed.
  const viewerOpen = viewer !== null;
  useEffect(() => {
    if (viewerOpen) closeRef.current?.focus({ preventScroll: true });
  }, [viewerOpen]);
  useEffect(() => {
    if (viewer !== null || returnTo.current === null) return;
    const i = returnTo.current;
    returnTo.current = null;
    const el = cellRefs.current[i] ?? cellRefs.current[clamp(i, 0, n - 1)];
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest" });
  }, [viewer, n]);

  const show = useCallback(
    (i: number) => {
      if (vIdx === null) return;
      const to = clamp(i, 0, n - 1);
      if (to === vIdx) return;
      setViewer(to);
      setFocusIdx(to);
      const p = photos[to];
      if (p) {
        setSaid(`${to + 1} of ${n}: ${p.title}`);
        cbs.current.onViewerChange?.(p.id);
      }
    },
    [vIdx, n, photos],
  );

  // Keep the current photo's thumbnail centred in the filmstrip (scrolls the strip only, never the page).
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = vIdx !== null ? (strip?.children[vIdx] as HTMLElement | undefined) : undefined;
    if (!strip || !thumb) return;
    strip.scrollTo({ left: thumb.offsetLeft + thumb.offsetWidth / 2 - strip.clientWidth / 2, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [vIdx]);

  const toggleFav = (p: GridPhoto) => {
    const on = !favs.has(p.id);
    setFavs((s) => {
      const next = new Set(s);
      if (on) next.add(p.id);
      else next.delete(p.id);
      return next;
    });
    setPopped(on ? p.id : null);
    setSaid(on ? `${p.title} added to favourites` : `${p.title} removed from favourites`);
    cbs.current.onFavoriteChange?.(p.id, on);
  };

  const onViewerKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (vIdx === null) return;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeViewer();
      return;
    }
    if (e.key === "Tab") {
      const els = [...(viewerRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), [tabindex='0']") ?? [])].filter((el) => el.offsetParent !== null);
      const first = els[0];
      const last = els.at(-1);
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    const to = e.key === "ArrowRight" ? vIdx + 1 : e.key === "ArrowLeft" ? vIdx - 1 : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to === null) return;
    e.preventDefault();
    show(to);
  };

  // Swipe between photos, pull down to close.
  const drag = useRef<{ id: number; x0: number; y0: number; axis: "x" | "y" | null; samples: { x: number; t: number }[] } | null>(null);
  const setStage = (x: number, y: number) => {
    const el = stageImgRef.current;
    if (el) el.style.transform = x || y ? `translate(${x}px, ${y}px) scale(${1 - clamp(y / 1200, 0, 0.25)})` : "";
    const bd = backdropRef.current;
    if (bd) bd.style.opacity = y > 0 ? String(1 - clamp(y / 400, 0, 0.6)) : "";
  };
  const onStageDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.pointerType === "mouse" && e.button !== 0) || closing || (e.target as Element).closest("button")) return;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, axis: null, samples: [{ x: e.clientX, t: e.timeStamp }] };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onStageMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (!d.axis) {
      if (Math.hypot(dx, dy) < 6) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    d.samples.push({ x: d.axis === "x" ? e.clientX : e.clientY, t: e.timeStamp });
    if (d.samples.length > 10) d.samples.shift();
    if (prefersReducedMotion()) return;
    if (d.axis === "x") {
      const atEdge = (dx > 0 && vIdx === 0) || (dx < 0 && vIdx === n - 1);
      setStage(atEdge ? Math.sign(dx) * rubberBand(Math.abs(dx), 60) : dx, 0);
    } else setStage(0, Math.max(0, dy) + (dy < 0 ? -rubberBand(-dy, 24) : 0));
  };
  const onStageUp = (e: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const el = stageImgRef.current;
    const box = el?.getBoundingClientRect();
    const v = cancelled ? 0 : releaseVelocity(d.samples, e.timeStamp);
    const settle = () => {
      if (!el) return setStage(0, 0);
      const from = el.style.transform;
      setStage(0, 0);
      if (from && !prefersReducedMotion()) el.animate([{ transform: from }, { transform: "none" }], { duration: MOTION.base, easing: EASE.out });
    };
    if (!d.axis || cancelled || !box) return settle();
    if (d.axis === "x") {
      const dir = decideRelease({ offset: e.clientX - d.x0, velocity: v, size: box.width });
      const to = vIdx === null ? null : vIdx - dir;
      settle();
      if (dir && to !== null && to >= 0 && to < n) show(to);
      return;
    }
    const dir = decideRelease({ offset: e.clientY - d.y0, velocity: v, size: box.height, threshold: 0.25 });
    if (dir === 1) {
      // Keep the pulled pose: the close flight starts from it.
      closeViewer();
      return;
    }
    settle();
  };

  const favCount = favs.size;

  return (
    <div
      ref={rootRef}
      data-slot="photo-grid"
      className={cn("@container relative isolate flex h-[480px] min-h-80 w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground", className)}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <div className="min-w-0">
          <h3 id={titleId} className="font-heading truncate text-sm font-semibold">
            {title}
          </h3>
          <p className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
            <span>
              {n} {n === 1 ? "photo" : "photos"}
            </span>
            {favCount > 0 && (
              <span className="inline-flex items-center gap-1" aria-label={`${favCount} favourite${favCount === 1 ? "" : "s"}`}>
                <svg {...G} className="size-3 fill-current stroke-none" aria-hidden>
                  <path d={HEART} />
                </svg>
                <span key={favCount} className="motion-safe:animate-[su-photo-grid-pop_var(--su-dur-slow,280ms)_var(--su-ease-out,ease-out)]">
                  {favCount}
                </span>
              </span>
            )}
          </p>
        </div>
        <div role="group" aria-label="Photo size" className="flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-background p-0.5">
          {levels.map((c, i) => (
            <button
              key={c}
              type="button"
              aria-pressed={i === lvl}
              aria-label={`${c} columns`}
              onClick={() => zoomTo(i, fIdx)}
              className={cn("inline-flex h-7 w-8 items-center justify-center rounded-full transition-colors duration-(--su-dur-fast)", i === lvl ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}
            >
              <DensityGlyph n={c} />
            </button>
          ))}
        </div>
      </div>

      <div
        ref={scrollRef}
        inert={vPhoto ? true : undefined}
        className="relative min-h-0 flex-1 touch-pan-x touch-pan-y overflow-y-auto overscroll-contain p-1"
        onPointerDown={onGridPointerDown}
        onPointerMove={onGridPointerMove}
        onPointerUp={onGridPointerUp}
        onPointerCancel={onGridPointerUp}
      >
        <ul
          ref={gridRef}
          aria-labelledby={titleId}
          onKeyDown={onGridKey}
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          className={cn("grid gap-1 origin-top transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", cols >= 5 && "gap-0.5")}
        >
          {photos.map((p, i) => {
            const fav = favs.has(p.id);
            return (
              <li key={p.id} className="relative">
                <button
                  ref={(el) => {
                    cellRefs.current[i] = el;
                  }}
                  type="button"
                  data-su-pg-cell={i}
                  tabIndex={i === fIdx ? 0 : -1}
                  aria-label={fav ? `${p.alt}, favourite` : p.alt}
                  onFocus={() => setFocusIdx(i)}
                  onClick={() => openViewer(i)}
                  className={cn("relative block aspect-square w-full overflow-hidden bg-muted will-change-transform", cols >= 5 ? "rounded-sm" : "rounded-md", focusRing, "focus-visible:outline-offset-0", vIdx === i && "opacity-0")}
                >
                  <img src={p.src} srcSet={p.srcSet} sizes={`${Math.round(100 / cols)}cqw`} alt="" draggable={false} decoding="async" loading="lazy" className="size-full object-cover" />
                  {fav && (
                    <span className={cn("absolute bottom-1 left-1 inline-flex size-5 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm", cols >= 5 && "size-4", popped === p.id && "motion-safe:animate-[su-photo-grid-pop_var(--su-dur-slow,280ms)_var(--su-ease-out,ease-out)]")}>
                      <svg {...G} className="size-3 fill-current stroke-none">
                        <path d={HEART} />
                      </svg>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {n === 0 && <p className="px-4 py-12 text-center text-sm text-muted-foreground">No photos yet.</p>}
      </div>
      <p className="shrink-0 border-t border-border px-4 py-2 text-center text-xs text-muted-foreground">Pinch, Ctrl + scroll or + / − to resize</p>

      {vPhoto && vIdx !== null && (
        <div ref={viewerRef} role="dialog" aria-modal="true" aria-labelledby={viewerTitleId} onKeyDown={onViewerKey} className="absolute inset-0 z-20 flex flex-col">
          <div ref={backdropRef} aria-hidden className="absolute inset-0 -z-10 bg-background" />
          <div className="flex shrink-0 items-center gap-2 px-2 py-2">
            <button ref={closeRef} type="button" aria-label="Close viewer" className={ICON_BTN} onClick={closeViewer}>
              <svg {...G} className="size-4">
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
            <div className={cn("min-w-0 flex-1 text-center transition-opacity duration-(--su-dur-fast)", closing && "opacity-0")}>
              <p id={viewerTitleId} className="truncate text-sm font-semibold">
                {vPhoto.title}
              </p>
              {vPhoto.detail && <p className="truncate text-xs text-muted-foreground">{vPhoto.detail}</p>}
            </div>
            <button type="button" aria-pressed={favs.has(vPhoto.id)} aria-label="Favourite" className={ICON_BTN} onClick={() => toggleFav(vPhoto)}>
              <svg {...G} className={cn("size-4", favs.has(vPhoto.id) && "fill-current text-destructive", popped === vPhoto.id && "motion-safe:animate-[su-photo-grid-pop_var(--su-dur-slow,280ms)_var(--su-ease-out,ease-out)]")}>
                <path d={HEART} />
              </svg>
            </button>
          </div>

          <div
            className="relative flex min-h-0 flex-1 touch-none items-center justify-center px-2 select-none @min-[480px]:px-14"
            onPointerDown={onStageDown}
            onPointerMove={onStageMove}
            onPointerUp={(e) => onStageUp(e)}
            onPointerCancel={(e) => onStageUp(e, true)}
          >
            <div ref={stageImgRef} className="flex size-full items-center justify-center will-change-transform">
              <img
                key={vPhoto.id}
                src={vPhoto.src}
                srcSet={vPhoto.srcSet}
                alt={vPhoto.alt}
                width={vPhoto.width}
                height={vPhoto.height}
                draggable={false}
                decoding="async"
                className="max-h-full w-auto max-w-full rounded-md object-contain shadow-lg"
                style={{ aspectRatio: `${vPhoto.width} / ${vPhoto.height}` }}
              />
            </div>
            {/* aria-disabled, not disabled: a button that disables under focus would drop focus out of the viewer. */}
            <button type="button" aria-label="Previous photo" aria-disabled={vIdx === 0 || undefined} onClick={() => show(vIdx - 1)} className={cn(ICON_BTN, "aria-disabled:cursor-default aria-disabled:opacity-40 absolute top-1/2 left-2 hidden -translate-y-1/2 border border-border bg-background/85 backdrop-blur-md @min-[480px]:[@media(hover:hover)]:inline-flex")}>
              <svg {...G} className="size-4">
                <path d="M10 3.5 5.5 8l4.5 4.5" />
              </svg>
            </button>
            <button type="button" aria-label="Next photo" aria-disabled={vIdx === n - 1 || undefined} onClick={() => show(vIdx + 1)} className={cn(ICON_BTN, "aria-disabled:cursor-default aria-disabled:opacity-40 absolute top-1/2 right-2 hidden -translate-y-1/2 border border-border bg-background/85 backdrop-blur-md @min-[480px]:[@media(hover:hover)]:inline-flex")}>
              <svg {...G} className="size-4">
                <path d="M6 3.5 10.5 8 6 12.5" />
              </svg>
            </button>
          </div>

          <div
            ref={stripRef}
            role="slider"
            tabIndex={0}
            aria-label="Photo"
            aria-valuemin={1}
            aria-valuemax={n}
            aria-valuenow={vIdx + 1}
            aria-valuetext={`${vIdx + 1} of ${n}: ${vPhoto.title}`}
            className={cn("mx-auto flex max-w-full shrink-0 gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none]", focusRing, "focus-visible:outline-offset-[-2px]", closing && "opacity-0")}
          >
            {photos.map((p, i) => (
              <div
                key={p.id}
                aria-hidden
                onClick={() => show(i)}
                className={cn("h-11 shrink-0 cursor-pointer overflow-hidden rounded-sm transition-[width,opacity] duration-(--su-dur-fast) @max-[479px]:h-9", i === vIdx ? "w-14 opacity-100 ring-2 ring-foreground" : "w-7 opacity-60 hover:opacity-100")}
              >
                <img src={p.src} srcSet={p.srcSet} sizes="56px" alt="" draggable={false} decoding="async" loading="lazy" className="size-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
}
