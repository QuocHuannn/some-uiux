"use client";
/* Adapted from kyh/uicapsule (MIT, © 2023 Kaiyu Hsu) content/predictive-back/predictive-back.tsx @bbef4bc. */

/**
 * SwipeBack: a detail screen you can drag back from its edge, seeing where you will land before you let go. Pull from
 * the start edge and the screen shrinks a little in your hand and follows the finger, while the screen underneath
 * swells back to full size and brightens. A round arrow rides along and fills in once the pull is far enough to count;
 * let go there (or flick) and it goes, let go early and it springs back. The back button and Escape do the same with a
 * short glide.
 *
 * Changes from the source: any two screens (`behind` and `children`) driven by `open` / `onBack`, a back button
 * component and Escape as keyboard paths, focus moved into the detail on open and back to what opened it on close,
 * the screen underneath inert while covered, a back that the parent may refuse (it springs back), right-to-left
 * aware edges, theme tokens, and reduced motion (no glide; the drag still follows the finger).
 */

import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SPRING, createSpring, prefersReducedMotion, projectThrow, releaseVelocity, type SpringHandle } from "@/lib/some-uiux/motion";

export interface SwipeBackProps {
  /** The detail screen is showing. */
  open: boolean;
  /** Asked to go back (a committed swipe, the back button or Escape). Set `open` to false here; leave it true to refuse. */
  onBack: () => void;
  /** The screen underneath, shown when closed and revealed by the swipe. */
  behind: ReactNode;
  /** The detail screen. */
  children: ReactNode;
  /** Width in px of the strip along the start edge where a drag can begin. */
  edge?: number;
  /** Share of the width a pull (with its fling) must cover to go back. */
  commitAt?: number;
  /** Scale the detail shrinks to in the hand. */
  peekScale?: number;
  /** Show the round arrow that follows the finger. */
  arrow?: boolean;
  /** On the frame: give it a size here. */
  className?: string;
  /** On the detail screen's surface. */
  detailClassName?: string;
  style?: CSSProperties;
}

interface Ctx {
  back: () => void;
}
const SwipeBackCtx = createContext<Ctx | null>(null);

/** Goes back with the same glide as the swipe. For buttons of your own inside the detail. */
export function useSwipeBack(): Ctx {
  const c = useContext(SwipeBackCtx);
  if (!c) throw new Error("useSwipeBack must be used inside SwipeBack");
  return c;
}

/** A back button for the detail screen's top bar: a chevron and your words (the screen you return to). */
export function SwipeBackButton({ children = "Back", className, onClick, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { back } = useSwipeBack();
  return (
    <button
      type="button"
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) back();
      }}
      className={cn("-ms-1.5 inline-flex items-center gap-0.5 rounded-md py-1 ps-0.5 pe-2 text-sm font-medium text-primary hover:bg-muted", focusRing, className)}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 3.5 5.5 8l4.5 4.5" />
      </svg>
      {children}
    </button>
  );
}

const ARROW = 40;
// Settles to a quarter pixel: the spring default (0.01) would keep a tail running for frames no one can see.
const SETTLE = { stiffness: 420, damping: 38, rest: 0.25 };

