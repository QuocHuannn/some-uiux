"use client";
/** @registry name="avatar-upload" type="ui" title="Avatar Upload" description="Change a profile picture where it is shown: the circle opens into a framing stage for dragging and pinch-zoom, then shrinks back to upload under a progress ring, with inline errors, retry and an initials fallback." */
/**
 * Avatar Upload: no separate dialog, the avatar itself is where the photo is chosen, framed and sent. A pick or a drop
 * enlarges the circle into a framing stage; Save returns it to avatar size, where a progress ring tracks the upload
 * until the new picture takes over. Each failure (format, size, unreadable file, network) is reported right there.
 */
/* eslint-disable @next/next/no-img-element -- the kit is framework-neutral; photos are local object URLs or the caller's URL */
import { useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, createSpring, prefersReducedMotion, rubberBand, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import {
  CENTRED,
  DEFAULT_ACCEPT,
  DEFAULT_MAX_SIZE,
  MAX_ZOOM,
  MIN_ZOOM,
  checkFile,
  clampCrop,
  coverSize,
  exportCrop,
  formatBytes,
  initialsOf,
  panLimits,
  photoTransform,
  typeList,
  zoomAround,
  type AvatarUploadError,
  type Crop,
} from "./avatar-upload-utils";

export { checkFile, initialsOf, type AvatarUploadError, type AvatarUploadErrorCode } from "./avatar-upload-utils";

export interface AvatarUploadContext {
  /** Fraction sent so far, 0 to 1; drives the ring. Before the first call the ring just spins. */
  onProgress: (fraction: number) => void;
  /** Aborts when the person cancels the upload or the component unmounts. */
  signal: AbortSignal;
  /** The file as picked or dropped, before cropping. */
  file: File;
}

export interface AvatarUploadHandle {
  /** Opens the file picker. */
  open: () => void;
  /** Hand over a File from elsewhere (paste, camera); it is validated like a drop, then framed. */
  selectFile: (file: File) => void;
}

export interface AvatarUploadProps {
  /** The person's name: initials when there is no photo, and part of the accessible names. */
  name: string;
  /** The current photo. Changing it replaces the one shown. */
  src?: string | null;
  /**
   * Sends the framed square. Its promise may return the saved file's address (shown once loaded); returning nothing
   * keeps the local picture. A rejection's Error message is printed verbatim next to Try again.
   */
  onUpload: (image: Blob, context: AvatarUploadContext) => Promise<string | void>;
  /** Called after Remove. Without it there is no Remove button. */
  onRemove?: () => void;
  /** Every error shown, for logging. */
  onError?: (error: AvatarUploadError) => void;
  /** Accepted MIME types. Default PNG, JPEG and WebP. */
  accept?: string[];
  /** Largest file in bytes, checked before the image is read. Default 5 MB. */
  maxSize?: number;
  /** Avatar diameter at rest, in px. Default 88. The crop circle is 184px. */
  size?: number;
  /** Pixel width and height of the exported square. Default 512. */
  outputSize?: number;
  /** Heading beside the avatar; it also names the group. Default "Profile photo". */
  label?: string;
  /** Helper text under the label. Default: the accepted types and the size limit. */
  hint?: ReactNode;
  disabled?: boolean;
  /**
   * How the upload shows its progress. "ring" (default): a ring fills around the dimmed photo. "dither": the photo
   * itself is the progress, drawn as a two-tone ordered dither that fills in with real colour, cell by cell, as the
   * bytes go out. An upload that reports no progress keeps the spinning ring either way.
   */
  progressStyle?: "ring" | "dither";
  className?: string;
  style?: CSSProperties;
  ref?: Ref<AvatarUploadHandle>;
}

type Phase = "idle" | "crop" | "uploading" | "failed";

const STAGE = 232;
const RING_GAP = 0.84;
const G = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Camera = ({ className }: { className?: string }) => (
  <svg {...G} className={className}>
    <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h1.2l1-1.5h3.6l1 1.5H12a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 12 13H4a1.5 1.5 0 0 1-1.5-1.5z" />
    <circle cx="8" cy="8.25" r="2.25" />
  </svg>
);
const Alert = () => (
  <svg {...G} className="mt-[3px] size-3.5 shrink-0">
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3.4M8 10.9v.1" />
  </svg>
);
const Minus = () => (
  <svg {...G}>
    <path d="M4 8h8" />
  </svg>
);
const Plus = () => (
  <svg {...G}>
    <path d="M4 8h8M8 4v8" />
  </svg>
);

interface Source {
  url: string;
  file: File;
  img: HTMLImageElement;
  natural: { width: number; height: number };
}

export function AvatarUpload({
  name,
  src = null,
  onUpload,
  onRemove,
  onError,
  accept = DEFAULT_ACCEPT,
  maxSize = DEFAULT_MAX_SIZE,
  size = 88,
  outputSize = 512,
  label = "Profile photo",
  hint,
  disabled = false,
  progressStyle = "ring",
  className,
  style,
  ref,
}: AvatarUploadProps) {
  const ids = { label: useId(), hint: useId(), help: useId() };
  const [phase, setPhase] = useState<Phase>("idle");
  const [shown, setShown] = useState<string | null>(src);
  const [srcFor, setSrcFor] = useState(src);
  const [broken, setBroken] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [source, setSource] = useState<Source | null>(null);
  const [pending, setPending] = useState<{ blob: Blob; url: string; file: File } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [dragOver, setDragOver] = useState(false);
  const [moving, setMoving] = useState(false);
  const [settle, setSettle] = useState(0);

  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  const circle = useRef<HTMLDivElement>(null);
  const tint = useRef<HTMLDivElement>(null);
  const dimImg = useRef<HTMLImageElement>(null);
  const clipImg = useRef<HTMLImageElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const settleRing = useRef<HTMLSpanElement>(null);
  const ditherCanvas = useRef<HTMLCanvasElement>(null);
  const crop = useRef<Crop>(CENTRED);
  const owned = useRef(new Set<string>());
  const abort = useRef<AbortController | null>(null);
  const token = useRef(0);
  const flipFrom = useRef<DOMRect | null>(null);
  const focusAction = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const raw = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const back = useRef<SpringHandle | null>(null);
  const lastStep = useRef(-1);

  // A new `src` from outside replaces what is shown (adjusted during render, not in an effect).
  if (srcFor !== src) {
    setSrcFor(src);
    setShown(src);
  }

  const release = (url: string | null | undefined) => {
    if (url && owned.current.has(url)) {
      owned.current.delete(url);
      URL.revokeObjectURL(url);
    }
  };
  const own = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    owned.current.add(url);
    return url;
  };

  // Revoke what is no longer shown once React has let go of it; everything on unmount.
  const prevShown = useRef(shown);
  useEffect(() => {
    if (prevShown.current !== shown) release(prevShown.current);
    prevShown.current = shown;
  }, [shown]);
  useEffect(() => {
    const set = owned.current;
    return () => {
      abort.current?.abort();
      back.current?.stop();
      set.forEach((u) => URL.revokeObjectURL(u));
      set.clear();
    };
  }, []);

  const fail = (error: AvatarUploadError) => {
    setMessage(error.message);
    setAnnounce(error.message);
    onError?.(error);
  };

  const go = (next: Phase, focus = true) => {
    flipFrom.current = circle.current?.getBoundingClientRect() ?? null;
    focusAction.current = focus;
    setPhase(next);
  };

  const selectFile = async (file: File) => {
    if (disabled || phase === "uploading" || phase === "crop") return;
    const t = ++token.current;
    const error = checkFile(file, accept, maxSize);
    if (error) return fail(error);
    const url = own(file);
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
    } catch {
      release(url);
      if (t === token.current) fail({ code: "decode", message: "That image couldn't be read. Try another file." });
      return;
    }
    if (t !== token.current) return release(url);
    if (pending) release(pending.url);
    setPending(null);
    setProgress(null);
    crop.current = CENTRED;
    raw.current = { x: 0, y: 0 };
    setZoom(1);
    setMessage(null);
    setAnnounce("Photo loaded. Crop it, then save.");
    setSource({ url, file, img, natural: { width: img.naturalWidth || 1, height: img.naturalHeight || 1 } });
    go("crop", false);
  };

  const open = () => {
    if (disabled || phase === "uploading" || phase === "crop") return;
    input.current?.click();
  };

  useImperativeHandle(ref, () => ({ open, selectFile: (f: File) => void selectFile(f) }));

  const upload = async (blob: Blob, file: File, previewUrl: string) => {
    abort.current?.abort();
    const ac = new AbortController();
    abort.current = ac;
    const t = ++token.current;
    lastStep.current = -1;
    setProgress(null);
    setMessage(null);
    setAnnounce("Uploading photo");
    const onProgress = (fraction: number) => {
      if (t !== token.current || ac.signal.aborted || !Number.isFinite(fraction)) return;
      const p = Math.min(1, Math.max(0, fraction));
      setProgress(p);
      const step = Math.floor(p * 4);
      if (step > lastStep.current && step < 4) {
        lastStep.current = step;
        if (step > 0) setAnnounce(`Uploading, ${step * 25}%`);
      }
    };
    try {
      const result = await onUpload(blob, { onProgress, signal: ac.signal, file });
      if (t !== token.current || ac.signal.aborted) return;
      let next = previewUrl;
      if (typeof result === "string" && result) {
        // Load the stored photo before swapping, so the avatar never blinks empty.
        const pre = new Image();
        pre.src = result;
        await pre.decode().catch(() => {});
        if (t !== token.current) return;
        next = result;
      }
      setProgress(1);
      setPending(null);
      setBroken(null);
      setShown(next);
      // The stored photo replaces the local crop, so its object URL is no longer needed.
      if (next !== previewUrl) release(previewUrl);
      setAnnounce("Photo updated");
      setSettle((n) => n + 1);
      const inside = root.current?.contains(document.activeElement) || document.activeElement === document.body;
      go("idle", inside);
    } catch (err) {
      if (t !== token.current || ac.signal.aborted) return;
      const text = err instanceof Error && err.message ? err.message : "The upload didn't go through. Your current photo is unchanged.";
      setPhase("failed");
      fail({ code: "upload", message: text });
    }
  };

  const save = async () => {
    if (!source || phase !== "crop") return;
    let blob: Blob;
    try {
      blob = await exportCrop(source.img, source.natural, clampCrop(crop.current, coverSize(source.natural.width, source.natural.height)), outputSize, source.file.type);
    } catch (err) {
      fail({ code: "decode", message: err instanceof Error ? err.message : "The photo couldn't be prepared. Try another file." });
      return;
    }
    const url = own(blob);
    const file = source.file;
    release(source.url);
    setSource(null);
    setPending({ blob, url, file });
    go("uploading");
    void upload(blob, file, url);
  };

  const cancelCrop = () => {
    if (!source) return;
    token.current++;
    release(source.url);
    setSource(null);
    setAnnounce("Crop canceled. Your photo is unchanged.");
    go("idle");
  };

  const cancelUpload = () => {
    token.current++;
    abort.current?.abort();
    abort.current = null;
    if (pending) release(pending.url);
    setPending(null);
    setProgress(null);
    setAnnounce("Upload canceled. Your photo is unchanged.");
    go("idle");
  };

  const retry = () => {
    if (!pending) return;
    setPhase("uploading");
    void upload(pending.blob, pending.file, pending.url);
  };

  const discard = () => {
    token.current++;
    if (pending) release(pending.url);
    setPending(null);
    setProgress(null);
    setMessage(null);
    setAnnounce("Upload discarded. Your photo is unchanged.");
    go("idle");
  };

  const remove = () => {
    token.current++;
    setShown(null);
    setMessage(null);
    setAnnounce("Photo removed");
    onRemove?.();
    action.current?.focus();
  };

  /* ── Crop geometry ── */

  const cover = source ? coverSize(source.natural.width, source.natural.height) : { w: 1, h: 1 };
  const paint = (c: Crop) => {
    const tr = photoTransform(c, cover);
    if (dimImg.current) dimImg.current.style.transform = tr;
    if (clipImg.current) clipImg.current.style.transform = tr;
  };
  const commit = (c: Crop) => {
    back.current?.stop();
    crop.current = c;
    raw.current = { x: c.x, y: c.y };
    paint(c);
    setZoom(c.zoom);
  };
  const diameter = () => circle.current?.clientWidth || 184;

  const banded = (rx: number, ry: number, z: number): Crop => {
    const lim = panLimits(cover, z);
    const d = diameter();
    const band = (v: number, l: number) => (Math.abs(v) <= l ? v : Math.sign(v) * (l + rubberBand((Math.abs(v) - l) * d, d / 4) / d));
    return { x: band(rx, lim.x), y: band(ry, lim.y), zoom: z };
  };

  const springBack = () => {
    const from = crop.current;
    const to = clampCrop(from, cover);
    raw.current = { x: to.x, y: to.y };
    if (from.x === to.x && from.y === to.y) return;
    back.current?.stop();
    back.current = createSpring(0, {
      onUpdate: (t) => {
        const c = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, zoom: to.zoom };
        crop.current = c;
        paint(c);
      },
    });
    back.current.set(1);
  };

  const local = (clientX: number, clientY: number) => {
    const r = circle.current!.getBoundingClientRect();
    return { x: (clientX - (r.left + r.width / 2)) / r.width, y: (clientY - (r.top + r.height / 2)) / r.height };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    back.current?.stop();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    raw.current = { x: crop.current.x, y: crop.current.y };
    setMoving(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const all = [...pointers.current.entries()];
    if (all.length === 1) {
      const d = diameter();
      raw.current = { x: raw.current.x + (e.clientX - prev.x) / d, y: raw.current.y + (e.clientY - prev.y) / d };
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const c = banded(raw.current.x, raw.current.y, crop.current.zoom);
      crop.current = c;
      paint(c);
      return;
    }
    // Two fingers: zoom by the change in their distance, around their midpoint, and pan with the midpoint.
    const other = all.find(([id]) => id !== e.pointerId)![1];
    const before = { mid: { x: (prev.x + other.x) / 2, y: (prev.y + other.y) / 2 }, dist: Math.hypot(prev.x - other.x, prev.y - other.y) };
    const after = { mid: { x: (e.clientX + other.x) / 2, y: (e.clientY + other.y) / 2 }, dist: Math.hypot(e.clientX - other.x, e.clientY - other.y) };
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (before.dist < 1) return;
    const d = diameter();
    const at = local(after.mid.x, after.mid.y);
    const z = zoomAround(clampCrop(crop.current, cover), crop.current.zoom * (after.dist / before.dist), at, cover);
    commit(clampCrop({ ...z, x: z.x + (after.mid.x - before.mid.x) / d, y: z.y + (after.mid.y - before.mid.y) / d }, cover));
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(e.pointerId)) return;
    if (pointers.current.size) {
      raw.current = { x: crop.current.x, y: crop.current.y };
      return;
    }
    setMoving(false);
    setZoom(crop.current.zoom);
    springBack();
  };

  // Wheel and trackpad pinch zoom toward the pointer; captured only over the circle.
  const coverKey = `${cover.w}:${cover.h}`;
  useEffect(() => {
    const el = circle.current;
    if (phase !== "crop" || !el) return;
    let idle: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const at = { x: (e.clientX - (r.left + r.width / 2)) / r.width, y: (e.clientY - (r.top + r.height / 2)) / r.height };
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      const [w, h] = coverKey.split(":").map(Number) as [number, number];
      const c = zoomAround(clampCrop(crop.current, { w, h }), crop.current.zoom * Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.0015)), at, { w, h });
      back.current?.stop();
      crop.current = c;
      raw.current = { x: c.x, y: c.y };
      const tr = photoTransform(c, { w, h });
      if (dimImg.current) dimImg.current.style.transform = tr;
      if (clipImg.current) clipImg.current.style.transform = tr;
      setZoom(c.zoom);
      setMoving(true);
      clearTimeout(idle);
      idle = setTimeout(() => setMoving(false), 220);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      clearTimeout(idle);
    };
  }, [phase, coverKey]);

  const onCropKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const c = clampCrop(crop.current, cover);
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key]!;
      return commit(clampCrop({ ...c, x: c.x + dx, y: c.y + dy }, cover));
    }
    if (e.key === "+" || e.key === "=") {
      e.preventDefault();
      return commit(zoomAround(c, c.zoom * 1.15, { x: 0, y: 0 }, cover));
    }
    if (e.key === "-" || e.key === "_") {
      e.preventDefault();
      return commit(zoomAround(c, c.zoom / 1.15, { x: 0, y: 0 }, cover));
    }
    if (e.key === "0") {
      e.preventDefault();
      return commit(CENTRED);
    }
    if (e.key === "Enter") {
      e.preventDefault();
      return void save();
    }
  };

  /* ── Motion between phases ── */

  useLayoutEffect(() => {
    const from = flipFrom.current;
    flipFrom.current = null;
    const el = circle.current;
    if (phase === "crop") {
      paint(crop.current);
      el?.focus({ preventScroll: true });
    } else if (focusAction.current) {
      focusAction.current = false;
      action.current?.focus({ preventScroll: true });
    }
    if (!from || !el || prefersReducedMotion() || typeof el.animate !== "function") return;
    const to = el.getBoundingClientRect();
    if (!to.width) return;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const s = from.width / to.width;
    const runs = [el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})` }, { transform: "none" }], { duration: MOTION.glide, easing: EASE.glide })];
    if (phase === "crop") {
      for (const fade of [tint.current, dimImg.current]) if (fade) runs.push(fade.animate([{ opacity: 0 }, {}], { duration: MOTION.slow, easing: EASE.out }));
    }
    runs.forEach((a) => a.finished?.catch(() => {}));
    return () => runs.forEach((a) => a.cancel());
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Success: the photo springs back to full size while a ring widens and fades.
  useLayoutEffect(() => {
    if (!settle || prefersReducedMotion()) return;
    const runs: Animation[] = [];
    if (photo.current?.animate) runs.push(photo.current.animate([{ transform: `scale(${RING_GAP})` }, { transform: "none" }], { duration: MOTION.pop, easing: EASE.pop }));
    if (settleRing.current?.animate)
      runs.push(settleRing.current.animate([{ transform: "scale(1)", opacity: 0.9 }, { transform: "scale(1.12)", opacity: 0 }], { duration: 480, easing: EASE.out }));
    runs.forEach((a) => a.finished?.catch(() => {}));
    return () => runs.forEach((a) => a.cancel());
  }, [settle]);

  /* ── Drop ── */

  const canDrop = !disabled && (phase === "idle" || phase === "failed");
  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");
  // File drags are always claimed, so a drop during a crop or an upload never makes the browser open the file.
  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = canDrop ? "copy" : "none";
    if (canDrop && !dragOver) setDragOver(true);
  };
  const onDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (!root.current?.contains(e.relatedTarget as Node | null)) setDragOver(false);
  };
  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    setDragOver(false);
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (!canDrop) return;
    const file = e.dataTransfer.files[0];
    if (file) void selectFile(file);
  };

  /* ── Render ── */

  const photoUrl = phase === "uploading" || phase === "failed" ? (pending?.url ?? null) : shown && shown !== broken ? shown : null;
  const busy = phase === "uploading";
  const hintText = hint ?? `${formatBytes(maxSize)} max · ${typeList(accept)}`;
  const zoomText = `${Math.round(zoom * 100)}%`;
  const R = 50 - 1.5;
  const C = 2 * Math.PI * R;
  const showRing = phase === "uploading" || phase === "failed";
  const known = progress !== null;
  const ringValue = known ? progress : 0.25;
  // Dither: the picture carries the progress, so the photo stays full size. A failure, or an upload that reports no
  // progress, falls back to the ring exactly as "ring" shows it (inset photo, scrim, ring stopped where it was).
  const dither = progressStyle === "dither" && phase === "uploading" && known && !!pending;
  const ringShown = showRing && !dither;
  const ditherValue = dither ? progress : null;
  useDitherReveal(ditherCanvas, progressStyle === "dither" ? (pending?.url ?? null) : null, ditherValue, size);

  const statusLine =
    phase === "uploading" ? (
      <p id={ids.hint} className="text-[12.5px] leading-5 text-muted-foreground tabular-nums">
        {known ? `Uploading… ${Math.round(progress * 100)}%` : "Uploading…"}
      </p>
    ) : message ? (
      <p id={ids.hint} className="flex gap-1.5 text-[12.5px] leading-5 text-destructive">
        <Alert />
        <span className="min-w-0 break-words">{message}</span>
      </p>
    ) : (
      <p id={ids.hint} className="text-[12.5px] leading-5 text-muted-foreground">
        {hintText}
      </p>
    );

  return (
    <div
      ref={root}
      role="group"
      aria-labelledby={ids.label}
      className={cn("@container w-full min-w-0", className)}
      style={style}
      onDragOver={onDragOver}
      onDragEnter={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <input
        ref={input}
        type="file"
        accept={accept.join(",")}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void selectFile(file);
        }}
      />
      {phase === "crop" && source ? (
        <div
          className="flex flex-col items-center gap-4 @[420px]:flex-row @[420px]:gap-6"
          onKeyDown={(e) => {
            if (e.key !== "Escape") return;
            e.preventDefault();
            cancelCrop();
          }}
        >
          <div className="relative grid shrink-0 place-items-center overflow-hidden rounded-2xl" style={{ width: STAGE, height: STAGE }}>
            <div ref={tint} aria-hidden="true" className="absolute inset-0 rounded-2xl bg-muted" />
            <div
              ref={circle}
              role="group"
              tabIndex={0}
              aria-label={`Crop area, zoom ${zoomText}. Drag or use the arrow keys to move the photo, plus and minus to zoom, 0 to reset, Enter to save, Escape to cancel.`}
              data-su-moving={moving || undefined}
              className={cn("group/crop relative size-[184px] cursor-grab touch-none rounded-full select-none active:cursor-grabbing", focusRing)}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onKeyDown={onCropKey}
            >
              {/* The photo outside the circle, dimmed; it brightens while the crop moves. */}
              <img
                ref={dimImg}
                src={source.url}
                alt=""
                draggable={false}
                className="pointer-events-none absolute top-1/2 left-1/2 max-w-none opacity-35 transition-opacity duration-200 group-data-su-moving/crop:opacity-60 motion-reduce:transition-none"
                style={{ width: `${cover.w * 100}%`, height: `${cover.h * 100}%` }}
              />
              <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-full shadow-[0_0_0_1.5px_rgb(255_255_255/0.85),0_0_0_3px_rgb(0_0_0/0.14)]">
                <img
                  ref={clipImg}
                  src={source.url}
                  alt=""
                  draggable={false}
                  className="absolute top-1/2 left-1/2 max-w-none"
                  style={{ width: `${cover.w * 100}%`, height: `${cover.h * 100}%` }}
                />
              </div>
            </div>
          </div>
          <div className="grid w-full max-w-[300px] min-w-0 grid-cols-[minmax(0,1fr)] gap-3 @[420px]:max-w-none @[420px]:flex-1">
            <div>
              <p id={ids.label} className="text-[14px] font-medium text-foreground">
                Crop your photo
              </p>
              <p id={ids.help} className="mt-0.5 text-[12.5px] leading-5 text-muted-foreground">
                Drag to move it. Scroll, pinch or use the slider to zoom.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" icon={<Minus />} aria-label="Zoom out" onClick={() => commit(zoomAround(clampCrop(crop.current, cover), crop.current.zoom / 1.25, { x: 0, y: 0 }, cover))} />
              <input
                type="range"
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={0.01}
                value={zoom}
                aria-label="Zoom"
                aria-valuetext={zoomText}
                onPointerDown={() => setMoving(true)}
                onPointerUp={() => setMoving(false)}
                onBlur={() => setMoving(false)}
                onChange={(e) => commit(zoomAround(clampCrop(crop.current, cover), Number(e.target.value), { x: 0, y: 0 }, cover))}
                className={cn("h-5 w-0 min-w-0 flex-1 cursor-pointer accent-[var(--primary)]", focusRing, "rounded-full")}
              />
              <Button variant="ghost" size="sm" icon={<Plus />} aria-label="Zoom in" onClick={() => commit(zoomAround(clampCrop(crop.current, cover), crop.current.zoom * 1.25, { x: 0, y: 0 }, cover))} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void save()}>
                Save photo
              </Button>
              <Button variant="ghost" size="sm" onClick={cancelCrop}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-4 @[400px]:gap-5">
          <div ref={circle} className="relative shrink-0" style={{ width: size, height: size }}>
            <button
              type="button"
              disabled={disabled || busy}
              aria-label={shown ? `Change profile photo of ${name}` : `Upload a profile photo for ${name}`}
              aria-describedby={ids.hint}
              data-su-drag={dragOver || undefined}
              onClick={open}
              className={cn(
                "group/avatar relative block size-full overflow-hidden rounded-full bg-muted text-muted-foreground transition-shadow duration-150 disabled:cursor-not-allowed",
                focusRing,
                dragOver && "shadow-[0_0_0_2px_var(--background),0_0_0_4px_var(--primary)]",
                disabled && "opacity-60",
              )}
            >
              {photoUrl ? (
                <img
                  ref={photo}
                  src={photoUrl}
                  alt=""
                  draggable={false}
                  onError={() => phase === "idle" && setBroken(photoUrl)}
                  className="absolute inset-0 size-full rounded-full object-cover transition-transform duration-300 motion-reduce:transition-none"
                  style={{ transform: showRing && !dither ? `scale(${RING_GAP})` : undefined }}
                />
              ) : (
                <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-semibold tracking-wide select-none" style={{ fontSize: Math.round(size * 0.34) }}>
                  {initialsOf(name)}
                </span>
              )}
              {dither && <canvas ref={ditherCanvas} aria-hidden="true" className="absolute inset-0 size-full rounded-full text-muted-foreground [image-rendering:pixelated]" />}
              {showRing && !dither && <span aria-hidden="true" className="absolute inset-0 rounded-full bg-background/25" />}
              {/* Hover, keyboard focus and drag-over show the camera. */}
              {!busy && !disabled && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-0 grid place-items-center rounded-full bg-black/40 text-white opacity-0 transition-opacity duration-150 group-hover/avatar:opacity-100 group-focus-visible/avatar:opacity-100 motion-reduce:transition-none",
                    dragOver && "opacity-100",
                  )}
                >
                  <Camera className="size-[30%] max-h-7 max-w-7" />
                </span>
              )}
            </button>
            {ringShown && (
              <svg aria-hidden="true" viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full -rotate-90">
                <circle cx="50" cy="50" r={R} fill="none" strokeWidth="3" className="stroke-border" />
                <g className={cn(phase === "uploading" && !known && "origin-center animate-spin [animation-duration:1.1s] motion-reduce:[animation-duration:3s]")}>
                  <circle
                    cx="50"
                    cy="50"
                    r={R}
                    fill="none"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={C}
                    strokeDashoffset={C * (1 - ringValue)}
                    className={cn(
                      "transition-[stroke-dashoffset,stroke] duration-[var(--su-dur-glide)] ease-[var(--su-ease-glide)] motion-reduce:transition-none",
                      phase === "failed" ? "stroke-destructive" : "stroke-[var(--primary)]",
                    )}
                  />
                </g>
              </svg>
            )}
            <span ref={settleRing} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full border-2 border-[var(--primary)] opacity-0" />
          </div>
          <div className="min-w-0 flex-1">
            <p id={ids.label} className="text-[14px] leading-5 font-medium break-words text-foreground">
              {label}
            </p>
            <div className="mt-0.5">{statusLine}</div>
            <div className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-2 @[400px]:gap-x-2">
              {/* One stable primary button, so focus stays on it from Cancel upload to Try again and back. */}
              <Button ref={action} variant="secondary" size="sm" disabled={phase === "idle" && disabled} onClick={busy ? cancelUpload : phase === "failed" ? retry : open}>
                {busy ? "Cancel upload" : phase === "failed" ? "Try again" : photoUrl ? "Replace photo" : "Upload photo"}
              </Button>
              {phase === "failed" && (
                <Button variant="ghost" size="sm" onClick={discard} className="px-2.5">
                  Discard
                </Button>
              )}
              {phase === "idle" && onRemove && photoUrl && (
                <Button variant="ghost" size="sm" disabled={disabled} onClick={remove} className="px-2.5">
                  Remove
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
    </div>
  );
}

export default AvatarUpload;

/* ── Dither progress ──
 * The idea (a picture that is its own progress bar, drawn as an ordered dither) is adapted from kyh/uicapsule
 * (MIT, © 2023 Kaiyu Hsu) content/dither-upload @bbef4bc; this rendering is the kit's own.
 */

/** 8×8 Bayer ranks: the order cells fill in, spread so every stage reads as an even pattern. */
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map((r) => (r + 0.5) / 64);
/** Css px per dither cell. */
const DITHER_CELL = 4;

/** Any CSS colour (oklch included) as RGB, read back from a 1×1 canvas. */
function rgbOf(color: string): [number, number, number] {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return [0, 0, 0];
  g.fillStyle = color;
  g.fillRect(0, 0, 1, 1);
  const [r = 0, gr = 0, b = 0] = g.getImageData(0, 0, 1, 1).data;
  return [r, gr, b];
}

/**
 * Paints `url` into `canvas` as a grid of cells: a cell whose Bayer rank is under `value` shows the photo's colour,
 * the rest a two-tone dither of its brightness in the theme's muted tones. Moves between values glide over a short
 * tween (one rAF loop that stops at the target); reduced motion jumps. Nothing runs while `value` is null.
 */
function useDitherReveal(canvas: RefObject<HTMLCanvasElement | null>, url: string | null, value: number | null, size: number) {
  const pixels = useRef<{ url: string; n: number; data: Uint8ClampedArray } | null>(null);
  const drawn = useRef(0);
  const frame = useRef(0);
  const n = Math.max(12, Math.round(size / DITHER_CELL));

  useEffect(() => {
    const el = canvas.current;
    if (!el || !url || value === null) return;
    let gone = false;
    // Theme colours, read once per step (a theme switch mid-upload is picked up on the next step).
    const a = rgbOf(getComputedStyle(el).color);
    const b = rgbOf(getComputedStyle(el).getPropertyValue("--muted") || "#fff");
    // Bright parts of the photo take the lighter tone in either theme, so a dark theme never prints a negative.
    const [paper, ink] = a[0] + a[1] + a[2] > b[0] + b[1] + b[2] ? [a, b] : [b, a];
    const paint = (v: number) => {
      const src = pixels.current;
      const g = el.getContext("2d");
      if (!src || !g || src.url !== url) return;
      if (el.width !== n) el.width = el.height = n;
      const out = g.createImageData(n, n);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const i = (y * n + x) * 4;
          const t = BAYER[(y % 8) * 8 + (x % 8)]!;
          const d = src.data;
          let rgb: readonly number[];
          if (t < v) rgb = [d[i]!, d[i + 1]!, d[i + 2]!];
          else {
            const lum = (0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!) / 255;
            rgb = lum > t ? paper : ink;
          }
          out.data[i] = rgb[0]!;
          out.data[i + 1] = rgb[1]!;
          out.data[i + 2] = rgb[2]!;
          out.data[i + 3] = 255;
        }
      g.putImageData(out, 0, 0);
      drawn.current = v;
    };
    const glide = () => {
      cancelAnimationFrame(frame.current);
      const from = drawn.current;
      if (prefersReducedMotion() || from >= value) return paint(value);
      let last = performance.now();
      let at = 0;
      const step = (now: number) => {
        at += Math.min(64, now - last);
        last = now;
        const k = Math.min(1, at / MOTION.slow);
        paint(from + (value - from) * (1 - (1 - k) ** 3));
        if (k < 1) frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    };
    if (pixels.current?.url === url && pixels.current.n === n) glide();
    else {
      drawn.current = 0;
      const img = new Image();
      img.onload = () => {
        if (gone) return;
        const off = document.createElement("canvas");
        off.width = off.height = n;
        const g = off.getContext("2d", { willReadFrequently: true });
        if (!g) return;
        // Centre-crop to a square, as the circle shows it.
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, n, n);
        pixels.current = { url, n, data: g.getImageData(0, 0, n, n).data };
        paint(0);
        glide();
      };
      img.src = url;
    }
    return () => {
      gone = true;
      cancelAnimationFrame(frame.current);
    };
  }, [canvas, url, value, n]);
}
