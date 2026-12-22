"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useHydrated } from "@/components/site/client-hooks";
import { loadFrames, ThumbClip, type ThumbFrame } from "@/components/landing/wall/thumb";
import { thumbUrl } from "@/lib/thumbs";
import { cn } from "@/lib/utils";
import type { GalleryItem } from "./gallery";
import { SaveButton } from "./gallery-saved";
import { NextLink } from "./next-link";

/** Width the preview is laid out at before it is scaled into the tile (close to a docs card's preview). */
const FRAME_W = 720;
/** Visible frame height at that width (16:10). */
const FRAME_H = 450;
/**
 * Starting iframe height. The frame reports its document height and the iframe grows to it (as in the docs card), so
 * it has to start short: a frame taller than its content reports its own height and the demo cannot be centred.
 */
const START_H = 120;

/**
 * At most LOADING previews load at once: every preview is a full page, and a screenful of tiles starting together
 * exhausts the browser's connection pool (net::ERR_INSUFFICIENT_RESOURCES). A tile waits for a slot, keeps it until its
 * frame has loaded (or it scrolls away), then hands it to the next tile in line.
 */
const LOADING = 4;
let active = 0;
const waiting: (() => void)[] = [];
function takeSlot(start: () => void): () => void {
  let state: "waiting" | "running" | "done" = "waiting";
  const run = () => {
    state = "running";
    active++;
    start();
  };
  if (active < LOADING) run();
  else waiting.push(run);
  return () => {
    if (state === "waiting") {
      const i = waiting.indexOf(run);
      if (i >= 0) waiting.splice(i, 1);
    } else if (state === "running") {
      active--;
      waiting.shift()?.();
    }
    state = "done";
  };
}

const pic = (slug: string, n: number, t: "light" | "dark") => thumbUrl(`${slug}/${n}-${t}.jpg`);
/** The 720px WebP beside the 1080px JPEG: a tile is 300-400px wide, so most screens take the WebP. */
const picSet = (slug: string, n: number, t: "light" | "dark") => `${thumbUrl(`${slug}/${n}-${t}-sm.webp`)} 720w, ${pic(slug, n, t)} 1080w`;
const TILE_SIZES = "(min-width: 1280px) 300px, 48vw";

/** The picture zooms a touch while the tile is hovered (transform only; none with reduced motion). */
const ZOOM = "transition-transform duration-500 ease-(--su-ease-out) group-hover/tile:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover/tile:scale-100";

/**
 * One example in the tile. A built site carries a picture of it in each theme (`/thumbs/<slug>/<n>-<theme>.jpg`, made
 * by scripts/gen-thumbs.mjs at deploy: a 16:10 box framed on the demo within its 720px frame), which shows straight
 * from the server HTML. Before hydration the <picture> picks the system theme's file (most visitors never override
 * it); after, its source names the site theme's file, the same one unless the visitor chose the other theme (no
 * refetch, no flash, as the element stays). The live preview fades in over it while a mouse rests on the tile, scaled
 * and shifted so the picture's box (frames.json) fills the tile: the demo appears to come alive in place, at the same
 * size. Without a picture (dev server, a build without thumbs) the live preview loads whenever the tile is near the
 * viewport, fitted to the tile's width and centred, so a page of 300 demos keeps a handful running.
 *
 * `compare`: both theme pictures side by side, light on the left and dark on the right, split at the pointer while it
 * moves over the tile (back to the middle when it leaves). No live preview in this mode; a missing picture falls back
 * to the plain tile.
 *
 * An item with a looping clip (frames.json's fifth value) plays it instead of loading the live preview: on mouse rest
 * or keyboard focus, and on touch screens while the tile is mostly on screen (ThumbClip; never with reduced motion).
 */
