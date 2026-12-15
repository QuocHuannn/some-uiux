"use client";

/**
 * Glass Menu: an action menu for things that sit over a photo or a colourful canvas. The trigger is a glass pill, and
 * opening grows that same pill into the panel (its clip opens from the trigger's box to the panel's on the glide
 * spring), so the menu reads as one piece of glass. A soft pill glides between rows; a row with children swaps the
 * panel's content for them, led by a row that goes back (a single level, so it fits a phone); closing folds the panel
 * back into the trigger.
 *
 * The glass itself is GlassSurface: it turns solid for reduced transparency, without backdrop-filter and in forced
 * colours. The glass, rows and pill animate clip-path, transform and opacity; one empty edge layer follows the clip's
 * size. Reduced motion shows every state at once.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MOTION, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { GlassSurface } from "@/components/ui/some-uiux/glass-surface/glass-surface";

export interface GlassMenuItem {
  id: string;
  /** Row text; typeahead matches it. */
  label: string;
  /** A 16px icon. It takes the primary colour while the row is highlighted. */
  icon?: ReactNode;
  /** Key hint drawn at the row's end, e.g. "⌘D". Purely visual: wire the shortcut yourself. */
  shortcut?: string;
  /** Makes the row a checkbox item (menuitemcheckbox) with a check when true. Leave undefined for plain actions. */
  checked?: boolean;
  /** Destructive action: drawn in the destructive colour. */
  danger?: boolean;
  /** Skipped by the keyboard and ignores presses. */
  disabled?: boolean;
  /** Child rows. Choosing this row swaps the panel to them, under a row that goes back. No deeper levels. */
  items?: GlassMenuItem[];
  /** Keep the menu open after choosing this row (checkable rows). */
  keepOpen?: boolean;
}

export interface GlassMenuSection {
  id: string;
  /** A quiet heading over the section. */
  label?: string;
  items: GlassMenuItem[];
}

export interface GlassMenuProps {
  /** Rows in sections, split by a hairline. */
  sections: GlassMenuSection[];
  /** What the trigger shows: a short label, an icon, or both. */
  children: ReactNode;
  /** Accessible name of the menu. Default "Actions". */
  label?: string;
  /** Accessible name of the trigger when it shows only an icon. */
  triggerLabel?: string;
  /** A chevron after the trigger content. Default true. */
  chevron?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Gets the id and item of the picked row. A row that has `items` shows its children rather than firing this. */
  onSelect?: (id: string, item: GlassMenuItem) => void;
  /** The trigger edge the panel grows from. Default "start". */
  align?: "start" | "end";
  /** Panel width in px, capped to the viewport and never narrower than the trigger. Default 256. */
  width?: number;
  className?: string;
  style?: CSSProperties;
}

/** Panel corner radius in px. */
const RADIUS = 18;
/** Key of the top-level pane; a submenu's pane is keyed by its parent row's id. */
const MAIN = "__main";

type Pane = { key: string; title?: string; sections: GlassMenuSection[] };
/**
 * Measured once the panel mounts: trigger size, panel width, where the trigger sits inside the panel (x, so the panel
 * can shift to stay on screen), each pane's height and each row's offset in its pane.
 */
type Geo = { w0: number; h0: number; w: number; x: number; hMax: number; heights: Record<string, number>; offsets: Record<string, number> };

/** Next enabled row from `from` in direction `dir`, wrapping; -1 when none is enabled. `from` -1 starts at an end. */
function step(rows: GlassMenuItem[], from: number, dir: 1 | -1): number {
  const n = rows.length;
  let i = from < 0 ? (dir === 1 ? -1 : n) : from;
  for (let k = 0; k < n; k++) {
    i = (i + dir + n) % n;
    if (!rows[i]?.disabled) return i;
  }
  return -1;
}

/** Typeahead: the next enabled row whose label starts with `q`; one repeated letter cycles through its rows. */
function match(rows: GlassMenuItem[], from: number, q: string): number {
  const same = q.length > 1 && [...q].every((c) => c === q[0]);
  const needle = same ? q[0]! : q;
  const start = needle.length > 1 ? Math.max(from, 0) : from + 1;
  for (let k = 0; k < rows.length; k++) {
    const i = (((start + k) % rows.length) + rows.length) % rows.length;
    const r = rows[i];
    if (r && !r.disabled && r.label.trim().toLowerCase().startsWith(needle)) return i;
  }
  return -1;
}

const Chevron = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4 flex-none", className)}>
    <path d="m4.5 6.25 3.5 3.5 3.5-3.5" />
  </svg>
);

