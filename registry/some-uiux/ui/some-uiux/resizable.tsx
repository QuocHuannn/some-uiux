"use client";
/** @registry name="resizable" type="ui" title="Resizable panels" description="Split panels with draggable, keyboard-operable handles, min and max sizes, collapsible panels, sizes saved between visits, and linked columns that share one snapping width." */

import { Children, cloneElement, createContext, isValidElement, useCallback, useContext, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactElement, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { dragWidth, initialSizes, keyDirection, keyStep, nearestSize, parseSaved, pxToPercent, resize, stepSize, type PanelLimits } from "./resizable-utils";

export type ResizableDirection = "horizontal" | "vertical";

interface Ctx {
  direction: ResizableDirection;
  dragging: boolean;
}
const GroupCtx = createContext<Ctx>({ direction: "horizontal", dragging: false });

export interface ResizablePanelProps {
  children?: ReactNode;
  /** Starting size in %. Panels without one share what is left. */
  defaultSize?: number;
  /** Smallest size in % (unless collapsed). Default 10. */
  minSize?: number;
  /** Largest size in %. Default 100. */
  maxSize?: number;
  /** Can shrink to nothing: drag it shut, or press Enter on its handle. */
  collapsible?: boolean;
  /** Accessible name for the panel region. */
  label?: string;
  className?: string;
}

/** One panel. Place it inside a ResizablePanelGroup, with a ResizableHandle between neighbours. */
export function ResizablePanel(props: ResizablePanelProps): null {
  // Rendered by the group, which owns the sizes and reads these props.
  void props;
  return null;
}
ResizablePanel.displayName = "ResizablePanel";

export interface ResizableHandleProps {
  /** A small grip in the middle of the line. Default false. */
  withGrip?: boolean;
  /** Names the divider for screen readers, e.g. "Resize sidebar". */
  label?: string;
  className?: string;
}

/** The divider between two panels: a focusable separator. The group wires it up. */
export function ResizableHandle(props: ResizableHandleProps & { __handle?: HandleInternals }) {
  return props.__handle ? <HandleView {...props} __handle={props.__handle} /> : null;
}
ResizableHandle.displayName = "ResizableHandle";

export interface ResizablePanelGroupProps {
  /** "horizontal": side by side. "vertical": stacked. Default "horizontal". */
  direction?: ResizableDirection;
  /** ResizablePanel and ResizableHandle elements, alternating. */
  children: ReactNode;
  /** Remembers the sizes in localStorage under this key. Applied right after mount, so a server render shows the defaults. */
  storageKey?: string;
  /** Called with the sizes (%) after every change. */
  onLayout?: (sizes: number[]) => void;
  /** Name for the group landmark. */
  label?: string;
  className?: string;
}

const HANDLE_PX = 1;
const noSubscribe = () => () => {};
const isClient = () => true;
const isServer = () => false;
/** Reads back the defaults key: "<count>|<sizes joined by commas>", an empty entry for a panel with no default. */
function parseDefaults(key: string): (number | undefined)[] {
  const bar = key.indexOf("|");
  if (Number(key.slice(0, bar)) === 0) return [];
  return key
    .slice(bar + 1)
    .split(",")
    .map((v) => (v === "" ? undefined : Number(v)));
}
function readSaved(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // private mode
  }
}

/**
 * Split panels. Drag a handle, or focus it and use the arrow keys (Shift for 10%), Home and End to reach a
 * panel's limits, Enter to collapse or reopen a collapsible neighbour, and double click to reset. Handles
 * are role=separator with the size of the panel before them. Give the group a height (or let its parent
 * give it one): panels fill it.
 */
