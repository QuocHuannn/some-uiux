"use client";
/** @registry name="signature-pad" type="ui" title="Signature Pad" description="Draw a signature with mouse, pen or touch in smooth pressure-aware strokes, with undo, redo and clear, a typed-name alternative for keyboard users, and PNG or SVG export." */
// Adapted from keenthemes/reui (MIT, © 2025 Keenthemes Inc) registry-reui/bases/radix/reui/signature-pad.tsx @067aa0d.

import {
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SURFACE } from "../field-class";
import { SegmentedControl } from "../segmented-control";
import {
  SCRIPT_FONT,
  sameStrokes,
  signatureToBlob,
  signatureToDataURL,
  signatureToSVG,
  strokePath,
  type Signature,
  type SignatureExportOptions,
  type SignaturePoint,
  type SignatureStroke,
} from "./signature-pad-utils";

export type { Signature, SignatureExportOptions, SignaturePoint, SignatureStroke } from "./signature-pad-utils";
export { inkBounds, isSignatureEmpty, sameStrokes, signatureToBlob, signatureToCanvas, signatureToDataURL, signatureToSVG, strokePath } from "./signature-pad-utils";

export type SignatureMode = "draw" | "type";

/** Read and export the pad from outside: a form library, a Save button elsewhere. */
export interface SignaturePadHandle {
  /** The current signature: drawn strokes, or the typed name in type mode. */
  readonly signature: Signature;
  readonly isEmpty: boolean;
  clear: () => void;
  undo: () => void;
  redo: () => void;
  /** A standalone SVG document cropped to the ink, "" when empty. */
  toSVG: (options?: SignatureExportOptions) => string;
  /** A PNG data URL cropped to the ink, "" when empty. */
  toDataURL: (options?: SignatureExportOptions) => string;
  toBlob: (options?: SignatureExportOptions) => Promise<Blob | null>;
}

export interface SignaturePadProps {
  /** Drawn strokes (controlled). Compared by content, so a copy of the same value keeps undo. */
  value?: SignatureStroke[];
  defaultValue?: SignatureStroke[];
  /** Once per finished stroke, and on undo, redo and clear. Never per pointer move. */
  onValueChange?: (strokes: SignatureStroke[]) => void;
  /** Offer a Type tab where the signer types their name instead of drawing. Default true. */
  allowTyped?: boolean;
  mode?: SignatureMode;
  defaultMode?: SignatureMode;
  onModeChange?: (mode: SignatureMode) => void;
  /** The typed name (controlled). */
  typedName?: string;
  defaultTypedName?: string;
  onTypedNameChange?: (name: string) => void;
  /** Accessible name of the pad. Default "Signature". */
  label?: string;
  /** Shown in the empty pad. Default "Sign here". */
  placeholder?: ReactNode;
  /** Any CSS colour, var() included. Unset, the ink follows the text colour, so it tracks the theme (exports default to black). */
  color?: string;
  /** Ink diameter range in CSS px. Equal values draw a constant line. */
  minWidth?: number;
  maxWidth?: number;
  /** 0 is raw input; higher trades a little lag for smoother curves. Default 0.5. */
  smoothing?: number;
  /** Height of the pad in px. Default 160. */
  height?: number;
  disabled?: boolean;
  /** Shows the signature with no way to change it. */
  readOnly?: boolean;
  invalid?: boolean;
  /** Submits the signature with a form under this name, as an SVG data URL ("" when empty). */
  name?: string;
  apiRef?: Ref<SignaturePadHandle>;
  className?: string;
}

interface LiveStroke {
  pointerId: number;
  pointerType: string;
  points: SignaturePoint[];
  time: number;
  velocity: number;
  size: number;
  /** The unsmoothed last position: the smoothing trails the pointer, so a stroke lifted in motion would end short. */
  rawX: number;
  rawY: number;
}

