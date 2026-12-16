"use client";
/* Adapted from Tinkerers-Labs/mischief-ui (MIT, © 2026 Tinkerers Labs) registry/default/lightbox/lightbox.tsx @7156b86. */
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */

import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface LightboxImage {
  /** Stable key. */
  id: string;
  src: string;
  /** Required: what the image shows. Also the dialog's name. */
  alt: string;
  /** Smaller file for the thumbnail strip and grid. Default `src`. */
  thumb?: string;
  width?: number;
  height?: number;
  /** Line under the image. Default `alt`. */
  caption?: ReactNode;
  /** Muted second line: who made it, when, which model. */
  description?: ReactNode;
  /** Adds a Download link. */
  downloadUrl?: string;
}

export interface LightboxProps {
  images: readonly LightboxImage[];
  /** Index of the image shown; null closes the lightbox. */
  index: number | null;
  onIndexChange: (index: number | null) => void;
  /** Wrap from the last image to the first. Default true. */
  loop?: boolean;
  /** Row of thumbnails under the image. Default true when there are 2 to 30 images. */
  thumbnails?: boolean;
  /** Zoom button and double-click to zoom 2×; drag to pan while zoomed. Default true. */
  zoom?: boolean;
  /** Extra buttons in the top bar, before Download and Close. */
  actions?: (image: LightboxImage, index: number) => ReactNode;
  /**
   * Touch-style gestures: a sideways swipe follows the finger, a pull down closes, and a two-finger pinch zooms in and
   * out. Default false.
   */
  gestures?: boolean;
  /** The element each image opens from and returns to (its thumbnail). The image grows out of it and flies back. */
  getOrigin?: (index: number) => HTMLElement | null;
  className?: string;
}

const MOTION = `
[data-su-lightbox]{opacity:1;transition:opacity var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)),overlay var(--su-dur,180ms) allow-discrete,display var(--su-dur,180ms) allow-discrete}
[data-su-lightbox]:not([open]){opacity:0;transition-duration:var(--su-dur-fast,120ms)}
@starting-style{[data-su-lightbox][open]{opacity:0}}
[data-su-lightbox]::backdrop{background:rgb(0 0 0/calc(.92*var(--su-lightbox-dim,1)))}
[data-su-lightbox-img][data-flight]{animation:none}
[data-su-lightbox-img]{animation:su-lightbox-in var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1))}
@media (prefers-reduced-motion:reduce){[data-su-lightbox],[data-su-lightbox]:not([open]){transition-duration:0s!important}[data-su-lightbox-img]{animation:none}}
`;

const G = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-4" } as const;

const CTRL = cn(
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background/85 text-foreground shadow-sm backdrop-blur-md",
  "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-background disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none",
  focusRing,
);

/**
 * One image at a time over the page, with the rest of the set a key away. Built on the native dialog element,
 * so focus stays inside, Escape closes it and focus goes back to the thumbnail that opened it.
 */