export function ResizablePanelGroup({ direction = "horizontal", children, storageKey, onLayout, label, className }: ResizablePanelGroupProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children).filter(isValidElement) as ReactElement<ResizablePanelProps & ResizableHandleProps>[];
  const panels = items.filter((c) => c.type === ResizablePanel);
  const limits: PanelLimits[] = panels.map((p) => ({ min: p.props.minSize, max: p.props.maxSize, collapsible: p.props.collapsible }));
  const defaultSizes = panels.map((p) => p.props.defaultSize);
  // The array is rebuilt every render; its count and joined values say when it really changed.
  const defaultsKey = `${defaultSizes.length}|${defaultSizes.join(",")}`;
  const defaults = useMemo(() => initialSizes(parseDefaults(defaultsKey)), [defaultsKey]);
  const [sizes, setSizes] = useState(defaults);
  const [dragging, setDragging] = useState(false);
  const before = useRef<Record<number, number>>({}); // the size a collapsed panel returns to
  const key = storageKey ? `su-resizable:${storageKey}` : undefined;
  const horizontal = direction === "horizontal";

  // Saved sizes apply on the client, once per key: the server render and the hydration render show the defaults, and
  // React renders again with the saved sizes right after hydration.
  const client = useSyncExternalStore(noSubscribe, isClient, isServer);
  const want = client ? key : undefined;
  const [appliedKey, setAppliedKey] = useState<string | undefined>(undefined);
  if (want !== appliedKey) {
    setAppliedKey(want);
    const saved = want ? parseSaved(readSaved(want), panels.length) : null;
    if (saved) setSizes(saved);
  }

  const commit = useCallback(
    (next: number[]) => {
      setSizes(next);
      onLayout?.(next);
      if (!key) return;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* private mode or full */
      }
    },
    [key, onLayout],
  );

  const room = () => {
    const el = root.current;
    if (!el) return 0;
    const full = horizontal ? el.clientWidth : el.clientHeight;
    return full - HANDLE_PX * Math.max(0, panels.length - 1);
  };

  const move = (i: number, delta: number, from: number[] = sizes) => commit(resize(from, i, delta, limits));

  const onKey = (i: number, e: KeyboardEvent<HTMLElement>) => {
    const dir = keyDirection(e.key, direction);
    if (dir) {
      e.preventDefault();
      move(i, dir * keyStep(e.shiftKey));
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      // Home: the panel before the handle at its smallest; End: at its largest.
      move(i, e.key === "Home" ? -100 : 100);
    } else if (e.key === "Enter") {
      const target = limits[i]?.collapsible ? i : limits[i + 1]?.collapsible ? i + 1 : -1;
      if (target < 0) return;
      e.preventDefault();
      const other = target === i ? i + 1 : i;
      const now = sizes[target] ?? 0;
      const next = sizes.slice();
      const room = next[other] ?? 0;
      if (now > 0) {
        before.current[target] = now;
        next[other] = room + now;
        next[target] = 0;
        commit(next);
      } else {
        const back = Math.min(before.current[target] ?? defaults[target] ?? 25, room - (limits[other]?.collapsible ? 0 : (limits[other]?.min ?? 10)));
        const opened = Math.max(back, 0);
        next[target] = opened;
        next[other] = room - opened;
        commit(next.map((v) => Math.round(v * 1000) / 1000));
      }
    }
  };

  const drag = useRef<{ x: number; start: number[]; room: number } | null>(null);
  const down = (i: number, e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: horizontal ? e.clientX : e.clientY, start: sizes, room: room() };
    setDragging(true);
  };
  const moveTo = (i: number, e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const px = (horizontal ? e.clientX : e.clientY) - d.x;
    move(i, pxToPercent(px, d.room), d.start);
  };
  const up = () => {
    drag.current = null;
    setDragging(false);
  };

  // The panel index at each child: a handle sits after the panel with the same index.
  const at: number[] = [];
  for (let k = 0, n = -1; k < items.length; k++) {
    if (items[k]!.type === ResizablePanel) n += 1;
    at.push(n);
  }
  const style: CSSProperties = { display: "flex", flexDirection: horizontal ? "row" : "column" };
  return (
    <GroupCtx.Provider value={{ direction, dragging }}>
      <div ref={root} role="group" aria-label={label} data-direction={direction} data-dragging={dragging || undefined} style={style} className={cn("h-full w-full min-h-0 min-w-0", className)}>
        {/* eslint-disable-next-line react-hooks/refs -- the handle callbacks read refs only when an event fires */}
        {items.map((c, k) => {
          if (c.type === ResizablePanel) {
            const i = at[k]!;
            const size = sizes[i] ?? 0;
            return (
              <div
                key={k}
                id={`${id}-p${i}`}
                role={c.props.label ? "region" : undefined}
                aria-label={c.props.label}
                data-collapsed={size === 0 || undefined}
                style={{ flex: `${size} 1 0px`, minWidth: 0, minHeight: 0, overflow: "hidden" }}
                className={cn("relative", !dragging && "transition-[flex-grow] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", c.props.className)}
              >
                {c.props.children}
              </div>
            );
          }
          if (c.type === ResizableHandle) {
            const i = at[k]!; // between panel i and i + 1
            const a = limits[i] ?? {};
            const now = sizes[i] ?? 0;
            return cloneElement(c as ReactElement<Record<string, unknown>>, {
              key: k,
              __handle: {
                id: `${id}-p${i}`,
                now,
                min: a.collapsible ? 0 : (a.min ?? 10),
                max: a.max ?? 100,
                onKey: (e: KeyboardEvent<HTMLElement>) => onKey(i, e),
                onDown: (e: PointerEvent<HTMLElement>) => down(i, e),
                onMove: (e: PointerEvent<HTMLElement>) => moveTo(i, e),
                onUp: up,
                onReset: () => commit(defaults),
              },
            });
          }
          return c;
        })}
      </div>
    </GroupCtx.Provider>
  );
}

