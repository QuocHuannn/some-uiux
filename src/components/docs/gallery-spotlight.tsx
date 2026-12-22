"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Copy, Play, Square } from "lucide-react";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { loadFrames, PicFallback, Thumb, ThumbClip, type ThumbFrame } from "@/components/landing/wall/thumb";
import { cn } from "@/lib/utils";
import { FOCUS } from "./gallery-controls";
import { NextLink } from "./next-link";

export interface SpotlightItem {
  slug: string;
  title: string;
  /** The one-line pitch: the item's description. */
  description: string;
  category: string;
  /** The example pictured (the page's first). */
  example: number;
  /** The shadcn command that installs its registry item, when it has one. */
  install?: string;
}

export interface Spotlight {
  version: string;
  items: SpotlightItem[];
}

/** The preview's layout width (as in the docs card) and the height its frame starts at before it reports its own. */
const FRAME_W = 720;
const START_H = 120;

/**
 * The gallery's first row: the latest release's items, one at a time on a large stage, with its pitch, its install
 * command and a link to its page. The stage shows the item's picture straight from the server HTML, plays its looping
 * clip while it is mostly on screen (none with reduced motion), and "Try it live" swaps in the running preview, which
 * takes pointer and keyboard like any page. Arrows (the buttons, or ← → anywhere in the row outside the preview) move
 * through the release; it never advances by itself, so nothing changes while someone reads or copies.
 */
export function GallerySpotlight({ spotlight, theme }: { spotlight: Spotlight; theme: "light" | "dark" }) {
  const { items } = spotlight;
  const [at, setAt] = useState(0);
  const [live, setLive] = useState(false);
  const [copied, setCopied] = useState(false);
  const [announce, setAnnounce] = useState("");
  const item = items[at];

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const go = (step: number) => {
    const next = (at + step + items.length) % items.length;
    setAt(next);
    setLive(false);
    setCopied(false);
    setAnnounce(`${next + 1} of ${items.length}: ${items[next].title}`);
  };
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.altKey || e.metaKey || e.ctrlKey) return;
    if ((e.target as HTMLElement).closest("input, textarea, select, iframe, [role='radiogroup']")) return;
    e.preventDefault();
    go(e.key === "ArrowRight" ? 1 : -1);
  };

  if (!item) return null;
  return (
    <section
      aria-label={`Spotlight: new in ${spotlight.version}`}
      onKeyDown={onKey}
      className="grid overflow-hidden rounded-2xl border bg-card md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,600px)_minmax(0,1fr)]"
    >
      <div className="relative aspect-[16/10] border-b bg-background md:border-r md:border-b-0">
        <div key={item.slug} className="absolute inset-0 animate-in duration-(--su-dur-slow) fade-in motion-reduce:animate-none">
          <Thumb slug={item.slug} n={item.example} priority={at === 0} clip={false} fallback={<PicFallback category={item.category} />} className="absolute inset-0" />
          <ThumbClip slug={item.slug} n={item.example} theme={theme} trigger="view" />
          {live && <LiveStage slug={item.slug} n={item.example} theme={theme} title={item.title} />}
        </div>
        <button
          type="button"
          aria-pressed={live}
          onClick={() => setLive((v) => !v)}
          className={cn(
            "absolute bottom-3 left-3 inline-flex h-8 items-center gap-1.5 rounded-full border bg-background/90 px-3 text-[12.5px] font-medium shadow-sm backdrop-blur-sm transition-colors hover:bg-muted pointer-coarse:h-10",
            FOCUS,
          )}
        >
          {live ? <Square aria-hidden="true" className="size-3" /> : <Play aria-hidden="true" className="size-3.5" />}
          {live ? "Show picture" : "Try it live"}
        </button>
      </div>

      <div className="flex min-w-0 flex-col gap-3 p-4 sm:p-5 lg:p-7">
        <p className="text-[12px] font-semibold tracking-wide text-muted-foreground uppercase">
          Spotlight · New in {spotlight.version}
        </p>
        <h2 className="flex items-center gap-2 text-[22px] leading-tight font-semibold tracking-tight md:text-[26px]">
          <span className="min-w-0">{item.title}</span>
        </h2>
        <p className="line-clamp-2 max-w-[60ch] text-[14px] leading-relaxed text-muted-foreground lg:line-clamp-3">{item.description}</p>
        {item.install && (
          // A phone gets the picture, the name and Open: the command is on the item's page.
          <div className="mt-1 hidden sm:flex max-w-[60ch] min-w-0 items-center gap-1 rounded-lg border bg-muted/50 py-1 pr-1 pl-3">
            <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-foreground" title={item.install}>
              {item.install}
            </code>
            <button
              type="button"
              aria-label={`Copy the install command for ${item.title}`}
              onClick={() => void navigator.clipboard?.writeText(item.install!).then(() => setCopied(true))}
              className={cn("grid size-7 flex-none place-items-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground pointer-coarse:size-10", FOCUS)}
            >
              {copied ? <Check aria-hidden="true" className="size-3.5" /> : <Copy aria-hidden="true" className="size-3.5" />}
            </button>
          </div>
        )}
        <div className="mt-auto flex items-center gap-3 pt-1 sm:pt-2">
          <NextLink href={`/docs/${item.slug}`} className={buttonClass("primary", "sm", false, "min-w-0 gap-1.5")}>
            Open<span className="max-sm:sr-only"> {item.title}</span>
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </NextLink>
          {items.length > 1 && (
            <div className="ml-auto flex items-center gap-1">
              <button type="button" aria-label="Previous highlight" onClick={() => go(-1)} className={cn("grid size-8 place-items-center rounded-full border transition-colors hover:bg-muted pointer-coarse:size-10", FOCUS)}>
                <ChevronLeft aria-hidden="true" className="size-4" />
              </button>
              <span className="min-w-12 text-center text-[12.5px] text-muted-foreground tabular-nums">
                {at + 1} / {items.length}
              </span>
              <button type="button" aria-label="Next highlight" onClick={() => go(1)} className={cn("grid size-8 place-items-center rounded-full border transition-colors hover:bg-muted pointer-coarse:size-10", FOCUS)}>
                <ChevronRight aria-hidden="true" className="size-4" />
              </button>
            </div>
          )}
        </div>
        <p aria-live="polite" aria-atomic="true" className="sr-only">
          {copied ? "Install command copied" : announce}
        </p>
      </div>
    </section>
  );
}

