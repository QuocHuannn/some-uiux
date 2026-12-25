"use client";
/** @registry name="window-chrome" type="ui" title="Window Chrome" description="A desktop-style window frame for previews, artifacts and tool panes: a title bar with window controls, document tabs, a toolbar and a status bar. Minimize folds the body, Maximize fills the page or the desk, an unsaved dot sits on Close. In a WindowDesk windows drag, resize and raise, by pointer or keyboard." */
/*
 * Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#window.html and
 * data/demos.json#traffic-lights.html @3fe7293. Rewritten for the kit: theme tokens, real buttons with names, document tabs
 * with the tablist keyboard model, keyboard move and resize, a desk that keeps the windows in bounds and in stacking order.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";

/* ── Desk ── */

interface DeskApi {
  /** Desk size in px, null until measured. */
  size: { width: number; height: number } | null;
  /** Window ids, back to front. */
  order: string[];
  /** Window ids in the order they mounted: a window's place in the cascade. */
  slots: string[];
  /** Some window's default position plus width runs past the desk: every window not moved yet cascades instead. */
  cascade: boolean;
  /** `reach`: the window's default x plus its default width. */
  register: (id: string, reach: number) => () => void;
  raise: (id: string) => void;
}

const DeskContext = createContext<DeskApi | null>(null);

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface WindowDeskProps {
  children: ReactNode;
  /** Names the desk for screen readers. */
  "aria-label"?: string;
  /** Size the desk here (a height is required: windows are placed inside it). */
  className?: string;
}

/**
 * A bounded surface for several windows. Windows inside it drag by the title bar, resize from the corner, come to the
 * front when clicked or focused, and Maximize fills the desk instead of the page.
 */