interface HandleInternals {
  id: string;
  now: number;
  min: number;
  max: number;
  onKey: (e: KeyboardEvent<HTMLElement>) => void;
  onDown: (e: PointerEvent<HTMLElement>) => void;
  onMove: (e: PointerEvent<HTMLElement>) => void;
  onUp: () => void;
  onReset: () => void;
}

function HandleView({ withGrip, label, className, __handle: h }: ResizableHandleProps & { __handle: HandleInternals }) {
  const { direction, dragging } = useContext(GroupCtx);
  const horizontal = direction === "horizontal";
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={horizontal ? "vertical" : "horizontal"}
      aria-label={label ?? "Resize panels"}
      aria-controls={h.id}
      aria-valuenow={Math.round(h.now)}
      aria-valuemin={Math.round(h.min)}
      aria-valuemax={Math.round(h.max)}
      data-dragging={dragging || undefined}
      onKeyDown={h.onKey}
      onPointerDown={h.onDown}
      onPointerMove={h.onMove}
      onPointerUp={h.onUp}
      onPointerCancel={h.onUp}
      onDoubleClick={h.onReset}
      style={{ flex: "none", [horizontal ? "width" : "height"]: HANDLE_PX, touchAction: "none" }}
      className={cn(
        "group/handle relative z-10 bg-border outline-none transition-colors ease-(--su-ease-out) duration-(--su-dur-fast)",
        horizontal ? "cursor-col-resize" : "cursor-row-resize",
        // A wider target than the 1px line: 12px, 20px on touch screens.
        horizontal ? "after:absolute after:inset-y-0 after:-inset-x-1.5 pointer-coarse:after:-inset-x-2.5" : "after:absolute after:inset-x-0 after:-inset-y-1.5 pointer-coarse:after:-inset-y-2.5",
        "after:content-['']",
        "hover:bg-foreground/30 focus-visible:bg-ring data-[dragging]:bg-ring",
        className,
      )}
    >
      {withGrip && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[5px] border border-border bg-card text-muted-foreground shadow-xs",
            horizontal ? "h-5 w-3" : "h-3 w-5 rotate-90",
          )}
        >
          <svg viewBox="0 0 8 12" className="size-2.5" fill="currentColor">
            <circle cx="2.5" cy="3" r="1" />
            <circle cx="5.5" cy="3" r="1" />
            <circle cx="2.5" cy="6" r="1" />
            <circle cx="5.5" cy="6" r="1" />
            <circle cx="2.5" cy="9" r="1" />
            <circle cx="5.5" cy="9" r="1" />
          </svg>
        </span>
      )}
    </div>
  );
}

/* Linked columns below: adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/linked-columns/index.tsx @dae24ee. */

export interface ResizableColumn {
  id: string;
  title: string;
  description?: string;
  content: ReactNode;
}

export interface ResizableColumnsProps {
  columns: readonly ResizableColumn[];
  /** The widths (px) every column snaps to when a drag ends. Default [168, 208, 248, 288]. */
  sizes?: readonly number[];
  /** Controlled shared width in px. */
  width?: number;
  /** Starting width in px when uncontrolled; snaps to the nearest size. Default the second size. */
  defaultWidth?: number;
  /** Called with the new width after a drag ends, a key press or a reset. */
  onWidthChange?: (width: number) => void;
  /** Fades column content to placeholder bars while a divider is held, so long text does not reflow on every frame. Default true. */
  skeleton?: boolean;
  /** Name for the group. Default "Columns". */
  label?: string;
  /** Accessible name of the divider after a column. Default `Resize all columns, after ${title}`. */
  handleLabel?: (column: ResizableColumn) => string;
  className?: string;
}

const COLUMN_SIZES = [168, 208, 248, 288] as const;

/**
 * Columns that share one width. Drag any divider and every column follows it; let go and the width settles on
 * the nearest of `sizes`. Dividers are role=separator: Left and Right step through the sizes (mirrored in a
 * right-to-left page), Home and End jump to the smallest and largest, Escape during a drag puts it back, and a
 * double click returns to the starting width. The row scrolls sideways when it is wider than its container.
 */
