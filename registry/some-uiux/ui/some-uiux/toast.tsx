"use client";
/** @registry name="toast" type="ui" title="Toast" description="Notifications with ToastProvider and useToast(): a stack that spreads out on hover or focus, a swipe to dismiss, loading toasts that turn into a result in place, dismiss one or all, and timers that pause while you read." */
/*
 * The id, update, dismiss-all, loading, position, limit, Alt+T and Escape support is adapted from kuratlielia/uiarc
 * (MIT, © 2026 Elia Kuratli) registry/components/toast-stack/toast-stack.tsx via https://uiarc.dev/r/toast-stack.json (fetched 2026-12-15).
 */

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MOTION, decideRelease, releaseVelocity, throwDuration } from "@/lib/some-uiux/motion-utils";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { stackLayout } from "./toast-utils";
import { FLOAT_SURFACE } from "./use-floating";
import { cn } from "@/lib/some-uiux/utils";

export type ToastTone = "neutral" | "success" | "warning" | "danger" | "loading";
export interface ToastOptions {
  /** Reuse an id to update a toast that is still on screen instead of adding another. */
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  /** "loading" shows a spinner and waits for an update instead of a timer. */
  tone?: ToastTone;
  /** e.g. { label: "Undo", onClick }. Clicking it also dismisses the toast. */
  action?: { label: string; onClick: (id: string) => void };
  /** ms before it hides; hovering, focus, a drag or a hidden tab pause it. Default 4500. */
  duration?: number;
}
/** A change to a toast on screen. Pass `action: undefined` to remove its action. */
export type ToastPatch = Partial<Omit<ToastOptions, "id">>;
export type ToastPosition = "bottom-right" | "bottom-center" | "bottom-left";

/** `toast(options)` shows a toast and returns its id; `toast.update(id, patch)` changes it in place; `toast.dismiss(id?)` closes one, or all. */
export interface Toaster {
  (options: ToastOptions): string;
  update: (id: string, patch: ToastPatch) => void;
  dismiss: (id?: string) => void;
}

type Item = ToastOptions & { id: string; closing?: boolean; rev: number };

const ToastCtx = createContext<Toaster | null>(null);

/** `const toast = useToast(); toast({ title: "Saved" })`. Needs a <ToastProvider> above. */
export function useToast(): Toaster {
  const t = useContext(ToastCtx);
  if (!t) throw new Error("useToast needs a <ToastProvider>");
  return t;
}

const DOT: Record<Exclude<ToastTone, "loading">, string> = {
  neutral: "bg-muted-foreground",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
};
/** Read before the title, so the tone is not carried by colour alone. */
const SPOKEN: Record<ToastTone, string> = { neutral: "", success: "Success: ", warning: "Warning: ", danger: "Error: ", loading: "In progress: " };
const DURATION = 4500;
/** A timer that resumes after a pause gets at least this long, so a toast never vanishes the moment the pointer leaves. */
const GRACE = 1500;
const POSITION: Record<ToastPosition, string> = { "bottom-right": "right-4", "bottom-left": "left-4", "bottom-center": "left-1/2 -translate-x-1/2" };

const subscribeVisibility = (cb: () => void) => {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
};
/*
 * While a modal <dialog> is open (Dialog, Sheet, a bottom drawer), everything outside it is inert: a toast there could
 * be seen but not clicked or focused, so its Undo would be dead. So the toasts move into the newest open modal
 * dialog as a manual popover: a descendant of the dialog is not inert, and the popover's top layer places it at the
 * corner of the window whatever transforms the dialog has.
 */
const opened = new WeakMap<Element, number>();
let openSeq = 0;
function topModal(): HTMLDialogElement | null {
  let top: HTMLDialogElement | null = null;
  let best = -1;
  for (const d of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) {
    if (!d.matches(":modal")) continue;
    if (!opened.has(d)) opened.set(d, ++openSeq);
    const n = opened.get(d)!;
    if (n > best) {
      best = n;
      top = d;
    }
  }
  // A closed dialog forgets its order, so opening it again puts it on top.
  for (const d of document.querySelectorAll<HTMLDialogElement>("dialog:not([open])")) opened.delete(d);
  return top;
}
/**
 * Only `open` attribute changes are watched, so streaming text or animations elsewhere on the page cost nothing. A
 * modal removed from the page while open fires no attribute change, so the parent of the current one is watched too
 * (its direct children only).
 */