export function SwipeBack({ open, onBack, behind, children, edge = 24, commitAt = 0.3, peekScale = 0.88, arrow = true, className, detailClassName, style }: SwipeBackProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const behindRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(open);
  // Opening mounts the detail in the same render; it is dropped again only once it has left (onRest).
  if (open && !shown) setShown(true);
  const openRef = useRef(open);
  // `open` at the last run of the open effect: a detail that is open on first render does not take focus from the page.
  const wasOpen = useRef(open);
  const opener = useRef<HTMLElement | null>(null);
  // The control last focused on the screen underneath: what opened the detail, to return to on close.
  const lastBehindFocus = useRef<HTMLElement | null>(null);
  // Focus was inside the detail; stays true if the focused control is removed (no blur fires for that).
  const focusInside = useRef(false);
  const geo = useRef({ w: 360, side: 1, y: 0, lift: 0, armed: false });
  const grab = useRef<{ id: number; x0: number; y0: number; from: number; samples: { x: number; t: number }[]; live: boolean } | null>(null);
  const spring = useRef<SpringHandle | null>(null);
  const liftSpring = useRef<SpringHandle | null>(null);
  const arrowSpring = useRef<SpringHandle | null>(null);

  const exit = () => geo.current.w + 48;

  // Props the springs' callbacks read, written after each commit.
  const tune = useRef({ peekScale, commitAt });
  useLayoutEffect(() => {
    tune.current = { peekScale, commitAt };
  });

  /** Writes every layer for an offset `x` (px towards the far edge). */
  const paint = useCallback((x: number) => {
    const g = geo.current;
    const w = g.w;
    const ex = w + 48;
    const t = Math.min(1, Math.max(0, x / ex));
    const peek = 1 - (1 - tune.current.peekScale) * Math.min(1, x / (w * 0.6));
    const d = detailRef.current;
    if (d) {
      d.style.transform = x <= 0.01 && g.lift === 0 ? "" : `translate(${g.side * x}px, ${g.lift}px) scale(${peek})`;
      d.style.borderRadius = x > 0.5 ? "22px" : "";
      d.style.boxShadow = x > 0.5 ? "0 20px 40px -12px rgb(0 0 0 / 0.35)" : "";
    }
    const b = behindRef.current;
    if (b) b.style.transform = t >= 1 ? "" : `translateX(${g.side * -24 * (1 - t)}px) scale(${0.94 + 0.06 * t})`;
    if (dimRef.current) dimRef.current.style.opacity = String(0.45 * (1 - t));
  }, []);

  const paintArrow = useCallback((a: number) => {
    const el = arrowRef.current;
    if (!el) return;
    const g = geo.current;
    const pull = Math.max(0, a);
    const x = -ARROW + Math.min(1, pull / (g.w * 0.55)) * (ARROW + 16);
    el.style.opacity = String(Math.min(1, pull / 24));
    el.style.transform = `translate(${g.side * x}px, ${g.y - ARROW / 2}px) scale(${g.armed ? 1.1 : 0.6 + 0.3 * Math.min(1, pull / (g.w * tune.current.commitAt))})`;
    el.dataset.armed = g.armed ? "true" : "false";
  }, []);

  // The springs live for the component's lifetime; created before the open effect below needs them.
  useLayoutEffect(() => {
    const s = createSpring(openRef.current ? 0 : 1e4, {
      config: SETTLE,
      onUpdate: paint,
      onRest: (x) => {
        if (x < geo.current.w + 47) return;
        // Gone: drop the detail. Still open at the far edge means the back was refused: come home.
        if (!openRef.current) setShown(false);
        else s.set(0);
      },
    });
    const lift = createSpring(0, { config: SPRING.glide, onUpdate: (v) => (geo.current.lift = v) });
    const arrowS = createSpring(0, { config: SPRING.glide, onUpdate: paintArrow });
    spring.current = s;
    liftSpring.current = lift;
    arrowSpring.current = arrowS;
    return () => {
      s.stop();
      lift.stop();
      arrowS.stop();
    };
  }, [paint, paintArrow]);

  const measure = () => {
    const f = frameRef.current;
    if (!f) return;
    geo.current.w = f.offsetWidth;
    geo.current.side = getComputedStyle(f).direction === "rtl" ? -1 : 1;
  };

  // Opening and closing, from wherever the screen is.
  useLayoutEffect(() => {
    openRef.current = open;
    const s = spring.current;
    if (!s) return;
    measure();
    if (open) {
      opener.current = lastBehindFocus.current;
      if (s.value > exit()) s.jump(exit());
      s.set(0);
      if (!wasOpen.current) requestAnimationFrame(() => detailRef.current?.focus({ preventScroll: true }));
    } else {
      // Focus leaves the detail before it turns inert.
      const active = document.activeElement;
      if (detailRef.current?.contains(active) || (focusInside.current && (!active || active === document.body))) (opener.current?.isConnected ? opener.current : behindRef.current)?.focus({ preventScroll: true });
      focusInside.current = false;
      if (s.value > exit()) s.jump(exit());
      s.set(exit());
    }
    wasOpen.current = open;
  }, [open]);

  // The detail mounts after the spring may have moved (instantly, with reduced motion): draw it where the spring is.
  useLayoutEffect(() => {
    if (shown && spring.current) paint(spring.current.value);
  }, [shown, paint]);


  const back = useCallback(() => {
    if (!openRef.current) return;
    onBack();
    // Refused: the parent kept it open, so it stays (a pulled screen springs home in endGrab).
  }, [onBack]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = spring.current;
    if (!s || !shown || e.button > 0 || grab.current) return;
    measure();
    const r = e.currentTarget.getBoundingClientRect();
    const local = geo.current.side > 0 ? e.clientX - r.left : r.right - e.clientX;
    // Controls keep their presses, also while the screen is still gliding.
    if ((e.target as Element).closest("button, a, input, textarea, select, label, [role='switch'], [role='slider']")) return;
    const inFlight = s.running && openRef.current && Math.abs(s.value - s.target) > 4;
    if (!(openRef.current && local <= edge) && !inFlight) return;
    // Pending until the finger moves sideways, so a tap or a vertical scroll is left alone.
    grab.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, from: 0, samples: [{ x: e.clientX * geo.current.side, t: e.timeStamp }], live: false };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (!g.live) {
      const dx = Math.abs(e.clientX - g.x0);
      const dy = Math.abs(e.clientY - g.y0);
      if (dx < 6 && dy < 6) return;
      if (dy > dx) {
        grab.current = null;
        return;
      }
      g.live = true;
      g.x0 = e.clientX;
      g.from = Math.max(0, Math.min(exit(), spring.current?.value ?? 0));
      spring.current?.stop();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      geo.current.armed = false;
    }
    const x = Math.min(exit(), Math.max(0, g.from + (e.clientX - g.x0) * geo.current.side));
    g.samples.push({ x: e.clientX * geo.current.side, t: e.timeStamp });
    if (g.samples.length > 8) g.samples.shift();
    geo.current.y = Math.min(r.height - 72, Math.max(72, e.clientY - r.top));
    geo.current.lift = prefersReducedMotion() ? 0 : (e.clientY - g.y0) * 0.1;
    geo.current.armed = x >= geo.current.w * commitAt;
    spring.current?.jump(x);
    arrowSpring.current?.jump(x);
  };
  const endGrab = (e: ReactPointerEvent<HTMLDivElement>, cancelled = false) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    grab.current = null;
    if (!g.live) return;
    const s = spring.current!;
    const v = releaseVelocity(g.samples, e.timeStamp);
    // Where the screen would coast to at the speed it was let go (px per ms), as the gesture's real reach.
    const go = !cancelled && s.value + projectThrow(v) >= geo.current.w * commitAt;
    geo.current.armed = false;
    arrowSpring.current?.set(0);
    liftSpring.current?.set(0);
    if (go) {
      s.set(exit(), { velocity: v * 1000 });
      onBack();
      // Refused back: open is still true after the parent's update, so come home.
      requestAnimationFrame(() => openRef.current && s.set(0));
    } else s.set(0, { velocity: v * 1000 });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape" || e.defaultPrevented || !openRef.current) return;
    e.preventDefault();
    back();
  };

  return (
    <SwipeBackCtx.Provider value={{ back }}>
      <div
        ref={frameRef}
        data-slot="swipe-back"
        className={cn("relative isolate overflow-hidden rounded-[24px] border border-border bg-background", className)}
        style={style}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endGrab(e)}
        onPointerCancel={(e) => endGrab(e, true)}
      >
        <div ref={behindRef} tabIndex={-1} onFocus={(e) => e.target !== e.currentTarget && (lastBehindFocus.current = e.target as HTMLElement)} inert={shown && open ? true : undefined} aria-hidden={shown && open ? true : undefined} className="absolute inset-0 origin-center overflow-auto outline-none" style={shown && open ? { transform: "translateX(-24px) scale(0.94)" } : undefined}>
          {behind}
          <div ref={dimRef} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: shown && open ? 0.45 : 0 }} />
        </div>
        {shown ? (
          <div
            ref={detailRef}
            tabIndex={-1}
            role="region"
            aria-roledescription="detail screen"
            inert={open ? undefined : true}
            onKeyDown={onKeyDown}
            onFocus={() => (focusInside.current = true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focusInside.current = false;
            }}
            className={cn("absolute inset-0 z-10 origin-center touch-pan-y overflow-auto bg-card text-card-foreground outline-none", detailClassName)}
          >
            {children}
          </div>
        ) : null}
        {arrow ? (
          <div ref={arrowRef} aria-hidden="true" data-armed="false" className="pointer-events-none absolute top-0 z-30 grid place-items-center rounded-full bg-foreground/15 text-foreground opacity-0 shadow-lg backdrop-blur-md transition-colors duration-150 start-0 data-[armed=true]:bg-foreground data-[armed=true]:text-background" style={{ width: ARROW, height: ARROW }}>
            <svg viewBox="0 0 16 16" className="size-[18px] rtl:-scale-x-100" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 8H3.5M7.5 4 3.5 8l4 4" />
            </svg>
          </div>
        ) : null}
      </div>
    </SwipeBackCtx.Provider>
  );
}