function Thumb({ slug, n, theme, title, live, compare }: { slug: string; n: number; theme: "light" | "dark"; title: string; live: boolean; compare: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [near, setNear] = useState(false);
  const [slot, setSlot] = useState(false);
  const release = useRef<(() => void) | null>(null);
  const [width, setWidth] = useState(0);
  // The picture's box once frames.json answered: null when it has none for this item.
  const [shown, setShown] = useState<ThumbFrame | null>();
  const [contentH, setContentH] = useState(START_H);
  const [loaded, setLoaded] = useState(false);
  const hydrated = useHydrated();
  // Pictures that failed to load (the build has none): the tile falls back to the live preview.
  const [missing, setMissing] = useState<Record<string, true>>({});
  const lost = (src: string) => setMissing((m) => (m[src] ? m : { ...m, [src]: true }));
  const [noSmall, setNoSmall] = useState(false);
  const split = compare && !missing[pic(slug, n, "light")] && !missing[pic(slug, n, "dark")];
  const hasClip = shown?.[4] === 1 && !missing[pic(slug, n, theme)];
  const wantLive = !split && ((live && !hasClip) || Boolean(missing[pic(slug, n, theme)]));

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setNear(e.isIntersecting);
        if (!e.isIntersecting) {
          setLoaded(false);
          setContentH(START_H);
        }
      },
      { rootMargin: "300px 0px" },
    );
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    io.observe(el);
    ro.observe(el);
    return () => {
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  // Near the viewport and wanted live: wait for a loading slot. Otherwise give the slot back and drop the frame.
  useEffect(() => {
    if (!near || !wantLive) return;
    release.current = takeSlot(() => setSlot(true));
    return () => {
      release.current?.();
      release.current = null;
      setSlot(false);
      setLoaded(false);
      setContentH(START_H);
    };
  }, [near, wantLive]);

  // Every tile near the screen asks, so the one request is answered before a mouse rests anywhere.
  useEffect(() => {
    if (!near || shown !== undefined) return;
    let on = true;
    void loadFrames().then((f) => on && setShown(f[slug] ?? null));
    return () => {
      on = false;
    };
  }, [near, shown, slug]);

  useEffect(() => {
    if (!near) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && e.data?.type === "su-frame-height") setContentH(e.data.height);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [near]);

  // The split follows a mouse or pen; the value is written straight to the element, so moving re-renders nothing.
  const follow = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!split || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.min(96, Math.max(4, ((e.clientX - r.left) / r.width) * 100));
    e.currentTarget.style.setProperty("--split", `${x}%`);
  };
  const centre = (e: ReactPointerEvent<HTMLDivElement>) => e.currentTarget.style.removeProperty("--split");

  // The frame's place: the picture's box filling the tile, else the full width with a short demo in the middle.
  const place = shown
    ? `scale(${width / shown[2]}) translate(${-shown[0]}px, ${-shown[1]}px)`
    : `scale(${width / FRAME_W}) translateY(${Math.max(0, (FRAME_H - contentH) / 2)}px)`;
  // A failed WebP (a build from before every picture had one) falls back to the JPEG alone; a failed JPEG to the live preview.
  const lostPath = (url: string) => {
    const p = new URL(url).pathname;
    if (p.endsWith("-sm.webp")) setNoSmall(true);
    else lost(p);
  };
  const img = (src: string, srcSet?: string) => (
    // A static export has no image optimiser; these are pre-sized files made at deploy.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // It can fail before React attaches onError: check it on attach (currentSrc is set once requested).
      ref={(el) => {
        if (el?.complete && el.currentSrc && !el.naturalWidth) lostPath(el.currentSrc);
      }}
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? TILE_SIZES : undefined}
      alt=""
      loading="lazy"
      decoding="async"
      onError={(e) => lostPath(e.currentTarget.currentSrc || e.currentTarget.src)}
      className="w-full"
    />
  );
  return (
    <div ref={box} onPointerMove={follow} onPointerLeave={centre} className="relative aspect-[16/10] overflow-hidden border-b bg-background [--split:50%]">
      {split ? (
        <>
          {/* Each half on its own theme's page colour: white is the light theme's background. */}
          <div aria-hidden="true" className={cn("absolute inset-0 flex items-center bg-white", ZOOM)}>
            {img(pic(slug, n, "light"))}
          </div>
          <div
            aria-hidden="true"
            className={cn("dark absolute inset-0 flex items-center bg-background [clip-path:inset(0_0_0_var(--split))]", ZOOM)}
          >
            {img(pic(slug, n, "dark"))}
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 translate-x-(--split)">
            <span className="absolute inset-y-0 left-0 w-px -translate-x-1/2 bg-white/90 shadow-[0_0_0_1px_rgb(0_0_0/0.12)]" />
            <span className="absolute top-1/2 left-0 grid size-6 -translate-1/2 place-items-center rounded-full border border-black/10 bg-white text-neutral-700 shadow-md">
              <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 4.5 2.5 8 6 11.5M10 4.5 13.5 8 10 11.5" />
              </svg>
            </span>
          </div>
          <span aria-hidden="true" className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-sm">
            Light
          </span>
          <span aria-hidden="true" className="pointer-events-none absolute right-2 bottom-2 rounded-md bg-white/85 px-1.5 py-0.5 text-[10.5px] font-medium text-neutral-900 backdrop-blur-sm">
            Dark
          </span>
        </>
      ) : (
        !missing[pic(slug, n, theme)] && (
          // The picture is centred like the live frame: a short one in the middle, a 450px one fills the tile.
          <div aria-hidden="true" className={cn("absolute inset-0 flex items-center", ZOOM)}>
            <picture key={noSmall ? "jpg" : "webp"} className="w-full">
              <source
                srcSet={noSmall ? pic(slug, n, hydrated ? theme : "dark") : picSet(slug, n, hydrated ? theme : "dark")}
                sizes={noSmall ? undefined : TILE_SIZES}
                media={hydrated ? undefined : "(prefers-color-scheme: dark)"}
              />
              {img(pic(slug, n, "light"), noSmall ? undefined : picSet(slug, n, "light"))}
            </picture>
          </div>
        )
      )}
      {!split && hasClip && shown && (
        // The clip has the picture's box and shape, so it lies exactly over it (zoomed with it on hover).
        <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", ZOOM)}>
          <ThumbClip slug={slug} n={n} theme={theme} />
        </div>
      )}
      {wantLive && near && slot && width > 0 && shown !== undefined && (
        // Zoomed with the picture on hover, so the two stay in register while one fades into the other.
        <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", ZOOM)}>
          <iframe
            ref={frame}
            src={`/preview/${slug}/${n}?theme=${theme}`}
            title={`${title} preview`}
            tabIndex={-1}
            aria-hidden="true"
            onLoad={() => {
              setLoaded(true);
              // Loaded: the next tile in line may start; this one keeps its frame.
              release.current?.();
              release.current = null;
            }}
            className={cn("absolute top-0 left-0 origin-top-left border-0 transition-opacity duration-300", loaded ? "opacity-100" : "opacity-0")}
            style={{ width: Math.max(FRAME_W, shown?.[2] ?? 0), height: Math.max(contentH, shown ? shown[1] + shown[3] : 0), transform: place }}
          />
        </div>
      )}
      {!split && missing[pic(slug, n, theme)] && !loaded && <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-muted/40 motion-reduce:animate-none" />}
    </div>
  );
}

