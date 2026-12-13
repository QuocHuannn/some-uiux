"use client";
/* Adapted from pqoqubbw/zriz (MIT, © 2026 Dmytro) packages/core/src/cropper.ts and packages/react/src @44da58c. */
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */

import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { SegmentedControl } from "../segmented-control";
import { Slider } from "../slider";
import {
  DEFAULT_CROP,
  STRAIGHTEN_LIMIT,
  clampCenter,
  coverScale,
  cropAngle,
  cropToBlob,
  cropToCanvas,
  fitFrame,
  imageTransform,
  screenToImage,
  turnedAspect,
  type CropExportOptions,
  type CropValue,
  type Size,
} from "./image-cropper-utils";

export { DEFAULT_CROP, cropToBlob, cropToCanvas, cropSourceSize, type CropValue, type CropExportOptions } from "./image-cropper-utils";

export interface CropAspect {
  label: string;
  /** Width over height; "original" follows the image (after quarter turns). */
  value: number | "original";
}

export const DEFAULT_ASPECTS: CropAspect[] = [
  { label: "Original", value: "original" },
  { label: "Square", value: 1 },
  { label: "4:5", value: 4 / 5 },
  { label: "16:9", value: 16 / 9 },
];

export interface ImageCropperHandle {
  /** The crop as a Blob (PNG by default). The image must be same-origin or served with CORS. */
  toBlob: (options?: CropExportOptions) => Promise<Blob>;
  toCanvas: (options?: CropExportOptions) => HTMLCanvasElement | null;
  reset: () => void;
}

export interface ImageCropperProps {
  src: string;
  /** What the image shows; names the crop area. */
  alt: string;
  value?: CropValue;
  defaultValue?: Partial<CropValue>;
  /** Every change, while dragging too. */
  onValueChange?: (value: CropValue) => void;
  /** Once a gesture, key press or button press ends. */
  onValueCommit?: (value: CropValue) => void;
  /** Frame width over height, or "original". Controlled; without it the preset bar picks. */
  aspect?: number | "original";
  defaultAspect?: number | "original";
  onAspectChange?: (aspect: number | "original") => void;
  /** Presets shown above the image. An empty list hides the bar. */
  aspects?: CropAspect[];
  /** "circle" masks the frame round (avatars). Exports stay rectangular. */
  shape?: "rect" | "circle";
  /** Largest zoom over the fill size. Default 4. */
  maxZoom?: number;
  /** Show the straighten and zoom sliders and the turn, flip and reset buttons. Default true. */
  controls?: boolean;
  /** Height of the stage, px. Default 320. */
  height?: number;
  disabled?: boolean;
  /** CORS mode for the image, needed to export a cross-origin image. */
  crossOrigin?: "anonymous" | "use-credentials";
  ref?: Ref<ImageCropperHandle>;
  className?: string;
}

const G = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PAD = 20;
const ratio = (a: number | "original", image: Size | null, turns: number) => (a === "original" ? (image ? turnedAspect(image, turns) : 4 / 3) : a);
const deg = (v: number) => `${v > 0 ? "+" : ""}${Math.round(v * 10) / 10}°`;

/**
 * A photo crop where the frame stays still and the image moves under it: drag to pan, pinch, wheel or slide
 * to zoom, straighten by a few degrees, turn by quarters and flip. The image always fills the frame, whatever
 * the angle, and the crop exports at source resolution through the same transform the preview draws.
 */
