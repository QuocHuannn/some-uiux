"use client";
/**
 * Zoom Into UI: scrolling pushes a virtual camera deeper into a product screen in steps, starting wide and ending on
 * one small part. Each step has its own heading and line of text, and a shade darkens whatever the camera is not on.
 *
 * Scrolling happens in a focusable box of its own. The scroll position is smoothed by a spring, and every step keeps
 * the camera still for part of its scroll. Between steps the zoom factor is interpolated on a log scale while the
 * centre travels in proportion to 1 / zoom, so the next part swells where it is rather than sweeping over. Per frame
 * only two transforms are written (camera and shade); React re-renders when the nearest step changes.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { createSpring, MotionStyle, type SpringHandle } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { SampleScreen, SCREEN_SIZE } from "./zoom-into-ui-screen";

export interface ZoomLevel {
  id: string;
  /** "screen" for the whole screen, or the data-zone value of the element to frame. */
  target: string;
  title: string;
  body: string;
}

export interface ZoomIntoUiProps {
  levels?: ZoomLevel[];
  /** A screen of your own, laid out at `screenSize` and scaled to the stage. Tag parts the camera should visit with data-zone="…". */
  screen?: ReactNode;
  /** Design size of `screen` in px. Default 960 × 600 (the sample). */
  screenSize?: [number, number];
  /** Name read out for the section; the scroll box appends ", scroll to move the camera". */
  label?: string;
  onLevelChange?: (index: number) => void;
  className?: string;
}

export const SAMPLE_LEVELS: ZoomLevel[] = [
  {
    id: "fleet",
    target: "screen",
    title: "The whole fleet at a glance",
    body: "Forty sites check in once a minute, and today's forecast sits next to what the panels really made.",
  },
  {
    id: "curve",
    target: "curve",
    title: "The dip shows itself",
    body: "The output curve marks the hour any site fell short of its forecast.",
  },
  {
    id: "array",
    target: "array",
    title: "Open the site",
    body: "Each panel in the array is drawn with its own share of the power.",
  },
  {
    id: "panel",
    target: "panel",
    title: "One slow panel, named",
    body: "The panel that trails its row is picked out with how far behind it is and the likely cause.",
  },
  {
    id: "fix",
    target: "ticket",
    title: "Booked before anyone asks",
    body: "The crew, the slot and the spare part are set from the same view.",
  },
];

/** How much of each step between two levels is a hold (split evenly before and after). */
const HOLD = 0.45;
/** The most the camera zooms past the fitted screen. */
const MAX_ZOOM = 3.4;
const PROGRESS_SPRING = { stiffness: 170, damping: 26, rest: 0.0005 };

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