const HISTORY_LIMIT = 100;
const round = (v: number) => Math.round(v * 100) / 100;
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const UndoIcon = () => (
  <svg {...S}>
    <path d="M5.5 3.5 2.75 6.25 5.5 9" />
    <path d="M3 6.25h6.25a3.75 3.75 0 0 1 0 7.5H7" />
  </svg>
);
const RedoIcon = () => (
  <svg {...S}>
    <path d="m10.5 3.5 2.75 2.75L10.5 9" />
    <path d="M13 6.25H6.75a3.75 3.75 0 0 0 0 7.5H9" />
  </svg>
);
const ClearIcon = () => (
  <svg {...S}>
    <path d="M2.75 4.5h10.5M6.25 4.5V3a.75.75 0 0 1 .75-.75h2a.75.75 0 0 1 .75.75v1.5M4.25 4.5l.6 8.4a1 1 0 0 0 1 .93h4.3a1 1 0 0 0 1-.93l.6-8.4" />
  </svg>
);

const toolClass = cn(
  "grid size-7 flex-none cursor-pointer place-items-center rounded-[8px] text-muted-foreground [&_svg]:size-4 pointer-coarse:size-9",
  "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] hover:text-foreground motion-reduce:transition-none",
  // aria-disabled, not disabled: a button that turns itself off (Clear empties the pad) keeps keyboard focus.
  "aria-disabled:cursor-not-allowed aria-disabled:text-muted-foreground/40 aria-disabled:hover:bg-transparent disabled:cursor-not-allowed disabled:hover:bg-transparent",
  focusRing,
);

/**
 * A signature field. Draw with a mouse, a pen (pressure sets the width) or a finger; the width follows speed when
 * there is no pressure. Undo, redo and clear sit under the pad, with Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z (or Ctrl+Y)
 * while focus is inside. Keyboard and screen reader users can switch to Type and type their name instead.
 */
