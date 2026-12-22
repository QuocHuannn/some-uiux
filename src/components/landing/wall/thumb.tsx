"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CatalogPlaceholder } from "@/components/ui/some-uiux/blocks/catalog/placeholder";
import { useHydrated, useSiteTheme } from "@/components/site/client-hooks";
import { cn } from "@/lib/some-uiux/utils";
import { thumbUrl } from "@/lib/thumbs";

/** How wide a wall card shows its picture, for the browser to pick the smaller file where it is enough. */
const WALL_SIZES = "(min-width: 1024px) 340px, (min-width: 640px) 300px, 236px";

/** How far (as a ratio of ratios) a picture's shape may differ from its box before it is fitted whole instead of cropped. */
const CROP_LIMIT = 1.15;

/**
 * What each picture shows, per slug (`/thumbs/frames.json`, written by scripts/gen-thumbs.mjs): `[x, y, width, height]`
 * of the 720px frame (a template's own wider one), and a fifth value 1 when the item also has looping clips (`<n>-<theme>.webm|mp4`, the same box).
 */
export type ThumbFrame = [x: number, y: number, w: number, h: number, clip?: 1];
let frames: Promise<Record<string, ThumbFrame>> | undefined;
/** The pictures' boxes, fetched once per page and only when first needed; a build without them (the dev server) has none. */
export function loadFrames(): Promise<Record<string, ThumbFrame>> {
  frames ??= fetch(thumbUrl("frames.json"))
    .then((r) => (r.ok ? (r.json() as Promise<Record<string, ThumbFrame>>) : {}))
    .catch(() => ({}));
  return frames;
}

const subscribe = (q: MediaQueryList, on: () => void) => {
  q.addEventListener("change", on);
  return () => q.removeEventListener("change", on);
};

/**
 * The item's looping clip over its picture (same 16:10 box, so it lines up), for items gen-thumbs recorded moving.
 * Nothing is fetched or drawn until it is wanted: on a mouse or pen screen while the pointer rests on the card around
 * it (its closest `[data-thumb-host]`, link or list item) or keyboard focus is inside it; on a touch screen (or with
 * `trigger="view"`) while at least 60% of it is on screen, watched from the first idle moment after load so the first
 * screen asks for nothing more. Muted, inline, looped, `preload="none"`; it fades in once it plays and out when it
 * stops, the picture underneath being its poster. Paused off screen and in a hidden tab. With reduced motion it never
 * plays: the picture stays. Whether the item has a clip is asked (frames.json) the first time one is wanted.
 */
