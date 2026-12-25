"use client";
/**
 * Footer Marquee: a marketing footer that closes on the brand name running past at display size, filled and
 * outlined in turn with a compass glyph between. The band moves on one animation-frame loop: scrolling the page adds
 * speed through a spring and leans the type, the scroll direction sets which way it runs, a horizontal drag scrubs it
 * and a release throws it with the hand's speed, decaying back to the resting pace. Under a resting pointer it eases
 * down to a sixth of its pace.
 * The loop stops offscreen, in a hidden tab and when paused; with reduced motion the name sits still, fitted once.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { releaseVelocity, stepSpring, type SpringState } from "@/lib/some-uiux/motion";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { FooterColumn, FooterLegal, FooterSocials, wordmarkSize, type FooterLinkColumn, type FooterLinkItem, type FooterNavigate } from "../blocks/marketing/footer-parts";

export type { FooterLinkColumn, FooterLinkItem, FooterNavigate } from "../blocks/marketing/footer-parts";

export interface FooterMarqueeClock {
  /** An IANA time zone, such as "Atlantic/Faroe". */
  timeZone: string;
  /** Where that clock is, read after the time: "14:05 in Tórshavn". */
  place: string;
}

export interface FooterMarqueeProps {
  /** The name that runs past. Five to ten letters read best at display size. */
  wordmark?: string;
  /** One or two short sentences under the brand. */
  tagline?: ReactNode;
  /** Link columns; two sit side by side on a phone, three from 640px of footer width. */
  columns?: FooterLinkColumn[];
  /** Profiles as words; they open in a new tab. */
  socials?: FooterLinkItem[];
  legal?: FooterLinkItem[];
  copyright?: ReactNode;
  /** A live clock in the legal row. null hides it. */
  clock?: FooterMarqueeClock | null;
  /** Pace at rest, px per second; scrolling and throws push it faster. Default 44. */
  speed?: number;
  /** A scrolling box to read instead of the window, for pages that live inside one. Default the window. */
  scrollContainer?: RefObject<HTMLElement | null>;
  onNavigate?: FooterNavigate;
  /** Your own handler for Top of page; without it the window (or scrollContainer) glides back up. */
  onBackToTop?: () => void;
  className?: string;
}

export const footerMarqueeColumns: FooterLinkColumn[] = [
  {
    title: "Travel",
    links: [
      { label: "Routes", href: "#routes" },
      { label: "Timetables", href: "#timetables" },
      { label: "Fares and passes", href: "#fares" },
      { label: "Group bookings", href: "#groups" },
    ],
  },
  {
    title: "On board",
    links: [
      { label: "Cabins", href: "#cabins" },
      { label: "Food and drink", href: "#food" },
      { label: "Step-free travel", href: "#step-free" },
      { label: "Travelling with pets", href: "#pets" },
      { label: "Lost property", href: "#lost" },
    ],
  },
  {
    title: "Saltmarsh",
    links: [
      { label: "The fleet", href: "#fleet" },
      { label: "Work at sea", href: "#jobs" },
      { label: "Press room", href: "#press" },
    ],
  },
];

const DEFAULT_SOCIALS: FooterLinkItem[] = [
  { label: "Sailing alerts", href: "#alerts", external: true },
  { label: "Photo log", href: "#photos", external: true },
];
const DEFAULT_LEGAL: FooterLinkItem[] = [
  { label: "Privacy", href: "#privacy" },
  { label: "Conditions of carriage", href: "#carriage" },
  { label: "Cookie settings", href: "#cookie-settings" },
];

/* ── Live clock: one shared minute ticker, the text is empty on the server so hydration matches. ── */
const subscribeMinute = (cb: () => void) => {
  let t: ReturnType<typeof setTimeout>;
  const arm = () => {
    t = setTimeout(
      () => {
        cb();
        arm();
      },
      60_000 - (Date.now() % 60_000) + 50,
    );
  };
  arm();
  return () => clearTimeout(t);
};
function useClock(timeZone: string | undefined) {
  return useSyncExternalStore(
    subscribeMinute,
    () => (timeZone ? new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone }).format(new Date()) : ""),
    () => "",
  );
}

/** An eight-point compass rose, drawn in em so it scales with the type. */
function Rose({ className }: { className?: string }) {
  return (
    <svg viewBox="-12 -12 24 24" aria-hidden="true" className={className}>
      <path d="M0 -12 2.6 -2.6 12 0 2.6 2.6 0 12 -2.6 2.6 -12 0 -2.6 -2.6Z" fill="currentColor" />
      <path d="M0 -6.5 1.2 -1.2 6.5 0 1.2 1.2 0 6.5 -1.2 1.2 -6.5 0 -1.2 -1.2Z" fill="var(--background)" transform="rotate(45)" />
    </svg>
  );
}