export function WindowDesk({ children, className, "aria-label": label = "Windows" }: WindowDeskProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<DeskApi["size"]>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [reach, setReach] = useState<Record<string, number>>({});

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize((s) => (s && s.width === el.clientWidth && s.height === el.clientHeight ? s : { width: el.clientWidth, height: el.clientHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const register = useCallback((id: string, r: number) => {
    setOrder((o) => (o.includes(id) ? o : [...o, id]));
    setReach((m) => ({ ...m, [id]: r }));
    return () => {
      setOrder((o) => o.filter((x) => x !== id));
      setReach((m) => {
        const next = { ...m };
        delete next[id];
        return next;
      });
    };
  }, []);
  const raise = useCallback((id: string) => setOrder((o) => (o[o.length - 1] === id || !o.includes(id) ? o : [...o.filter((x) => x !== id), id])), []);
  const slots = useMemo(() => Object.keys(reach), [reach]);
  const cascade = !!size && Object.values(reach).some((r) => r > size.width);
  const api = useMemo(() => ({ size, order, slots, cascade, register, raise }), [size, order, slots, cascade, register, raise]);

  return (
    <DeskContext.Provider value={api}>
      <div
        ref={ref}
        role="group"
        aria-label={label}
        className={cn(
          "relative isolate h-80 overflow-hidden rounded-xl border bg-[color-mix(in_srgb,var(--muted)_55%,var(--background))]",
          "bg-[radial-gradient(color-mix(in_srgb,var(--foreground)_10%,transparent)_1px,transparent_1px)] bg-size-[16px_16px]",
          className,
        )}
      >
        {children}
      </div>
    </DeskContext.Provider>
  );
}

/* ── Window ── */

export interface WindowTab {
  value: string;
  label: ReactNode;
}

export type WindowControls = "dots" | "icons" | "none";

export interface WindowChromeProps {
  /** Shown in the title bar; also names the window. */
  title: ReactNode;
  /** Plain-text name for the control labels ("Close Notes") when `title` is not a string. */
  label?: string;
  /** A small icon before the title. */
  icon?: ReactNode;
  /** Actions at the end of the title bar (icon buttons, a Share button). */
  toolbar?: ReactNode;
  /** A status bar under the body. */
  footer?: ReactNode;
  /** The body. With `tabs`, a function gets the open tab's value. */
  children?: ReactNode | ((tab: string) => ReactNode);
  /** "dots": round controls before the title (default). "icons": icon buttons at the end. "none": no controls. */
  controls?: WindowControls;
  /** Colour the dots (close, minimize, maximize). Off: neutral dots. Windows behind the front one are always neutral. */
  tinted?: boolean;
  /** Shows the Close control. */
  onClose?: () => void;
  /** Unsaved changes: a dot sits on Close, and its label says so. */
  dirty?: boolean;
  /** Minimize folds the body away, leaving the title bar. Default true. */
  collapsible?: boolean;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Maximize fills the page (or the desk). Escape or the same control restores it. Default true. */
  expandable?: boolean;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Document tabs under the title bar. */
  tabs?: WindowTab[];
  tab?: string;
  defaultTab?: string;
  onTabChange?: (tab: string) => void;
  /** Outside a desk: draw the window as the front one (default true). Inside a desk the desk decides. */
  active?: boolean;
  /** In a WindowDesk: where the window starts, in px from the desk's top-left corner. */
  defaultPosition?: { x: number; y: number };
  /** In a WindowDesk: the starting size in px. Default 320 × 220. */
  defaultSize?: { width: number; height: number };
  /** In a WindowDesk: the smallest size a resize allows. Default 220 × 140. */
  minSize?: { width: number; height: number };
  /** In a WindowDesk: a resize grip in the bottom-right corner. Default true. */
  resizable?: boolean;
  className?: string;
  /** Classes for the body (padding, background). */
  bodyClassName?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const GLYPH = {
  close: <path d="M5 5l6 6M11 5l-6 6" />,
  minimize: <path d="M4.5 8h7" />,
  maximize: <path d="M5.5 10.5l5-5M6.5 5.5h4v4" />,
  restore: <path d="M10.5 5.5l-5 5M9.5 10.5h-4v-4" />,
};
const ICON = {
  close: (
    <svg {...svg}>
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
    </svg>
  ),
  minimize: (
    <svg {...svg}>
      <path d="M4 11.5h8" />
    </svg>
  ),
  maximize: (
    <svg {...svg}>
      <rect x="3.75" y="3.75" width="8.5" height="8.5" rx="1.5" />
    </svg>
  ),
  restore: (
    <svg {...svg}>
      <rect x="3.25" y="5.25" width="7.5" height="7.5" rx="1.5" />
      <path d="M5.75 3.25h5.5a1.5 1.5 0 0 1 1.5 1.5v5.5" />
    </svg>
  ),
  grip: (
    <svg {...svg} strokeWidth={1.3}>
      <path d="M12.5 6.5v6h-6M12.5 9.5v3h-3" />
    </svg>
  ),
};

// Close is mixed toward the card so the pure destructive red does not outshout the other two dots.
const DOT_TINT = {
  close: "bg-[color-mix(in_oklab,var(--destructive)_85%,var(--card))]",
  minimize: "bg-chart-4",
  maximize: "bg-chart-3",
} as const;
/** The same colours while the pointer is over the controls of a window behind the front one. */
const DOT_HOVER = {
  close: "group-hover/dots:bg-[color-mix(in_oklab,var(--destructive)_85%,var(--card))]",
  minimize: "group-hover/dots:bg-chart-4",
  maximize: "group-hover/dots:bg-chart-3",
} as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

function useControllable<T>(value: T | undefined, fallback: T, onChange?: (v: NonNullable<T>) => void): [T, (v: NonNullable<T>) => void] {
  const [inner, setInner] = useState(fallback);
  const current = value ?? inner;
  const set = useCallback(
    (v: NonNullable<T>) => {
      if (value === undefined) setInner(v);
      onChange?.(v);
    },
    [value, onChange],
  );
  return [current, set];
}

const MOTION = `
[data-su-window-body]{display:grid;grid-template-rows:1fr;transition:grid-template-rows var(--su-dur,180ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)),visibility 0s}
[data-su-window-body][data-collapsed]{grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows var(--su-dur-fast,120ms) var(--su-ease-out,cubic-bezier(.22,1,.36,1)),visibility 0s var(--su-dur-fast,120ms)}
[data-su-window-body]>*{min-height:0;overflow:hidden}
@media (prefers-reduced-motion:reduce){[data-su-window-body],[data-su-window-body][data-collapsed]{transition:none}}
`;

/**
 * A window frame. On its own it sits in the flow (Maximize lifts it over the page); inside a WindowDesk it is placed
 * absolutely and can be moved, resized and raised.
 */
export function WindowChrome({
  title,
  label,
  icon,
  toolbar,
  footer,
  children,
  controls = "dots",
  tinted = true,
  onClose,
  dirty = false,
  collapsible = true,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  expandable = true,
  expanded: expandedProp,
  defaultExpanded = false,
  onExpandedChange,
  tabs,
  tab: tabProp,
  defaultTab,
  onTabChange,
  active: activeProp = true,
  defaultPosition = { x: 24, y: 24 },
  defaultSize = { width: 320, height: 220 },
  minSize = { width: 220, height: 140 },
  resizable = true,
  className,
  bodyClassName,
}: WindowChromeProps) {
  const desk = useContext(DeskContext);
  const id = useId();
  const titleId = `${id}-title`;
  const hintId = `${id}-hint`;
  const name = typeof title === "string" ? title : (label ?? "window");

  const [collapsed, setCollapsed] = useControllable(collapsedProp, defaultCollapsed, onCollapsedChange);
  const [expanded, setExpanded] = useControllable(expandedProp, defaultExpanded, onExpandedChange);
  const [openTab, setTab] = useControllable(tabProp, defaultTab, onTabChange);
  // Nothing open yet means the first tab, also when the tabs come after mount. It stays open when another is put before it.
  const [firstTab, setFirstTab] = useState(tabs?.[0]?.value);
  if (tabs?.[0] && !tabs.some((t) => t.value === firstTab)) setFirstTab(tabs[0].value);
  const tab = openTab ?? (tabs?.length ? firstTab : undefined) ?? "";

  // Desk placement: kept in state, clamped to the desk on every render so a smaller desk never hides a window.
  // null until the window is moved: it sits at defaultPosition, or on the cascade when the desk is too narrow for the layout.
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState(defaultSize);
  const [dragging, setDragging] = useState<"move" | "resize" | null>(null);
  const drag = useRef<{ x: number; y: number; w: number; h: number; px: number; py: number } | null>(null);

  const register = desk?.register;
  const reach = defaultPosition.x + defaultSize.width;
  useIsoLayoutEffect(() => register?.(id, reach), [register, id, reach]);

  const order = desk?.order ?? [];
  const z = desk ? Math.max(1, order.indexOf(id) + 1) : undefined;
  const active = desk ? order.length === 0 || order[order.length - 1] === id : activeProp;
  const raise = () => desk?.raise(id);

  const deskW = desk?.size?.width ?? Infinity;
  const deskH = desk?.size?.height ?? Infinity;
  const width = clamp(size.width, Math.min(minSize.width, deskW), deskW);
  const height = clamp(size.height, Math.min(minSize.height, deskH), deskH);
  const slot = desk ? Math.max(0, desk.slots.indexOf(id)) : 0;
  const at = pos ?? (desk?.cascade ? { x: 12 + slot * 24, y: 12 + slot * 28 } : defaultPosition);
  const x = clamp(at.x, 0, deskW - width);
  const y = clamp(at.y, 0, deskH - (collapsed ? 40 : height));
  const placed = desk && !expanded;

  const moveBy = (dx: number, dy: number) => setPos({ x: clamp(x + dx, 0, deskW - width), y: clamp(y + dy, 0, deskH - (collapsed ? 40 : height)) });
  const resizeBy = (dw: number, dh: number) =>
    setSize({ width: clamp(width + dw, minSize.width, deskW - x), height: clamp(height + dh, minSize.height, deskH - y) });

  const toggleExpanded = () => {
    if (!expandable) return;
    if (!expanded && collapsed) setCollapsed(false);
    setExpanded(!expanded);
  };

  // Lifted over the page: Escape anywhere restores it, so the reader is never stuck behind it, and the page under the
  // backdrop does not scroll. The element focused when it lifted gets focus back after a backdrop click.
  const frameRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!expanded || desk) return;
    returnFocus.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) setExpanded(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      root.style.overflow = overflow;
    };
  }, [expanded, desk, setExpanded]);
  const restoreFromBackdrop = () => {
    setExpanded(false);
    const back = returnFocus.current?.isConnected ? returnFocus.current : frameRef.current?.querySelector<HTMLElement>("[data-su-window-max]");
    back?.focus({ preventScroll: true });
  };

  const onTitlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!placed || e.button !== 0) return;
    const t = e.target as HTMLElement;
    if (t.closest("button:not([data-su-window-handle]),a,input,select,textarea,[role=tab]")) return;
    e.preventDefault();
    raise();
    (e.currentTarget.querySelector("[data-su-window-handle]") as HTMLElement | null)?.focus({ preventScroll: true });
    drag.current = { x, y, w: width, h: height, px: e.clientX, py: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging("move");
  };
  const onGripPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    raise();
    e.currentTarget.focus({ preventScroll: true });
    drag.current = { x, y, w: width, h: height, px: e.clientX, py: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging("resize");
  };
  const onDragMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || !dragging) return;
    const dx = e.clientX - d.px;
    const dy = e.clientY - d.py;
    if (dragging === "move") setPos({ x: clamp(d.x + dx, 0, deskW - d.w), y: clamp(d.y + dy, 0, deskH - (collapsed ? 40 : d.h)) });
    else setSize({ width: clamp(d.w + dx, minSize.width, deskW - d.x), height: clamp(d.h + dy, minSize.height, deskH - d.y) });
  };
  const endDrag = () => {
    drag.current = null;
    setDragging(null);
  };

  const step = (e: KeyboardEvent) => (e.shiftKey ? 40 : 8);
  const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const onHandleKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const a = ARROWS[e.key];
    if (!a || expanded) return;
    e.preventDefault();
    moveBy(a[0] * step(e), a[1] * step(e));
  };
  const onGripKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const a = ARROWS[e.key];
    if (!a) return;
    e.preventDefault();
    resizeBy(a[0] * step(e), a[1] * step(e));
  };

  /* Tabs: automatic activation, arrows wrap, Home and End jump. */
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const onTabKey = (e: KeyboardEvent, i: number) => {
    if (!tabs) return;
    const n = tabs.length;
    const next = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(tabs[next].value);
    tabRefs.current[next]?.focus();
  };

  const closeLabel = dirty ? `Close ${name}, unsaved changes` : `Close ${name}`;
  const minLabel = collapsed ? `Show ${name}` : `Minimize ${name}`;
  const maxLabel = expanded ? `Restore ${name}` : `Maximize ${name}`;
  const hasDots = controls === "dots";
  const showTint = tinted && active;

  const dot = (kind: "close" | "minimize" | "maximize", onClick: (() => void) | undefined, aria: string) => {
    const glyph = kind === "maximize" && expanded ? GLYPH.restore : GLYPH[kind];
    const face = (
      <span
        aria-hidden="true"
        className={cn(
          "relative grid size-3 place-items-center rounded-full shadow-[inset_0_0_0_0.5px_rgb(0_0_0/0.18)] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
          onClick && showTint ? DOT_TINT[kind] : "bg-[color-mix(in_srgb,var(--foreground)_18%,transparent)]",
          onClick && tinted && DOT_HOVER[kind],
          !onClick && "opacity-60",
        )}
      >
        {onClick && (
          <svg
            {...svg}
            strokeWidth={2}
            className={cn(
              "size-2.5 text-[rgb(0_0_0/0.62)] opacity-0 transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none",
              "group-hover/dots:opacity-100 group-has-focus-visible/dots:opacity-100 pointer-coarse:opacity-100",
              !tinted && "text-foreground",
            )}
          >
            {glyph}
          </svg>
        )}
        {kind === "close" && dirty && (
          <span className="absolute size-1.5 rounded-full bg-[rgb(0_0_0/0.6)] transition-opacity duration-(--su-dur-fast) group-hover/dots:opacity-0 group-has-focus-visible/dots:opacity-0 motion-reduce:transition-none" />
        )}
      </span>
    );
    if (!onClick) return <span className="grid size-6 place-items-center">{face}</span>;
    return (
      <button type="button" aria-label={aria} data-su-window-max={kind === "maximize" || undefined} onClick={onClick} className={cn("grid size-6 place-items-center rounded-full", focusRing)}>
        {face}
      </button>
    );
  };

  const iconButton = (icon: ReactNode, onClick: () => void, aria: string, max?: boolean) => (
    <button
      type="button"
      aria-label={aria}
      data-su-window-max={max || undefined}
      onClick={onClick}
      className={cn(
        "grid size-7 place-items-center rounded-[7px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] hover:text-foreground motion-reduce:transition-none pointer-coarse:size-9 [&_svg]:size-4",
        focusRing,
      )}
    >
      {icon}
    </button>
  );

  const heading = (
    <span className={cn("flex min-w-0 items-center gap-1.5", hasDots && "justify-center")}>
      {icon && <span aria-hidden="true" className="flex flex-none text-muted-foreground [&_svg]:size-3.5">{icon}</span>}
      <span id={titleId} className={cn("truncate text-[12.5px] font-semibold", active ? "text-foreground/80" : "text-muted-foreground")}>
        {title}
      </span>
    </span>
  );

  // In a desk the title stays a button while maximized, so focus survives and Enter or Escape restores it.
  const handle = desk ? (
    <button
      type="button"
      data-su-window-handle
      aria-labelledby={titleId}
      aria-describedby={hintId}
      aria-roledescription="movable window title"
      onKeyDown={onHandleKey}
      onClick={(e) => {
        if (e.detail === 0) toggleExpanded();
      }}
      className={cn("flex min-w-0 justify-center rounded-[6px] px-1 py-0.5", placed && "cursor-grab", dragging === "move" && "cursor-grabbing", focusRing)}
    >
      {heading}
    </button>
  ) : (
    heading
  );

  const body = typeof children === "function" ? children(tab) : children;
  const panelId = `${id}-panel`;

  const style: CSSProperties | undefined = placed
    ? { position: "absolute", left: x, top: y, width, height: collapsed ? undefined : height, zIndex: z }
    : desk
      ? { position: "absolute", inset: 0, zIndex: (order.length || 1) + 1 }
      : undefined;

  return (
    <>
      <style href="su-window-chrome" precedence="default">
        {MOTION}
      </style>
      {expanded && !desk && <div aria-hidden="true" onClick={restoreFromBackdrop} className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />}
      <div
        ref={frameRef}
        role="group"
        aria-labelledby={titleId}
        aria-roledescription="window"
        data-active={active || undefined}
        data-expanded={expanded || undefined}
        onPointerDownCapture={desk ? raise : undefined}
        onFocusCapture={desk ? raise : undefined}
        onBlur={(e) => {
          // No focus trap: when focus moves to the page behind (Tab out, a click elsewhere), the window comes back down so
          // nothing focused hides under it. A modal dialog opened over it (a confirm) keeps it lifted.
          const to = e.relatedTarget as HTMLElement | null;
          if (expanded && !desk && to && !e.currentTarget.contains(to) && !to.closest("dialog[open]")) setExpanded(false);
        }}
        onKeyDown={(e) => {
          if (desk && expanded && e.key === "Escape") {
            e.preventDefault();
            setExpanded(false);
          }
        }}
        style={style}
        className={cn(
          "flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground",
          active
            ? "shadow-[0_18px_44px_-18px_rgb(0_0_0/0.32),0_2px_6px_-2px_rgb(0_0_0/0.08)]"
            : "shadow-[0_8px_24px_-14px_rgb(0_0_0/0.22),0_1px_3px_-1px_rgb(0_0_0/0.06)]",
          dragging && "shadow-[0_28px_60px_-18px_rgb(0_0_0/0.4),0_4px_10px_-4px_rgb(0_0_0/0.1)]",
          !desk && "w-full",
          className,
          // After className, so a height or max-width you set on the window gives way while it is folded or lifted.
          collapsed && !expanded && "h-auto min-h-0",
          expanded && !desk && "fixed inset-3 z-50 m-0 h-auto max-h-none w-auto max-w-none sm:inset-8",
        )}
      >
        <div
          onPointerDown={onTitlePointerDown}
          onPointerMove={onDragMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onDoubleClick={(e) => {
            if ((e.target as HTMLElement).closest("button:not([data-su-window-handle]),a,input,select,textarea,[role=tab]")) return;
            toggleExpanded();
          }}
          className={cn(
            "h-10 flex-none select-none border-b px-2 transition-colors duration-(--su-dur-fast) motion-reduce:transition-none",
            active ? "bg-[color-mix(in_srgb,var(--muted)_70%,var(--card))]" : "bg-card",
            collapsed && !tabs && "border-b-transparent",
            placed && "touch-none",
            hasDots ? "grid grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center gap-2" : "flex items-center gap-2 pl-3",
          )}
        >
          {hasDots && (
            <span role="group" aria-label="Window controls" className="group/dots flex items-center">
              {dot("close", onClose, closeLabel)}
              {dot("minimize", collapsible ? () => setCollapsed(!collapsed) : undefined, minLabel)}
              {dot("maximize", expandable ? toggleExpanded : undefined, maxLabel)}
            </span>
          )}
          <span className={cn("flex min-w-0", hasDots ? "justify-center" : "flex-1")}>{handle}</span>
          <span className={cn("flex min-w-0 items-center justify-end gap-1", !hasDots && "flex-none")}>
            {toolbar}
            {controls === "icons" && (
              <span role="group" aria-label="Window controls" className={cn("flex items-center gap-0.5", toolbar ? "ml-1 border-l pl-1" : undefined)}>
                {collapsible && iconButton(ICON.minimize, () => setCollapsed(!collapsed), minLabel)}
                {expandable && iconButton(expanded ? ICON.restore : ICON.maximize, toggleExpanded, maxLabel, true)}
                {onClose && (
                  <span className="relative grid">
                    {iconButton(ICON.close, onClose, closeLabel)}
                    {dirty && <span aria-hidden="true" className="pointer-events-none absolute top-1 right-1 size-1.5 rounded-full bg-[color:var(--su-accent,var(--primary))]" />}
                  </span>
                )}
              </span>
            )}
          </span>
        </div>
        {desk && (
          <span id={hintId} className="sr-only">
            {expanded ? "Enter or Escape restores the window." : "Arrow keys move the window, with Shift in larger steps. Enter maximizes it."}
          </span>
        )}

        <div data-su-window-body="" data-collapsed={collapsed || undefined} inert={collapsed || undefined} className="min-h-0 flex-1">
          <div className="flex min-h-0 flex-col">
            {tabs && tabs.length > 0 && (
              // The kit Tabs underline look: tabs sized to their label on a hairline, a 2px bar under the open one.
              <div role="tablist" aria-label={`${name} documents`} className="flex flex-none gap-1 overflow-x-auto px-2 shadow-[inset_0_-1px_0_var(--border)]">
                {tabs.map((t, i) => {
                  const on = t.value === tab;
                  return (
                    <button
                      key={t.value}
                      ref={(el) => {
                        tabRefs.current[i] = el;
                      }}
                      type="button"
                      role="tab"
                      id={`${id}-tab-${t.value}`}
                      aria-selected={on}
                      aria-controls={panelId}
                      tabIndex={on ? 0 : -1}
                      onClick={() => setTab(t.value)}
                      onKeyDown={(e) => onTabKey(e, i)}
                      className={cn(
                        "relative h-8 max-w-48 flex-none truncate rounded-[7px] px-2.5 text-[12.5px] font-medium transition-colors duration-(--su-dur-fast) motion-reduce:transition-none pointer-coarse:h-10",
                        "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                        on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {t.label}
                      {on && <span aria-hidden="true" className="absolute inset-x-2.5 bottom-0 h-0.5 rounded-full bg-foreground" />}
                    </button>
                  );
                })}
              </div>
            )}
            <div
              id={tabs ? panelId : undefined}
              role={tabs ? "tabpanel" : undefined}
              aria-labelledby={tabs ? `${id}-tab-${tab}` : undefined}
              className={cn("min-h-0 flex-1 overflow-auto", bodyClassName)}
            >
              {body}
            </div>
          </div>
        </div>

        {footer && !collapsed && (
          <div className="flex min-h-8 flex-none items-center gap-3 border-t bg-[color-mix(in_srgb,var(--muted)_40%,var(--card))] px-3 py-1 text-[12px] text-muted-foreground">{footer}</div>
        )}

        {placed && resizable && !collapsed && (
          <button
            type="button"
            aria-label={`Resize ${name}`}
            aria-describedby={`${id}-grip-hint`}
            onPointerDown={onGripPointerDown}
            onPointerMove={onDragMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={onGripKey}
            className={cn("absolute right-0 bottom-0 grid size-6 cursor-nwse-resize touch-none place-items-center rounded-tl-[6px] text-muted-foreground/70 hover:text-foreground [&_svg]:size-3.5", focusRing, "focus-visible:outline-offset-[-2px]")}
          >
            {ICON.grip}
            <span id={`${id}-grip-hint`} className="sr-only">
              Arrow keys resize the window.
            </span>
          </button>
        )}
      </div>
    </>
  );
}