function subscribeModal(cb: () => void) {
  const parent = new MutationObserver(() => {
    cb();
    watchParent();
  });
  const watchParent = () => {
    parent.disconnect();
    const host = topModal();
    if (host?.parentNode) parent.observe(host.parentNode, { childList: true });
  };
  const attrs = new MutationObserver(() => {
    cb();
    watchParent();
  });
  attrs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
  watchParent();
  return () => {
    attrs.disconnect();
    parent.disconnect();
  };
}

/** A manual popover inside the host dialog, shown as soon as it mounts. */
function TopLayer({ children, className }: { children: ReactNode; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el?.showPopover) return;
    el.showPopover();
    return () => {
      if (el.matches(":popover-open")) el.hidePopover();
    };
  }, []);
  return (
    <div ref={ref} popover="manual" data-su-toaster="" className={cn("pointer-events-none fixed inset-auto bottom-4 m-0 overflow-visible border-0 bg-transparent p-0 text-popover-foreground", className)}>
      {children}
    </div>
  );
}


export interface ToastProviderProps {
  children: ReactNode;
  /** Corner of the window. Default "bottom-right"; on a phone the stack spans the width either way. */
  position?: ToastPosition;
  /** Most toasts kept at once; the oldest leaves when another arrives. Default 4. */
  limit?: number;
  /** Alt+T moves focus to the front toast and spreads the stack. Default true. */
  hotkey?: boolean;
}

