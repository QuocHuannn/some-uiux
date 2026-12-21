"use client";
/** @registry name="dimension-frame" type="ui" title="Dimension Frame" description="A selection frame on a canvas with eight resize handles and its width and height in pills beside the edges: drag a handle, press the arrow keys on it, or click a pill and type the exact size. Escape during a drag puts the frame back." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/dimension-frame/index.tsx @dae24ee. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface FrameBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DimensionFrameProps {
  /** The frame in canvas units, controlled or not. */
  value?: FrameBox;
  defaultValue?: FrameBox;
  /** Every change, each pointer move included. */
  onValueChange?: (box: FrameBox) => void;
  /** Once a change settles: a drag ends, a key step lands, a typed size is accepted. */
  onValueCommit?: (box: FrameBox) => void;
  /** Size of the canvas the frame lives on. The stage keeps this aspect. */
  canvas?: { width: number; height: number };
  /** Smallest side. */
  min?: number;
  /** Shown inside the frame, filling it. */
  children?: ReactNode;
  /** Name of the canvas for screen readers; also used in handle names. */
  label?: string;
  /** Read settled sizes politely. */
  announce?: boolean;
  className?: string;
}

type Axis = "width" | "height";
const HANDLES = [
  ["top left", -1, -1, "cursor-nwse-resize"],
  ["top", 0, -1, "cursor-ns-resize"],
  ["top right", 1, -1, "cursor-nesw-resize"],
  ["right", 1, 0, "cursor-ew-resize"],
  ["bottom right", 1, 1, "cursor-nwse-resize"],
  ["bottom", 0, 1, "cursor-ns-resize"],
  ["bottom left", -1, 1, "cursor-nesw-resize"],
  ["left", -1, 0, "cursor-ew-resize"],
] as const;

const bound = (n: number, lo: number, hi: number) => Math.round(Math.max(lo, Math.min(hi, n)));

/**
 * Moves the edges a handle owns by (dx, dy), keeping every side at least `min` and the frame inside the canvas.
 * u and v are -1, 0 or 1: which horizontal and vertical edge the handle drags.
 */
export function resizeBox(box: FrameBox, u: number, v: number, dx: number, dy: number, canvas: { width: number; height: number }, min: number): FrameBox {
  const right = box.x + box.width;
  const bottom = box.y + box.height;
  const x = u < 0 ? bound(box.x + dx, 0, right - min) : box.x;
  const y = v < 0 ? bound(box.y + dy, 0, bottom - min) : box.y;
  const r = u > 0 ? bound(right + dx, x + min, canvas.width) : right;
  const b = v > 0 ? bound(bottom + dy, y + min, canvas.height) : bottom;
  return { x, y, width: r - x, height: b - y };
}

const sameBox = (a: FrameBox, b: FrameBox) => a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