export function ImageCropper({
  src,
  alt,
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommit,
  aspect: aspectProp,
  defaultAspect = "original",
  onAspectChange,
  aspects = DEFAULT_ASPECTS,
  shape = "rect",
  maxZoom = 4,
  controls = true,
  height = 320,
  disabled = false,
  crossOrigin,
  ref,
  className,
}: ImageCropperProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const helpId = useId();
  const [inner, setInner] = useState<CropValue>({ ...DEFAULT_CROP, ...defaultValue });
  const raw = valueProp ?? inner;
  const [innerAspect, setInnerAspect] = useState<number | "original">(defaultAspect);
  const aspectChoice = aspectProp ?? innerAspect;
  const [image, setImage] = useState<Size | null>(null);
  const [failed, setFailed] = useState(false);
  const [box, setBox] = useState<Size>({ width: 0, height: 0 });
  const [active, setActive] = useState<"pan" | "straighten" | null>(null);
  const [announce, setAnnounce] = useState("");
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ start: CropValue; x: number; y: number; dist: number; mid: { x: number; y: number } } | null>(null);

  const [prevSrc, setPrevSrc] = useState(src);
  if (prevSrc !== src) {
    setPrevSrc(src);
    setImage(null);
    setFailed(false);
  }

  const aspect = ratio(aspectChoice, image, raw.turns);
  const frame = fitFrame(box, aspect, PAD);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ width: e.contentRect.width, height: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const normalize = (next: CropValue): CropValue => {
    const z = Math.min(maxZoom, Math.max(1, next.zoom));
    const n = { ...next, zoom: z, straighten: Math.max(-STRAIGHTEN_LIMIT, Math.min(STRAIGHTEN_LIMIT, next.straighten)) };
    if (!image || !frame.width) return n;
    const a = fitFrame(box, ratio(aspectChoice, image, n.turns), PAD);
    return clampCenter(n, image, a, coverScale(image, a, cropAngle(n)) * z);
  };
  // Shown clamped, so a resize or a new aspect never leaves an empty corner; the clamp is saved on the next change.
  const v = normalize(raw);
  const angle = cropAngle(v);
  const base = image && frame.width ? coverScale(image, frame, angle) : 0;
  const scale = base * v.zoom;
  const set = (next: CropValue, commit = false) => {
    const n = normalize(next);
    if (!valueProp) setInner(n);
    onValueChange?.(n);
    if (commit) onValueCommit?.(n);
  };

  const reset = () => {
    set({ ...DEFAULT_CROP }, true);
    setAnnounce("Crop reset.");
  };
  useImperativeHandle(ref, () => ({
    toBlob: (o) => (imgRef.current && image ? cropToBlob(imgRef.current, v, aspect, o) : Promise.reject(new Error("Image not loaded."))),
    toCanvas: (o) => (imgRef.current && image ? cropToCanvas(imgRef.current, v, aspect, o) : null),
    reset,
  }));

  /* ── Gestures: one pointer pans, two pinch-zoom around their midpoint ── */

  const zoomAt = (from: CropValue, zoom: number, px: number, py: number) => {
    // Keep the image point under (px, py) — relative to the frame centre — where it is.
    if (!image || !base) return { ...from, zoom };
    const z = Math.min(maxZoom, Math.max(1, zoom));
    const a = screenToImage(px, py, cropAngle(from), base * from.zoom, image);
    const b = screenToImage(px, py, cropAngle(from), base * z, image);
    return { ...from, zoom: z, x: from.x + a.x - b.x, y: from.y + a.y - b.y };
  };
  const local = (e: { clientX: number; clientY: number }) => {
    const r = stageRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || !image || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, local(e));
    const pts = [...pointers.current.values()];
    const mid = pts.length > 1 ? { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 } : pts[0];
    const dist = pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0;
    gesture.current = { start: v, x: mid.x, y: mid.y, dist, mid };
    setActive("pan");
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || !pointers.current.has(e.pointerId) || !image) return;
    pointers.current.set(e.pointerId, local(e));
    const pts = [...pointers.current.values()];
    const mid = pts.length > 1 ? { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 } : pts[0];
    let next = g.start;
    if (pts.length > 1 && g.dist) next = zoomAt(next, g.start.zoom * (Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) / g.dist), g.mid.x, g.mid.y);
    const d = screenToImage(mid.x - g.x, mid.y - g.y, angle, base * next.zoom, image);
    set({ ...next, x: next.x - d.x, y: next.y - d.y });
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(e.pointerId)) return;
    if (pointers.current.size) {
      // One finger lifted from a pinch: keep panning from here.
      const p = [...pointers.current.values()][0];
      gesture.current = { start: v, x: p.x, y: p.y, dist: 0, mid: p };
      return;
    }
    gesture.current = null;
    setActive(null);
    onValueCommit?.(v);
  };

  // Wheel / trackpad pinch zoom around the pointer. Non-passive, so the page does not scroll.
  const wheelRef = useRef<(e: WheelEvent) => void>(() => {});
  useEffect(() => {
    wheelRef.current = (e: WheelEvent) => {
      if (disabled || !image) return;
      e.preventDefault();
      const p = local(e);
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025));
      set(zoomAt(v, v.zoom * factor, p.x, p.y), true);
    };
  });
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const h = (e: WheelEvent) => wheelRef.current(e);
    el.addEventListener("wheel", h, { passive: false });
    return () => el.removeEventListener("wheel", h);
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || !image) return;
    const step = e.shiftKey ? 40 : 8;
    const move = (dx: number, dy: number) => {
      // Arrows move the image the way they point, as if dragged.
      const d = screenToImage(dx, dy, angle, scale, image);
      return { ...v, x: v.x - d.x, y: v.y - d.y };
    };
    const map: Record<string, () => CropValue> = {
      ArrowLeft: () => move(-step, 0),
      ArrowRight: () => move(step, 0),
      ArrowUp: () => move(0, -step),
      ArrowDown: () => move(0, step),
      "+": () => ({ ...v, zoom: v.zoom * 1.1 }),
      "=": () => ({ ...v, zoom: v.zoom * 1.1 }),
      "-": () => ({ ...v, zoom: v.zoom / 1.1 }),
      "[": () => ({ ...v, straighten: v.straighten - 1 }),
      "]": () => ({ ...v, straighten: v.straighten + 1 }),
      "0": () => ({ ...DEFAULT_CROP }),
    };
    const f = map[e.key];
    if (!f) return;
    e.preventDefault();
    const n = normalize(f());
    set(n, true);
    if (e.key === "+" || e.key === "=" || e.key === "-") setAnnounce(`Zoom ${Math.round(n.zoom * 100)}%`);
    else if (e.key === "[" || e.key === "]") setAnnounce(`Straighten ${deg(n.straighten)}`);
    else if (e.key === "0") setAnnounce("Crop reset.");
  };

  const turn = () => {
    const turns = (((v.turns + 3) % 4) as CropValue["turns"]);
    set({ ...v, turns }, true);
    setAnnounce(`Turned left. ${turns * 90 ? `${(4 - turns) * 90}° left` : "Upright"}.`);
  };
  const flip = () => {
    set({ ...v, flipped: !v.flipped, x: -v.x }, true);
    setAnnounce(v.flipped ? "Flip off." : "Flipped.");
  };

  const pristine = v.x === 0 && v.y === 0 && v.zoom === 1 && v.straighten === 0 && v.turns === 0 && !v.flipped;
  const showGrid = active !== null;

  return (
    <div className={cn("flex w-full flex-col gap-3", className)}>
      {aspects.length > 0 && (
        <SegmentedControl
          aria-label="Aspect ratio"
          size="sm"
          className="self-center"
          disabled={disabled}
          value={String(aspects.findIndex((a) => a.value === aspectChoice))}
          onValueChange={(i) => {
            const a = aspects[Number(i)]?.value ?? "original";
            if (aspectProp === undefined) setInnerAspect(a);
            onAspectChange?.(a);
          }}
          options={aspects.map((a, i) => ({ value: String(i), label: a.label }))}
        />
      )}

      <div
        ref={stageRef}
        role="group"
        aria-roledescription="crop area"
        aria-label={`Crop ${alt}`}
        aria-describedby={helpId}
        aria-disabled={disabled || undefined}
        tabIndex={disabled ? -1 : 0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        data-active={active ?? undefined}
        className={cn(
          "relative touch-none select-none overflow-hidden rounded-xl border bg-muted",
          !disabled && image && (active ? "cursor-grabbing" : "cursor-grab"),
          disabled && "opacity-60",
          focusRing,
        )}
        style={{ height }}
      >
        <img
          ref={(el) => {
            imgRef.current = el;
            // A cached image can finish loading before hydration attaches onLoad.
            if (el?.complete && el.naturalWidth && !image) setImage({ width: el.naturalWidth, height: el.naturalHeight });
          }}
          src={src}
          alt=""
          crossOrigin={crossOrigin}
          draggable={false}
          onLoad={(e) => setImage({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
          onError={() => setFailed(true)}
          className={cn("pointer-events-none absolute left-1/2 top-1/2 max-w-none origin-top-left", !image && "invisible")}
          style={{
            width: image?.width,
            height: image?.height,
            transform: image && scale ? imageTransform(v, image, scale) : undefined,
            transition: active ? "none" : "transform var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1))",
          }}
        />

        {image && frame.width > 0 && (
          <div
            aria-hidden="true"
            className={cn("pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2", shape === "circle" ? "rounded-full" : "rounded-[2px]")}
            style={{
              width: frame.width,
              height: frame.height,
              boxShadow: "0 0 0 1px rgb(255 255 255 / 0.85), 0 0 0 9999px rgb(0 0 0 / 0.55)",
              transition: "width var(--su-dur,180ms) var(--su-ease-out), height var(--su-dur,180ms) var(--su-ease-out)",
            }}
          >
            <div
              className={cn(
                "absolute inset-0 overflow-hidden opacity-0 transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none",
                shape === "circle" && "rounded-full",
                showGrid && "opacity-100",
              )}
            >
              {[1, 2].map((n) => (
                <span key={`v${n}`} className="absolute inset-y-0 w-px bg-white/45" style={{ left: `${(n * 100) / 3}%` }} />
              ))}
              {[1, 2].map((n) => (
                <span key={`h${n}`} className="absolute inset-x-0 h-px bg-white/45" style={{ top: `${(n * 100) / 3}%` }} />
              ))}
            </div>
            {shape === "rect" &&
              ["left-0 top-0 border-l-[3px] border-t-[3px]", "right-0 top-0 border-r-[3px] border-t-[3px]", "bottom-0 left-0 border-b-[3px] border-l-[3px]", "bottom-0 right-0 border-b-[3px] border-r-[3px]"].map((c) => (
                <span key={c} className={cn("absolute -m-[3px] size-4 border-white", c)} />
              ))}
          </div>
        )}

        {!image && !failed && <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-muted motion-reduce:animate-none" />}
        {failed && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center">
            <div className="flex flex-col items-center gap-1">
              <span className="text-[13.5px] font-medium">Image unavailable</span>
              <span className="text-[12.5px] text-muted-foreground">The file could not be loaded.</span>
            </div>
          </div>
        )}
      </div>

      <p id={helpId} className="sr-only">
        Drag or use the arrow keys to move the image, plus and minus to zoom, square brackets to straighten, zero to reset.
      </p>
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>

      {controls && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
            <StraightenDial
              value={v.straighten}
              disabled={disabled || !image}
              onChange={(n) => {
                setActive("straighten");
                set({ ...v, straighten: n });
              }}
              onCommit={(n) => {
                setActive(null);
                set({ ...v, straighten: n }, true);
              }}
            />
            <Slider
              label="Zoom"
              size="sm"
              min={1}
              max={maxZoom}
              step={0.01}
              largeStep={0.25}
              disabled={disabled || !image}
              value={v.zoom}
              formatValue={(z) => `${Math.round(z * 100)}%`}
              onValueChange={(z) => set(zoomAt(v, z, 0, 0))}
              onValueCommit={(z) => set(zoomAt(v, z, 0, 0), true)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={disabled || !image}
              onClick={turn}
              icon={
                <svg {...G}>
                  <path d="M3.25 6.5A5 5 0 1 1 3 9.5" />
                  <path d="M3 3v3.5h3.5" />
                </svg>
              }
            >
              Rotate
            </Button>
            <Button
              size="sm"
              variant="secondary"
              aria-pressed={v.flipped}
              disabled={disabled || !image}
              onClick={flip}
              icon={
                <svg {...G}>
                  <path d="M8 1.75v12.5" strokeDasharray="1.5 2" />
                  <path d="M5.75 4.25 2 12h3.75zM10.25 4.25 14 12h-3.75z" />
                </svg>
              }
            >
              Flip
            </Button>
            <Button size="sm" variant="ghost" className="ml-auto" disabled={disabled || pristine} onClick={reset}>
              Reset
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * A ruler that fills from 0 toward the angle, like a photo editor's straighten dial. A native range input sits on top,
 * so it keeps arrow keys (0.5°), PageUp/PageDown (5°), Home/End and the screen-reader value.
 */
function StraightenDial({ value, disabled, onChange, onCommit }: { value: number; disabled?: boolean; onChange: (v: number) => void; onCommit: (v: number) => void }) {
  const id = useId();
  const pct = ((value + STRAIGHTEN_LIMIT) / (STRAIGHTEN_LIMIT * 2)) * 100;
  const from = Math.min(50, pct);
  const width = Math.abs(pct - 50);
  return (
    <div className={cn("flex w-full flex-col gap-2", disabled && "opacity-50")}>
      <div className="flex items-baseline justify-between gap-3 text-[13px]">
        <label htmlFor={id} className="font-medium">
          Straighten
        </label>
        <output aria-hidden="true" className="tabular-nums text-muted-foreground">
          {deg(value)}
        </output>
      </div>
      <div className="group/dial relative flex h-5 items-center px-[7px]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-[7px] top-1/2 h-4 -translate-y-1/2">
          {Array.from({ length: 19 }, (_, n) => (
            <span
              key={n}
              className={cn("absolute top-1/2 w-px -translate-x-1/2 -translate-y-1/2 bg-muted-foreground/40", n % 9 === 0 ? "h-3 bg-muted-foreground/70" : "h-1.5")}
              style={{ left: `${(n / 18) * 100}%` }}
            />
          ))}
          <span className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary" style={{ left: `${from}%`, width: `${width}%` }} />
          <span
            className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-border bg-background shadow-[0_1px_3px_rgb(0_0_0/0.25)] group-has-focus-visible/dial:outline-2 group-has-focus-visible/dial:outline-offset-2 group-has-focus-visible/dial:outline-ring group-has-focus-visible/dial:outline-solid"
            style={{ left: `${pct}%` }}
          />
        </div>
        <input
          id={id}
          type="range"
          min={-STRAIGHTEN_LIMIT}
          max={STRAIGHTEN_LIMIT}
          step={0.5}
          value={value}
          disabled={disabled}
          aria-valuetext={`${Math.abs(value)} degrees ${value < 0 ? "left" : value > 0 ? "right" : ""}`.trim()}
          onChange={(e) => onChange(Number(e.target.value))}
          onPointerUp={(e) => onCommit(Number(e.currentTarget.value))}
          onKeyUp={(e) => onCommit(Number(e.currentTarget.value))}
          onDoubleClick={() => onCommit(0)}
          className="relative h-full w-full cursor-pointer appearance-none bg-transparent opacity-0 outline-none disabled:cursor-default"
        />
      </div>
    </div>
  );
}

export default ImageCropper;
