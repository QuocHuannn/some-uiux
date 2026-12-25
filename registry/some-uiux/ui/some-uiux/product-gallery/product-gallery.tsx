"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */

/**
 * ProductGallery: the media and picker half of a product page. A main photo you swipe or step through, with a lens
 * that magnifies under the mouse; a row of thumbnails; colour swatches whose photos crossfade in from a blur; sizes
 * that show which ones are sold out in the chosen colour (and clear the choice when a colour change sells it out);
 * and a full-screen viewer that expands from the photo, zooms when pressed and follows the pointer while zoomed.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { decideRelease, EASE, MOTION, releaseVelocity, rubberBand } from "@/lib/some-uiux/motion-utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

export interface ProductGalleryImage {
  src: string;
  srcSet?: string;
  /** What the photo shows, e.g. "Vase in sea glass, from the front". */
  alt: string;
}

export interface ProductGalleryColor {
  value: string;
  label: string;
  /** Any CSS colour for the swatch. */
  swatch: string;
  images: readonly ProductGalleryImage[];
  /** The whole colour is sold out: still selectable to look at, marked as such. */
  soldOut?: boolean;
}

export interface ProductGallerySize {
  value: string;
  label: string;
  /** true: sold out in every colour; a list: sold out in those colour values. */
  soldOut?: boolean | readonly string[];
}

export interface ProductGalleryProps {
  colors: readonly ProductGalleryColor[];
  sizes?: readonly ProductGallerySize[];
  color?: string;
  defaultColor?: string;
  onColorChange?: (color: string) => void;
  size?: string | null;
  defaultSize?: string | null;
  /** A size was picked, or cleared (also when a colour change sells the picked size out). */
  onSizeChange?: (size: string | null) => void;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Magnification of the lens and the viewer's zoom. Default 2.5. */
  zoom?: number;
  /** The lens under the mouse. Default true. */
  magnifier?: boolean;
  /** Width / height for the big photo, the thumbnails and the full-screen frame. Default 4 / 5. */
  aspectRatio?: number;
  /** Product name: names the gallery and the viewer. Default "Product photos". */
  label?: string;
  /** Above the pickers: name, price, a line of copy. */
  header?: ReactNode;
  /** Under the pickers: the buy button, shipping notes. */
  footer?: ReactNode;
  className?: string;
}

