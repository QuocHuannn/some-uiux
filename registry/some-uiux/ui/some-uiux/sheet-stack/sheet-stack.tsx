"use client";

/**
 * SheetStack: drill-down sheets that pile up. Each StackedSheet opens on top of the last; the ones below shrink back,
 * dim and peek above it, so the path stays in view. Below a breakpoint they rise from the bottom edge, from it they
 * are centred dialogs. The top one follows a vertical drag (rubber-banded upward) and goes on a long pull or a
 * flick, while the one under it eases forward with the pull. Escape, the scrim, Back and Close pop levels; focus
 * moves into each new level and back to whatever opened it. Contained mode covers only the closest positioned parent.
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
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, decideRelease, releaseVelocity, rubberBand } from "@/lib/some-uiux/motion-utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export type SheetStackMode = "auto" | "sheet" | "dialog";

export interface SheetStackApi {
  /** Open ids, bottom first. */
  stack: string[];
  /** Adds a level; pushing an id that is already open goes back to it. */
  push: (id: string) => void;
  /** Closes the top sheet. */
  pop: () => void;
  /** Closes every sheet above `id`. */
  popTo: (id: string) => void;
  /** Closes them all. */
  close: () => void;
}

interface Ctx extends SheetStackApi {
  layer: HTMLDivElement | null;
  layout: "sheet" | "dialog";
  register: (id: string, title: string, backLabel?: string) => () => void;
  titleOf: (id: string) => string | undefined;
  rememberOpener: (id: string, el: Element | null) => void;
  contained: boolean;
}

const StackCtx = createContext<Ctx | null>(null);

/** Stack controls (stack, push, pop, popTo, close) for any button, in a sheet or on the page. */
export function useSheetStack(): SheetStackApi {
  const c = useContext(StackCtx);
  if (!c) throw new Error("useSheetStack needs a SheetStack around it");
  return c;
}

export interface SheetStackProps {
  /** Page content, triggers and every StackedSheet. */
  children: ReactNode;
  /** Open ids, bottom first, when you own the state. */
  stack?: string[];
  /** Open on first render when uncontrolled. Default []. */
  defaultStack?: string[];
  onStackChange?: (stack: string[]) => void;
  /** auto: bottom sheets below the breakpoint, dialogs from it. Default "auto". */
  mode?: SheetStackMode;
  /** Switch point in px for auto: measured on the container when contained, on the window otherwise. Default 600. */
  breakpoint?: number;
  /** Cover only the closest positioned parent (not the whole window) and keep page scroll unlocked. Default false. */
  contained?: boolean;
  className?: string;
}

const PEEK = { sheet: 12, dialog: 16 };
const DEPTH_SCALE = 0.06;
const PULL_EASE = 0.5;

const CSS = `
[data-su-sheet-stack-panel] { transition: transform var(--su-dur-glide, 410ms) var(--su-ease-glide, ease-out); }
[data-su-sheet-stack-layer][data-dragging] [data-su-sheet-stack-panel] { transition: none; }
[data-su-sheet-stack-panel] > [data-dim] { transition: opacity 240ms ease-out; }
@media (prefers-reduced-motion: reduce) {
  [data-su-sheet-stack-panel] { transition: none; }
}
`;