export function DimensionFrame({
  value,
  defaultValue = { x: 120, y: 70, width: 200, height: 150 },
  onValueChange,
  onValueCommit,
  canvas = { width: 440, height: 300 },
  min = 40,
  children,
  label = "Canvas",
  announce = true,
  className,
}: DimensionFrameProps) {
  const fit = (b: FrameBox) => resizeBox(resizeBox({ x: bound(b.x, 0, canvas.width - min), y: bound(b.y, 0, canvas.height - min), width: Math.round(b.width), height: Math.round(b.height) }, 1, 1, 0, 0, canvas, min), -1, -1, 0, 0, canvas, min);
  const [own, setOwn] = useState<FrameBox>(() => fit(defaultValue));
  const box = value ?? own;
  const [held, setHeld] = useState<string | null>(null);
  const [editing, setEditing] = useState<Axis | null>(null);
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pills = useRef<Record<Axis, HTMLButtonElement | null>>({ width: null, height: null });
  const gesture = useRef<{ box: FrameBox; id: number; x: number; y: number; sx: number; sy: number } | null>(null);
  const hintId = useId();

  const say = (text: string) => {
    if (!announce) return;
    setMessage((m) => (m === text ? `${text}\u00a0` : text));
  };
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(t);
  }, [message]);

  useLayoutEffect(() => {
    if (!editing) return;
    input.current?.focus();
    input.current?.select();
  }, [editing]);

  const change = (next: FrameBox, settle: boolean) => {
    if (!sameBox(next, box)) {
      if (value === undefined) setOwn(next);
      onValueChange?.(next);
    }
    if (settle) {
      onValueCommit?.(next);
      say(`${next.width} by ${next.height}`);
    }
  };

  const cancelGesture = () => {
    const g = gesture.current;
    if (!g) return;
    gesture.current = null;
    setHeld(null);
    change(g.box, false);
  };

  const fromPointer = (e: PointerEvent<HTMLButtonElement>, u: number, v: number) => {
    const g = gesture.current!;
    return resizeBox(g.box, u, v, (e.clientX - g.x) * g.sx, (e.clientY - g.y) * g.sy, canvas, min);
  };

  const finishEdit = (accept: boolean) => {
    const axis = editing;
    if (!axis) return;
    setEditing(null);
    const n = Number(draft.trim());
    if (accept && draft.trim() && Number.isFinite(n)) {
      // A typed size grows or shrinks from the far edge (right or bottom), then from the near one if the canvas runs out.
      const delta = Math.round(n) - box[axis];
      let next = resizeBox(box, axis === "width" ? 1 : 0, axis === "height" ? 1 : 0, axis === "width" ? delta : 0, axis === "height" ? delta : 0, canvas, min);
      const left = Math.round(n) - next[axis];
      if (left > 0) next = resizeBox(next, axis === "width" ? -1 : 0, axis === "height" ? -1 : 0, axis === "width" ? -left : 0, axis === "height" ? -left : 0, canvas, min);
      change(next, true);
    }
    return axis;
  };

  const pill = (axis: Axis) => {
    // Clear of the edge handles' 28px hit areas.
    const pos = axis === "width" ? "left-1/2 top-full mt-4 -translate-x-1/2" : "left-full top-1/2 ml-4 -translate-y-1/2";
    return (
      <div className={cn("absolute z-20", pos)}>
        {editing === axis ? (
          <input
            ref={input}
            aria-label={axis === "width" ? "Frame width" : "Frame height"}
            inputMode="numeric"
            value={draft}
            onChange={(e) => setDraft(e.currentTarget.value)}
            onBlur={() => finishEdit(true)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== "Escape") return;
              e.preventDefault();
              e.stopPropagation();
              const axisDone = finishEdit(e.key === "Enter");
              // The pill comes back in the input's place: put focus on it.
              if (axisDone) requestAnimationFrame(() => pills.current[axisDone]?.focus());
            }}
            className="h-7 w-16 rounded-full border border-chart-1 bg-card px-2 text-center font-mono text-[16px] tabular-nums text-foreground outline-none sm:text-[12px]"
          />
        ) : (
          <button
            ref={(el) => {
              pills.current[axis] = el;
            }}
            type="button"
            aria-label={`Edit frame ${axis}: ${box[axis]}`}
            onClick={() => {
              setDraft(String(box[axis]));
              setEditing(axis);
            }}
            className={cn(
              "flex h-7 min-w-11 items-center justify-center rounded-full px-2 font-mono text-[12px] tabular-nums text-white transition-colors duration-(--su-dur-fast)",
              // Chart 1 deepened so 12px white text clears 4.5:1 in both themes.
              "bg-[color-mix(in_oklch,var(--chart-1)_76%,black)] hover:bg-[color-mix(in_oklch,var(--chart-1)_64%,black)]",
              focusRing,
            )}
          >
            {box[axis]}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className={cn("w-full max-w-[32rem] pr-[4.5rem] pb-12", className)}>
      <div
        ref={stage}
        role="group"
        aria-label={label}
        onKeyDown={(e) => {
          // Escape anywhere inside cancels a drag in progress.
          if (e.key === "Escape" && gesture.current) {
            e.preventDefault();
            cancelGesture();
          }
        }}
        className="relative w-full rounded-lg border border-border bg-muted/30 [background-image:radial-gradient(color-mix(in_oklch,var(--muted-foreground)_35%,transparent)_1px,transparent_1px)] [background-size:16px_16px]"
        style={{ aspectRatio: `${canvas.width} / ${canvas.height}` }}
      >
        <div
          data-su-dimension-frame=""
          data-held={held ?? undefined}
          className="absolute"
          style={{ left: `${(box.x / canvas.width) * 100}%`, top: `${(box.y / canvas.height) * 100}%`, width: `${(box.width / canvas.width) * 100}%`, height: `${(box.height / canvas.height) * 100}%` }}
        >
          <div className="absolute inset-0 overflow-hidden">{children}</div>
          <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 border border-chart-1", held ? "border-solid" : "border-dashed")} />
          {HANDLES.map(([name, u, v, cursor]) => (
            <button
              key={name}
              type="button"
              aria-label={`Resize from ${name}`}
              aria-describedby={hintId}
              data-su-frame-handle={name}
              className={cn(
                "group/h absolute z-10 grid size-7 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center rounded-full outline-none",
                cursor,
                "focus-visible:[&>span]:outline-solid focus-visible:[&>span]:outline-2 focus-visible:[&>span]:outline-offset-2 focus-visible:[&>span]:outline-ring",
              )}
              style={{ left: `${(u + 1) * 50}%`, top: `${(v + 1) * 50}%` }}
              onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
                const step = e.shiftKey ? 10 : 1;
                const dx = ((e.key === "ArrowRight" ? 1 : 0) - (e.key === "ArrowLeft" ? 1 : 0)) * step;
                const dy = ((e.key === "ArrowDown" ? 1 : 0) - (e.key === "ArrowUp" ? 1 : 0)) * step;
                if (!dx && !dy) return;
                e.preventDefault();
                // Arrows across the handle's axis do nothing (a side handle only owns one edge).
                change(resizeBox(box, u, v, u ? dx : 0, v ? dy : 0, canvas, min), true);
              }}
              onPointerDown={(e) => {
                if (e.button !== 0 || !e.isPrimary || !stage.current) return;
                const r = stage.current.getBoundingClientRect();
                gesture.current = { box, id: e.pointerId, x: e.clientX, y: e.clientY, sx: canvas.width / r.width, sy: canvas.height / r.height };
                setHeld(name);
                // Some browsers do not focus a pressed button: focus it so Escape (handled on the stage) reaches the drag.
                e.currentTarget.focus({ preventScroll: true });
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const g = gesture.current;
                if (g?.id !== e.pointerId) return;
                change(fromPointer(e, u, v), false);
              }}
              onPointerUp={(e) => {
                const g = gesture.current;
                if (g?.id !== e.pointerId) return;
                const next = fromPointer(e, u, v);
                gesture.current = null;
                setHeld(null);
                change(next, !sameBox(next, g.box));
              }}
              onPointerCancel={cancelGesture}
              onLostPointerCapture={cancelGesture}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "block size-2.5 rounded-[3px] border-[1.5px] border-chart-1 bg-card shadow-[0_0_0_2px_var(--card)] transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
                  "group-hover/h:scale-125",
                  held === name && "scale-125 bg-chart-1",
                )}
              />
            </button>
          ))}
          {pill("width")}
          {pill("height")}
        </div>
      </div>
      <span id={hintId} className="sr-only">
        Drag, or use the arrow keys; Shift moves 10. Escape during a drag puts the frame back.
      </span>
      {announce ? (
        <span role="status" className="sr-only">
          {message}
        </span>
      ) : null}
    </div>
  );
}

export default DimensionFrame;