export function ThumbClip({
  slug,
  n,
  theme,
  trigger = "auto",
  className,
}: {
  slug: string;
  n: number;
  theme: "light" | "dark";
  trigger?: "auto" | "view";
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [want, setWant] = useState(false);
  const [has, setHas] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const host = el.parentElement?.closest<HTMLElement>("[data-thumb-host], a, li") ?? el.parentElement ?? el;
    let seen = 0;
    let over = false;
    let focused = false;
    let asked = false;
    let live = true;
    const update = () => {
      const byView = trigger === "view" || !fine.matches;
      // A thumbnail too small to show the motion (a list's 56px icon) keeps its picture.
      const now = !reduce.matches && !document.hidden && el.clientWidth >= 160 && (byView ? seen >= 0.6 : seen > 0 && (over || focused));
      setWant(now);
      if (!now || asked) return;
      asked = true;
      void loadFrames().then((f) => live && setHas(f[slug]?.[4] === 1));
    };
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.isIntersecting ? e.intersectionRatio : 0;
        update();
      },
      { threshold: [0, 0.6] },
    );
    // Watching starts once the page is idle: a card on the first screen asks for nothing while the page loads.
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200));
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
    const start = () => io.observe(el);
    let id = 0;
    const onLoad = () => {
      id = idle(start, { timeout: 2000 });
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    const enter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      over = true;
      update();
    };
    const leave = () => {
      over = false;
      update();
    };
    const focusIn = () => {
      focused = true;
      update();
    };
    const focusOut = (e: FocusEvent) => {
      if (host.contains(e.relatedTarget as Node | null)) return;
      focused = false;
      update();
    };
    host.addEventListener("pointerenter", enter);
    host.addEventListener("pointerleave", leave);
    host.addEventListener("focusin", focusIn);
    host.addEventListener("focusout", focusOut);
    document.addEventListener("visibilitychange", update);
    const offReduce = subscribe(reduce, update);
    const offFine = subscribe(fine, update);
    return () => {
      live = false;
      window.removeEventListener("load", onLoad);
      cancelIdle(id);
      io.disconnect();
      host.removeEventListener("pointerenter", enter);
      host.removeEventListener("pointerleave", leave);
      host.removeEventListener("focusin", focusIn);
      host.removeEventListener("focusout", focusOut);
      document.removeEventListener("visibilitychange", update);
      offReduce();
      offFine();
    };
  }, [trigger, slug]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (want) void v.play().catch(() => setPlaying(false));
    else v.pause();
  }, [want, has, theme]);

  const src = `${slug}/${n}-${theme}`;
  return (
    <div ref={box} aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      {has && (
        <video
          key={theme}
          ref={video}
          muted
          playsInline
          loop
          preload="none"
          disablePictureInPicture
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className={cn("size-full object-cover object-top transition-opacity duration-300 motion-reduce:transition-none", playing && want ? "opacity-100" : "opacity-0")}
        >
          <source src={thumbUrl(`${src}.webm`)} type="video/webm" />
          {/* The last source failing means neither format played: keep the picture. */}
          <source src={thumbUrl(`${src}.mp4`)} type="video/mp4" onError={() => setHas(false)} />
        </video>
      )}
    </div>
  );
}

/**
 * A gallery picture of an item (`/thumbs/<slug>/<n>-<theme>.jpg`, made by scripts/gen-thumbs.mjs for deployed builds),
 * in a box of fixed aspect so nothing moves while it loads. The script frames every picture on its demo at 16:10, the
 * shape of these boxes, so it fills the box. A picture of another shape (an older build's, or a box of another aspect)
 * is cropped only a little: past CROP_LIMIT it is shown whole, centred on the box's page colour, which is the
 * picture's own background. As in the gallery: before hydration the <picture> picks the
 * system theme's file; after, its source names the site theme's file, so only one picture is fetched. A build without
 * pictures (the dev server) has neither theme's file, so the first failure shows `fallback` for good (faded in; no
 * broken-image icon, no jump, no flicker when the theme changes).
 *
 * `small`: the box is a card about 340px wide, so the 720px WebP the script makes for every picture
 * (`<n>-<theme>-sm.webp`) is offered beside the 1080px JPEG; a build without it falls back to the JPEG.
 * `priority`: on the first screen, so it loads with the page and first; every other picture loads near the screen.
 * `theme`: always that theme's files (a box inside a forced-theme band), whatever the site theme, from the server HTML on.
 * An item gen-thumbs recorded moving also plays its looping clip over the picture (see ThumbClip); `clip={false}`
 * keeps the still.
 */
