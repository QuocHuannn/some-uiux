"use client";
/** @registry name="measure-lens" type="ui" title="Measure Lens" description="Drag a box over a layout and every marked element it touches shows its real size, corner radius, padding and gap, measured live from the DOM like a design tool's inspect mode. The box stays until the next drag; from the keyboard, arrows step through the marked elements one at a time and Enter measures them all." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/measure-lens/index.tsx @dae24ee. */

import { useCallback, useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing, localRect } from "@/lib/some-uiux/utils";

export interface MeasureLensProps {
  /** The layout to inspect. Mark elements with data-measure="Name". Keep it free of controls: it does not take the pointer. */
  children: ReactNode;
  /** Accessible name of the stage. */
  label?: string;
  /** Read keyboard measurements politely. */
  announce?: boolean;
  className?: string;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}
interface Measured extends Rect {
  key: string;
  name: string;
  radius: number;
  padding: [number, number, number, number];
  gap: number;
}

const hits = (a: Rect, b: Rect) => a.x + a.width > b.x && a.x < b.x + b.width && a.y + a.height > b.y && a.y < b.y + b.height;
const px = (v: string) => Math.round(Number.parseFloat(v) || 0);

/** The radius as drawn: "50%" is of the box, and a pill's 9999px is capped at half the shorter side, as browsers do. */
function usedRadius(v: string, width: number, height: number) {
  const first = v.split(" ")[0] ?? "0";
  const n = Number.parseFloat(first) || 0;
  const raw = first.endsWith("%") ? (n / 100) * Math.min(width, height) : n;
  return Math.round(Math.min(raw, Math.min(width, height) / 2));
}

function paddingText([t, r, b, l]: Measured["padding"]) {
  if (t === r && r === b && b === l) return t ? `P${t}` : "";
  if (t === b && r === l) return `P${t}·${r}`;
  return `P${t}·${r}·${b}·${l}`;
}