export function ToastProvider({ children, position = "bottom-right", limit = 4, hotkey = true }: ToastProviderProps) {
  const host = useSyncExternalStore(subscribeModal, topModal, () => null);
  // Moving into or out of a dialog remounts the list. Toasts already on screen then are "settled": they skip the
  // entrance, so they do not slide in a second time; toasts that arrive later still do.
  const [placed, setPlaced] = useState<{ host: Element | null; settled: ReadonlySet<string> }>({ host: null, settled: new Set() });
  const [items, setItems] = useState<Item[]>([]);
  const seq = useRef(0);
  // Ids on screen and not leaving, oldest first, with their current options. Kept in refs so toast(), update() and
  // dismiss() can be called several times in one tick and still see each other.
  const order = useRef<string[]>([]);
  const opts = useRef(new Map<string, ToastOptions>());
  // One timer per toast, and the time it has left: a pause stores what is left, a resume runs it again.
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const left = useRef(new Map<string, { ms: number; at: number }>());
  const paused = useRef(false);
  const listRef = useRef<HTMLOListElement>(null);
  // Where focus was before Alt+T, to return to when the last focused toast closes.
  const returnFocus = useRef<HTMLElement | null>(null);
  // Heights of the toasts, measured, for the stack; and whether the stack is spread out (hover or focus inside).
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [expanded, setExpanded] = useState(false);
  // The toast being dragged sideways, and how far; `thrown` carries the exit of a swipe that committed.
  const [drag, setDrag] = useState<{ id: string; dx: number } | null>(null);
  const [thrown, setThrown] = useState<Record<string, { x: number; ms: number }>>({});
  // The old list's pointerleave and blur never fire once it remounts, so the spread and any drag end here, or every
  // timer would stay paused.
  if (placed.host !== host) {
    setPlaced({ host, settled: new Set(items.map((x) => x.id)) });
    setExpanded(false);
    setDrag(null);
  }
  const gesture = useRef<{ id: string; x0: number; y0: number; on: boolean; samples: { x: number; t: number }[]; width: number } | null>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);

  // Removing plays the exit first (the enter in reverse: it goes back down, or off to the side after a swipe), then
  // drops the item. A focused toast hands focus to the next one, or back to where it came from.
  const remove = useCallback((id: string, ms: number = MOTION.fast) => {
    if (!opts.current.has(id)) return;
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    left.current.delete(id);
    opts.current.delete(id);
    order.current = order.current.filter((x) => x !== id);
    const list = listRef.current;
    const el = list?.querySelector(`[data-toast="${CSS.escape(id)}"]`);
    if (el?.contains(document.activeElement)) {
      const front = order.current.at(-1);
      const next = front ? list?.querySelector<HTMLElement>(`[data-toast="${CSS.escape(front)}"] button`) : null;
      if (next) next.focus();
      else if (returnFocus.current?.isConnected) returnFocus.current.focus();
      else (document.activeElement as HTMLElement | null)?.blur();
    }
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, closing: true } : x)));
    const drop = <T,>(o: Record<string, T>) => {
      const rest = { ...o };
      delete rest[id];
      return rest;
    };
    setTimeout(() => {
      setItems((xs) => xs.filter((x) => x.id !== id || !x.closing));
      setThrown(drop);
      setHeights(drop);
    }, ms + 20);
  }, []);
  const run = useCallback(
    (id: string) => {
      const l = left.current.get(id);
      clearTimeout(timers.current.get(id));
      timers.current.delete(id);
      if (!l || paused.current) return;
      l.at = performance.now();
      timers.current.set(
        id,
        setTimeout(() => remove(id), l.ms),
      );
    },
    [remove],
  );
  // (Re)start a toast's timer; loading toasts have none and wait for an update.
  const arm = useCallback(
    (id: string, o: ToastOptions) => {
      if (o.tone === "loading") {
        clearTimeout(timers.current.get(id));
        timers.current.delete(id);
        left.current.delete(id);
        return;
      }
      left.current.set(id, { ms: o.duration ?? DURATION, at: 0 });
      run(id);
    },
    [run],
  );

  // Timers pause while the stack is hovered, focused or dragged, and while the tab is hidden.
  const hold = expanded || drag !== null || hidden;
  useEffect(() => {
    paused.current = hold;
    if (hold) {
      const now = performance.now();
      for (const [id, t] of timers.current) {
        clearTimeout(t);
        const l = left.current.get(id);
        if (l) left.current.set(id, { ms: Math.max(0, l.ms - (now - l.at)), at: l.at });
      }
      timers.current.clear();
    } else {
      for (const [id, l] of [...left.current]) {
        left.current.set(id, { ms: Math.max(l.ms, GRACE), at: l.at });
        run(id);
      }
    }
  }, [hold, run]);
  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  const update = useCallback(
    (id: string, patch: ToastPatch) => {
      const prev = opts.current.get(id);
      if (!prev) return;
      const next = { ...prev, ...patch };
      opts.current.set(id, next);
      setItems((xs) => xs.map((x) => (x.id === id && !x.closing ? { ...x, ...patch, rev: x.rev + 1 } : x)));
      arm(id, next);
    },
    [arm],
  );
  const toast = useCallback(
    (t: ToastOptions) => {
      const id = t.id ?? `su-toast-${++seq.current}`;
      if (opts.current.has(id)) {
        update(id, t);
        return id;
      }
      opts.current.set(id, t);
      order.current = [...order.current, id];
      setItems((xs) => [...xs.filter((x) => x.id !== id), { ...t, id, rev: 0 }]);
      arm(id, t);
      for (const old of order.current.slice(0, Math.max(0, order.current.length - Math.max(1, limit)))) remove(old);
      return id;
    },
    [arm, update, remove, limit],
  );
  const dismiss = useCallback(
    (id?: string) => {
      if (id !== undefined) remove(id);
      else for (const x of order.current) remove(x);
    },
    [remove],
  );
  // The functions only touch refs when called (from handlers and effects), never during render.
  // eslint-disable-next-line react-hooks/refs
  const api = useMemo<Toaster>(() => Object.assign((t: ToastOptions) => toast(t), { update, dismiss }), [toast, update, dismiss]);

  // Alt+T jumps into the stack: focus lands on the front toast's first button and the stack spreads.
  useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      // A nested provider already took the key: only one stack answers it.
      if (e.defaultPrevented || !e.altKey || e.code !== "KeyT" || e.ctrlKey || e.metaKey) return;
      const front = order.current.at(-1);
      const target = front ? listRef.current?.querySelector<HTMLElement>(`[data-toast="${CSS.escape(front)}"] button`) : null;
      if (!target) return;
      e.preventDefault();
      if (!listRef.current?.contains(document.activeElement)) returnFocus.current = document.activeElement as HTMLElement | null;
      target.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hotkey]);

  const measure = useCallback((id: string, el: HTMLLIElement | null) => {
    if (!el) return;
    if (!observer.current && typeof ResizeObserver !== "undefined")
      observer.current = new ResizeObserver((entries) => {
        const next: Record<string, number> = {};
        for (const e of entries) next[(e.target as HTMLElement).dataset.toast!] = (e.target.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
        setHeights((h) => ({ ...h, ...next }));
      });
    observer.current?.observe(el);
    const h = (el.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
    setHeights((hs) => (hs[id] === h ? hs : { ...hs, [id]: h }));
  }, []);
  useEffect(() => () => observer.current?.disconnect(), []);

  // Sideways drag on a toast: it follows the hand, and the release decides (far enough, or a shorter throw).
  const onPointerDown = (id: string) => (e: PointerEvent<HTMLLIElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    gesture.current = { id, x0: e.clientX, y0: e.clientY, on: false, samples: [{ x: e.clientX, t: e.timeStamp }], width: e.currentTarget.offsetWidth };
  };
  const onPointerMove = (e: PointerEvent<HTMLLIElement>) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x0;
    if (!g.on) {
      if (Math.abs(dx) < 6 && Math.abs(e.clientY - g.y0) < 6) return;
      if (Math.abs(dx) < Math.abs(e.clientY - g.y0)) return void (gesture.current = null);
      g.on = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    g.samples = [...g.samples.slice(-8), { x: e.clientX, t: e.timeStamp }];
    setDrag({ id: g.id, dx });
  };
  const onPointerUp = (e: PointerEvent<HTMLLIElement>) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g?.on) return;
    const dx = e.clientX - g.x0;
    const v = releaseVelocity([...g.samples, { x: e.clientX, t: e.timeStamp }], e.timeStamp);
    const dir = decideRelease({ offset: dx, velocity: v, size: g.width });
    setDrag(null);
    if (dir === 0) return;
    // Off to the side it was thrown, at the speed it was thrown.
    const x = dir * (g.width + 32);
    const ms = prefersReducedMotion() ? 0 : throwDuration(x - dx, v);
    setThrown((t) => ({ ...t, [g.id]: { x, ms } }));
    remove(g.id, ms);
  };
  const onKeyDown = (id: string) => (e: KeyboardEvent<HTMLLIElement>) => {
    if (e.key !== "Escape") return;
    // Not the dialog's Escape too: only the toast closes.
    e.preventDefault();
    e.stopPropagation();
    remove(id);
  };

  // Newest first. A closing toast keeps its place while it fades; the stack closes up once it is gone.
  const live = [...items].reverse();
  const { poses, height } = stackLayout(
    live.map((t) => heights[t.id] ?? 0),
    expanded || drag !== null,
  );
  const poseOf = new Map(live.map((t, k) => [t.id, poses[k]!]));

  return (
    <ToastCtx.Provider value={api}>
      <MotionStyle />
      {children}
      {(() => {
        const list = (
          <ol
            ref={listRef}
            aria-live="polite"
            aria-label="Notifications"
            onPointerLeave={() => setExpanded(false)}
            onFocus={() => setExpanded(true)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setExpanded(false)}
            style={{ height }}
            className={cn(
              // The list only holds the hit area for the spread stack; the toasts move, it just takes their height.
              "w-[min(360px,calc(100vw-2rem))]",
              host ? "relative" : cn("fixed bottom-4 z-[100]", POSITION[position]),
              expanded ? "pointer-events-auto" : "pointer-events-none",
            )}
          >
            {items.map((t) => {
              const k = live.findIndex((x) => x.id === t.id);
              const pose = poseOf.get(t.id) ?? { y: 0, scale: 1, opacity: 0, clip: 0 };
              const dx = drag?.id === t.id ? drag.dx : (thrown[t.id]?.x ?? 0);
              const throwMs = thrown[t.id]?.ms;
              const tone = t.tone ?? "neutral";
              // Hidden toasts at the back of the stack, and leaving ones, are out of reach.
              const reachable = !t.closing && (pose.opacity > 0 || expanded);
              return (
                <li
                  key={t.id}
                  ref={(el) => measure(t.id, el)}
                  data-toast={t.id}
                  data-state={t.closing && !thrown[t.id] ? "closed" : "open"}
                  data-dragging={drag?.id === t.id || undefined}
                  inert={!reachable}
                  aria-hidden={t.closing || undefined}
                  onPointerEnter={() => setExpanded(true)}
                  onPointerDown={onPointerDown(t.id)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                  onKeyDown={onKeyDown(t.id)}
                  style={{
                    transform: `translate3d(${dx}px, ${-pose.y}px, 0) scale(${pose.scale})`,
                    opacity: thrown[t.id] || t.closing ? 0 : pose.opacity,
                    // Clip only the bottom (what would hang below the front); the sides and top leave room for the shadow.
                    clipPath: `inset(-32px -32px ${pose.clip > 0 ? pose.clip : -32}px -32px)`,
                    zIndex: 10 - k,
                    // A throw carries the hand's speed, so it leaves on ease-out (a spring from rest would start slow).
                    transitionDuration: throwMs !== undefined ? `${throwMs}ms` : undefined,
                    transitionTimingFunction: throwMs !== undefined ? "var(--su-ease-out)" : undefined,
                  }}
                  className={cn(
                    // Stack moves (a new toast pushing the others back, the spread on hover) and the enter from below ride
                    // the glide spring, so a hover that leaves mid-spread turns back without a jump; the exit falls the way
                    // it came on the short ease-out; the drag follows the hand with no transition.
                    "pointer-events-auto absolute inset-x-0 bottom-0 origin-top touch-pan-y transition-[opacity,translate,transform,clip-path] duration-(--su-dur-glide) ease-(--su-ease-glide) select-none",
                    !placed.settled.has(t.id) && "starting:translate-y-4 starting:opacity-0",
                    "data-[state=closed]:pointer-events-none data-[state=closed]:translate-y-1 data-[state=closed]:duration-(--su-dur-fast) data-[state=closed]:ease-(--su-ease-out) data-[dragging]:transition-none motion-reduce:transition-none",
                    FLOAT_SURFACE,
                  )}
                >
                  <div className="flex items-start gap-3 px-3 py-3">
                    {tone === "loading" ? (
                      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="mt-0.5 size-3.5 flex-none animate-spin text-muted-foreground motion-reduce:animate-[spin_1.6s_linear_infinite]">
                        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
                        <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    ) : (
                      <span key={`dot-${t.rev}`} aria-hidden="true" className={cn("mt-1.5 size-1.5 flex-none rounded-full", DOT[tone], t.rev > 0 && "su-m-text")} />
                    )}
                    {/* An update settles the new copy into place; the id stays, so the live region reads the change. */}
                    <div key={`copy-${t.rev}`} className={cn("min-w-0 flex-1", t.rev > 0 && "su-m-text")}>
                      <div className="font-medium">
                        {SPOKEN[tone] && <span className="sr-only">{SPOKEN[tone]}</span>}
                        {t.title}
                      </div>
                      {t.description && <div className="mt-0.5 text-muted-foreground">{t.description}</div>}
                    </div>
                    {t.action && (
                      <button
                        type="button"
                        onClick={() => {
                          t.action!.onClick(t.id);
                          remove(t.id);
                        }}
                        className="flex-none rounded-md px-2 py-0.5 text-[12.5px] font-medium text-foreground hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        {t.action.label}
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label="Dismiss"
                      onClick={() => remove(t.id)}
                      className="-mr-1 grid size-5 flex-none place-items-center rounded text-muted-foreground hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <svg viewBox="0 0 16 16" className="size-3">
                        <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        );
        if (!host) return list;
        // The live region stays in place while the dialog is open, so the next toast is announced.
        return createPortal(
          <TopLayer key={opened.get(host)} className={POSITION[position]}>
            {list}
          </TopLayer>,
          host,
        );
      })()}
    </ToastCtx.Provider>
  );
}