/**
 * The running preview over the picture, scaled so the picture's box (frames.json) fills the stage, as the gallery
 * tiles do; without frames.json (the dev server) fitted to the width with a short demo centred.
 */
function LiveStage({ slug, n, theme, title }: { slug: string; n: number; theme: "light" | "dark"; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = useState(0);
  const [shown, setShown] = useState<ThumbFrame | null>();
  const [contentH, setContentH] = useState(START_H);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    let on = true;
    void loadFrames().then((f) => on && setShown(f[slug] ?? null));
    const onMessage = (e: MessageEvent) => {
      if (e.source === frame.current?.contentWindow && e.data?.type === "su-frame-height") setContentH(e.data.height);
    };
    window.addEventListener("message", onMessage);
    return () => {
      on = false;
      ro.disconnect();
      window.removeEventListener("message", onMessage);
    };
  }, [slug]);

  const frameH = (FRAME_W * 10) / 16;
  const place = shown
    ? `scale(${width / shown[2]}) translate(${-shown[0]}px, ${-shown[1]}px)`
    : `scale(${width / FRAME_W}) translateY(${Math.max(0, (frameH - contentH) / 2)}px)`;
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      {width > 0 && shown !== undefined && (
        <iframe
          ref={frame}
          src={`/preview/${slug}/${n}?theme=${theme}`}
          title={`${title}, live preview`}
          onLoad={() => setLoaded(true)}
          className={cn("absolute top-0 left-0 origin-top-left border-0 bg-background transition-opacity duration-300 motion-reduce:transition-none", loaded ? "opacity-100" : "opacity-0")}
          style={{ width: Math.max(FRAME_W, shown?.[2] ?? 0), height: Math.max(contentH, shown ? shown[1] + shown[3] : frameH), transform: place }}
        />
      )}
    </div>
  );
}