export function MeasureLens({ children, label = "Measure layout", announce = true, className }: MeasureLensProps) {
  const stage = useRef<HTMLDivElement>(null);
  const origin = useRef<{ x: number; y: number; id: number } | null>(null);
  const [selection, setSelection] = useState<Rect | null>(null);
  const [measured, setMeasured] = useState<Measured[]>([]);
  const [dragging, setDragging] = useState(false);
  const [cursor, setCursor] = useState(-1);
  // The stage's height, kept with the measurements so labels near the bottom can flip inside.
  const [bounds, setBounds] = useState({ w: 0, h: 0 });
  const stageH = bounds.h;
  const [message, setMessage] = useState("");
  const helpId = useId();

  const targets = () => Array.from(stage.current?.querySelectorAll<HTMLElement>("[data-measure]") ?? []);

  const read = useCallback((el: HTMLElement, i: number): Measured => {
    const root = stage.current!;
    const r = localRect(el, root);
    const cs = getComputedStyle(el);
    const gap = cs.display.includes("flex") || cs.display.includes("grid") ? Math.max(px(cs.columnGap), px(cs.rowGap)) : 0;
    return {
      key: `${i}`,
      name: el.dataset.measure || el.tagName.toLowerCase(),
      x: r.left - root.clientLeft,
      y: r.top - root.clientTop,
      width: r.width,
      height: r.height,
      radius: usedRadius(cs.borderTopLeftRadius, r.width, r.height),
      padding: [px(cs.paddingTop), px(cs.paddingRight), px(cs.paddingBottom), px(cs.paddingLeft)],
      gap,
    };
  }, []);

  const measure = useCallback(
    (rect: Rect) => {
      setBounds({ w: stage.current?.clientWidth ?? 0, h: stage.current?.clientHeight ?? 0 });
      setMeasured(
        Array.from(stage.current?.querySelectorAll<HTMLElement>("[data-measure]") ?? [])
          .map(read)
          .filter((m) => hits(m, rect)),
      );
    },
    [read],
  );

  // Keep the numbers true when the stage is resized: re-read the stepped element, or re-measure the drawn box.
  useEffect(() => {
    const el = stage.current;
    if (!el || !selection) return;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === bounds.w && el.clientHeight === bounds.h) return;
      const target = cursor >= 0 ? el.querySelectorAll<HTMLElement>("[data-measure]")[cursor] : undefined;
      if (target) {
        const m = read(target, cursor);
        setBounds({ w: el.clientWidth, h: el.clientHeight });
        setSelection({ x: m.x - 4, y: m.y - 4, width: m.width + 8, height: m.height + 8 });
        setMeasured([m]);
      } else measure(selection);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [selection, cursor, bounds.w, bounds.h, measure, read]);

  const say = (text: string) => {
    if (!announce) return;
    setMessage((m) => (m === text ? `${text}\u00a0` : text));
  };
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const describe = (m: Measured) =>
    [`${m.name}, ${Math.round(m.width)} by ${Math.round(m.height)}`, m.radius ? `radius ${m.radius}` : "", paddingText(m.padding).replace(/^P/, "padding ").replaceAll("·", " "), m.gap ? `gap ${m.gap}` : ""].filter(Boolean).join(", ");

  const clear = () => {
    setSelection(null);
    setMeasured([]);
    setCursor(-1);
  };

  const all = () => {
    const el = stage.current;
    if (!el) return;
    const rect = { x: 0, y: 0, width: el.clientWidth, height: el.clientHeight };
    setSelection(rect);
    measure(rect);
    setCursor(-1);
    const n = targets().length;
    say(`Measured ${n} element${n === 1 ? "" : "s"}. Arrow keys read them one at a time.`);
  };

  const focusTarget = (i: number) => {
    const list = targets();
    if (!list.length) return;
    const k = ((i % list.length) + list.length) % list.length;
    const m = read(list[k]!, k);
    setBounds({ w: stage.current?.clientWidth ?? 0, h: stage.current?.clientHeight ?? 0 });
    setCursor(k);
    setSelection({ x: m.x - 4, y: m.y - 4, width: m.width + 8, height: m.height + 8 });
    setMeasured([m]);
    say(describe(m));
  };

  const point = (e: PointerEvent<HTMLDivElement>) => {
    const root = e.currentTarget;
    const r = root.getBoundingClientRect();
    const sx = root.offsetWidth ? r.width / root.offsetWidth : 1;
    const sy = root.offsetHeight ? r.height / root.offsetHeight : 1;
    // Relative to the padding box, where the overlay is placed.
    return { x: (e.clientX - r.left) / sx - root.clientLeft, y: (e.clientY - r.top) / sy - root.clientTop };
  };

  const endDrag = () => {
    origin.current = null;
    setDragging(false);
  };

  return (
    <div className={cn("w-full", className)}>
      <div
        ref={stage}
        role="application"
        aria-label={label}
        aria-describedby={helpId}
        tabIndex={0}
        data-su-measuring={selection ? "" : undefined}
        className={cn("relative isolate grid min-h-72 w-full cursor-crosshair touch-none select-none place-items-center overflow-hidden rounded-xl border border-border bg-muted/30 px-6 py-8", focusRing)}
        onKeyDown={(e) => {
          const k = e.key;
          if (k === "Enter" || k === " ") all();
          else if (k === "Escape") {
            if (!selection) return;
            clear();
            say("Cleared");
          } else if (k === "ArrowRight" || k === "ArrowDown") focusTarget(cursor + 1);
          else if (k === "ArrowLeft" || k === "ArrowUp") focusTarget(cursor < 0 ? -1 : cursor - 1);
          else if (k === "Home") focusTarget(0);
          else if (k === "End") focusTarget(targets().length - 1);
          else return;
          e.preventDefault();
        }}
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return;
          const p = point(e);
          origin.current = { ...p, id: e.pointerId };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const a = origin.current;
          if (a?.id !== e.pointerId) return;
          const b = point(e);
          const next = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
          if (next.width < 4 && next.height < 4) return;
          setDragging(true);
          setCursor(-1);
          setSelection(next);
          measure(next);
        }}
        onPointerUp={(e) => {
          if (origin.current?.id !== e.pointerId) return;
          // A press without a drag clears; a drag leaves its numbers up to be read.
          if (!dragging) clear();
          endDrag();
        }}
        onPointerCancel={() => {
          clear();
          endDrag();
        }}
        onLostPointerCapture={() => {
          if (origin.current) endDrag();
        }}
      >
        <div className="pointer-events-none w-full max-w-[20rem]">{children}</div>
        {selection ? (
          // Physical coordinates and "W × H" readouts: kept left-to-right so an RTL page does not swap the numbers.
          <div aria-hidden="true" dir="ltr" className="pointer-events-none absolute inset-0 z-10" data-su-measure-overlay="">
            <div
              className={cn("absolute border border-chart-1/80 bg-chart-1/[0.08]", dragging ? "border-solid" : "border-dashed")}
              style={{ left: selection.x, top: selection.y, width: selection.width, height: selection.height }}
            />
            {/* Boxes are cut to the selection, so dragging a small box over a big card shows only its slice. */}
            <div className="absolute inset-0" style={{ clipPath: `inset(${selection.y}px calc(100% - ${selection.x + selection.width}px) calc(100% - ${selection.y + selection.height}px) ${selection.x}px)` }}>
              {measured.map((m) => {
                const showPad = m.padding[3] >= 8 && m.width >= 90;
                return (
                  <div key={m.key} className="absolute border border-chart-1 bg-chart-1/[0.06]" style={{ left: m.x, top: m.y, width: m.width, height: m.height }} data-su-measure-box={m.name}>
                    {showPad ? <div className="absolute inset-y-0 left-0 border-r border-dashed border-chart-1/70 bg-[repeating-linear-gradient(135deg,color-mix(in_oklch,var(--chart-1)_22%,transparent)_0_2px,transparent_2px_6px)]" style={{ width: m.padding[3] }} /> : null}
                  </div>
                );
              })}
            </div>
            {/* Labels sit outside the clip so a box cut by the selection still says what it is. */}
            {measured.map((m) => {
              const pad = paddingText(m.padding);
              const parts = [`${Math.round(m.width)} × ${Math.round(m.height)}`, m.radius > 2 ? `R${m.radius}` : "", m.width >= 90 ? pad : "", m.gap >= 4 && m.width >= 140 ? `G${m.gap}` : ""].filter(Boolean);
              const below = m.y + m.height + 18 <= stageH;
              // 10px mono is about 6px a character: keep the whole label inside the stage.
              const half = (parts.join(" · ").length * 6.1 + 8) / 2;
              const cx = Math.min(Math.max(m.x + m.width / 2, half + 2), Math.max(half + 2, bounds.w - half - 2));
              return (
                <span
                  key={`l${m.key}`}
                  className="absolute -translate-x-1/2 whitespace-nowrap rounded-[4px] bg-[color-mix(in_oklch,var(--chart-1)_76%,black)] px-1 py-px font-mono text-[10px] leading-[14px] text-white tabular-nums shadow-sm"
                  style={{ left: cx, top: below ? m.y + m.height + 3 : m.y + 3 }}
                >
                  {parts.join(" · ")}
                </span>
              );
            })}
            <span
              className="absolute -translate-x-full whitespace-nowrap rounded-[4px] bg-foreground px-1 py-px font-mono text-[10px] leading-[14px] text-background tabular-nums"
              style={{ left: Math.min(bounds.w, Math.max(56, selection.x + selection.width)), top: selection.y >= 18 ? selection.y - 17 : Math.max(0, Math.min(selection.y + selection.height + 3, stageH - 17)) }}
            >
              {Math.round(selection.width)} × {Math.round(selection.height)}
            </span>
          </div>
        ) : null}
      </div>
      <p id={helpId} className="sr-only">
        Drag to measure an area. Enter measures everything, arrow keys step through the marked elements, Escape clears.
      </p>
      {announce ? (
        <span role="status" className="sr-only">
          {message}
        </span>
      ) : null}
    </div>
  );
}

export default MeasureLens;