export function SignaturePad({
  value,
  defaultValue,
  onValueChange,
  allowTyped = true,
  mode: modeProp,
  defaultMode = "draw",
  onModeChange,
  typedName: typedProp,
  defaultTypedName = "",
  onTypedNameChange,
  label = "Signature",
  placeholder = "Sign here",
  color,
  minWidth = 0.8,
  maxWidth = 3.2,
  smoothing = 0.5,
  height = 160,
  disabled = false,
  readOnly = false,
  invalid = false,
  name,
  apiRef,
  className,
}: SignaturePadProps) {
  const [ownStrokes, setOwnStrokes] = useState<SignatureStroke[]>(() => defaultValue ?? []);
  const strokes = value ?? ownStrokes;
  const [history, setHistory] = useState<{ past: SignatureStroke[][]; future: SignatureStroke[][]; present: SignatureStroke[] }>(() => ({ past: [], future: [], present: strokes }));
  // A value from outside that this history does not lead to voids undo and redo.
  const synced = sameStrokes(history.present, strokes);
  const past = synced ? history.past : [];
  const future = synced ? history.future : [];

  const [ownMode, setOwnMode] = useState<SignatureMode>(defaultMode);
  const mode = allowTyped ? (modeProp ?? ownMode) : "draw";
  const [ownTyped, setOwnTyped] = useState(defaultTypedName);
  const typed = typedProp ?? ownTyped;

  const [drawing, setDrawing] = useState(false);
  const interactive = !disabled && !readOnly;
  const base = useId();
  const hintId = `${base}-hint`;
  const typedId = `${base}-typed`;
  const area = useRef<HTMLDivElement>(null);
  const livePath = useRef<SVGPathElement>(null);
  const live = useRef<LiveStroke | null>(null);
  const frame = useRef(0);
  /** Area size the strokes were drawn at; a resized pad scales them to fit instead of cropping them. */
  const [drawnAt, setDrawnAt] = useState<{ w: number; h: number } | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useIsoLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const ref0 = drawnAt ?? size;
  const scale = ref0 && size ? Math.min(size.w / ref0.w, size.h / ref0.h) || 1 : 1;
  const offset = ref0 && size ? { x: (size.w - ref0.w * scale) / 2, y: (size.h - ref0.h * scale) / 2 } : { x: 0, y: 0 };

  const setStrokes = (next: SignatureStroke[], nextHistory: typeof history) => {
    setHistory(nextHistory);
    if (value === undefined) setOwnStrokes(next);
    if (next.length === 0) setDrawnAt(null);
    onValueChange?.(next);
  };
  const commit = (next: SignatureStroke[]) => setStrokes(next, { past: [...past, strokes].slice(-HISTORY_LIMIT), future: [], present: next });

  const setTyped = (next: string) => {
    if (typedProp === undefined) setOwnTyped(next);
    onTypedNameChange?.(next);
  };
  const setMode = (next: SignatureMode) => {
    if (modeProp === undefined) setOwnMode(next);
    onModeChange?.(next);
  };

  const signature: Signature = mode === "type" ? { text: typed } : { strokes };
  const isEmpty = mode === "type" ? typed.trim() === "" : strokes.length === 0;
  const canUndo = mode === "draw" && interactive && past.length > 0;
  const canRedo = mode === "draw" && interactive && future.length > 0;

  const clear = () => {
    if (!interactive) return;
    if (mode === "type") setTyped("");
    else if (strokes.length) commit([]);
  };
  const undo = () => {
    const prev = past[past.length - 1];
    if (!canUndo || !prev) return;
    setStrokes(prev, { past: past.slice(0, -1), future: [strokes, ...future], present: prev });
  };
  const redo = () => {
    const next = future[0];
    if (!canRedo || !next) return;
    setStrokes(next, { past: [...past, strokes], future: future.slice(1), present: next });
  };

  const latest = useRef({ signature, isEmpty, clear, undo, redo });
  useIsoLayoutEffect(() => {
    latest.current = { signature, isEmpty, clear, undo, redo };
  });
  useImperativeHandle(
    apiRef,
    () => ({
      get signature() {
        return latest.current.signature;
      },
      get isEmpty() {
        return latest.current.isEmpty;
      },
      clear: () => latest.current.clear(),
      undo: () => latest.current.undo(),
      redo: () => latest.current.redo(),
      toSVG: (o) => signatureToSVG(latest.current.signature, o),
      toDataURL: (o) => signatureToDataURL(latest.current.signature, o),
      toBlob: (o) => signatureToBlob(latest.current.signature, o),
    }),
    [],
  );

  // The form value is built in the browser only: a typed name is measured with a canvas.
  const hidden = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!hidden.current) return;
    const svg = signatureToSVG(mode === "type" ? { text: typed } : { strokes });
    hidden.current.value = svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : "";
  }, [name, mode, typed, strokes]);

  /* ── Drawing ── */

  const toLocal = (clientX: number, clientY: number) => {
    const el = area.current!;
    const r = el.getBoundingClientRect();
    // A transformed ancestor (a dialog zooming in) scales the rect but not the layout size.
    const sx = r.width ? el.clientWidth / r.width : 1;
    const sy = r.height ? el.clientHeight / r.height : 1;
    const x = ((clientX - r.left - el.clientLeft) * sx - offset.x) / scale;
    const y = ((clientY - r.top - el.clientTop) * sy - offset.y) / scale;
    return { x, y };
  };

  const paint = () => {
    frame.current = 0;
    livePath.current?.setAttribute("d", live.current ? strokePath(live.current.points) : "");
  };
  const schedulePaint = () => {
    if (!frame.current) frame.current = requestAnimationFrame(paint);
  };

  const addSample = (s: LiveStroke, clientX: number, clientY: number, pressure: number, time: number) => {
    const { x, y } = toLocal(clientX, clientY);
    s.rawX = x;
    s.rawY = y;
    const max = Math.max(minWidth, maxWidth);
    const usePressure = s.pointerType === "pen";
    const pressed = minWidth + (max - minWidth) * Math.min(pressure, 1);
    const prev = s.points[s.points.length - 1];
    if (!prev) {
      // A pen at rest is slow, so it starts near full width; a mouse or finger tap leaves a full dot too.
      s.size = usePressure ? pressed : minWidth + (max - minWidth) * 0.8;
      s.time = time;
      s.points.push([round(x), round(y), round(s.size)]);
      return;
    }
    // Streamline: each point moves only part of the way toward the pointer.
    const follow = 1 - Math.min(Math.max(smoothing, 0), 1) * 0.85;
    const nx = prev[0] + (x - prev[0]) * follow;
    const ny = prev[1] + (y - prev[1]) * follow;
    const distance = Math.hypot(nx - prev[0], ny - prev[1]);
    if (distance < 0.75) return;
    const speed = distance / Math.max(time - s.time, 1);
    s.velocity = s.velocity * 0.3 + speed * 0.7;
    s.time = time;
    const target = usePressure ? pressed : Math.max(max / (s.velocity + 1), minWidth);
    s.size += (target - s.size) * 0.35;
    s.points.push([round(nx), round(ny), round(s.size)]);
  };

  /** `keep: false` discards: a pointercancel is the platform taking the pointer back, often a resting palm. */
  const finish = (pointerId: number, keep = true) => {
    const s = live.current;
    if (!s || s.pointerId !== pointerId) return;
    live.current = null;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    // Cleared in the same event that commits the stroke, so the committed path paints in this frame with no blink.
    livePath.current?.setAttribute("d", "");
    setDrawing(false);
    if (!keep) return;
    const last = s.points[s.points.length - 1];
    if (last && Math.hypot(s.rawX - last[0], s.rawY - last[1]) >= 0.5) s.points.push([round(s.rawX), round(s.rawY), round(s.size)]);
    if (!drawnAt && size) setDrawnAt(size);
    commit([...strokes, color === undefined ? { points: s.points } : { points: s.points, color }]);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!interactive || !e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    // A pen landing mid-stroke means the touch stroke was a resting palm: drop it and follow the pen.
    if (live.current) {
      if (live.current.pointerType !== "touch" || e.pointerType !== "pen") return;
      live.current = null;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* Only a pointer that is no longer active refuses capture. */
    }
    const s: LiveStroke = { pointerId: e.pointerId, pointerType: e.pointerType, points: [], time: e.timeStamp, velocity: 0, size: 0, rawX: 0, rawY: 0 };
    live.current = s;
    addSample(s, e.clientX, e.clientY, e.pressure, e.timeStamp);
    schedulePaint();
    setDrawing(true);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const s = live.current;
    if (!s || s.pointerId !== e.pointerId) return;
    // A fast pen reports several samples per frame; the coalesced list keeps curves round.
    const samples = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const sample of samples.length ? samples : [e.nativeEvent]) addSample(s, sample.clientX, sample.clientY, sample.pressure, sample.timeStamp);
    schedulePaint();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (mode !== "draw" || !(e.metaKey || e.ctrlKey) || e.altKey) return;
    // The physical key when the layout types no Latin letter, so the shortcut survives a layout switch.
    const k = /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : e.code.replace(/^Key/, "").toLowerCase();
    if (k === "z" && !e.shiftKey && canUndo) {
      e.preventDefault();
      undo();
    } else if ((k === "y" || (k === "z" && e.shiftKey)) && canRedo) {
      e.preventDefault();
      redo();
    }
  };

  const hint =
    mode === "type"
      ? "Type your full name as your signature."
      : allowTyped
        ? "Draw with a mouse, pen or finger, or choose Type to type your name."
        : "Draw with a mouse, pen or finger.";

  return (
    // role=group + aria-disabled marks the dimmed pad as inactive UI (WCAG exempts it from contrast).
    <div
      data-slot="signature-pad"
      role={disabled ? "group" : undefined}
      aria-label={disabled ? label : undefined}
      aria-disabled={disabled || undefined}
      onKeyDown={onKeyDown}
      className={cn("flex w-full min-w-0 flex-col gap-2", disabled && "opacity-50", className)}
    >
      <div
        ref={area}
        role="img"
        aria-label={`${label}: ${isEmpty ? "empty" : mode === "type" ? `typed, ${typed.trim()}` : "signed"}`}
        aria-describedby={readOnly ? undefined : hintId}
        data-empty={isEmpty || undefined}
        style={{ height }}
        onPointerDown={mode === "draw" ? onPointerDown : undefined}
        onPointerMove={mode === "draw" ? onPointerMove : undefined}
        onPointerUp={(e) => finish(e.pointerId)}
        onPointerCancel={(e) => finish(e.pointerId, false)}
        onLostPointerCapture={(e) => finish(e.pointerId)}
        onContextMenu={(e) => {
          // A long press on touch opens the context menu mid-stroke.
          if (live.current) e.preventDefault();
        }}
        className={cn(
          "relative w-full touch-none overflow-hidden rounded-[12px] text-foreground select-none [-webkit-touch-callout:none]",
          SURFACE,
          invalid && "shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]",
          mode === "draw" && interactive ? "cursor-crosshair" : disabled ? "cursor-not-allowed" : "cursor-default",
        )}
      >
        {/* Signing line with a cross at its start. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 bottom-9 flex items-end border-b border-dashed border-muted-foreground/40 pb-1.5 text-muted-foreground">
          <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="size-3">
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </div>
        {isEmpty && !drawing && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 bottom-12 flex items-center justify-center px-4 text-center text-[13px] text-muted-foreground">
            {mode === "type" ? "Your typed name appears here" : placeholder}
          </div>
        )}
        {mode === "draw" ? (
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
            <g transform={`translate(${round(offset.x)} ${round(offset.y)}) scale(${round(scale * 1000) / 1000})`}>
              {strokes.map((s, i) => (
                <path key={i} d={strokePath(s.points)} style={{ fill: s.color ?? "currentColor" }} />
              ))}
              <path ref={livePath} style={{ fill: color ?? "currentColor" }} />
            </g>
          </svg>
        ) : (
          !isEmpty && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 bottom-10 truncate text-center text-[clamp(26px,7vw,40px)] leading-[1.3]" style={{ fontFamily: SCRIPT_FONT, color }}>
              {typed.trim()}
            </div>
          )
        )}
      </div>

      {mode === "type" && (
        <input
          id={typedId}
          type="text"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          disabled={disabled}
          readOnly={readOnly}
          aria-label={`${label}, typed name`}
          aria-describedby={hintId}
          aria-invalid={invalid || undefined}
          autoComplete="name"
          maxLength={80}
          placeholder="Full name"
          className={cn(
            "h-8 w-full min-w-0 rounded-[9px] px-3 text-[13.5px] outline-none pointer-coarse:h-10",
            SURFACE,
            "placeholder:text-muted-foreground focus-visible:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
            "aria-invalid:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)] aria-invalid:focus-visible:shadow-[0_0_0_1.5px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.3)] disabled:cursor-not-allowed",
          )}
        />
      )}

      {/* A read-only signature is a record: no tools, no drawing instructions. */}
      {!readOnly && (
      <div className="flex min-h-7 items-center justify-between gap-2">
        {allowTyped ? (
          <SegmentedControl
            aria-label="Signature method"
            size="sm"
            value={mode}
            onValueChange={(v) => setMode(v as SignatureMode)}
            disabled={!interactive}
            options={[
              { value: "draw", label: "Draw" },
              { value: "type", label: "Type" },
            ]}
          />
        ) : (
          <span />
        )}
        <div className="flex items-center gap-0.5">
          {mode === "draw" && (
            <>
              <button type="button" aria-label="Undo" title="Undo" className={toolClass} disabled={disabled} aria-disabled={!canUndo || undefined} onClick={undo}>
                <UndoIcon />
              </button>
              <button type="button" aria-label="Redo" title="Redo" className={toolClass} disabled={disabled} aria-disabled={!canRedo || undefined} onClick={redo}>
                <RedoIcon />
              </button>
            </>
          )}
          <button type="button" aria-label={`Clear ${label.toLowerCase()}`} title="Clear" className={toolClass} disabled={disabled} aria-disabled={!interactive || isEmpty || undefined} onClick={clear}>
            <ClearIcon />
          </button>
        </div>
      </div>
      )}
      {!readOnly && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {name && <input ref={hidden} type="hidden" name={name} defaultValue="" disabled={disabled} />}
    </div>
  );
}