/**
 * Height of a tile's text block: the name alone where the tiles are small (a phone's two columns), with the description
 * under it from @xl. A placeholder tile (`TilePlaceholder`) reserves the picture box plus this, so a
 * section that mounts its tiles later moves nothing on the page.
 */
const TEXT_H = "h-[54px] @xl:h-[84px]";

export function Tile({ item, theme, compare }: { item: GalleryItem; theme: "light" | "dark"; compare: boolean }) {
  // The live preview replaces the picture once a mouse rests on the tile for 150ms (passing over starts nothing;
  // touch keeps the picture).
  const [live, setLive] = useState(false);
  const rest = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(rest.current), []);
  return (
    <li
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" && !compare) rest.current = window.setTimeout(() => setLive(true), 150);
      }}
      onPointerLeave={() => {
        window.clearTimeout(rest.current);
        setLive(false);
      }}
      className="group/li relative"
    >
      <NextLink
        href={`/docs/${item.slug}`}
        className={cn(
          "group/tile relative flex h-full flex-col overflow-hidden rounded-xl border bg-card transition-[translate,border-color] duration-(--su-dur-base) ease-(--su-ease-out)",
          "hover:-translate-y-0.5 hover:border-foreground/20 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
          // The lifted shadow sits on a layer that only fades in, so hovering repaints nothing.
          "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[0_18px_40px_-18px_rgb(0_0_0/0.28),0_2px_6px_-2px_rgb(0_0_0/0.08)] after:transition-opacity after:duration-(--su-dur-base) hover:after:opacity-100 dark:after:shadow-[0_18px_40px_-16px_rgb(0_0_0/0.7)]",
          "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        )}
      >
        <Thumb slug={item.slug} n={item.example} theme={theme} title={item.title} live={live} compare={compare} />
        <span className={cn("flex flex-col justify-center gap-1 overflow-hidden px-2.5 py-2 @xl:justify-start @xl:px-3.5 @xl:py-3", TEXT_H)}>
          <span className="flex items-start gap-1.5 text-[13px] leading-[18px] font-medium @xl:items-center @xl:gap-2 @xl:text-[14px] @xl:leading-5">
            <span className="line-clamp-2 @xl:line-clamp-1">{item.title}</span>
            {item.isNew && (
              <span className="flex-none rounded-full bg-emerald-500/12 px-1.5 text-[11px] leading-[18px] font-semibold text-emerald-700 dark:text-emerald-300">New</span>
            )}
            <span className="ml-auto hidden flex-none items-center gap-2 text-[11px] @xl:flex font-medium text-muted-foreground tabular-nums">
              {item.examples > 1 && <span>{item.examples} previews</span>}
            </span>
          </span>
          <span className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground @max-xl:sr-only">{item.description}</span>
        </span>
      </NextLink>
      {/* Beside the link, not in it: shown on hover or focus, always once saved and on touch screens; on a phone's small
          tiles only once saved (it would cover a quarter of the picture, and the item's page has Save). */}
      <SaveButton
        slug={item.slug}
        title={item.title}
        className="absolute top-2 right-2 z-10 opacity-0 group-hover/li:opacity-100 focus-visible:opacity-100 aria-pressed:opacity-100 pointer-coarse:opacity-100 @max-xl:aria-[pressed=false]:hidden"
      />
    </li>
  );
}

/**
 * A tile not drawn yet: one empty element exactly as tall as a tile (its content box keeps the picture's 16:10, which
 * includes the picture's bottom border; the bottom padding stands in for the text block), so the page keeps its final
 * height.
 */
export function TilePlaceholder() {
  return <li aria-hidden="true" className="box-content aspect-[16/10] rounded-xl border bg-card pb-[54px] @xl:pb-[84px]" />;
}