export function Thumb({
  slug,
  n,
  fallback,
  small = false,
  priority = false,
  sizes = WALL_SIZES,
  theme: forced,
  clip = true,
  className,
}: {
  slug: string;
  n: number;
  fallback: ReactNode;
  small?: boolean;
  priority?: boolean;
  /** With `small`: how wide the box is drawn, when it is not a wall card. */
  sizes?: string;
  theme?: "light" | "dark";
  clip?: boolean;
  className?: string;
}) {
  const siteTheme = useSiteTheme();
  const theme = forced ?? siteTheme;
  const hydrated = useHydrated() || Boolean(forced);
  // "small": both files offered; "full": the small one failed, the JPEG alone; "gone": no picture, the fallback.
  const [state, setState] = useState<"small" | "full" | "gone">(small ? "small" : "full");
  const full = (t: "light" | "dark") => thumbUrl(`${slug}/${n}-${t}.jpg`);
  const set = (t: "light" | "dark") => (state === "small" ? `${thumbUrl(`${slug}/${n}-${t}-sm.webp`)} 720w, ${full(t)} 1080w` : full(t));
  // One step per failed element: the attach check and onError (React replays an error that came before hydration)
  // can both report the same failure, which must not skip the JPEG.
  const fail = () => {
    const from = state;
    setState((s) => (s !== from ? s : s === "small" ? "full" : "gone"));
  };
  const [whole, setWhole] = useState(false);
  // The loaded picture's shape against the box's: crop a near match, fit anything else whole.
  const measure = (img: HTMLImageElement) => {
    if (!img.naturalWidth || !img.clientHeight || !img.naturalHeight) return;
    const off = img.naturalWidth / img.naturalHeight / (img.clientWidth / img.clientHeight);
    setWhole(off > CROP_LIMIT || off < 1 / CROP_LIMIT);
  };
  return (
    <div aria-hidden="true" className={cn("relative overflow-hidden bg-background", className)}>
      {/* Only drawn once the picture failed, so the server HTML carries no fallback for every card. */}
      {state === "gone" && <div className="absolute inset-0 animate-in duration-(--su-dur-slow) fade-in motion-reduce:animate-none">{fallback}</div>}
      {state !== "gone" && (
        <picture key={state} className="absolute inset-0 block">
          {!forced && <source srcSet={set(hydrated ? theme : "dark")} sizes={state === "small" ? sizes : undefined} media={hydrated ? undefined : "(prefers-color-scheme: dark)"} />}
          <img
            // It can fail before React attaches onError: check it on attach (currentSrc is set once it was requested).
            ref={(img) => {
              if (!img?.complete || !img.currentSrc) return;
              if (img.naturalWidth) measure(img);
              else fail();
            }}
            src={full(forced ?? "light")}
            srcSet={state === "small" ? set(forced ?? "light") : undefined}
            sizes={state === "small" ? sizes : undefined}
            alt=""
            width={1080}
            height={675}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            onError={fail}
            onLoad={(e) => measure(e.currentTarget)}
            className={cn("size-full", whole ? "object-contain" : "object-cover object-top")}
          />
        </picture>
      )}
      {clip && state !== "gone" && !whole && <ThumbClip slug={slug} n={n} theme={theme} />}
    </div>
  );
}

/** A hue per category, so a wall of fallbacks reads as many kinds of thing, not one grey card repeated. */
function hueOf(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % 360;
}

/**
 * What a picture box shows without its picture: a soft tint of the item's category, and the kit's catalog
 * placeholder (the same poster the gallery shows while a card loads) on a small floating panel. The card around it
 * names the item, so this stays wordless.
 */
export function PicFallback({ category, shape = "block" }: { category: string; shape?: "block" | "page" }) {
  const hue = hueOf(category);
  return (
    <div
      className="flex size-full items-center justify-center p-[9%]"
      style={{
        background: `radial-gradient(120% 90% at 18% 0%, oklch(0.72 0.12 ${hue} / 0.2), transparent 60%), radial-gradient(90% 80% at 100% 100%, oklch(0.7 0.1 ${(hue + 60) % 360} / 0.16), transparent 65%), var(--muted)`,
      }}
    >
      <div className="flex size-full flex-col gap-2 rounded-[10px] border bg-card/90 p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_10px_24px_-14px_rgb(0_0_0/0.25)]">
        <span className="flex gap-1" aria-hidden="true">
          <span className="size-1.5 rounded-full bg-foreground/15" />
          <span className="size-1.5 rounded-full bg-foreground/15" />
          <span className="size-1.5 rounded-full bg-foreground/15" />
        </span>
        <span className="flex min-h-0 flex-1 items-center justify-center">
          <CatalogPlaceholder shape={shape} />
        </span>
      </div>
    </div>
  );
}
