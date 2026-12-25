"use client";
/**
 * A phone that pins while the page scrolls through its scenes. It can open as a fan of side phones that closes into
 * the one phone; then each scene cross-fades the screen and raises the copy beside it. A scene index jumps to any
 * scene. Narrow or short stages, reduced motion and the server render a plain stack of phone and copy per scene.
 */

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { PhoneFrame } from "@/components/ui/some-uiux/blocks/marketing/device-frame";

export interface PhoneScrollScene {
  id: string;
  /** The scene's name in the index. */
  label: string;
  /** What the phone shows. */
  screen: ReactNode;
  /** What stands beside the phone: a step, a headline, a line of copy. */
  aside?: ReactNode;
}

export interface PhoneScrollStoryProps {
  /** One per chapter. */
  scenes: PhoneScrollScene[];
  /** Screens of 2 or 4 side phones that open around the phone and close as the story starts. */
  fan?: ReactNode[];
  /** Share of the scroll the fan takes to close. Default 0.2 with a fan, 0 without. */
  introShare?: number;
  /** Where the phone stands once the story runs. Default "left". */
  phoneSide?: "left" | "right";
  /** Scroll length in views besides the stage itself. Default 0.9 a scene + 0.6. */
  scrollLength?: number;
  /** The widest the phone gets, in px; it also shrinks to fit the stage height. Default 300. */
  phoneWidth?: number;
  /** The scene buttons under the stage. Default true. */
  index?: boolean;
  /** The accessible name of the scene index. Default "Scenes". */
  indexLabel?: string;
  /** When the active scene changes. */
  onSceneChange?: (index: number, scene: PhoneScrollScene) => void;
  /** Drawn on the phone above every screen, such as a notch island. */
  overlay?: ReactNode;
  /** Drawn behind the phone on the pinned stage, a full view tall. Decorative. */
  backdrop?: ReactNode;
  /** A scroll container the story scrolls inside, and its height. Default: the window and "100svh". */
  root?: RefObject<HTMLElement | null>;
  viewHeight?: string;
  /** Class of each phone screen. */
  screenClassName?: string;
  className?: string;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Ease in-out (cubic), for the scroll-linked fan. */
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const subscribeReduced = (on: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", on);
  return () => mq.removeEventListener("change", on);
};

/** Below this stage width or height the story renders as a plain stack. */
const MIN_W = 640;
const MIN_H = 460;

export function PhoneScrollStory({
  scenes,
  fan,
  introShare,
  phoneSide = "left",
  scrollLength,
  phoneWidth = 300,
  index = true,
  indexLabel = "Scenes",
  onSceneChange,
  overlay,
  backdrop,
  root,
  viewHeight = "100svh",
  screenClassName,
  className,
}: PhoneScrollStoryProps) {
  const sec = useRef<HTMLElement>(null);
  const n = scenes.length;
  const fanScreens = fan && (fan.length === 2 || fan.length === 4) ? fan : undefined;
  const intro = clamp(introShare ?? (fanScreens ? 0.2 : 0), 0, 0.6);
  const length = scrollLength ?? 0.9 * n + 0.6;
  // 0 by 0 until measured, so the server and the first render draw the plain stack.
  const [box, setBox] = useState({ w: 0, h: 0 });
  const reduce = useSyncExternalStore(subscribeReduced, prefersReducedMotion, () => false);
  const [t, setT] = useState(0);
  const [active, setActive] = useState(0);
  const changed = useRef(onSceneChange);
  useEffect(() => {
    changed.current = onSceneChange;
  });
  const lastScene = useRef(-1);

  useLayoutEffect(() => {
    const el = sec.current;
    if (!el) return;
    const read = () => {
      const host = root?.current;
      const h = host ? host.clientHeight : window.innerHeight;
      setBox((p) => (p.w === el.clientWidth && p.h === h ? p : { w: el.clientWidth, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    if (root?.current) ro.observe(root.current);
    window.addEventListener("resize", read);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", read);
    };
  }, [root]);

  const pinned = !reduce && box.w >= MIN_W && box.h >= MIN_H && n > 0;

  // Scroll progress: the fan (0..1 over the intro share) and the active scene.
  useEffect(() => {
    if (!pinned) return;
    const el = sec.current;
    const host = root?.current ?? null;
    const target: HTMLElement | Window = host ?? window;
    let raf = 0;
    const update = () => {
      raf = 0;
      if (!el) return;
      const top = el.getBoundingClientRect().top - (host ? host.getBoundingClientRect().top : 0);
      const span = el.offsetHeight - (host ? host.clientHeight : window.innerHeight);
      const p = span > 0 ? clamp(-top / span) : 0;
      setT(intro > 0 ? clamp(p / intro) : 1);
      const s = intro >= 1 ? 0 : Math.min(n - 1, Math.floor(clamp((p - intro) / (1 - intro)) * n));
      setActive(s);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    target.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      target.removeEventListener("scroll", onScroll);
    };
  }, [pinned, root, intro, n]);

  useEffect(() => {
    const scene = scenes[active];
    if (!scene || lastScene.current === active) return;
    lastScene.current = active;
    changed.current?.(active, scene);
  }, [active, scenes]);

  const jump = (i: number) => {
    const el = sec.current;
    if (!el) return;
    const host = root?.current ?? null;
    const span = el.offsetHeight - (host ? host.clientHeight : window.innerHeight);
    const p = intro + ((i + 0.5) / n) * (1 - intro);
    const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth";
    if (host) {
      const offset = el.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop;
      host.scrollTo({ top: offset + p * span, behavior });
    } else {
      const offset = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: offset + p * span, behavior });
    }
    if (!pinned) setActive(i);
  };

  const indexNav = (cls?: string) =>
    index && n > 1 ? (
      <nav aria-label={indexLabel} className={cls}>
        <ul className="flex items-center gap-1 rounded-full border bg-background/85 p-1 shadow-xs backdrop-blur">
          {scenes.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                aria-current={active === i ? "step" : undefined}
                onClick={() => jump(i)}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                  active === i ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                  focusRing,
                )}
              >
                <span className="font-mono text-[11px] tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    ) : null;

  // The plain stack: narrow, short, reduced motion and the server.
  if (!pinned) {
    return (
      <section ref={sec} className={cn("relative flex flex-col gap-14 px-5 py-10", className)}>
        {scenes.map((s) => (
          <div key={s.id} className="mx-auto grid w-full max-w-[720px] items-center gap-8 sm:grid-cols-2">
            <div className="mx-auto w-full" style={{ maxWidth: Math.min(phoneWidth, 260) }}>
              <PhoneFrame overlay={overlay} screenClassName={screenClassName}>
                {s.screen}
              </PhoneFrame>
            </div>
            {s.aside && <div className="min-w-0">{s.aside}</div>}
          </div>
        ))}
      </section>
    );
  }

  const W = box.w;
  const H = box.h;
  const reserve = index && n > 1 ? 72 : 32;
  // Phone height ≈ width × 19.5/9 for the screen plus the bezel.
  const pw = Math.max(160, Math.min(phoneWidth, ((H - reserve - 32 - 20) * 9) / 19.5 + 20, W * 0.4));
  const ph = (pw - 20) * (19.5 / 9) + 20;
  const e = inOut(t);
  const sideX = phoneSide === "left" ? W * 0.27 : W * 0.73;
  const cx = W / 2 + (sideX - W / 2) * e;
  const top = Math.max(16, (H - reserve - ph) / 2 + 8);
  const copyLeft = phoneSide === "left" ? W * 0.5 : W * 0.08;
  const copyW = W * 0.42;
  const fanOffsets = fanScreens?.length === 4 ? [-2, -1, 1, 2] : [-1, 1];

  return (
    <section ref={sec} className={cn("relative", className)} style={{ height: `calc(${viewHeight} * ${1 + length})` }}>
      <div className="sticky top-0 overflow-hidden" style={{ height: viewHeight }}>
        {backdrop && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {backdrop}
          </div>
        )}

        {fanScreens?.map((screen, k) => {
          const o = fanOffsets[k] ?? 0;
          const dist = Math.abs(o);
          const x = W / 2 + o * pw * 0.96 * (1 + e * 0.7);
          const rot = Math.sign(o) * (6 + dist * 3) * (1 + e * 1.4);
          const sc = dist > 1 ? 0.82 : 0.9;
          const op = clamp(1 - e * 1.5);
          if (op <= 0) return null;
          return (
            <div
              key={k}
              aria-hidden="true"
              inert
              className="pointer-events-none absolute"
              style={{
                left: x - pw / 2,
                top: top + ph * (1 - sc) * 0.35 + dist * 18,
                width: pw,
                opacity: op,
                transform: `rotate(${rot}deg) scale(${sc})`,
                transformOrigin: "50% 100%",
                zIndex: 1 - dist,
              }}
            >
              <PhoneFrame overlay={overlay} screenClassName={screenClassName}>
                {screen}
              </PhoneFrame>
            </div>
          );
        })}

        <div className="absolute z-[2]" style={{ left: cx - pw / 2, top, width: pw }}>
          <PhoneFrame overlay={overlay} screenClassName={screenClassName}>
            {scenes.map((s, i) => {
              const on = i === active;
              return (
                <div
                  key={s.id}
                  aria-hidden={!on || undefined}
                  inert={!on || undefined}
                  className="absolute inset-0 transition-opacity duration-(--su-dur-slow) ease-(--su-ease-out)"
                  style={{ opacity: on ? 1 : 0 }}
                >
                  {s.screen}
                </div>
              );
            })}
          </PhoneFrame>
        </div>

        <div
          className="absolute z-[2]"
          style={{ left: copyLeft, width: copyW, top: 0, height: H - reserve, opacity: clamp((e - 0.55) / 0.45), pointerEvents: e < 0.6 ? "none" : undefined } as CSSProperties}
          aria-hidden={e < 0.6 || undefined}
        >
          {scenes.map((s, i) => {
            const on = i === active;
            return (
              <div
                key={s.id}
                aria-hidden={!on || undefined}
                inert={!on || undefined}
                className={cn(
                  "absolute inset-0 flex flex-col justify-center transition-[opacity,translate] ease-(--su-ease-out)",
                  on ? "translate-y-0 opacity-100 delay-100 duration-(--su-dur-base)" : "translate-y-2 opacity-0 duration-(--su-dur-fast)",
                )}
              >
                {s.aside}
              </div>
            );
          })}
        </div>

        {indexNav("absolute inset-x-0 bottom-5 z-[3] flex justify-center px-4")}
      </div>
    </section>
  );
}

export default PhoneScrollStory;
