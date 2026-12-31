"use client";
/**
 * StepBack: a window onto one screen of an app. Step back and the camera pulls away until every screen hangs on the
 * wall side by side, each as long as it really is; step into one and the camera walks up to it.
 *
 * The screens are the live ones, never pictures: they are laid out once, at full size, and one transform on the wall is the
 * camera. A spring moves it, so a change of mind on the way turns round from where it is. The names and the buttons lie
 * over the wall, unscaled, so text and focus rings stay sharp. Up close there is no transform at all and only the current
 * screen is painted.
 */

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { isSettled, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion-utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { between, hang, neighbour, reachOf, type Camera, type Wall } from "./step-back-layout";

export interface StepBackScreen {
  id: string;
  /** Its name, shown over the screen from afar and read by screen readers. */
  label: string;
  content: ReactNode;
}

export interface StepBackProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "defaultValue" | "onChange"> {
  /** The screens, in reading order. Made for 2 to 12. */
  screens: readonly StepBackScreen[];
  /** The screen you stand in. */
  value?: string;
  /** The screen to begin with when it is not controlled. Default: the first. */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** True while every screen is in view. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Name of the list of screens. Default "All screens". */
  label?: string;
  /** Marks the screen you came from. Default "You are here". */
  hereLabel?: string;
}

interface StepBackState {
  open: boolean;
  /** The current screen. */
  value: string | undefined;
  /** Name of the list of screens. */
  label: string;
  /** See every screen. */
  stepBack: () => void;
  /** Walk up to a screen; with no id, back to the current one. */
  enter: (id?: string) => void;
}

const StepBackContext = createContext<StepBackState | null>(null);

/** For controls inside a screen, or anywhere under StepBack. */
export function useStepBack(): StepBackState {
  const c = useContext(StepBackContext);
  if (!c) throw new Error("useStepBack must be used inside <StepBack>.");
  return c;
}

// Adapted from olioDuan/delulu-ui (MIT, Copyright (c) 2026 delulu-ui) components/step-back.tsx at 6b1967e. Rewritten by some-uiux.

/** Unhurried and without a bounce to speak of: a few steps back, not a jump. */
const WALK: SpringConfig = { stiffness: 95, damping: 18.5, rest: 0.0006 };
const CLOSE: Camera = { x: 0, y: 0, k: 1 };
const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** What is known while the screens hang on the wall. World coordinates start at the corner of the screen it was left from. */
interface Hung {
  origin: number;
  ids: string[];
  wall: Wall;
  /** For each screen: its shown height, how far its content is scrolled inside that, and where the window was within it. */
  parts: { h: number; from: number; at: number }[];
  far: Camera;
}

export function StepBack({
  screens,
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen = false,
  onOpenChange,
  label = "All screens",
  hereLabel = "You are here",
  className,
  onKeyDown,
  ...rest
}: StepBackProps) {
  const [ownValue, setOwnValue] = useState(defaultValue);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const wanted = value ?? ownValue;
  const current = Math.max(0, screens.findIndex((s) => s.id === wanted));
  const here = screens[current];
  const hereId = here?.id;
  const far = (open ?? ownOpen) && screens.length > 0;

  const root = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLDivElement>(null);
  const eng = useRef({
    raf: 0,
    last: 0,
    /** The frame in which the screens are hung again. */
    again: 0,
    cam: CLOSE,
    from: CLOSE,
    to: CLOSE,
    p: { x: 1, v: 0 } as SpringState,
    hung: null as Hung | null,
    started: false,
    open: false,
    /** Where each screen was scrolled to, and what had focus in it. */
    scroll: new Map<string, number>(),
    focus: new Map<string, HTMLElement>(),
    /** When a key or a press in here last asked for a change. Focus follows it. */
    byHand: -1e4,
  });
  const ids = screens.map((s) => s.id).join("\n");
  const seen = useRef({ current, id: hereId });

  const sheets = () => [...(world.current?.children ?? [])] as HTMLElement[];

  /** Puts the camera where it is now: the wall, the corners of the sheets, the names. */
  const place = useCallback(() => {
    const e = eng.current;
    const wall = world.current;
    const over = names.current;
    if (!wall || !over) return;
    const { x, y, k } = e.cam;
    const still = !e.hung;
    wall.style.transform = still ? "" : `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${k.toFixed(5)})`;
    const s = e.hung?.wall.scale ?? 1;
    // 0 up close, 1 with every screen in view.
    const away = still ? 0 : Math.min(1, Math.max(0, Math.log(k) / Math.log(s)));
    const round = still ? "" : `${((smooth(0, 0.5, away) * 10) / k).toFixed(1)}px`;
    for (const el of [...wall.children] as HTMLElement[]) el.style.borderRadius = round;
    over.style.opacity = smooth(0.82, 0.995, away).toFixed(3);
  }, []);

  /** Measures every screen and hangs them round the one you stand in, without moving anything on screen. */
  const lay = useCallback((origin: number) => {
    const e = eng.current;
    const box = root.current;
    const over = names.current;
    if (!box || !over) return;
    const els = sheets();
    const W = box.clientWidth;
    const H = box.clientHeight;
    if (!W || !H || !els.length) return;
    const names_ = els.map((el) => el.dataset.suScreen ?? "");
    if (!e.hung) e.scroll.set(names_[origin]!, els[origin]!.scrollTop);
    for (const el of els) el.style.height = `${H}px`;
    const most = H * reachOf(els.length);
    const parts = els.map((el, i) => {
      const full = Math.max(H, el.scrollHeight);
      const h = Math.min(full, most);
      const top = Math.min(e.scroll.get(names_[i]!) ?? 0, full - H);
      const from = Math.min(Math.max(0, top - (h - H) / 2), full - h);
      return { h, from, at: top - from };
    });
    const wall = hang(
      parts.map((p) => p.h),
      W,
      H,
      getComputedStyle(box).direction === "rtl",
    );
    const o = wall.tiles[origin]!;
    const at = parts[origin]!.at;
    els.forEach((el, i) => {
      const t = wall.tiles[i]!;
      const p = parts[i]!;
      el.style.visibility = "visible";
      el.style.overflow = "hidden";
      el.style.height = `${p.h}px`;
      el.style.translate = `${((t.x - o.x) / wall.scale).toFixed(2)}px ${((t.y - o.y) / wall.scale - at).toFixed(2)}px`;
      el.scrollTop = p.from;
    });
    [...over.querySelectorAll<HTMLElement>("[data-su-tile]")].forEach((el, i) => {
      const t = wall.tiles[i];
      if (t) Object.assign(el.style, { left: `${t.x}px`, top: `${t.y}px`, width: `${t.w}px`, height: `${t.h}px` });
    });
    e.hung = { origin, ids: names_, wall, parts, far: { k: wall.scale, x: o.x, y: o.y + at * wall.scale } };
  }, []);

  /** Up close: one screen, no transform, and its own scrolling back. */
  const stand = useCallback((at: number) => {
    const e = eng.current;
    e.hung = null;
    e.cam = CLOSE;
    sheets().forEach((el, i) => {
      const on = i === at;
      el.style.translate = "";
      el.style.height = "";
      el.style.overflow = "";
      el.style.visibility = on ? "visible" : "";
      if (on) el.scrollTop = e.scroll.get(el.dataset.suScreen ?? "") ?? 0;
    });
  }, []);

  /** Where the camera stands in front of a screen. */
  const front = (h: Hung, i: number): Camera => {
    const o = h.wall.tiles[h.origin]!;
    const t = h.wall.tiles[i] ?? o;
    const at = (h.parts[i] ?? h.parts[h.origin]!).at - h.parts[h.origin]!.at;
    return { k: 1, x: -(t.x - o.x) / h.wall.scale, y: -((t.y - o.y) / h.wall.scale + at) };
  };

  const go = useCallback(
    (to: Camera, at: number, close: boolean, jump: boolean) => {
      const e = eng.current;
      const end = () => {
        cancelAnimationFrame(e.raf);
        e.raf = 0;
        e.cam = to;
        e.p = { x: 1, v: 0 };
        if (close) stand(at);
        place();
      };
      if (jump) return end();
      // Turning round keeps the speed: the same zoom per second, told in terms of the new way.
      const span = Math.log(e.to.k / e.from.k);
      const next = Math.log(to.k / e.cam.k);
      const v = e.raf && Math.abs(next) > 0.01 ? Math.max(-6, Math.min(6, (e.p.v * span) / next)) : 0;
      e.from = e.cam;
      e.to = to;
      e.p = { x: 0, v };
      cancelAnimationFrame(e.raf);
      e.last = 0;
      const frame = (now: number) => {
        const dt = e.last ? Math.min(48, now - e.last) : 0;
        e.last = now;
        e.p = stepSpring(e.p, 1, dt, WALK);
        if (isSettled(e.p, 1, WALK)) return end();
        e.cam = between(e.from, e.to, e.p.x);
        place();
        e.raf = requestAnimationFrame(frame);
      };
      e.raf = requestAnimationFrame(frame);
    },
    [place, stand],
  );

  // Follows the props: hang the screens and walk away from them, or walk up to one.
  useLayoutEffect(() => {
    const e = eng.current;
    const first = !e.started;
    const was = e.open;
    const before = seen.current;
    e.started = true;
    e.open = far;
    seen.current = { current, id: hereId };
    const els = sheets();
    if (!els.length) {
      e.hung = null;
      return;
    }
    const jump = first || prefersReducedMotion() || document.visibilityState === "hidden";
    const relaid = !!e.hung && e.hung.ids.join("\n") !== ids;
    if (relaid) {
      // Screens came or went while they hang: hang them again and stay where the camera was going.
      e.hung = null;
      cancelAnimationFrame(e.raf);
      e.raf = 0;
    }

    if (far) {
      if (!e.hung) lay(relaid || first ? current : Math.max(0, els.findIndex((el) => el.dataset.suScreen === before.id)));
      if (!e.hung) return;
      if (!was || relaid || first) go((e.hung as Hung).far, current, false, jump || relaid);
    } else if (e.hung) {
      go(front(e.hung, current), current, true, jump);
    } else {
      if (!first && before.id !== hereId) {
        const old = els.find((el) => el.dataset.suScreen === before.id);
        if (old && before.id !== undefined) e.scroll.set(before.id, old.scrollTop);
      }
      stand(current);
      place();
    }

    // Focus goes where the eye does, but only when the change began in here or would leave focus on something hidden.
    const inside = performance.now() - e.byHand < 500 || root.current?.contains(document.activeElement);
    e.byHand = -1e4;
    if (first || !inside) return;
    if (far && !was) names.current?.querySelectorAll<HTMLElement>("[data-su-tile]")[current]?.focus({ preventScroll: true });
    if (!far && was) {
      const el = els[current];
      const back = hereId === undefined ? undefined : e.focus.get(hereId);
      (back?.isConnected && el?.contains(back) ? back : el)?.focus({ preventScroll: true });
    }
  }, [far, current, hereId, ids, go, lay, place, stand]);

  // A new size, of the window or of what a screen shows: hang again at once, keeping the place.
  const watch = useRef<{ pages: ResizeObserver; seen: WeakSet<Element> } | null>(null);
  useEffect(() => {
    const box = root.current;
    const e = eng.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const rehang = () => {
      if (!e.hung) return;
      if (!e.open) return go(CLOSE, seen.current.current, true, true);
      cancelAnimationFrame(e.raf);
      e.raf = 0;
      lay(e.hung.origin);
      e.cam = e.hung.far;
      e.from = e.to = e.cam;
      place();
    };
    let w = box.clientWidth;
    let h = box.clientHeight;
    const size = new ResizeObserver(() => {
      if (box.clientWidth === w && box.clientHeight === h) return;
      w = box.clientWidth;
      h = box.clientHeight;
      rehang();
    });
    size.observe(box);
    // Content that arrives late, grows or shrinks, seen from afar. On the way there it waits for the camera to stop.
    const late = () => {
      e.again = 0;
      if (e.raf) e.again = requestAnimationFrame(late);
      else if (e.open) rehang();
    };
    const pages = new ResizeObserver(() => {
      if (e.open && !e.again) e.again = requestAnimationFrame(late);
    });
    watch.current = { pages, seen: new WeakSet() };
    // A router can hide this on the way and show it again later: by then the camera is there.
    if (e.hung && !e.raf) rehang();
    return () => {
      size.disconnect();
      pages.disconnect();
      watch.current = null;
      cancelAnimationFrame(e.raf);
      cancelAnimationFrame(e.again);
      e.raf = e.again = 0;
    };
  }, [go, lay, place]);
  useEffect(() => {
    const w = watch.current;
    if (!w) return;
    for (const page of sheets())
      for (const part of page.children) {
        if (w.seen.has(part)) continue;
        w.seen.add(part);
        w.pages.observe(part);
      }
  });

  const say = (next: boolean) => {
    if (next === far) return;
    eng.current.byHand = performance.now();
    if (open === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const stepBack = () => {
    const active = document.activeElement;
    if (hereId !== undefined && active instanceof HTMLElement && active.closest("[data-su-screen]")) eng.current.focus.set(hereId, active);
    say(true);
  };
  const enter = (id?: string) => {
    const to = id ?? hereId;
    if (to !== undefined && to !== hereId) {
      if (value === undefined) setOwnValue(to);
      onValueChange?.(to);
    }
    say(false);
  };
  const act = useRef({ stepBack, enter });
  useLayoutEffect(() => {
    act.current = { stepBack, enter };
  });
  const shared = useMemo<StepBackState>(() => ({ open: far, value: hereId, label, stepBack: () => act.current.stepBack(), enter: (id) => act.current.enter(id) }), [far, hereId, label]);

  const keys = (ev: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(ev);
    // A dialog opened from a screen sits in here for React but not on the page: its keys are its own.
    if (ev.defaultPrevented || ev.nativeEvent.isComposing || !ev.currentTarget.contains(ev.target as Node)) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      if (far) enter();
      else stepBack();
      return;
    }
    if (!far || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const tiles = [...(names.current?.querySelectorAll<HTMLElement>("[data-su-tile]") ?? [])];
    const at = tiles.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    let to = -1;
    if (ev.key.startsWith("Arrow")) to = neighbour(eng.current.hung?.wall.tiles ?? [], at, ev.key);
    else if (ev.key === "Home") to = 0;
    else if (ev.key === "End") to = tiles.length - 1;
    if (to < 0) return;
    ev.preventDefault();
    tiles[to]?.focus({ preventScroll: true });
  };

  return (
    <StepBackContext.Provider value={shared}>
      <div ref={root} data-su-step-back="" data-state={far ? "far" : "near"} onKeyDown={keys} className={cn("relative isolate h-[36rem] overflow-hidden rounded-2xl border bg-muted", className)} {...rest}>
        <div ref={world} className="absolute inset-0 origin-top-left">
          {screens.map((s, i) => {
            const on = i === current;
            return (
              <section
                key={s.id}
                data-su-screen={s.id}
                aria-label={s.label}
                tabIndex={-1}
                inert={far || !on}
                className={cn(
                  "absolute inset-x-0 top-0 h-full overflow-x-hidden overflow-y-auto overscroll-contain bg-background [scrollbar-width:thin] outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  !on && "invisible",
                )}
              >
                {s.content}
              </section>
            );
          })}
        </div>
        <div ref={names} inert={!far} role="group" aria-label={label} className={cn("absolute inset-0 opacity-0", !far && "pointer-events-none")}>
          {screens.map((s, i) => (
            <button
              key={s.id}
              type="button"
              data-su-tile=""
              aria-current={i === current || undefined}
              onClick={() => enter(s.id)}
              className={cn(
                "group/tile absolute cursor-pointer rounded-[10px] shadow-[0_0_0_1px_var(--border),0_10px_24px_-14px_rgb(0_0_0/0.35)] transition-shadow duration-150 hover:shadow-[0_0_0_1.5px_var(--foreground),0_16px_30px_-14px_rgb(0_0_0/0.45)] motion-reduce:transition-none forced-colors:border",
                focusRing,
              )}
            >
              <span className="absolute inset-x-0 bottom-full flex h-[26px] min-w-0 items-center gap-1.5 px-0.5 text-[13px] leading-none font-medium text-foreground">
                {i === current && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-[color:var(--su-accent,var(--primary))] forced-colors:bg-[Highlight]" />}
                <span className="truncate py-1">{s.label}</span>
                {i === current && <span className="sr-only">, {hereLabel}</span>}
              </span>
            </button>
          ))}
        </div>
      </div>
    </StepBackContext.Provider>
  );
}

export type StepBackButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

/** Put it in the header of your screens: it steps back. Four small squares, unless you give it something else. */
export function StepBackButton({ className, children, onClick, ...rest }: StepBackButtonProps) {
  const { stepBack, label } = useStepBack();
  return (
    <button
      type="button"
      aria-label={children === undefined ? label : undefined}
      onClick={(ev) => {
        onClick?.(ev);
        if (!ev.defaultPrevented) stepBack();
      }}
      className={cn(
        "inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-2 rounded-[min(9px,calc(var(--radius,1rem)*99))] text-[13px] font-medium text-foreground transition-colors hover:bg-muted pointer-coarse:h-11 pointer-coarse:min-w-11",
        focusRing,
        className,
      )}
      {...rest}
    >
      {children ?? (
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="currentColor">
          <rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.5" />
          <rect x="9" y="1.5" width="5.5" height="5.5" rx="1.5" />
          <rect x="1.5" y="9" width="5.5" height="5.5" rx="1.5" />
          <rect x="9" y="9" width="5.5" height="5.5" rx="1.5" />
        </svg>
      )}
    </button>
  );
}

export default StepBack;