export function ResizableColumns({ columns, sizes = COLUMN_SIZES, width, defaultWidth, onWidthChange, skeleton = true, label = "Columns", handleLabel, className }: ResizableColumnsProps) {
  const id = useId();
  const options = sizes.length ? sizes : COLUMN_SIZES;
  const min = Math.min(...options);
  const max = Math.max(...options);
  const start = nearestSize(options, defaultWidth ?? options[Math.min(1, options.length - 1)]!);
  const [inner, setInner] = useState(start);
  const current = width ?? inner;
  const [held, setHeld] = useState<number | null>(null);
  const [sync, setSync] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ boundary: number; from: number; x: number; pointer: number; sign: number; now: number } | null>(null);

  // A drag writes the width straight to the row; after it, the committed width is written back here.
  useLayoutEffect(() => {
    track.current?.style.setProperty("--su-col-w", `${current}px`);
  }, [current, sync]);

  const commit = (next: number) => {
    if (width === undefined) setInner(next);
    if (next !== current) onWidthChange?.(next);
    setSync((n) => n + 1);
  };
  const sign = (el: HTMLElement) => (getComputedStyle(el).direction === "rtl" ? -1 : 1);

  const end = (cancel: boolean) => {
    const g = gesture.current;
    if (!g) return;
    gesture.current = null;
    setHeld(null);
    commit(cancel ? g.from : nearestSize(options, g.now));
  };
  const onDown = (i: number, e: PointerEvent<HTMLElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { boundary: i + 1, from: current, x: e.clientX, pointer: e.pointerId, sign: sign(e.currentTarget), now: current };
    setHeld(i);
  };
  const onMove = (e: PointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    g.now = dragWidth(g.from, g.sign * (e.clientX - g.x), g.boundary, min, max);
    track.current?.style.setProperty("--su-col-w", `${g.now}px`);
  };
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape") {
      if (!gesture.current) return;
      e.preventDefault();
      end(true);
      return;
    }
    let next: number | undefined;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") next = stepSize(options, current, (e.key === "ArrowRight" ? 1 : -1) * sign(e.currentTarget));
    else if (e.key === "Home") next = min;
    else if (e.key === "End") next = max;
    if (next === undefined || gesture.current) return;
    e.preventDefault();
    commit(next);
  };

  const dragging = held !== null;
  const last = columns.length > 1 ? columns.length - 1 : columns.length;
  return (
    <div role="group" aria-label={label} data-dragging={dragging || undefined} className={cn("group/cols w-fit min-w-0 max-w-full overflow-hidden rounded-xl border border-border bg-card text-card-foreground", className)}>
      <div className="overflow-x-auto overscroll-x-contain [scrollbar-width:thin]">
        <div ref={track} id={`${id}-row`} className="flex w-max" style={{ "--su-col-w": `${current}px` } as CSSProperties}>
          {columns.map((c, i) => (
            <section
              key={c.id}
              aria-labelledby={`${id}-${i}`}
              style={{ width: "var(--su-col-w)" }}
              className="relative min-h-56 shrink-0 border-e border-border p-3 last:border-e-0 group-data-[dragging]/cols:transition-none transition-[width] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none"
            >
              <header className="mb-3 min-h-11">
                <h3 id={`${id}-${i}`} className="truncate text-[13px] font-semibold text-foreground">
                  {c.title}
                </h3>
                {c.description && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{c.description}</p>}
              </header>
              <div className={cn("relative", skeleton && "transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-data-[dragging]/cols:opacity-0 motion-reduce:transition-none")}>{c.content}</div>
              {skeleton && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-17 grid gap-2 opacity-0 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) group-data-[dragging]/cols:opacity-100 motion-reduce:transition-none">
                  <span className="h-20 rounded-md bg-muted" />
                  <span className="h-3 w-3/4 rounded-full bg-muted" />
                  <span className="h-3 w-1/2 rounded-full bg-muted" />
                </div>
              )}
              {i < last && (
                <div
                  role="separator"
                  tabIndex={0}
                  aria-orientation="vertical"
                  aria-label={handleLabel ? handleLabel(c) : `Resize all columns, after ${c.title}`}
                  aria-controls={`${id}-row`}
                  aria-valuenow={Math.round(current)}
                  aria-valuemin={min}
                  aria-valuemax={max}
                  aria-valuetext={`${Math.round(current)} pixels wide`}
                  data-held={held === i || undefined}
                  onKeyDown={onKey}
                  onPointerDown={(e) => onDown(i, e)}
                  onPointerMove={onMove}
                  onPointerUp={() => end(false)}
                  onPointerCancel={() => end(true)}
                  onLostPointerCapture={() => end(true)}
                  onDoubleClick={() => commit(start)}
                  style={{ touchAction: "none" }}
                  className={cn(
                    "group/col-handle absolute inset-y-0 -end-1.5 z-10 w-3 cursor-col-resize rounded-sm outline-none pointer-coarse:-end-2.5 pointer-coarse:w-5",
                    held === i && "z-20",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 inset-y-1 mx-auto w-0.5 rounded-full bg-transparent transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) group-hover/col-handle:bg-foreground/30 group-focus-visible/col-handle:w-[3px] group-focus-visible/col-handle:bg-ring group-data-[held]/col-handle:bg-ring"
                  />
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