export function Lightbox({ images, index, onIndexChange, loop = true, thumbnails, zoom = true, actions, gestures = false, getOrigin, className }: LightboxProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const count = images.length;
  const i = index !== null && count ? Math.min(Math.max(index, 0), count - 1) : null;
  const image = i !== null ? images[i] : null;
  const showStrip = thumbnails ?? (count > 1 && count <= 30);

  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState({ x: 0.5, y: 0.5 });
  const imgRef = useRef<HTMLImageElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const moved = useRef(false);

  const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shownAt = useRef<number | null>(null);
  const closingRef = useRef(false);
  // The backdrop fade of the last flight back holds its end state until the next opening clears it.
  const backdropFade = useRef<Animation | null>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (i !== null && !d.open) {
      backdropFade.current?.cancel();
      backdropFade.current = null;
      d.showModal();
      d.style.removeProperty("--su-lightbox-dim");
      closingRef.current = false;
      // Grow out of the thumbnail it opened from.
      const tile = getOrigin?.(i);
      const img = imgRef.current;
      if (tile && img && !reducedMotion()) {
        const a = tile.getBoundingClientRect();
        const b = img.getBoundingClientRect();
        if (b.width && a.width) {
          img.closest<HTMLElement>("[data-su-lightbox-img]")?.setAttribute("data-flight", "");
          img.animate([{ transform: `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width}, ${a.height / b.height})` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
        }
      }
    }
    if (i !== null) shownAt.current = i;
    if (i === null && d.open) {
      d.close();
      // The native dialog hands focus back to the tile that opened it; with getOrigin the image flew back to the tile
      // of the image showing last, so focus lands there instead.
      const back = shownAt.current !== null ? getOrigin?.(shownAt.current) : null;
      if (back && back !== document.activeElement) back.focus();
    }
    // getOrigin is read once per opening.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  /** Close; with getOrigin the image first flies back to the thumbnail of the image now showing. */
  const requestClose = () => {
    if (closingRef.current) return;
    const tile = i !== null ? getOrigin?.(i) : null;
    const img = imgRef.current;
    if (!tile || !img || reducedMotion()) return onIndexChange(null);
    const a = tile.getBoundingClientRect();
    const b = img.getBoundingClientRect();
    const onScreen = a.bottom > 0 && a.top < innerHeight && a.width > 0;
    if (!onScreen || !b.width) return onIndexChange(null);
    closingRef.current = true;
    const from = getComputedStyle(img).transform;
    const run = img.animate(
      [{ transform: from === "none" ? "none" : from }, { transform: `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width}, ${a.height / b.height})` }],
      { duration: 280, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" },
    );
    try {
      backdropFade.current = ref.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, pseudoElement: "::backdrop", fill: "forwards" }) ?? null;
    } catch {
      /* No ::backdrop animation support: the dialog's own fade covers it. */
    }
    run.onfinish = () => {
      closingRef.current = false;
      onIndexChange(null);
      run.cancel();
    };
  };

  // A new image starts unzoomed.
  const [prevI, setPrevI] = useState(i);
  if (prevI !== i) {
    setPrevI(i);
    setZoomed(false);
    setPan({ x: 0, y: 0 });
  }

  // Its thumbnail scrolls into view.
  useEffect(() => {
    if (i === null) return;
    const thumb = stripRef.current?.querySelector<HTMLElement>(`[data-index="${i}"]`);
    thumb?.scrollIntoView({ block: "nearest", inline: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    // Warm the neighbours so stepping through feels instant.
    if (count > 1) for (const n of [i + 1, i - 1]) new Image().src = images[(n + count) % count]?.src ?? "";
  }, [i, count, images]);

  const go = (to: number) => {
    if (!count || i === null) return;
    const next = loop ? (to + count) % count : Math.min(Math.max(to, 0), count - 1);
    if (next !== i) onIndexChange(next);
  };
  const canPrev = count > 1 && (loop || (i ?? 0) > 0);
  const canNext = count > 1 && (loop || (i ?? 0) < count - 1);

  const toggleZoom = (clientX?: number, clientY?: number, el?: HTMLElement) => {
    if (!zoom) return;
    if (!zoomed && el && clientX !== undefined && clientY !== undefined) {
      const r = el.getBoundingClientRect();
      setOrigin({ x: Math.min(1, Math.max(0, (clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (clientY - r.top) / r.height)) });
    } else if (!zoomed) setOrigin({ x: 0.5, y: 0.5 });
    setPan({ x: 0, y: 0 });
    setZoomed((z) => !z);
  };

  // Drag pans a zoomed image; a horizontal swipe on an unzoomed one changes image. With gestures the swipe follows the
  // finger, a pull down closes and two fingers pinch the zoom.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d0: number } | null>(null);
  const axis = useRef<"x" | "y" | null>(null);
  const samples = useRef<{ x: number; y: number; t: number }[]>([]);
  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const setFollow = (el: HTMLElement, x: number, y: number) => {
    el.style.transition = "none";
    el.style.transform = x || y ? `translate(${x}px, ${y}px) scale(${1 - Math.min(0.2, Math.max(0, y) / 2000)})` : "";
    ref.current?.style.setProperty("--su-lightbox-dim", String(1 - Math.min(0.7, Math.max(0, y) / 400)));
  };
  const settleFollow = (el: HTMLElement) => {
    el.style.transition = reducedMotion() ? "none" : "transform 220ms cubic-bezier(.22,1,.36,1)";
    el.style.transform = "";
    ref.current?.style.removeProperty("--su-lightbox-dim");
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (gestures) {
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.current.size === 2) {
        pinch.current = { d0: spread() };
        drag.current = null;
        setFollow(e.currentTarget, 0, 0);
        return;
      }
    }
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
    moved.current = false;
    axis.current = null;
    samples.current = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }];
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (gestures && pointers.current.has(e.pointerId)) {
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const pz = pinch.current;
      if (pz && pz.d0) {
        const ratio = spread() / pz.d0;
        const [a, b] = [...pointers.current.values()];
        if (!zoomed && ratio > 1.25 && a && b && imgRef.current) {
          toggleZoom((a.x + b.x) / 2, (a.y + b.y) / 2, imgRef.current);
          pz.d0 = spread();
        } else if (zoomed && ratio < 0.8) {
          toggleZoom();
          pz.d0 = spread();
        }
        return;
      }
    }
    const d = drag.current;
    if (!d) return;
    if (!moved.current && Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) {
      moved.current = true;
      // Capture only once it is a drag, so a plain click still lands on what was clicked.
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (gestures && !zoomed && moved.current) {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      axis.current ??= Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      samples.current.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
      if (samples.current.length > 8) samples.current.shift();
      if (!reducedMotion()) setFollow(e.currentTarget, axis.current === "x" ? dx : 0, axis.current === "y" ? Math.max(0, dy) + (dy < 0 ? -Math.min(24, -dy / 4) : 0) : 0);
      return;
    }
    if (!zoomed || !moved.current) return;
    setPanning(true);
    // At 2× from origin (ox, oy) the image overhangs its own box by ox·w on the left and (1 − ox)·w on the right;
    // pan no further than that, so the image always fills the spot it zoomed from and can be clicked to zoom out.
    const w = imgRef.current?.offsetWidth ?? 0;
    const h = imgRef.current?.offsetHeight ?? 0;
    const clampTo = (v: number, size: number, o: number) => Math.min(o * size, Math.max(-(1 - o) * size, v));
    setPan({ x: clampTo(d.px + e.clientX - d.x, w, origin.x), y: clampTo(d.py + e.clientY - d.y, h, origin.y) });
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (gestures) {
      pointers.current.delete(e.pointerId);
      if (pinch.current) {
        if (pointers.current.size < 2) pinch.current = null;
        drag.current = null;
        return;
      }
    }
    const d = drag.current;
    drag.current = null;
    setPanning(false);
    if (!d || zoomed || i === null) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (gestures && moved.current) {
      const first = samples.current.find((p) => e.timeStamp - p.t <= 80);
      const last = samples.current.at(-1);
      const vy = first && last && last.t > first.t ? (last.y - first.y) / (last.t - first.t) : 0;
      if (axis.current === "y" && (dy > 120 || (dy > 24 && vy > 0.5))) {
        // Keep the pulled pose: the flight back to the thumbnail starts from it.
        requestClose();
        if (!getOrigin) settleFollow(e.currentTarget);
        return;
      }
      settleFollow(e.currentTarget);
    }
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) go(i + (dx < 0 ? 1 : -1));
  };

  return (
    <>
      <style href="su-lightbox" precedence="default">
        {MOTION}
      </style>
      <dialog
        ref={ref}
        data-su-lightbox
        aria-labelledby={titleId}
        onCancel={(e) => {
          e.preventDefault();
          requestClose();
        }}
        onClose={() => {
          if (i !== null) onIndexChange(null);
        }}
        onKeyDown={(e) => {
          if (i === null) return;
          const k = e.key;
          if (k === "ArrowLeft" || k === "ArrowRight" || k === "Home" || k === "End") {
            // Arrow keys inside the thumbnail strip still move between images, the strip follows.
            e.preventDefault();
            go(k === "ArrowLeft" ? i - 1 : k === "ArrowRight" ? i + 1 : k === "Home" ? 0 : count - 1);
          } else if (zoom && (k === "+" || k === "=" || k === "-" || k === "z")) {
            e.preventDefault();
            if ((k === "-" && zoomed) || ((k === "+" || k === "=") && !zoomed) || k === "z") toggleZoom();
          }
        }}
        className={cn(
          "fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent p-0 text-foreground",
          className,
        )}
      >
        {image && i !== null && (
          <div className="flex size-full flex-col">
            <div className="flex flex-none items-center gap-2 p-3 sm:p-4">
              <span className="rounded-full bg-background/85 px-3 py-1 text-[12.5px] font-medium tabular-nums text-foreground shadow-sm backdrop-blur-md">
                {i + 1} / {count}
              </span>
              <div className="ml-auto flex items-center gap-2">
                {actions?.(image, i)}
                {zoom && (
                  <button type="button" className={CTRL} aria-label={zoomed ? "Zoom out" : "Zoom in"} aria-pressed={zoomed} onClick={() => toggleZoom()}>
                    <svg {...G}>
                      <circle cx="7" cy="7" r="4.25" />
                      <path d="m10.25 10.25 3 3M5.25 7h3.5" />
                      {!zoomed && <path d="M7 5.25v3.5" />}
                    </svg>
                  </button>
                )}
                {image.downloadUrl && (
                  <a href={image.downloadUrl} download className={CTRL} aria-label={`Download ${image.alt}`}>
                    <svg {...G}>
                      <path d="M8 2.75v7.5M4.75 7 8 10.25 11.25 7M2.75 13.25h10.5" />
                    </svg>
                  </a>
                )}
                <button type="button" className={CTRL} aria-label="Close" onClick={requestClose}>
                  <svg {...G}>
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>
            </div>

            <div
              className="relative min-h-0 flex-1 touch-none select-none overflow-hidden"
              onClick={(e) => {
                // A click on the empty stage (not the image, not a control) closes, like a backdrop.
                if (e.target === e.currentTarget) requestClose();
              }}
            >
              <div
                key={image.id}
                data-su-lightbox-img
                className="absolute inset-0 flex items-center justify-center px-3 sm:px-16"
                onClick={(e) => {
                  if (e.target === e.currentTarget && !moved.current) requestClose();
                }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={(e) => {
                  drag.current = null;
                  pinch.current = null;
                  pointers.current.clear();
                  setPanning(false);
                  if (gestures) settleFollow(e.currentTarget);
                }}
              >
                <img
                  ref={imgRef}
                  src={image.src}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  decoding="async"
                  draggable={false}
                  onClick={(e) => {
                    // A click zooms in at that point, or back out; the end of a drag or swipe does not.
                    if (!moved.current) toggleZoom(e.clientX, e.clientY, e.currentTarget);
                  }}
                  className={cn(
                    "h-auto max-h-full w-auto max-w-full rounded-md object-contain shadow-2xl transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
                    zoom && (zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"),
                  )}
                  style={{
                    transformOrigin: `${origin.x * 100}% ${origin.y * 100}%`,
                    transform: zoomed ? `translate(${pan.x}px, ${pan.y}px) scale(2)` : undefined,
                    transitionDuration: panning ? "0ms" : undefined,
                  }}
                />
              </div>

              {count > 1 && (
                <>
                  <button type="button" className={cn(CTRL, "absolute left-3 top-1/2 -translate-y-1/2 max-sm:hidden")} aria-label="Previous image" disabled={!canPrev} onClick={() => go(i - 1)}>
                    <svg {...G}>
                      <path d="M10 3.5 5.5 8l4.5 4.5" />
                    </svg>
                  </button>
                  <button type="button" className={cn(CTRL, "absolute right-3 top-1/2 -translate-y-1/2 max-sm:hidden")} aria-label="Next image" disabled={!canNext} onClick={() => go(i + 1)}>
                    <svg {...G}>
                      <path d="M6 3.5 10.5 8 6 12.5" />
                    </svg>
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-none flex-col items-center gap-3 p-3 sm:p-4">
              <div className="max-w-2xl rounded-xl bg-background/85 px-4 py-2 text-center shadow-sm backdrop-blur-md">
                <p id={titleId} className="text-[13.5px] font-medium text-foreground">
                  {image.caption ?? image.alt}
                </p>
                {image.description && <div className="mt-0.5 text-[12.5px] text-muted-foreground">{image.description}</div>}
              </div>
              {count > 1 && (
                <div className="flex w-full items-center justify-center gap-2 sm:hidden">
                  <button type="button" className={CTRL} aria-label="Previous image" disabled={!canPrev} onClick={() => go(i - 1)}>
                    <svg {...G}>
                      <path d="M10 3.5 5.5 8l4.5 4.5" />
                    </svg>
                  </button>
                  <button type="button" className={CTRL} aria-label="Next image" disabled={!canNext} onClick={() => go(i + 1)}>
                    <svg {...G}>
                      <path d="M6 3.5 10.5 8 6 12.5" />
                    </svg>
                  </button>
                </div>
              )}
              {showStrip && (
                <div ref={stripRef} role="group" aria-label="Thumbnails" className="flex max-w-full gap-1.5 overflow-x-auto p-1 [scrollbar-width:none] max-sm:hidden">
                  {images.map((im, n) => (
                    <button
                      key={im.id}
                      type="button"
                      data-index={n}
                      aria-label={`Image ${n + 1}: ${im.alt}`}
                      aria-current={n === i || undefined}
                      onClick={() => onIndexChange(n)}
                      className={cn(
                        "relative size-12 shrink-0 overflow-hidden rounded-md opacity-55 ring-2 ring-transparent transition-[opacity,box-shadow] duration-(--su-dur-fast) hover:opacity-90 motion-reduce:transition-none",
                        "aria-current:opacity-100 aria-current:ring-background",
                        focusRing,
                      )}
                    >
                      <img src={im.thumb ?? im.src} alt="" loading="lazy" draggable={false} className="size-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <p role="status" aria-live="polite" className="sr-only">
              Image {i + 1} of {count}: {image.alt}
            </p>
          </div>
        )}
      </dialog>
    </>
  );
}

export interface LightboxGalleryProps extends Omit<LightboxProps, "index" | "onIndexChange" | "getOrigin"> {
  /** Names the grid for screen readers. */
  label: string;
  /** Columns from 640px up; phones get two. Default 3. */
  columns?: 2 | 3 | 4;
  /** Tile shape for the "grid" layout. Default "4 / 3". */
  aspectRatio?: string;
  /**
   * "grid": even tiles cropped to aspectRatio. "masonry": columns of tiles at each image's own shape (from width and
   * height), and the image grows out of its tile and flies back to the tile of the image showing when it closes.
   * Default "grid".
   */
  layout?: "grid" | "masonry";
  gridClassName?: string;
}

/** Images dealt into `k` columns, each to the shortest so far, so the columns end near the same height. */
function masonryColumns(images: readonly LightboxImage[], k: number) {
  const cols: number[][] = Array.from({ length: k }, () => []);
  const heights = new Array<number>(k).fill(0);
  images.forEach((im, n) => {
    const shortest = heights.indexOf(Math.min(...heights));
    cols[shortest]?.push(n);
    heights[shortest] = (heights[shortest] ?? 0) + (im.width && im.height ? im.height / im.width : 0.75) + 0.04;
  });
  return cols;
}

/** A grid of thumbnails that opens each image in a Lightbox. */
export function LightboxGallery({ label, columns = 3, aspectRatio = "4 / 3", layout = "grid", gridClassName, images, gestures, ...props }: LightboxGalleryProps) {
  const [index, setIndex] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const masonry = layout === "masonry";
  // The visible tile for an image (phones and wider screens each have their own set of columns).
  const getOrigin = (n: number) => [...(listRef.current?.querySelectorAll<HTMLElement>(`[data-su-tile="${n}"]`) ?? [])].find((el) => el.offsetParent !== null) ?? null;
  const tile = (im: LightboxImage, n: number) => (
    <button
      type="button"
      data-su-tile={n}
      aria-label={`Open ${im.alt}`}
      aria-haspopup="dialog"
      onClick={() => setIndex(n)}
      className={cn("group/tile block w-full overflow-hidden rounded-lg border bg-muted", focusRing)}
      style={{ aspectRatio: masonry && im.width && im.height ? `${im.width} / ${im.height}` : aspectRatio }}
    >
      <img
        src={im.thumb ?? im.src}
        alt=""
        loading="lazy"
        className="size-full object-cover transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/tile:scale-[1.03] motion-reduce:transition-none"
      />
    </button>
  );
  return (
    <>
      {masonry ? (
        <div ref={listRef} className={gridClassName}>
          {[2, columns].map((k, v) => (
            <div key={k + "-" + v} role="list" aria-label={label} className={cn("gap-2", v === 0 ? "flex sm:hidden" : "hidden sm:flex")}>
              {masonryColumns(images, k).map((col, c) => (
                // Columns are layout only; the images are the list's items.
                <div key={c} role="none" className="flex min-w-0 flex-1 flex-col gap-2">
                  {col.map((n) => {
                    const im = images[n];
                    return im ? (
                      <div key={im.id} role="listitem">
                        {tile(im, n)}
                      </div>
                    ) : null;
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <ul aria-label={label} className={cn("grid grid-cols-2 gap-2", columns === 3 ? "sm:grid-cols-3" : columns === 4 ? "sm:grid-cols-4" : "", gridClassName)}>
          {images.map((im, n) => (
            <li key={im.id}>{tile(im, n)}</li>
          ))}
        </ul>
      )}
      <Lightbox images={images} index={index} onIndexChange={setIndex} gestures={gestures ?? masonry} getOrigin={masonry ? getOrigin : undefined} {...props} />
    </>
  );
}

export default Lightbox;