export function GlassMenu({
  sections,
  children,
  label = "Actions",
  triggerLabel,
  chevron = true,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onSelect,
  align = "start",
  width = 256,
  className,
  style,
}: GlassMenuProps) {
  const id = useId().replace(/:/g, "");
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const menuEl = useRef<HTMLDivElement>(null);
  const paneEls = useRef(new Map<string, HTMLDivElement>());
  const rowEls = useRef(new Map<string, HTMLDivElement>());
  /** Mounted while open and while the close morph runs. */
  const [mounted, setMounted] = useState(open);
  const [geo, setGeo] = useState<Geo | null>(null);
  /** The panel shows its open shape (false: the trigger's shape, as it grows or folds). */
  const [shown, setShown] = useState(false);
  const [pane, setPane] = useState(MAIN);
  const [active, setActive] = useState(-1);
  /** Row to highlight once the panel mounts: "first" / "last" from the keyboard, none from a press. */
  const initial = useRef<"first" | "last" | null>(null);
  const typed = useRef({ q: "", t: 0 });
  const closeTimer = useRef(0);

  // Adjust state to the open prop during render: mount on open, drop the open shape on close, reset once unmounted.
  if (open && !mounted) setMounted(true);
  if (!open && shown) setShown(false);
  if (!mounted && geo) {
    setGeo(null);
    setPane(MAIN);
    setActive(-1);
  }

  const panes: Pane[] = [{ key: MAIN, sections }];
  sections.forEach((s) =>
    s.items.forEach((it) => {
      if (it.items?.length) panes.push({ key: it.id, title: it.label, sections: [{ id: `${it.id}-sub`, items: it.items }] });
    }),
  );
  const current = panes.find((p) => p.key === pane) ?? panes[0]!;
  const rowsOf = (p: Pane) => p.sections.flatMap((s) => s.items);
  const rows = rowsOf(current);

  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOwn(next);
    onOpenChange?.(next);
  };

  // Close: the panel folds back into the trigger, then unmounts (at once with reduced motion). Reopening mid-fold
  // cancels the unmount and the clip turns around from where it is.
  useLayoutEffect(() => {
    if (open || !mounted) return;
    closeTimer.current = window.setTimeout(() => setMounted(false), prefersReducedMotion() ? 0 : MOTION.glide + 60);
    return () => window.clearTimeout(closeTimer.current);
  }, [open, mounted]);

  // Measure the trigger, the panel and every pane whenever the panel mounts or its rows change.
  const shape = sections.map((s) => `${s.id}:${s.label ?? ""}:${s.items.map((i) => `${i.id}/${i.label}/${i.items?.map((c) => c.label).join(",") ?? ""}`).join(";")}`).join("|");
  const end = align === "end";
  // Re-measure when the viewport changes size while the panel is up.
  const [viewport, setViewport] = useState(0);
  useEffect(() => {
    if (!mounted) return;
    const onResize = () => setViewport(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mounted]);
  useLayoutEffect(() => {
    if (!mounted) return;
    const t = trigger.current;
    const b = box.current;
    if (!t || !b) return;
    const heights: Record<string, number> = {};
    const offsets: Record<string, number> = {};
    paneEls.current.forEach((el, k) => (heights[k] = el.offsetHeight));
    rowEls.current.forEach((el, k) => (offsets[k] = el.offsetTop));
    // Never narrower than the trigger, never wider than the viewport; grown from the aligned edge, then shifted so it
    // stays 8px inside the viewport.
    const vw = window.innerWidth;
    const w = Math.min(Math.max(width, t.offsetWidth), vw - 16);
    const w0 = Math.min(t.offsetWidth, w);
    const left = t.getBoundingClientRect().left;
    let x = end ? w - w0 : 0;
    x += Math.max(0, left - x + w - (vw - 8));
    x -= Math.max(0, 8 - (left - x));
    x = Math.min(w - w0, Math.max(0, x));
    setGeo({ w0, h0: t.offsetHeight, w, x, hMax: Math.max(...Object.values(heights), t.offsetHeight), heights, offsets });
  }, [mounted, shape, width, end, viewport]);

  // Once measured, flush the trigger-shaped style so the change to the open shape is a transition, then grow.
  useLayoutEffect(() => {
    if (!geo || !open || shown) return;
    void box.current?.offsetWidth;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the closed shape must be styled before the open one for the clip to transition
    setShown(true);
  }, [geo, open, shown]);

  // Focus: the first or last row when the keyboard opened it, else the menu itself.
  useLayoutEffect(() => {
    if (!geo || !open) return;
    if (document.activeElement && root.current?.contains(document.activeElement) && document.activeElement !== trigger.current) return;
    const from = initial.current;
    initial.current = null;
    const i = from === "first" ? step(rows, -1, 1) : from === "last" ? step(rows, -1, -1) : -1;
    setActive(i);
    if (i >= 0) rowEls.current.get(`${MAIN}/${i}`)?.focus({ preventScroll: true });
    else menuEl.current?.focus({ preventScroll: true });
    // Only when the panel arrives; later moves set focus themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo, open]);

  // A press outside closes the menu without taking focus from what was pressed.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  });

  const focusRow = (key: string, i: number) => {
    setActive(i);
    if (i < 0) menuEl.current?.focus({ preventScroll: true });
    else rowEls.current.get(`${key}/${i}`)?.focus({ preventScroll: true });
  };

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) trigger.current?.focus({ preventScroll: true });
  };

  /** Row to focus once a pane switch has committed (the old pane turns inert in that commit). */
  const pendingFocus = useRef<{ key: string; i: number } | null>(null);
  useLayoutEffect(() => {
    const f = pendingFocus.current;
    if (!f || f.key !== pane) return;
    pendingFocus.current = null;
    focusRow(f.key, f.i);
  });
  const enter = (p: Pane | undefined, viaKey: boolean) => {
    if (!p) return;
    // The back row is index 0 of a submenu; the keyboard lands on the first real row, a press on the menu itself.
    pendingFocus.current = { key: p.key, i: viaKey ? 1 + step(rowsOf(p), -1, 1) : -1 };
    setPane(p.key);
  };
  const back = () => {
    pendingFocus.current = { key: MAIN, i: rowsOf(panes[0]!).findIndex((r) => r.id === current.key) };
    setPane(MAIN);
  };

  const choose = (item: GlassMenuItem, viaKey: boolean) => {
    if (item.disabled) return;
    if (item.items?.length) return enter(panes.find((p) => p.key === item.id), viaKey);
    onSelect?.(item.id, item);
    if (!item.keepOpen) close(true);
  };

  /** Row index within the pane as rendered: a submenu's back row is 0, its rows follow. */
  const isSub = current.key !== MAIN;
  const nav = isSub ? [{ id: "__back", label: current.title ?? "" } as GlassMenuItem, ...rows] : rows;

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    if (k === "Tab") {
      e.preventDefault();
      return close(true);
    }
    if (k === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      return isSub ? back() : close(true);
    }
    if (k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      return focusRow(current.key, step(nav, active, k === "ArrowDown" ? 1 : -1));
    }
    if (k === "Home" || k === "End") {
      e.preventDefault();
      return focusRow(current.key, step(nav, -1, k === "Home" ? 1 : -1));
    }
    const row = nav[active];
    if (k === "ArrowLeft" && isSub) {
      e.preventDefault();
      return back();
    }
    if (k === "ArrowRight" && row?.items?.length) {
      e.preventDefault();
      return choose(row, true);
    }
    if ((k === "Enter" || k === " ") && row) {
      e.preventDefault();
      if (isSub && active === 0) return back();
      return choose(row, true);
    }
    if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && k !== " ") {
      const now = e.timeStamp;
      typed.current = { q: now - typed.current.t < 600 ? typed.current.q + k.toLowerCase() : k.toLowerCase(), t: now };
      const i = match(nav, active, typed.current.q);
      if (i >= 0) focusRow(current.key, i);
    }
  };

  const onTriggerKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (open) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      initial.current = e.key === "ArrowUp" ? "last" : "first";
      setOpen(true);
    }
  };

  // The clip that shows the panel's current shape: the trigger's pill, or the full width at the current pane's height.
  let clip = "inset(0 100% 100% 0)";
  let shadow: CSSProperties = { opacity: 0 };
  let edge: CSSProperties = { opacity: 0 };
  if (geo) {
    const h = shown ? (geo.heights[current.key] ?? geo.hMax) : geo.h0;
    // Closed: the trigger's box inside the panel; open: the whole width.
    const l = shown ? 0 : geo.x;
    const rgt = shown ? 0 : Math.max(0, geo.w - geo.w0 - geo.x);
    const bottom = Math.max(0, geo.hMax - h);
    const r = shown ? RADIUS : geo.h0 / 2;
    clip = `inset(0px ${rgt}px ${bottom}px ${l}px round ${r}px)`;
    shadow = { height: geo.hMax, opacity: shown ? 1 : 0, transformOrigin: `${geo.x}px 0`, transform: `scale(${shown ? 1 : geo.w0 / geo.w}, ${h / geo.hMax})` };
    edge = { left: l, width: geo.w - l - rgt, height: h, borderRadius: r };
  }
  const morph = "transition-[clip-path] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none";

  const renderRow = (p: Pane, item: GlassMenuItem, i: number, here: boolean) => {
    const on = here && active === i;
    const checkable = item.checked !== undefined;
    const sub = !!item.items?.length;
    return (
      <div
        key={item.id}
        ref={(n) => {
          const k = `${p.key}/${i}`;
          if (n) rowEls.current.set(k, n);
          else rowEls.current.delete(k);
        }}
        id={`${id}-${p.key}-${i}`}
        role={checkable ? "menuitemcheckbox" : "menuitem"}
        aria-checked={checkable ? item.checked : undefined}
        aria-disabled={item.disabled || undefined}
        aria-haspopup={sub ? "menu" : undefined}
        aria-expanded={sub ? pane === item.id : undefined}
        aria-controls={sub ? `${id}-pane-${item.id}` : undefined}
        tabIndex={-1}
        data-su-active={on ? "" : undefined}
        onPointerMove={(e) => {
          // A folding panel slides out from under a still mouse: only an open menu follows the pointer.
          if (!open || !here || e.pointerType !== "mouse" || active === i) return;
          if (item.disabled) return focusRow(p.key, -1);
          focusRow(p.key, i);
        }}
        onClick={() => choose(item, false)}
        className={cn(
          "relative z-[1] flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] leading-5 outline-none select-none",
          "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          item.disabled ? "cursor-default opacity-50" : "cursor-pointer",
          item.danger ? "text-destructive" : "text-foreground",
        )}
      >
        {item.icon && (
          <span
            aria-hidden="true"
            className={cn(
              "grid size-4 flex-none place-items-center transition-colors duration-(--su-dur-fast) [&>svg]:size-full",
              item.danger ? "text-destructive" : on ? "text-primary" : "text-muted-foreground",
            )}
          >
            {item.icon}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {item.shortcut && <span className="flex-none text-[12px] tracking-[0.02em] text-muted-foreground tabular-nums">{item.shortcut}</span>}
        {checkable && (
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4 flex-none text-primary", !item.checked && "invisible")}>
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        )}
        {sub && <Chevron className="-rotate-90 text-muted-foreground" />}
      </div>
    );
  };

  const renderPane = (p: Pane) => {
    const here = p.key === current.key;
    const sub = p.key !== MAIN;
    const pos = here ? "center" : sub ? "right" : "left";
    let n = 0;
    const offset = sub ? 1 : 0;
    const pillY = here && active >= 0 ? geo?.offsets[`${p.key}/${active}`] : undefined;
    return (
      <div
        key={p.key}
        ref={(el) => {
          if (el) paneEls.current.set(p.key, el);
          else paneEls.current.delete(p.key);
        }}
        id={sub ? `${id}-pane-${p.key}` : undefined}
        role={sub ? "group" : undefined}
        aria-label={sub ? p.title : undefined}
        aria-hidden={!here || undefined}
        inert={!here}
        data-su-pos={pos}
        onPointerLeave={(e) => open && here && e.pointerType === "mouse" && focusRow(p.key, -1)}
        className={cn(
          "absolute inset-x-0 top-0 p-1.5",
          "duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
          pos === "left" && "pointer-events-none -translate-x-1/4",
          pos === "right" && "pointer-events-none translate-x-1/4",
        )}
      >
        {/* The highlight: one pill per pane that glides to the active row. */}
        <span
          aria-hidden="true"
          style={{ translate: `0 ${pillY ?? 0}px`, opacity: pillY === undefined ? 0 : 1 }}
          className={cn(
            "pointer-events-none absolute inset-x-1.5 top-0 h-9 rounded-[10px]",
            "bg-[color-mix(in_oklab,var(--background)_62%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_9%,transparent),0_1px_2px_color-mix(in_oklab,black_8%,transparent)]",
            "dark:bg-[color-mix(in_oklab,var(--foreground)_12%,transparent)]",
            nav[active]?.danger && here && "bg-[color-mix(in_oklab,var(--destructive)_12%,var(--background)_50%)] dark:bg-[color-mix(in_oklab,var(--destructive)_22%,transparent)]",
            "transition-[translate,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
          )}
        />
        {sub && (
          <div
            ref={(el) => {
              const k = `${p.key}/0`;
              if (el) rowEls.current.set(k, el);
              else rowEls.current.delete(k);
            }}
            role="menuitem"
            tabIndex={-1}
            aria-label={`Back from ${p.title ?? "submenu"}`}
            data-su-active={here && active === 0 ? "" : undefined}
            onPointerMove={(e) => open && here && e.pointerType === "mouse" && active !== 0 && focusRow(p.key, 0)}
            onClick={back}
            className="relative z-[1] flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] px-2 text-[13px] font-medium text-muted-foreground outline-none select-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
          >
            <Chevron className="rotate-90" />
            <span className="min-w-0 truncate text-foreground">{p.title}</span>
          </div>
        )}
        {sub && <div role="separator" className="mx-2 my-1 h-px bg-foreground/10" />}
        {p.sections.map((s, si) => {
          const headId = s.label ? `${id}-${p.key}-h${si}` : undefined;
          return (
            <div key={s.id} role="group" aria-labelledby={headId}>
              {si > 0 && <div role="separator" className="mx-2 my-1 h-px bg-foreground/10" />}
              {s.label && (
                <div id={headId} className="px-2.5 pt-1.5 pb-1 text-[11.5px] font-medium tracking-[0.01em] text-muted-foreground">
                  {s.label}
                </div>
              )}
              {s.items.map((it) => renderRow(p, it, offset + n++, here))}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div ref={root} data-slot="glass-menu" className={cn("relative inline-block align-top", className)} style={style}>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        aria-label={triggerLabel}
        onKeyDown={onTriggerKey}
        onClick={() => {
          if (open) return close(false);
          initial.current = null;
          setOpen(true);
        }}
        className={cn(
          "relative isolate inline-flex h-10 max-w-full cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] font-medium whitespace-nowrap text-foreground select-none",
          "transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none [&_svg]:size-4",
          focusRing,
          open && "opacity-0",
        )}
      >
        <GlassSurface aria-hidden="true" elevation="sm" className="pointer-events-none absolute inset-0 -z-10 rounded-full" />
        <span className="min-w-0 truncate [&>svg]:inline-block [&>svg]:align-[-3px]">{children}</span>
        {chevron && <Chevron className={cn("-me-1 text-muted-foreground transition-transform duration-(--su-dur-base)", open && "rotate-180")} />}
      </button>

      {mounted && (
        <div
          ref={box}
          className={cn("absolute top-0 z-50", !geo && (end ? "right-0" : "left-0"))}
          style={geo ? { left: -geo.x, width: geo.w, height: geo.hMax } : { width: `min(${width}px, calc(100vw - 16px))`, visibility: "hidden" }}
        >
          <span
            aria-hidden="true"
            style={shadow}
            className={cn(
              "pointer-events-none absolute inset-x-0 top-0 rounded-[18px] shadow-[0_2px_6px_color-mix(in_oklab,black_8%,transparent),0_18px_40px_-12px_color-mix(in_oklab,black_30%,transparent)]",
              "transition-[transform,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
            )}
          />
          <GlassSurface aria-hidden="true" material="thick" elevation="none" edge={false} style={{ clipPath: clip }} className={cn("pointer-events-none absolute inset-0 rounded-[18px]", morph)} />
          {/* The hairline edge and top light: an empty leaf that follows the same shape as the clip. */}
          <span
            aria-hidden="true"
            style={edge}
            className={cn(
              "pointer-events-none absolute top-0",
              "shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent),inset_0_1px_0_0_color-mix(in_oklab,white_45%,transparent)] dark:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_14%,transparent),inset_0_1px_0_0_color-mix(in_oklab,white_8%,transparent)]",
              "transition-[left,width,height,border-radius] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none forced-colors:border forced-colors:border-[CanvasText]",
            )}
          />
          <div
            ref={menuEl}
            id={`${id}-menu`}
            role="menu"
            aria-label={label}
            tabIndex={-1}
            onKeyDown={onMenuKey}
            style={{ clipPath: clip }}
            data-su-shown={shown ? "" : undefined}
            className={cn(
              "absolute inset-0 overflow-hidden outline-none",
              morph,
              "[&>[data-su-pos]]:opacity-0 [&>[data-su-pos]]:blur-[3px] data-[su-shown]:[&>[data-su-pos=center]]:opacity-100 data-[su-shown]:[&>[data-su-pos=center]]:blur-none",
              "[&>[data-su-pos]]:transition-[translate,opacity,filter] data-[su-shown]:[&>[data-su-pos=center]]:delay-[0ms,70ms,70ms] motion-reduce:[&>[data-su-pos]]:transition-none",
            )}
          >
            {panes.map(renderPane)}
          </div>
        </div>
      )}
    </div>
  );
}

export default GlassMenu;