const SCROLL_SPRING = { stiffness: 90, damping: 20 };
const LEAN_SPRING = { stiffness: 260, damping: 26 };
const MAX_LEAN = 11;
const MAX_BOOST = 2600;

/**
 * A footer for a marketing site whose last line is the brand name running past at display size. It gains pace and
 * leans with the page scroll, can be dragged and thrown, slows under the pointer and has a pause button.
 */
export function FooterMarquee(props: FooterMarqueeProps) {
  // The sample footer shows when none of it is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { wordmark: "Saltmarsh", tagline: "Island ferries on a fixed timetable, with room for bikes, dogs and the weekly shop.", columns: footerMarqueeColumns, socials: DEFAULT_SOCIALS, legal: DEFAULT_LEGAL, copyright: "© 2026 Saltmarsh Crossings", clock: { timeZone: "Atlantic/Faroe", place: "Tórshavn" } });
  return <FooterMarqueeView key={data === props ? "data" : "sample"} data={data} />;
}

function FooterMarqueeView({ data }: { data: FooterMarqueeProps }) {
  const {
    wordmark = "",
    tagline,
    columns = NONE,
    socials = NONE,
    legal = NONE,
    copyright,
    clock,
    speed = 44,
    scrollContainer,
    onNavigate,
    onBackToTop,
    className,
  } = data;
  const band = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const unit = useRef<HTMLSpanElement>(null);
  const [copies, setCopies] = useState(3);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inView = useInView(band, "80px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const time = useClock(clock?.timeZone);

  // Everything the frame loop reads or writes lives in one ref, so no frame re-renders React.
  const m = useRef({
    raf: 0,
    last: 0,
    offset: 0,
    unitW: 0,
    turn: 0,
    dir: 1 as 1 | -1,
    hover: 1,
    hovering: false,
    scrollTarget: 0,
    scrollAt: 0,
    sv: { x: 0, v: 0 } as SpringState,
    lean: { x: 0, v: 0 } as SpringState,
    fling: 0,
    drag: null as null | { id: number; x: number; y: number; captured: boolean; samples: { x: number; t: number }[] },
    speed,
    running: false,
  });
  useEffect(() => {
    m.current.speed = speed;
  }, [speed]);

  // One unit (filled name, rose, outlined name, rose) is measured; enough copies cover the band plus one unit.
  useLayoutEffect(() => {
    const b = band.current;
    const u = unit.current;
    if (!b || !u) return;
    const measure = () => {
      const w = u.getBoundingClientRect().width;
      if (w <= 0) return;
      m.current.unitW = w;
      m.current.offset %= w;
      setCopies(Math.max(2, Math.ceil(b.clientWidth / w) + 1));
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(b);
    ro?.observe(u);
    void document.fonts?.ready.then(measure);
    return () => ro?.disconnect();
  }, [wordmark]);

  const paint = useCallback(() => {
    const s = m.current;
    const t = track.current;
    if (!t) return;
    t.style.transform = `translate3d(${(-s.offset).toFixed(2)}px,0,0) skewX(${s.lean.x.toFixed(2)}deg)`;
    t.style.setProperty("--su-footer-marquee-turn", `${(s.turn % 360).toFixed(1)}deg`);
  }, []);

  const live = inView && visible && !reduced;
  const liveRef = useRef(live);
  const pausedRef = useRef(paused);

  // The loop is built once per paint function; handlers start it through this ref.
  const startRef = useRef(() => {});
  useEffect(() => {
    const s = m.current;
    const frame = (now: number) => {
      const dt = Math.min(64, now - (s.last || now)) / 1000;
      s.last = now;
      // Scroll speed fades out shortly after the last scroll event.
      if (now - s.scrollAt > 90) s.scrollTarget = 0;
      s.sv = stepSpring(s.sv, s.scrollTarget, dt * 1000, SCROLL_SPRING);
      if (Math.abs(s.scrollTarget) > 30) s.dir = s.scrollTarget > 0 ? 1 : -1;
      s.hover += ((s.hovering ? 0.16 : 1) - s.hover) * (1 - Math.exp(-dt * 6));
      const base = pausedRef.current ? 0 : s.dir * s.speed * s.hover;
      let v: number;
      if (s.drag) v = 0;
      else if (s.fling) {
        s.fling *= Math.exp(-dt * 2.6);
        v = s.fling + base;
        if (Math.abs(s.fling) < Math.max(12, s.speed * 0.25)) {
          if (Math.abs(s.fling) > 1) s.dir = s.fling > 0 ? 1 : -1;
          s.fling = 0;
        }
      } else v = base + (pausedRef.current ? 0 : Math.max(-MAX_BOOST, Math.min(MAX_BOOST, s.sv.x * 0.55)));
      const extra = s.drag ? 0 : v - base;
      s.lean = stepSpring(s.lean, Math.max(-MAX_LEAN, Math.min(MAX_LEAN, -extra / 60)), dt * 1000, LEAN_SPRING);
      if (s.unitW > 0) {
        s.offset = (((s.offset + v * dt) % s.unitW) + s.unitW) % s.unitW;
        s.turn += v * dt * 0.35;
      }
      paint();
      const busy = !!s.drag || s.fling !== 0 || Math.abs(s.lean.x) > 0.02 || Math.abs(s.sv.x) > 1;
      if (liveRef.current && (!pausedRef.current || busy)) s.raf = requestAnimationFrame(frame);
      else {
        s.running = false;
        s.raf = 0;
      }
    };
    startRef.current = () => {
      if (s.running || !liveRef.current) return;
      s.running = true;
      s.last = 0;
      s.raf = requestAnimationFrame(frame);
    };
    return () => {
      cancelAnimationFrame(s.raf);
      s.running = false;
      startRef.current = () => {};
    };
  }, [paint]);
  const start = useCallback(() => startRef.current(), []);

  useEffect(() => {
    liveRef.current = live;
    pausedRef.current = paused;
    if (live) start();
  }, [live, paused, start]);

  // Scroll velocity from the window or the given container, in px per second; positive is down the page.
  useEffect(() => {
    if (reduced) return;
    const box = scrollContainer?.current ?? null;
    const target: HTMLElement | Window = box ?? window;
    let lastY = box ? box.scrollTop : window.scrollY;
    let lastT = performance.now();
    const onScroll = () => {
      const y = box ? box.scrollTop : window.scrollY;
      const now = performance.now();
      const dt = Math.max(8, now - lastT);
      const s = m.current;
      s.scrollTarget = ((y - lastY) / dt) * 1000;
      s.scrollAt = now;
      lastY = y;
      lastT = now;
      start();
    };
    target.addEventListener("scroll", onScroll, { passive: true });
    return () => target.removeEventListener("scroll", onScroll);
  }, [scrollContainer, reduced, start]);

  /* ── Drag: horizontal only, so a vertical swipe on touch still scrolls the page. ── */
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || reduced) return;
    m.current.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, captured: false, samples: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = m.current;
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.captured) {
      const dx = Math.abs(e.clientX - d.x);
      const dy = Math.abs(e.clientY - d.y);
      if (dy > 8 && dy > dx) {
        s.drag = null;
        return;
      }
      if (dx < 6) return;
      d.captured = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      s.fling = 0;
      setDragging(true);
      start();
    }
    s.offset -= e.clientX - d.x;
    if (s.unitW > 0) s.offset = ((s.offset % s.unitW) + s.unitW) % s.unitW;
    s.turn -= (e.clientX - d.x) * 0.35;
    d.x = e.clientX;
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 12) d.samples.shift();
    paint();
  };
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const s = m.current;
    const d = s.drag;
    if (!d || d.id !== e.pointerId) return;
    s.drag = null;
    if (!d.captured) return;
    setDragging(false);
    // px per ms to the band's offset speed in px per s; dragging right runs the band right.
    if (!cancelled) s.fling = Math.max(-6000, Math.min(6000, -releaseVelocity(d.samples, e.timeStamp) * 1000));
    start();
  };

  const toTop = () => {
    if (onBackToTop) return onBackToTop();
    const box = scrollContainer?.current;
    (box ?? window).scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  const word = (outlined: boolean, key: string) => (
    <span key={key} className={cn("px-[0.14em]", outlined ? "text-transparent [-webkit-text-stroke:max(1px,0.011em)_var(--foreground)] opacity-55" : "text-foreground")}>
      {wordmark}
    </span>
  );
  const rose = (key: string) => <Rose key={key} className="mx-[0.12em] size-[0.36em] shrink-0 text-primary [rotate:var(--su-footer-marquee-turn,0deg)]" />;

  return (
    <footer data-slot="footer-marquee" className={cn("@container overflow-hidden border-t bg-background text-foreground", className)}>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-10 sm:px-6 sm:pt-12">
        <div className="grid gap-10 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <p className="inline-flex items-center gap-2 text-[17px] font-semibold tracking-[-0.01em]">
                <Rose className="size-[18px] text-primary" />
                {wordmark}
              </p>
              <button
                type="button"
                onClick={toTop}
                className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] text-muted-foreground shadow-[0_0_0_1px_var(--border)] transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground pointer-coarse:h-11 @3xl:hidden", focusRing)}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 13V3.5M3.75 7.5 8 3.25l4.25 4.25" />
                </svg>
                Top of page
              </button>
            </div>
            {tagline && <p className="max-w-[34ch] text-[14px] leading-relaxed text-pretty text-muted-foreground">{tagline}</p>}
            <FooterSocials socials={socials} onNavigate={onNavigate} />
          </div>
          {columns.length > 0 && (
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 @xl:grid-cols-3">
              {columns.map((c) => (
                <FooterColumn key={c.title} column={c} onNavigate={onNavigate} />
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-col gap-3 border-t pt-5 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          <FooterLegal copyright={copyright} legal={legal} onNavigate={onNavigate} className="@3xl:flex-1 @3xl:justify-start @3xl:gap-6" />
          <div className="flex items-center justify-between gap-4 text-[12.5px] text-muted-foreground">
            {clock && (
              <p className="tabular-nums" suppressHydrationWarning>
                <time>{time || "--:--"}</time> in {clock.place}
              </p>
            )}
            <button
              type="button"
              onClick={toTop}
              className={cn("hidden h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] text-muted-foreground shadow-[0_0_0_1px_var(--border)] transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground @3xl:inline-flex", focusRing)}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 13V3.5M3.75 7.5 8 3.25l4.25 4.25" />
              </svg>
              Top of page
            </button>
          </div>
        </div>
      </div>

      <div className={cn("relative mt-8", !wordmark && "hidden")}>
        {/* The moving band is decoration: the brand name above is the text that is read. */}
        <div
          ref={band}
          aria-hidden="true"
          data-dragging={dragging || undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => endDrag(e, false)}
          onPointerCancel={(e) => endDrag(e, true)}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") m.current.hovering = true;
          }}
          onPointerLeave={() => {
            const s = m.current;
            s.hovering = false;
            // A press that left the band before it became a drag would never see its pointerup and hold the band still.
            if (s.drag && !s.drag.captured) s.drag = null;
          }}
          className="@container cursor-grab touch-pan-y overflow-hidden pb-3 select-none data-[dragging]:cursor-grabbing motion-reduce:hidden"
        >
          <div ref={track} className="flex w-max items-center text-[clamp(64px,17cqw,232px)] leading-[1.02] font-semibold tracking-[-0.045em] whitespace-nowrap will-change-transform">
            {Array.from({ length: copies }, (_, i) => (
              <span key={i} ref={i === 0 ? unit : undefined} className="flex items-center">
                {word(false, "a")}
                {rose("r1")}
                {word(true, "b")}
                {rose("r2")}
              </span>
            ))}
          </div>
        </div>
        <div aria-hidden="true" className="@container hidden px-4 pb-3 select-none motion-reduce:block sm:px-6">
          <p className="text-center leading-[1.02] font-semibold tracking-[-0.045em] whitespace-nowrap" style={{ fontSize: wordmarkSize(wordmark, 0.94) }}>
            {wordmark}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={paused}
          aria-label="Pause the moving name"
          onClick={() => setPaused((p) => !p)}
          className={cn("absolute right-3 bottom-4 grid size-9 place-items-center rounded-full bg-background/85 text-foreground shadow-[0_0_0_1px_var(--border),0_4px_14px_-6px_rgb(0_0_0/0.25)] backdrop-blur-sm transition-colors duration-(--su-dur-fast) hover:bg-muted motion-reduce:hidden pointer-coarse:size-11 sm:right-6", focusRing)}
        >
          {paused ? (
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="currentColor">
              <path d="M5 3.4v9.2a.6.6 0 0 0 .9.5l7.3-4.6a.6.6 0 0 0 0-1L5.9 2.9a.6.6 0 0 0-.9.5Z" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4" fill="currentColor">
              <rect x="4" y="3" width="2.75" height="10" rx="0.9" />
              <rect x="9.25" y="3" width="2.75" height="10" rx="0.9" />
            </svg>
          )}
        </button>
      </div>
    </footer>
  );
}

export default FooterMarquee;
