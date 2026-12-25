"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { dockAnchor, type DockCorner } from "@/components/ui/some-uiux/floating-dock";

export interface MediaDockProps {
  corner?: DockCorner;
  defaultCorner?: DockCorner;
  onCornerChange?: (corner: DockCorner) => void;
  margin?: number;
  minimized?: boolean;
  defaultMinimized?: boolean;
  onMinimizedChange?: (minimized: boolean) => void;
  draggable?: boolean;
  title?: ReactNode;
  pill?: ReactNode;
  label?: string;
  position?: "fixed" | "absolute";
  children?: ReactNode;
  className?: string;
}

const ROW = ["top-left", "top-right", "bottom-right", "bottom-left"] as const;

/** Nearest corner to a point, measured against the box's container. */
function nearestCorner(x: number, y: number, w: number, h: number): DockCorner {
  const top = y < h / 2;
  const left = x < w / 2;
  return (top ? (left ? "top-left" : "top-right") : left ? "bottom-left" : "bottom-right") as DockCorner;
}

/** A dock you can drag, snap to the nearest corner, minimise and move with the arrow keys. */
export function MediaDock({
  corner,
  defaultCorner = "bottom-right",
  onCornerChange,
  margin = 16,
  minimized,
  defaultMinimized = false,
  onMinimizedChange,
  draggable = true,
  title,
  pill,
  label = "Media player",
  position = "fixed",
  children,
  className,
}: MediaDockProps) {
  const [innerCorner, setInnerCorner] = useState<DockCorner>(defaultCorner);
  const [innerMin, setInnerMin] = useState(defaultMinimized);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [status, setStatus] = useState("");
  const ref = useRef<HTMLElement>(null);
  const activeCorner = corner ?? innerCorner;
  const isMin = minimized ?? innerMin;

  const move = (next: DockCorner) => {
    if (corner === undefined) setInnerCorner(next);
    onCornerChange?.(next);
    setStatus(`Moved to ${next.replace("-", " ")}`);
  };
  const setMin = (v: boolean) => {
    if (minimized === undefined) setInnerMin(v);
    onMinimizedChange?.(v);
  };

  const onDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (!draggable || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ x: e.clientX, y: e.clientY });
  };
  const onMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const el = ref.current;
    if (!el) return;
    el.style.transform = `translate(${e.clientX - drag.x}px, ${e.clientY - drag.y}px)`;
  };
  const onUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const el = ref.current;
    const parent = el?.offsetParent as HTMLElement | null;
    const rect = (parent ?? document.documentElement).getBoundingClientRect();
    const next = nearestCorner(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);
    if (el) el.style.transform = "";
    setDrag(null);
    if (next !== activeCorner) move(next);
  };

  // The browser took the touch over: the dock goes back to the corner it was in.
  const onCancel = () => {
    if (ref.current) ref.current.style.transform = "";
    setDrag(null);
  };

  const onGripKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const idx = ROW.indexOf(activeCorner as (typeof ROW)[number]);
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    move(ROW[(idx + step + ROW.length) % ROW.length]!);
  };

  return (
    <section
      ref={ref}
      aria-label={label}
      data-corner={activeCorner}
      className={cn(
        "z-40 w-[288px] overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-lg transition-transform duration-[420ms] ease-out motion-reduce:transition-none",
        className,
      )}
      style={{ ...dockAnchor(activeCorner, margin), position, transform: undefined }}
    >
      <header className="flex h-11 items-center gap-[11px] pr-1.5 pl-[11px]">
        {draggable && (
          <button
            type="button"
            aria-label={`Move ${label.toLowerCase()}, now ${activeCorner.replace("-", " ")}`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onCancel}
            onKeyDown={onGripKey}
            className={cn("flex h-6 w-4 shrink-0 cursor-grab touch-none flex-col items-center justify-center gap-[3px] rounded-sm active:cursor-grabbing", focusRing)}
          >
            <span aria-hidden className="grid grid-cols-2 gap-[3px] opacity-80">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <span key={i} className="block size-[2px] rounded-full bg-muted-foreground" />
              ))}
            </span>
          </button>
        )}
        <div className="min-w-0 flex-1 truncate text-[13px] font-medium">{isMin && pill ? pill : title}</div>
        <button
          type="button"
          aria-expanded={!isMin}
          aria-label={isMin ? "Restore" : "Minimise"}
          onClick={() => setMin(!isMin)}
          className={cn("grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent", focusRing)}
        >
          {isMin ? <Plus className="size-4" aria-hidden /> : <Minus className="size-4" aria-hidden />}
        </button>
      </header>
      <div inert={isMin} className={cn("grid transition-[grid-template-rows] duration-[180ms] ease-out", isMin ? "grid-rows-[0fr]" : "grid-rows-[1fr]")}>
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
    </section>
  );
}