export function SheetStack({ children, stack: controlled, defaultStack = [], onStackChange, mode = "auto", breakpoint = 600, contained = false, className }: SheetStackProps) {
  const [own, setOwn] = useState<string[]>(defaultStack);
  const stack = controlled ?? own;
  const stackRef = useRef(stack);
  useLayoutEffect(() => {
    stackRef.current = stack;
  });
  const [layer, setLayer] = useState<HTMLDivElement | null>(null);
  const [wide, setWide] = useState(false);
  const titles = useRef(new Map<string, { title: string; backLabel?: string }>());
  const openers = useRef(new Map<string, Element | null>());
  const page = useRef<HTMLDivElement>(null);

  const commit = useCallback(
    (next: string[]) => {
      if (controlled === undefined) setOwn(next);
      onStackChange?.(next);
    },
    [controlled, onStackChange],
  );
  const api = useMemo<SheetStackApi>(
    () => ({
      get stack() {
        return stackRef.current;
      },
      push: (id) => {
        const s = stackRef.current;
        const at = s.indexOf(id);
        commit(at >= 0 ? s.slice(0, at + 1) : [...s, id]);
      },
      pop: () => commit(stackRef.current.slice(0, -1)),
      popTo: (id) => {
        const at = stackRef.current.indexOf(id);
        if (at >= 0) commit(stackRef.current.slice(0, at + 1));
      },
      close: () => commit([]),
    }),
    [commit],
  );

  // Layout: measure the layer's box (the container when contained, else the viewport).
  useEffect(() => {
    if (mode !== "auto") return;
    const target = contained ? layer?.parentElement : null;
    const measure = () => setWide((contained ? (target?.clientWidth ?? 0) : window.innerWidth) >= breakpoint);
    measure();
    if (contained && target && typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(target);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [mode, contained, layer, breakpoint]);
  const layout: "sheet" | "dialog" = mode === "auto" ? (wide ? "dialog" : "sheet") : mode;

  // Page scroll lock while anything is open (not when contained).
  const open = stack.length > 0;
  useEffect(() => {
    if (!open || contained) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [open, contained]);

  // Escape pressed in the frame between a level closing and focus landing on its opener (focus is on the body or in
  // a leaving panel) still pops the top level; keys inside the top panel are handled there.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const at = document.activeElement;
      if (at && at !== document.body && !layer?.contains(at)) return;
      e.preventDefault();
      api.pop();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, layer, api]);

  const ctx = useMemo<Ctx>(
    () => ({
      stack,
      push: api.push,
      pop: api.pop,
      popTo: api.popTo,
      close: api.close,
      layer,
      layout,
      contained,
      register: (id, title, backLabel) => {
        titles.current.set(id, { title, backLabel });
        return () => titles.current.delete(id);
      },
      titleOf: (id) => {
        const t = titles.current.get(id);
        return t ? (t.backLabel ?? t.title) : undefined;
      },
      rememberOpener: (id, el) => openers.current.set(id, el),
    }),
    [stack, api, layer, layout, contained],
  );

  // Focus back to whatever opened a level once it is gone.
  const prev = useRef(stack);
  useLayoutEffect(() => {
    const before = prev.current;
    prev.current = stack;
    const gone = before.filter((id) => !stack.includes(id));
    if (!gone.length) return;
    // The lowest level that closed was opened from the level now on top (or the page).
    const lowest = before.find((id) => gone.includes(id))!;
    const opener = openers.current.get(lowest);
    for (const id of gone) openers.current.delete(id);
    requestAnimationFrame(() => {
      if (opener instanceof HTMLElement && opener.isConnected && !opener.closest("[inert]")) opener.focus({ preventScroll: true });
      else layer?.querySelector<HTMLElement>("[data-top] [data-sheet-focus]")?.focus({ preventScroll: true });
    });
  }, [stack, layer]);

  return (
    <StackCtx.Provider value={ctx}>
      <style href="su-sheet-stack" precedence="default">
        {CSS}
      </style>
      <div ref={page} inert={open} className={cn(contained && "h-full", className)}>
        {children}
      </div>
      <div
        ref={setLayer}
        data-su-sheet-stack-layer=""
        data-layout={layout}
        className={cn(contained ? "absolute" : "fixed", "inset-0 z-50 overflow-hidden", !open && "pointer-events-none")}
      >
        <div aria-hidden="true" onClick={() => api.pop()} className={cn("absolute inset-0 bg-black/40 transition-opacity duration-(--su-dur-slow)", open ? "opacity-100" : "opacity-0")} />
      </div>
    </StackCtx.Provider>
  );
}

export interface StackedSheetProps {
  /** Used by push, popTo, the trigger and the stack array. */
  id: string;
  /** Heading and accessible name. */
  title: string;
  /** Subtitle text, also used as the dialog's aria-describedby. */
  description?: string;
  /** Scrolling body. */
  children: ReactNode;
  /** Pinned under the body, e.g. the main action. */
  footer?: ReactNode;
  /** Name used for this level on the Back button of the next one. Default title. */
  backLabel?: string;
  /** Drag and flick to close. Default true. */
  dismissible?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}

/** One level. Mounts only once its id is on the stack, and plays its exit before it goes. */
export function StackedSheet({ id, title, description, children, footer, backLabel, dismissible = true, className, ref }: StackedSheetProps) {
  const c = useContext(StackCtx);
  if (!c) throw new Error("StackedSheet needs a SheetStack around it");
  const { stack, layer, layout, register, titleOf, pop, close } = c;
  const reduced = useReducedMotion();
  const uid = useId();
  const index = stack.indexOf(id);
  const isOpen = index >= 0;
  const [present, setPresent] = useState(isOpen);
  const [lastIndex, setLastIndex] = useState(index);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => register(id, title, backLabel), [register, id, title, backLabel]);

  // Stay mounted for the exit, remember the last level while leaving.
  if (isOpen && !present) setPresent(true);
  if (isOpen && index !== lastIndex) setLastIndex(index);
  const level = isOpen ? index : lastIndex;
  const depth = isOpen ? stack.length - 1 - index : 0;
  const top = isOpen && depth === 0;
  const peek = PEEK[layout];

  // Enter: rise from the edge (sheet) or grow in (dialog); focus moves in.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const el = panel.current;
    if (!el) return;
    if (typeof el.animate === "function") {
      if (reduced) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" });
      else if (layout === "sheet") el.animate([{ translate: "0 100%" }, { translate: "0 0" }], { duration: MOTION.glide, easing: EASE.glide });
      else el.animate([{ opacity: 0, scale: "0.96" }, { opacity: 1, scale: "1" }], { duration: MOTION.base, easing: EASE.out });
    }
    (el.querySelector<HTMLElement>("[data-sheet-focus]") ?? el).focus({ preventScroll: true });
    // Only when this level opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // The top level's height, so the levels below are at least as tall and their edges always peek out above it.
  useLayoutEffect(() => {
    const el = panel.current;
    if (!top || !el || !layer) return;
    const put = () => layer.style.setProperty("--su-sheet-stack-top-h", `${el.offsetHeight}px`);
    put();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(put);
    ro.observe(el);
    return () => ro.disconnect();
  }, [top, layer, present]);

  // Exit: the reverse, then unmount.
  useLayoutEffect(() => {
    if (isOpen || !present) return;
    const el = panel.current;
    const done = () => setPresent(false);
    if (!el || typeof el.animate !== "function") return done();
    const drag = el.style.translate || "0 0";
    const a = reduced
      ? el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "ease-out", fill: "forwards" })
      : layout === "sheet"
        ? el.animate([{ translate: drag }, { translate: "0 105%" }], { duration: MOTION.slow, easing: EASE.out, fill: "forwards" })
        : el.animate([{ opacity: 1, scale: "1", translate: drag }, { opacity: 0, scale: "0.96", translate: drag }], { duration: MOTION.base, easing: EASE.out, fill: "forwards" });
    a.finished.then(done, done);
  }, [isOpen, present, reduced, layout]);

  // Drag to close: from the header with any pointer; the level below eases forward with the pull.
  const drag = useRef<{ id: number; y0: number; samples: { x: number; t: number }[]; moved: boolean } | null>(null);
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!top || !dismissible || reduced || e.button !== 0 || (e.target as HTMLElement).closest("button, a, input, [data-su-no-drag]")) return;
    drag.current = { id: e.pointerId, y0: e.clientY, samples: [{ x: e.clientY, t: e.timeStamp }], moved: false };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = panel.current;
    if (!d || d.id !== e.pointerId || !el) return;
    const dy = e.clientY - d.y0;
    if (!d.moved) {
      if (Math.abs(dy) < 4) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      layer?.setAttribute("data-dragging", "");
    }
    d.samples.push({ x: e.clientY, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
    const y = dy >= 0 ? dy : -rubberBand(-dy, 28);
    el.style.translate = `0 ${y.toFixed(1)}px`;
    layer?.style.setProperty("--su-sheet-stack-pull", String(Math.min(1, Math.max(0, dy) / (el.offsetHeight || 1)) * PULL_EASE));
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    const el = panel.current;
    layer?.removeAttribute("data-dragging");
    layer?.style.setProperty("--su-sheet-stack-pull", "0");
    if (!d || !d.moved || !el) return;
    const dy = e.clientY - d.y0;
    const v = releaseVelocity(d.samples, e.timeStamp);
    if (dy > 0 && decideRelease({ offset: dy, velocity: v, size: el.offsetHeight, threshold: 0.3, flickSpeed: 0.5 })) pop();
    else {
      el.animate?.([{ translate: el.style.translate }, { translate: "0 0" }], { duration: MOTION.slow, easing: EASE.glide });
      el.style.translate = "";
    }
  };

  // Escape closes the top level only; Tab stays inside it.
  const trap = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && top) {
      e.preventDefault();
      e.stopPropagation();
      pop();
      return;
    }
    if (e.key !== "Tab" || !panel.current) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex='-1'])")].filter((x) => !x.closest("[inert]"));
    if (!items.length) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!present || !layer) return null;
  const parent = level > 0 ? stack[level - 1] : undefined;
  const parentName = parent ? titleOf(parent) : undefined;
  const titleId = `${uid}-title`;
  const descId = `${uid}-desc`;
  const sheet = layout === "sheet";
  // Depth: lower levels shrink, lift by the peek and dim; the pull of the top one eases them back toward it.
  const d = `max(0, ${depth} - ${depth === 1 ? "var(--su-sheet-stack-pull, 0)" : "0"})`;
  // Reduced motion keeps the levels flat: only the dim marks the ones below.
  const transform = reduced ? "" : `translateY(calc(${d} * -${peek}px)) scale(calc(1 - ${d} * ${DEPTH_SCALE}))`;
  const room = `calc(100% - ${sheet ? 24 : 48}px - ${Math.max(0, stack.length - 1)} * ${peek}px)`;

  return createPortal(
    <div
      ref={(el) => {
        panel.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      role="dialog"
      aria-modal={top || undefined}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      data-su-sheet-stack-panel=""
      data-top={top || undefined}
      inert={!top}
      tabIndex={-1}
      onKeyDown={trap}
      className={cn(
        "absolute flex flex-col overflow-hidden border bg-background text-foreground shadow-[0_-8px_40px_-12px_rgb(0_0_0/0.35)] outline-none",
        sheet ? "inset-x-0 bottom-0 mx-auto w-full max-w-[40rem] origin-top rounded-t-[22px] border-b-0" : "top-1/2 left-1/2 w-[min(calc(100%-2rem),27rem)] origin-top rounded-[22px]",
        className,
      )}
      style={{
        zIndex: 10 + level,
        maxHeight: room,
        minHeight: isOpen && depth > 0 ? "min(var(--su-sheet-stack-top-h, 0px), 100%)" : undefined,
        transform: sheet ? transform : `translate(-50%, -50%) ${transform}`,
      }}
    >
      <span data-dim="" aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 bg-black/25 dark:bg-black/45" style={{ opacity: isOpen && depth > 0 ? 1 : 0 }} />
      <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} className={cn("shrink-0 touch-none px-4 pb-3 select-none", sheet ? "pt-2" : "pt-4", top && dismissible && !reduced && "cursor-grab active:cursor-grabbing")}>
        {sheet && <span aria-hidden="true" className="mx-auto mb-2 block h-1 w-9 rounded-full bg-muted-foreground/30" />}
        <div className="flex min-h-9 items-center gap-2">
          {parent ? (
            <button
              type="button"
              data-sheet-focus=""
              onClick={pop}
              aria-label={`Back to ${parentName ?? "previous"}`}
              className={cn("-ml-1.5 inline-flex h-9 max-w-[45%] shrink-0 items-center gap-1 rounded-full px-2 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", focusRing)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 3.5 5.5 8l4.5 4.5" />
              </svg>
              <span className="truncate">{parentName}</span>
            </button>
          ) : null}
          <h2 id={titleId} className={cn("min-w-0 flex-1 truncate text-[15.5px] font-semibold tracking-tight", parent && "text-center")}>
            {title}
          </h2>
          <button
            type="button"
            data-sheet-focus={parent ? undefined : ""}
            onClick={close}
            aria-label={stack.length > 1 ? "Close all" : "Close"}
            className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground transition-colors hover:text-foreground", focusRing)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
            </svg>
          </button>
        </div>
        {description && (
          <p id={descId} className="mt-1 text-[13px] text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
      {footer && <div className="shrink-0 border-t px-4 py-3">{footer}</div>}
    </div>,
    layer,
  );
}

/** Pushes its sheet when pressed, and is where focus lands again when that sheet closes. */
export function StackedSheetTrigger({ sheet, onClick, ref, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { sheet: string; ref?: Ref<HTMLButtonElement> }) {
  const c = useContext(StackCtx);
  if (!c) throw new Error("StackedSheetTrigger needs a SheetStack around it");
  return (
    <button
      type="button"
      ref={ref}
      {...props}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        if (!c.stack.includes(sheet)) c.rememberOpener(sheet, e.currentTarget);
        c.push(sheet);
      }}
    />
  );
}

export default SheetStack;