export function ZoomIntoUi(props: ZoomIntoUiProps) {
  // The sample tour shows when neither levels nor a screen is given.
  const data = orSample(props, { levels: SAMPLE_LEVELS, screen: undefined });
  const sample = data !== props;
  const { levels = NONE, screen, label = sample ? "Sollen product tour" : "Product tour" } = data;
  if (sample || (screen !== undefined && levels.length)) return <Tour key={sample ? "sample" : "data"} {...data} levels={levels} label={label} />;
  // A screen alone stands still; levels alone read as a list.
  if (screen !== undefined) return <Tour key="data" {...data} levels={WHOLE} label={label} />;
  return (
    <section aria-label={label} className={cn("w-full rounded-2xl border bg-card px-5 py-5", data.className)}>
      {levels.length === 0 && <p className="text-center text-sm text-muted-foreground">Nothing to look at yet.</p>}
      <ol className="flex flex-col gap-5">
        {levels.map((l, i) => (
          <li key={l.id}>
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</p>
            <h3 className="mt-0.5 text-lg font-semibold tracking-tight text-balance">{l.title}</h3>
            <p className="mt-1 text-sm text-pretty text-muted-foreground">{l.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const WHOLE: ZoomLevel[] = [{ id: "screen", target: "screen", title: "", body: "" }];

function Tour({ levels, screen, screenSize = SCREEN_SIZE, label, onLevelChange, className }: ZoomIntoUiProps & { levels: ZoomLevel[]; label: string }) {
  const uid = useId();
  const region = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const cutout = useRef<HTMLDivElement>(null);
  const rects = useRef<Rect[]>([]);
  const spring = useRef<SpringHandle | null>(null);
  const reduced = useReducedMotion();
  const [level, setLevel] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [scrolled, setScrolled] = useState(false);
  const levelRef = useRef(0);
  const [announce, setAnnounce] = useState("");
  const n = levels.length;
  const [sw, sh] = screenSize;
  const current = Math.min(level, n - 1);
  // Levels and the callback are read through a ref; the camera is rebuilt only when the framed targets change, so an
  // inline `levels` array or onLevelChange does not snap the spring on every parent render.
  const targets = levels.map((l) => l.target).join("\n");
  const latest = useRef({ levels, onLevelChange });
  useLayoutEffect(() => {
    latest.current = { levels, onLevelChange };
  });

  // Where each level's target sits on the design screen.
  const measure = useCallback(() => {
    const root = layer.current;
    if (!root) return;
    rects.current = targets.split("\n").map((target) => {
      const el = target === "screen" ? null : root.querySelector<HTMLElement>(`[data-zone="${CSS.escape(target)}"]`);
      if (!el) return { x: 0, y: 0, w: sw, h: sh };
      let x = 0;
      let y = 0;
      for (let e: HTMLElement | null = el; e && e !== root; e = e.offsetParent as HTMLElement | null) {
        x += e.offsetLeft;
        y += e.offsetTop;
      }
      return { x, y, w: el.offsetWidth, h: el.offsetHeight };
    });
  }, [targets, sw, sh]);

  // Camera for a progress between 0 and n - 1.
  const draw = useCallback(
    (p: number) => {
      const st = stage.current;
      const el = layer.current;
      const cut = cutout.current;
      const rs = rects.current;
      if (!st || !el || !rs.length) return;
      const { levels, onLevelChange } = latest.current;
      const vw = st.clientWidth;
      const vh = st.clientHeight;
      const fit = Math.min(vw / sw, vh / sh) * 0.94;
      const scaleFor = (r: Rect, i: number) => (levels[i]?.target === "screen" ? fit : Math.min(fit * MAX_ZOOM, Math.min(vw / r.w, vh / r.h) * 0.82));
      const clamped = Math.max(0, Math.min(n - 1, p));
      const i = Math.min(n - 2, Math.floor(clamped));
      const raw = n < 2 ? 0 : clamped - Math.max(0, i);
      const f = n < 2 ? 0 : smooth(Math.max(0, Math.min(1, (raw - HOLD / 2) / (1 - HOLD))));
      const a = rs[Math.max(0, i)];
      const b = rs[Math.max(0, Math.min(n - 1, i + 1))];
      const sa = scaleFor(a, Math.max(0, i));
      const sb = scaleFor(b, Math.max(0, Math.min(n - 1, i + 1)));
      const s = sa * Math.pow(sb / sa, f);
      // Weight by view width, so the focus point keeps pace with the zoom.
      const w = Math.abs(1 / sb - 1 / sa) < 1e-6 ? f : (1 / s - 1 / sa) / (1 / sb - 1 / sa);
      const mix = (u: number, v: number) => u + (v - u) * w;
      const r = {
        x: mix(a.x, b.x),
        y: mix(a.y, b.y),
        w: mix(a.w, b.w),
        h: mix(a.h, b.h),
      };
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      el.style.transform = `translate3d(${(vw / 2 - cx * s).toFixed(2)}px, ${(vh / 2 - cy * s).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
      if (cut) {
        const da = levels[Math.max(0, i)]?.target === "screen" ? 0 : 1;
        const db = levels[Math.max(0, Math.min(n - 1, i + 1))]?.target === "screen" ? 0 : 1;
        cut.style.opacity = String(da + (db - da) * f);
        cut.style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.w / 1000}, ${r.h / 1000})`;
      }
      const near = Math.round(i + f);
      if (near !== levelRef.current) {
        setDir(near > levelRef.current ? 1 : -1);
        levelRef.current = near;
        setLevel(near);
        setAnnounce(`${levels[near]?.title ?? ""}. ${levels[near]?.body ?? ""}`);
        onLevelChange?.(near);
      }
    },
    [n, sw, sh],
  );

  const progressOf = () => {
    const rg = region.current;
    if (!rg) return 0;
    const max = rg.scrollHeight - rg.clientHeight;
    return max > 0 ? (rg.scrollTop / max) * (n - 1) : 0;
  };

  useLayoutEffect(() => {
    measure();
    const sp = createSpring(progressOf(), {
      config: PROGRESS_SPRING,
      onUpdate: (v) => draw(reduced ? Math.round(v) : v),
    });
    spring.current = sp;
    draw(reduced ? Math.round(sp.value) : sp.value);
    const st = stage.current;
    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            measure();
            draw(reduced ? Math.round(sp.value) : sp.value);
          });
    if (st) ro?.observe(st);
    if (layer.current) ro?.observe(layer.current);
    return () => {
      sp.stop();
      ro?.disconnect();
      spring.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- progressOf reads refs only
  }, [measure, draw, reduced]);

  useEffect(() => {
    const rg = region.current;
    if (!rg) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setScrolled(true);
        const p = progressOf();
        spring.current?.set(reduced ? Math.round(p) : p);
      });
    };
    rg.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      rg.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- progressOf reads refs only
  }, [reduced, n]);

  const goTo = (i: number) => {
    const rg = region.current;
    if (!rg) return;
    const max = rg.scrollHeight - rg.clientHeight;
    rg.scrollTo({
      top: n > 1 ? (i / (n - 1)) * max : 0,
      behavior: reduced ? "auto" : "smooth",
    });
  };

  const lv = levels[current];
  return (
    <section aria-labelledby={`${uid}-name`} className={cn("@container relative w-full overflow-hidden rounded-2xl border bg-card", className)}>
      <MotionStyle />
      <span id={`${uid}-name`} className="sr-only">
        {label}
      </span>
      <div
        ref={region}
        tabIndex={0}
        role="region"
        aria-label={`${label}, scroll to move the camera`}
        className={cn(
          "relative h-[clamp(480px,82vh,680px)] overflow-y-auto overscroll-y-auto [scrollbar-width:thin] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        )}
      >
        <div style={{ height: `${100 + (n - 1) * 90}%` }}>
          <div className="sticky top-0 flex h-[clamp(480px,82vh,680px)] flex-col">
            <div ref={stage} className="relative min-h-0 flex-1 overflow-hidden bg-muted/40">
              <div ref={layer} aria-hidden="true" inert className="absolute top-0 left-0 origin-top-left will-change-transform" style={{ width: sw, height: sh, transform: "scale(0)" }}>
                {screen ?? <SampleScreen level={lv?.target ?? "screen"} />}
                <div
                  ref={cutout}
                  className="pointer-events-none absolute top-0 left-0 size-[1000px] origin-top-left rounded-[12px] opacity-0 shadow-[0_0_0_40000px_color-mix(in_oklab,var(--background)_62%,transparent)]"
                />
              </div>
              {n > 1 && <p
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full border bg-background/90 px-2.5 py-1 text-xs text-muted-foreground shadow-xs transition-opacity duration-(--su-dur-slow)",
                  scrolled && "opacity-0",
                )}
              >
                <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <rect x="4.5" y="1.5" width="7" height="11" rx="3.5" />
                  <path d="M8 4v2.5M5.5 14.5h5" />
                </svg>
                Scroll to look closer
              </p>}
            </div>

            {levels !== WHOLE && <div className="flex flex-col gap-3 border-t bg-card px-4 py-4 @xl:flex-row @xl:items-start @xl:gap-6 @xl:px-6 @xl:py-5">
              <div className="order-2 min-w-0 flex-1 @xl:order-1">
                <div
                  key={current}
                  style={
                    reduced
                      ? { animation: "su-zoom-into-ui-fade 180ms ease-out" }
                      : {
                          animation: `su-zoom-into-ui-${dir > 0 ? "up" : "down"} 280ms cubic-bezier(0.2, 0, 0, 1)`,
                        }
                  }
                >
                  <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {String(current + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                  </p>
                  <h3 className="mt-0.5 text-lg font-semibold tracking-tight text-balance @xl:text-xl">{lv?.title}</h3>
                  <p className="mt-1 text-sm text-pretty text-muted-foreground">{lv?.body}</p>
                </div>
              </div>
              <p className="sr-only" aria-live="polite">
                {announce}
              </p>
              <div role="group" aria-label="Zoom levels" className="order-1 flex gap-1 @xl:order-2 @xl:flex-none">
                {levels.map((l, i) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-label={`${i + 1}. ${l.title}`}
                    aria-current={i === current ? "step" : undefined}
                    onClick={() => goTo(i)}
                    className={cn(
                      "grid h-8 min-w-0 flex-1 cursor-pointer place-items-center rounded-lg border font-mono text-xs tabular-nums transition-colors duration-(--su-dur-fast) @xl:w-9 @xl:flex-none pointer-coarse:h-10",
                      i === current ? "border-foreground bg-foreground text-background" : i < current ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted",
                      focusRing,
                    )}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>}
          </div>
        </div>
      </div>
    </section>
  );
}

export default ZoomIntoUi;