/** True when `size` can't be bought in colour `color`. */
export function isSoldOut(size: ProductGallerySize, color: string): boolean {
  return size.soldOut === true || (Array.isArray(size.soldOut) && size.soldOut.includes(color));
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const G = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-4" } as const;
const LENS = 148;
const ROUND = cn(
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background/85 text-foreground shadow-sm backdrop-blur-md",
  "transition-colors duration-(--su-dur-fast) hover:bg-background aria-disabled:cursor-default aria-disabled:opacity-40 motion-reduce:transition-none",
  focusRing,
);

/** Roving focus for a row of options: arrows move (and pick), Home and End jump, skipping disabled ones. */
function roveKey(e: KeyboardEvent, count: number, at: number, ok: (i: number) => boolean): number | null {
  const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
  const step = e.key === (rtl ? "ArrowLeft" : "ArrowRight") || e.key === "ArrowDown" ? 1 : e.key === (rtl ? "ArrowRight" : "ArrowLeft") || e.key === "ArrowUp" ? -1 : 0;
  if (step) {
    for (let k = 1; k <= count; k++) {
      const i = at + step * k;
      if (i < 0 || i >= count) return null;
      if (ok(i)) return i;
    }
    return null;
  }
  if (e.key === "Home" || e.key === "End") {
    const order = Array.from({ length: count }, (_, i) => (e.key === "Home" ? i : count - 1 - i));
    return order.find(ok) ?? null;
  }
  return null;
}

export function ProductGallery({
  colors,
  sizes,
  color: colorProp,
  defaultColor,
  onColorChange,
  size: sizeProp,
  defaultSize = null,
  onSizeChange,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  zoom = 2.5,
  magnifier = true,
  aspectRatio = 4 / 5,
  label = "Product photos",
  header,
  footer,
  className,
}: ProductGalleryProps) {
  const [colorState, setColorState] = useState(defaultColor ?? colors[0]?.value ?? "");
  const colorValue = colorProp ?? colorState;
  const color = colors.find((c) => c.value === colorValue) ?? colors[0];
  const images = color?.images ?? [];
  const n = images.length;
  const [sizeState, setSizeState] = useState<string | null>(defaultSize);
  const sizeValue = sizeProp !== undefined ? sizeProp : sizeState;
  const [indexState, setIndexState] = useState(defaultIndex);
  const index = clamp(indexProp ?? indexState, 0, Math.max(0, n - 1));
  const [viewer, setViewer] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [said, setSaid] = useState("");
  const [fadeKey, setFadeKey] = useState(0);
  const uid = useId();
  const mainId = `${uid}-main`;

  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLButtonElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const zoomImgRef = useRef<HTMLImageElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const swRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const szRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const thRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const setIndex = useCallback(
    (i: number, announce = false) => {
      const to = clamp(i, 0, Math.max(0, n - 1));
      if (indexProp === undefined) setIndexState(to);
      onIndexChange?.(to);
      if (announce) setSaid(`Photo ${to + 1} of ${n}`);
    },
    [n, indexProp, onIndexChange],
  );

  const pickColor = (c: ProductGalleryColor) => {
    if (c.value === color?.value) return;
    if (colorProp === undefined) setColorState(c.value);
    onColorChange?.(c.value);
    setFadeKey((k) => k + 1);
    if (index > c.images.length - 1) setIndex(0);
    const picked = sizes?.find((s) => s.value === sizeValue);
    if (picked && isSoldOut(picked, c.value)) {
      if (sizeProp === undefined) setSizeState(null);
      onSizeChange?.(null);
      setSaid(`${c.label}. ${picked.label} is sold out in ${c.label}, so the size was cleared.`);
    } else setSaid(c.label);
  };

  const pickSize = (s: ProductGallerySize) => {
    if (!color || isSoldOut(s, color.value)) return;
    if (sizeProp === undefined) setSizeState(s.value);
    onSizeChange?.(s.value);
  };

  /* ── Track: tracks a swipe exactly, glides to the current photo otherwise ── */

  const drag = useRef<{ id: number; x0: number; y0: number; moved: boolean; axis: "x" | "y" | null; samples: { x: number; t: number }[] } | null>(null);
  /** 1 when the next photo lies to the right, -1 when it lies to the left (right-to-left). */
  const side = () => (stageRef.current && getComputedStyle(stageRef.current).direction === "rtl" ? -1 : 1);
  const placeTrack = (offsetPx: number, animate: boolean) => {
    const el = trackRef.current;
    if (!el) return;
    el.style.transition = animate && !prefersReducedMotion() ? `transform var(--su-dur-glide, ${MOTION.glide}ms) var(--su-ease-glide, ${EASE.out})` : "none";
    el.style.transform = `translateX(calc(${-index * 100 * side()}% + ${offsetPx}px))`;
  };
  // A track that has just been drawn starts at its photo; only one that was there glides.
  const placed = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (!drag.current?.moved) placeTrack(0, placed.current === fadeKey);
    placed.current = fadeKey;
    // placeTrack reads index from this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, fadeKey]);

  const lensSpring = useRef({ x: 0, y: 0, raf: 0, tx: 0, ty: 0, last: 0 });
  const moveLens = (cx: number, cy: number) => {
    const stage = stageRef.current;
    const lens = lensRef.current;
    const img = images[index];
    if (!stage || !lens || !img) return;
    const r = stage.getBoundingClientRect();
    const x = clamp(cx - r.left, 0, r.width);
    const y = clamp(cy - r.top, 0, r.height);
    lens.style.backgroundImage = `url("${img.src}")`;
    lens.style.backgroundSize = `${r.width * zoom}px ${r.height * zoom}px`;
    lens.style.backgroundPosition = `${-(x * zoom - LENS / 2)}px ${-(y * zoom - LENS / 2)}px`;
    const s = lensSpring.current;
    s.tx = x - LENS / 2;
    s.ty = y - LENS / 2;
    if (prefersReducedMotion() || lens.dataset.on !== "true") {
      s.x = s.tx;
      s.y = s.ty;
      lens.style.transform = `translate(${s.x}px, ${s.y}px)`;
      return;
    }
    if (s.raf) return;
    s.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - s.last);
      s.last = now;
      const k = 1 - Math.exp(-dt / 45);
      s.x += (s.tx - s.x) * k;
      s.y += (s.ty - s.y) * k;
      lens.style.transform = `translate(${s.x}px, ${s.y}px)`;
      if (Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > 0.3) s.raf = requestAnimationFrame(tick);
      else s.raf = 0;
    };
    s.raf = requestAnimationFrame(tick);
  };
  const showLens = (on: boolean) => {
    const lens = lensRef.current;
    if (lens) lens.dataset.on = on ? "true" : "false";
  };
  useEffect(() => () => cancelAnimationFrame(lensSpring.current.raf), []);

  const onStageDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, axis: null, samples: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const onStageMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && magnifier && !drag.current?.moved) moveLens(e.clientX, e.clientY);
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (!d.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (d.axis === "x") {
        d.moved = true;
        showLens(false);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    }
    if (d.axis !== "x") return;
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 10) d.samples.shift();
    if (prefersReducedMotion()) return;
    const back = dx * side();
    const atEdge = (back > 0 && index === 0) || (back < 0 && index === n - 1);
    placeTrack(atEdge ? Math.sign(dx) * rubberBand(Math.abs(dx), 56) : dx, false);
  };
  const onStageUp = (e: ReactPointerEvent<HTMLButtonElement>, cancelled = false) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const w = stageRef.current?.offsetWidth ?? 300;
    const dir = cancelled ? 0 : decideRelease({ offset: e.clientX - d.x0, velocity: releaseVelocity(d.samples, e.timeStamp), size: w, threshold: 0.25 });
    const to = clamp(index - dir * side(), 0, n - 1);
    if (to !== index) setIndex(to, true);
    else placeTrack(0, true);
    // The click that follows a swipe must not open the viewer.
    suppressClick.current = true;
    window.setTimeout(() => (suppressClick.current = false), 0);
  };
  const suppressClick = useRef(false);

  /* ── Viewer ── */

  const flyFrom = () => {
    const stage = stageRef.current;
    const frame = frameRef.current;
    if (!stage || !frame) return null;
    const a = stage.getBoundingClientRect();
    const b = frame.getBoundingClientRect();
    if (!b.width) return null;
    return `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width}, ${a.height / b.height})`;
  };

  const openViewer = () => {
    if (suppressClick.current || !n) return;
    showLens(false);
    setZoomed(false);
    setViewer(true);
    setSaid(`Photo ${index + 1} of ${n}`);
  };

  useLayoutEffect(() => {
    const dlg = dialogRef.current;
    if (!viewer || !dlg) return;
    if (!dlg.open) dlg.showModal();
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    closeRef.current?.focus();
    const from = flyFrom();
    if (prefersReducedMotion()) dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: MOTION.base });
    else if (from && frameRef.current) {
      frameRef.current.animate([{ transform: from, borderRadius: "24px" }, { transform: "none", borderRadius: "12px" }], { duration: MOTION.travel, easing: EASE.glide });
      dlg.animate([{ backgroundColor: "transparent" }, {}], { duration: MOTION.base });
    }
    return () => {
      root.style.overflow = prev;
    };
  }, [viewer]);

  const closing = useRef(false);
  const closeViewer = () => {
    const dlg = dialogRef.current;
    if (!dlg || closing.current) return;
    const done = () => dlg.close();
    const to = flyFrom();
    if (prefersReducedMotion() || !to || !frameRef.current) return done();
    closing.current = true;
    const run = frameRef.current.animate([{ transform: "none" }, { transform: to, borderRadius: "24px" }], { duration: MOTION.slow, easing: EASE.glide, fill: "forwards" });
    dlg.animate([{}, { backgroundColor: "transparent" }], { duration: MOTION.slow, fill: "forwards" });
    run.onfinish = done;
  };

  const panTo = (cx: number, cy: number) => {
    const frame = frameRef.current;
    const img = zoomImgRef.current;
    if (!frame || !img) return;
    const r = frame.getBoundingClientRect();
    const px = clamp((cx - r.left) / r.width, 0, 1);
    const py = clamp((cy - r.top) / r.height, 0, 1);
    img.style.transformOrigin = `${px * 100}% ${py * 100}%`;
  };

  const onViewerKey = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      if (zoomed) setZoomed(false);
      else closeViewer();
      return;
    }
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setZoomed(false);
      setIndex(index + (e.key === "ArrowRight" ? 1 : -1) * side(), true);
    } else if (e.key === "z" || e.key === "+" || e.key === "=") {
      e.preventDefault();
      setZoomed((z) => !z);
    }
  };

  const img = images[index];
  const thumbs = n > 1;
  const soldNote = color && sizes?.filter((s) => isSoldOut(s, color.value)).map((s) => s.label);

  return (
    <div data-slot="product-gallery" role="group" aria-label={label} className={cn("@container w-full", className)}>
      <div className="grid gap-6 @min-[680px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] @min-[680px]:gap-8">
        {/* Media (stacked: kept to a readable column so the photo never fills a tall screen) */}
        <div className="mx-auto w-full max-w-[440px] min-w-0 @min-[680px]:max-w-none">
          <button
            ref={stageRef}
            id={mainId}
            type="button"
            aria-label={img ? `${img.alt}, photo ${index + 1} of ${n}. Open full screen` : label}
            aria-roledescription="photo"
            onClick={openViewer}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                setIndex(index + (e.key === "ArrowRight" ? 1 : -1) * side(), true);
              }
            }}
            onPointerEnter={(e) => e.pointerType === "mouse" && magnifier && showLens(true)}
            onPointerLeave={() => showLens(false)}
            onPointerDown={onStageDown}
            onPointerMove={onStageMove}
            onPointerUp={(e) => onStageUp(e)}
            onPointerCancel={(e) => onStageUp(e, true)}
            style={{ aspectRatio }}
            className={cn("group relative block w-full touch-pan-y overflow-hidden rounded-2xl border border-border bg-muted select-none", magnifier ? "[@media(hover:hover)]:cursor-zoom-in" : "cursor-pointer", focusRing)}
          >
            <div ref={trackRef} key={fadeKey} className="flex size-full will-change-transform motion-safe:animate-[su-product-gallery-in_var(--su-dur-slow,280ms)_var(--su-ease-out,ease-out)]" style={{ transform: `translateX(${-index * 100}%)` }}>
              {images.map((im, i) => (
                <img key={im.src} src={im.src} srcSet={im.srcSet} alt="" draggable={false} decoding="async" loading={i === index ? "eager" : "lazy"} className="size-full shrink-0 object-cover" />
              ))}
            </div>
            {magnifier && (
              <div
                ref={lensRef}
                aria-hidden
                data-on="false"
                style={{ width: LENS, height: LENS } as CSSProperties}
                className="pointer-events-none absolute top-0 left-0 rounded-full border-2 border-background bg-muted bg-no-repeat opacity-0 shadow-xl ring-1 ring-border transition-opacity duration-(--su-dur-fast) data-[on=true]:opacity-100 [@media(hover:none)]:hidden"
              />
            )}
            <span aria-hidden className="absolute right-3 bottom-3 inline-flex size-8 items-center justify-center rounded-full bg-background/85 text-foreground opacity-0 shadow-sm backdrop-blur-md transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100">
              <svg {...G}>
                <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" />
              </svg>
            </span>
            {thumbs && (
              <span aria-hidden className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 [@media(hover:hover)]:hidden">
                {images.map((im, i) => (
                  <span key={im.src} className={cn("h-1.5 rounded-full bg-background/90 shadow-sm transition-[width,opacity] duration-(--su-dur-fast)", i === index ? "w-4" : "w-1.5 opacity-60")} />
                ))}
              </span>
            )}
          </button>

          {thumbs && (
            <div
              role="tablist"
              aria-label="Photos"
              className="mt-3 flex gap-2 overflow-x-auto p-0.5 [scrollbar-width:none]"
              onKeyDown={(e) => {
                const to = roveKey(e, n, index, () => true);
                if (to === null) return;
                e.preventDefault();
                setIndex(to, true);
                thRefs.current[to]?.focus();
              }}
            >
              {images.map((im, i) => (
                <button
                  key={im.src}
                  ref={(el) => {
                    thRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-controls={mainId}
                  aria-label={im.alt}
                  tabIndex={i === index ? 0 : -1}
                  onClick={() => setIndex(i, true)}
                  style={{ aspectRatio }}
                  className={cn("w-14 shrink-0 overflow-hidden rounded-lg border bg-muted transition-[border-color,opacity] duration-(--su-dur-fast)", i === index ? "border-foreground" : "border-border opacity-70 hover:opacity-100", focusRing)}
                >
                  <img src={im.src} srcSet={im.srcSet} alt="" draggable={false} decoding="async" loading="lazy" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="mx-auto flex w-full max-w-[440px] min-w-0 flex-col gap-5 @min-[680px]:max-w-none">
          {header}
          {colors.length > 1 && (
            <div>
              <p id={`${uid}-colour`} className="text-sm text-muted-foreground">
                Colour <span className="ml-1 font-medium text-foreground">{color?.label}</span>
                {color?.soldOut && <span className="ml-1">· sold out</span>}
              </p>
              <div
                role="radiogroup"
                aria-labelledby={`${uid}-colour`}
                className="mt-2 flex flex-wrap gap-2"
                onKeyDown={(e) => {
                  const at = colors.findIndex((c) => c.value === color?.value);
                  const to = roveKey(e, colors.length, at, () => true);
                  const c = to !== null ? colors[to] : undefined;
                  if (!c || to === null) return;
                  e.preventDefault();
                  pickColor(c);
                  swRefs.current[to]?.focus();
                }}
              >
                {colors.map((c, i) => {
                  const on = c.value === color?.value;
                  return (
                    <button
                      key={c.value}
                      ref={(el) => {
                        swRefs.current[i] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-label={c.soldOut ? `${c.label}, sold out` : c.label}
                      tabIndex={on ? 0 : -1}
                      onClick={() => pickColor(c)}
                      className={cn("relative inline-flex size-9 items-center justify-center rounded-full border transition-[border-color,transform] duration-(--su-dur-fast) active:scale-95 motion-reduce:transition-none", on ? "border-foreground" : "border-transparent hover:border-border", focusRing)}
                    >
                      <span className="size-7 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]" style={{ background: c.swatch }} />
                      {c.soldOut && <span aria-hidden className="absolute h-px w-8 rotate-45 bg-foreground/60" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {sizes && sizes.length > 0 && color && (
            <div>
              <p id={`${uid}-size`} className="text-sm text-muted-foreground">
                Size <span className="ml-1 font-medium text-foreground">{sizes.find((s) => s.value === sizeValue)?.label ?? "Pick one"}</span>
              </p>
              <div
                role="radiogroup"
                aria-labelledby={`${uid}-size`}
                className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2"
                onKeyDown={(e) => {
                  const ok = (i: number) => !!sizes[i] && !isSoldOut(sizes[i], color.value);
                  // From the option that has focus (with nothing picked yet, that is the first one on sale).
                  const at = szRefs.current.findIndex((el) => el === document.activeElement);
                  const to = roveKey(e, sizes.length, at, ok);
                  const s = to !== null ? sizes[to] : undefined;
                  if (!s || to === null) return;
                  e.preventDefault();
                  pickSize(s);
                  szRefs.current[to]?.focus();
                }}
              >
                {sizes.map((s, i) => {
                  const out = isSoldOut(s, color.value);
                  const on = s.value === sizeValue;
                  const firstFree = sizes.findIndex((x) => !isSoldOut(x, color.value));
                  const stop = sizeValue === null || !sizes.some((x) => x.value === sizeValue) ? i === firstFree : on;
                  return (
                    <button
                      key={s.value}
                      ref={(el) => {
                        szRefs.current[i] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      aria-disabled={out || undefined}
                      aria-label={out ? `${s.label}, sold out in ${color.label}` : s.label}
                      tabIndex={stop ? 0 : -1}
                      onClick={() => pickSize(s)}
                      className={cn(
                        "h-10 rounded-full border px-3 text-sm transition-colors duration-(--su-dur-fast) motion-reduce:transition-none",
                        on ? "border-foreground bg-foreground text-background" : "border-border bg-background text-foreground hover:bg-muted",
                        out && "cursor-not-allowed border-dashed bg-muted/50 text-muted-foreground line-through hover:bg-muted/50",
                        focusRing,
                      )}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
              {soldNote && soldNote.length > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {soldNote.length === sizes.length ? `Every size is sold out in ${color.label}.` : `Out of stock in ${color.label}: ${soldNote.join(", ")}.`}
                </p>
              )}
            </div>
          )}
          {footer}
        </div>
      </div>

      {viewer && img && (
        <dialog
          ref={dialogRef}
          aria-label={`${label}, photo ${index + 1} of ${n}`}
          onKeyDown={onViewerKey}
          onCancel={(e) => e.preventDefault()}
          onClose={() => {
            // Every way out ends here, including a close the browser forces.
            closing.current = false;
            setViewer(false);
            setZoomed(false);
            stageRef.current?.focus({ preventScroll: true });
          }}
          className="fixed inset-0 m-0 flex h-dvh max-h-none w-screen max-w-none flex-col items-center justify-center bg-background/95 p-3 text-foreground backdrop:bg-transparent sm:p-12"
        >
          <div className="absolute top-3 right-3 flex gap-2 sm:top-5 sm:right-5">
            <button type="button" className={ROUND} aria-pressed={zoomed} aria-label={zoomed ? "Zoom out" : "Zoom in"} onClick={() => setZoomed((z) => !z)}>
              <svg {...G}>
                <circle cx="7" cy="7" r="4.5" />
                <path d="m10.5 10.5 3 3" />
                {!zoomed && <path d="M7 5v4" />}
                <path d="M5 7h4" />
              </svg>
            </button>
            <button ref={closeRef} type="button" className={ROUND} aria-label="Close" onClick={closeViewer}>
              <svg {...G}>
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          </div>
          <div
            ref={frameRef}
            style={{ aspectRatio, width: `min(100%, calc((100dvh - 9rem) * ${aspectRatio}))` }}
            onClick={(e) => {
              panTo(e.clientX, e.clientY);
              setZoomed((z) => !z);
            }}
            onPointerMove={(e) => zoomed && panTo(e.clientX, e.clientY)}
            className={cn("relative overflow-hidden rounded-xl bg-muted shadow-2xl", zoomed ? "cursor-zoom-out" : "cursor-zoom-in")}
          >
            <img
              ref={zoomImgRef}
              src={img.src}
              srcSet={img.srcSet}
              alt={img.alt}
              draggable={false}
              className="size-full object-cover transition-transform duration-(--su-dur-glide,410ms) ease-(--su-ease-glide) motion-reduce:transition-none"
              style={{ transform: zoomed ? `scale(${zoom})` : "none" }}
            />
          </div>
          {thumbs && (
            <div className="mt-3 flex items-center gap-3">
              <button type="button" className={ROUND} aria-label="Previous photo" aria-disabled={index === 0 || undefined} onClick={() => index > 0 && setIndex(index - 1, true)}>
                <svg {...G}>
                  <path d="M10 3.5 5.5 8l4.5 4.5" />
                </svg>
              </button>
              <span className="min-w-12 text-center text-sm text-muted-foreground tabular-nums" aria-hidden>
                {index + 1} / {n}
              </span>
              <button type="button" className={ROUND} aria-label="Next photo" aria-disabled={index === n - 1 || undefined} onClick={() => index < n - 1 && setIndex(index + 1, true)}>
                <svg {...G}>
                  <path d="M6 3.5 10.5 8 6 12.5" />
                </svg>
              </button>
            </div>
          )}
          <p role="status" aria-live="polite" className="sr-only">
            {said}
          </p>
        </dialog>
      )}
      {!viewer && (
        <p role="status" aria-live="polite" className="sr-only">
          {said}
        </p>
      )}
    </div>
  );
}
