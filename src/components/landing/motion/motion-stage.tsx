"use client";

import dynamic from "next/dynamic";
import { NextLink as Link } from "@/components/docs/next-link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";
import type { MotionSet } from "../data";
import { InstallCommand } from "../install-command";
import { FOCUS } from "../section";
import { PicFallback, Thumb } from "../wall/thumb";
import { MOTION_CSS, RING_QUERY } from "./motion-styles";

const MotionLive = dynamic(() => import("./motion-live"), { ssr: false });

/** How long a tile stays in front before its live demo mounts (a fast scroll past it mounts nothing). */
const SETTLE_MS = 320;
/** The part of each step the ring holds still around a tile in front, so its demo plays without moving. */
const HOLD = 0.3;

let ringQuery: MediaQueryList | undefined;
const ringMq = () => (ringQuery ??= matchMedia(RING_QUERY));
const subscribeRing = (cb: () => void) => {
  ringMq().addEventListener("change", cb);
  return () => ringMq().removeEventListener("change", cb);
};

/**
 * The Motion band's stage. On a wide screen with motion allowed (RING_QUERY), the set's tiles sit on a 3D ring that
 * turns as the page scrolls past (sticky stage, scroll progress only, never the wheel), holding each tile in front for
 * a moment; the front tile runs its live demo over its picture, the others are pictures that blur and dim with
 * distance. The front item's name, description, install command and page sit under the ring, with a list of the set
 * to jump to any of them. Everywhere else the same tiles are a horizontal snap row of captioned cards.
 */
export function MotionStage({ sets }: { sets: MotionSet[] }) {
  const router = useRouter();
  const ring = useSyncExternalStore(subscribeRing, () => ringMq().matches, () => false);
  const [setId, setSetId] = useState(sets[0].id);
  const set = sets.find((s) => s.id === setId) ?? sets[0];
  const items = set.items;
  const n = items.length;
  // The runway is as long as the longest set needs, so switching sets never changes the page's height.
  const steps = Math.max(...sets.map((s) => s.items.length));

  const run = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const ringEl = useRef<HTMLUListElement>(null);
  const [front, setFront] = useState(0);
  const [near, setNear] = useState(false);
  // Which front (set and tile) has its live demo mounted, and which has painted it: a new front matches neither, so
  // its picture shows until it has held the front for SETTLE_MS.
  const [liveKey, setLiveKey] = useState<string | null>(null);
  const [shownKey, setShownKey] = useState<string | null>(null);

  /** Scroll progress through the runway → a ring position (tile index, fractional), held still near each tile. */
  const position = useCallback(() => {
    const r = run.current;
    const st = stage.current;
    if (!r || !st) return 0;
    const range = r.offsetHeight - st.offsetHeight;
    const top = parseFloat(getComputedStyle(st).top) || 0;
    const p = range > 0 ? Math.min(1, Math.max(0, (top - r.getBoundingClientRect().top) / range)) : 0;
    const s = p * (n - 1);
    const k = Math.min(n - 2, Math.floor(s));
    const f = Math.min(1, Math.max(0, (s - k - HOLD) / (1 - 2 * HOLD)));
    return k + f * f * (3 - 2 * f);
  }, [n]);

  // Drive the ring while its runway is near the screen: --turn each frame, the front tile when it changes.
  useEffect(() => {
    const r = run.current;
    if (!ring || !r) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "100px 0px" });
    io.observe(r);
    return () => io.disconnect();
  }, [ring]);
  useEffect(() => {
    const el = ringEl.current;
    if (!ring || !near || !el) return;
    let raf = 0;
    const draw = () => {
      raf = 0;
      const pos = position();
      el.style.setProperty("--turn", `${(-pos * 360) / n}deg`);
      setFront(Math.round(pos) % n);
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [ring, near, n, position]);

  // The front tile's live demo, once it has held the front for a moment; none while the band is away.
  const key = `${setId}:${front}`;
  useEffect(() => {
    if (!ring || !near) return;
    const t = setTimeout(() => setLiveKey(key), SETTLE_MS);
    return () => clearTimeout(t);
  }, [ring, near, key]);
  const live = ring && near && liveKey === key ? front : null;
  const shown = live !== null && shownKey === key ? front : null;
  const onReady = useCallback(() => setShownKey(liveKey), [liveKey]);

  /** Scrolls the page to where tile `k` is in front (user-initiated, so smooth). */
  const goTo = (k: number) => {
    const r = run.current;
    const st = stage.current;
    if (!r || !st) return;
    const range = r.offsetHeight - st.offsetHeight;
    const top = parseFloat(getComputedStyle(st).top) || 0;
    window.scrollTo({ top: r.getBoundingClientRect().top + window.scrollY - top + (k / (n - 1)) * range, behavior: "smooth" });
  };
  /** A click on the ring: the front tile opens its page, any other turns the ring to it. */
  const onTile = (k: number) => () => {
    if (k === front) router.push(`/docs/${items[k].slug}`);
    else goTo(k);
  };

  const item = items[Math.min(front, n - 1)];
  const dist = (i: number) => Math.min((i - front + n) % n, (front - i + n) % n);
  const panelId = "motion-panel";

  return (
    <div ref={run} className="su-mo-run" style={{ "--su-mo-steps": steps, "--su-mo-n": n } as CSSProperties}>
      <style href="su-landing-motion" precedence="default">
        {MOTION_CSS}
      </style>
      <div ref={stage} className="su-mo-stage flex flex-col gap-6">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <SegmentedControl
            aria-label="Kind of motion"
            role="tablist"
            className="pointer-coarse:[&_[role=tab]]:h-11"
            value={setId}
            onValueChange={setSetId}
            options={sets.map((s) => ({ value: s.id, label: s.label, id: `motion-tab-${s.id}`, controls: panelId }))}
          />
          <p className="su-mo-hint hidden items-center gap-2 text-[13px] text-muted-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-[color:var(--su-accent,#7c6cff)] shadow-[0_0_10px_var(--su-accent,#7c6cff)]" />
            Scroll to turn the ring. The tile in front runs live.
          </p>
        </div>

        <div id={panelId} role="tabpanel" aria-labelledby={`motion-tab-${set.id}`} className="flex flex-col gap-6">
          <div className="su-mo-scene">
            <ul
              ref={ringEl}
              aria-label={ring ? undefined : `${set.label} items`}
              aria-hidden={ring || undefined}
              className="su-mo-ring flex snap-x snap-mandatory scroll-px-[max(1rem,calc((100vw-72rem)/2+1.5rem))] gap-4 overflow-x-auto px-[max(1rem,calc((100vw-72rem)/2+1.5rem))] pb-3 [scrollbar-width:thin]"
            >
              {items.map((it, i) => {
                const d = ring ? dist(i) : 0;
                return (
                  <li
                    key={it.slug}
                    onClick={ring ? onTile(i) : undefined}
                    className="su-mo-tile group/tile relative w-[78%] max-w-[340px] flex-none snap-start rounded-[18px] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring has-[a:focus-visible]:outline-solid lg:cursor-pointer"
                    style={{ "--i": i, "--d": d } as CSSProperties}
                  >
                    <div
                      className={cn(
                        "su-mo-face relative aspect-[16/10] overflow-hidden rounded-[18px] bg-background shadow-[0_0_0_1px_rgb(255_255_255/0.09),0_30px_60px_-30px_rgb(0_0_0/0.8)]",
                        ring && d === 0 && "shadow-[0_0_0_1px_color-mix(in_oklab,var(--su-accent,#7c6cff)_55%,transparent),0_0_60px_-12px_color-mix(in_oklab,var(--su-accent,#7c6cff)_55%,transparent),0_40px_80px_-30px_rgb(0_0_0/0.9)]",
                      )}
                    >
                      <Thumb slug={it.slug} n={it.n} theme="dark" small fallback={<PicFallback category={it.category} />} className="absolute! inset-0" />
                      {ring && live === i && (
                        <div className={cn("absolute inset-0 transition-opacity duration-500 ease-(--su-ease-out)", shown === i ? "opacity-100" : "opacity-0")}>
                          <MotionLive slug={it.slug} flush={it.flush} onReady={onReady} />
                        </div>
                      )}
                      <span className="su-mo-chip absolute bottom-2.5 left-2.5 hidden items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-medium text-white/90 backdrop-blur-sm">
                        {ring && live === i && shown === i && <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgb(52_211_153)]" />}
                        {it.title}
                      </span>
                    </div>
                    <div aria-hidden="true" className="su-mo-back hidden items-end overflow-hidden rounded-[18px] bg-[radial-gradient(120%_90%_at_20%_0%,color-mix(in_oklab,var(--su-accent,#7c6cff)_22%,transparent),transparent_60%),var(--card)] p-4 shadow-[0_0_0_1px_rgb(255_255_255/0.07)]">
                      <span className="text-[15px] font-semibold text-foreground/70">{it.title}</span>
                    </div>
                    {/* The card's link: its title, stretched over the whole card. The ring has no caption: a click turns it (MotionStage). */}
                    <div className="su-mo-cap flex flex-col gap-1 px-1 pt-3">
                      <Link href={`/docs/${it.slug}`} prefetch={false} className="flex items-center gap-2 text-[15px] font-semibold outline-none after:absolute after:inset-0 after:rounded-[18px]">
                        {it.title}
                        <span aria-hidden="true" className="text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/tile:translate-x-0.5">
                          →
                        </span>
                      </Link>
                      <span className="line-clamp-2 min-h-10 text-[13.5px] leading-5 text-muted-foreground">{it.description}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* In the server HTML too (shown by the ring's media query only), so nothing moves when the page hydrates. */}
          <div className="su-mo-info mx-auto hidden w-full max-w-6xl flex-col gap-5 px-4 sm:px-6">
            <div className="grid items-end gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
              <div className="min-w-0">
                <p className="text-[13px] text-muted-foreground tabular-nums">
                  {String(front + 1).padStart(2, "0")} / {String(n).padStart(2, "0")} · {set.label}
                </p>
                <h3 className="mt-1 flex items-center gap-2 text-[24px] leading-8 font-semibold tracking-[-0.02em]">
                  {item.title}
                </h3>
                <p className="mt-1 line-clamp-2 min-h-12 max-w-[60ch] text-[15px] leading-6 text-pretty text-muted-foreground">{item.description}</p>
              </div>
              <div className="flex min-w-0 flex-col items-stretch gap-3">
                <InstallCommand command={item.install} className="max-w-none bg-card/80 text-[12.5px]" />
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/docs/${item.slug}`} prefetch={false} className={cn("group/o inline-flex items-center gap-1 rounded-md text-[14px] font-semibold", FOCUS)}>
                    Open {item.title}
                    <span aria-hidden="true" className="text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/o:translate-x-0.5">
                      →
                    </span>
                  </Link>
                  <Link href={set.more.href} prefetch={false} className={cn("rounded-md text-[13.5px] text-muted-foreground underline decoration-foreground/20 underline-offset-[3px] hover:text-foreground", FOCUS)}>
                    {set.more.label}
                  </Link>
                </div>
              </div>
            </div>
            <ol aria-label={`${set.label} on the ring`} className="flex flex-wrap gap-1.5">
              {items.map((it, i) => (
                <li key={it.slug}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={i === front ? "true" : undefined}
                    className={cn(
                      "h-8 cursor-pointer rounded-full px-3 text-[13px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-11",
                      i === front ? "bg-foreground text-background" : "bg-foreground/[0.06] text-muted-foreground hover:bg-foreground/10 hover:text-foreground",
                      FOCUS,
                    )}
                  >
                    {it.title}
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <p aria-live="polite" className="sr-only">
            {ring && shown !== null && items[shown] ? `${items[shown].title} in front, ${shown + 1} of ${n}` : ""}
          </p>
        </div>
      </div>
    </div>
  );
}
