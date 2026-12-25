"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { NextLink } from "@/components/docs/next-link";
import type { CardItem } from "@/components/docs/page-card";
import { KitPicture } from "@/components/kits/kit-picture";
import { PicFallback, Thumb } from "@/components/landing/wall/thumb";
import { kitPath } from "@/lib/kit-paths";
import type { KitCardData } from "@/lib/kits";
import { cn } from "@/lib/some-uiux/utils";
import { addedText } from "./added-text";

/** How wide the fade is at an edge that has more to scroll to, px. */
const FADE = 56;

const arrowBtn = cn(
  "grid size-9 place-items-center rounded-full border bg-card text-foreground shadow-sm transition-[opacity,background-color] duration-(--su-dur-fast)",
  "hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-40 disabled:hover:bg-card pointer-coarse:size-10",
);

/**
 * The latest release as a horizontal reel of pictures: its style kits, then its new items. It never moves on its own:
 * the reader scrolls, swipes, uses the arrow buttons, or the arrow keys (on the reel or on a card, which then moves
 * focus card by card). Cards snap to the start; the edges fade only where there is more to see. The reel sits near the
 * top of its page, so its first pictures load with the page and first.
 */
export function ReleaseReel({ kits, items, label }: { kits: KitCardData[]; items: CardItem[]; label: string }) {
  const view = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = view.current;
    if (!el) return;
    const start = el.scrollLeft <= 2;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setEnds((e) => (e.start === start && e.end === end ? e : { start, end }));
  }, []);

  useEffect(() => {
    const el = view.current;
    if (!el) return;
    let raf = 0;
    const on = () => (raf ||= requestAnimationFrame(() => ((raf = 0), measure())));
    measure();
    el.addEventListener("scroll", on, { passive: true });
    const ro = new ResizeObserver(on);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", on);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [measure]);

  const behavior = (): ScrollBehavior => (matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
  const cards = () => [...(view.current?.querySelectorAll<HTMLAnchorElement>("[data-reel-card]") ?? [])];

  /** A page of cards: as many whole cards as fit, at least one. */
  const page = (dir: 1 | -1) => {
    const el = view.current;
    const first = cards()[0];
    if (!el || !first) return;
    const step = first.offsetWidth + 16;
    el.scrollBy({ left: dir * Math.max(step, Math.floor(el.clientWidth / step) * step), behavior: behavior() });
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = cards();
    const i = list.indexOf(e.target as HTMLAnchorElement);
    const go = (to: number) => {
      const card = list[Math.max(0, Math.min(list.length - 1, to))];
      if (!card) return;
      e.preventDefault();
      card.focus({ preventScroll: true });
      card.scrollIntoView({ inline: "nearest", block: "nearest", behavior: behavior() });
    };
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (dir && i >= 0) go(i + dir);
    else if (dir) {
      // On the reel itself: a page of cards.
      e.preventDefault();
      page(dir);
    } else if (e.key === "Home" && i >= 0) go(0);
    else if (e.key === "End" && i >= 0) go(list.length - 1);
  };

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] text-muted-foreground">
          <span className="font-medium text-foreground">{addedText({ kits: kits.length, pages: items.length })}</span> in this release
          <span className="hidden sm:inline"> · use the arrows or swipe</span>
        </p>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous items" aria-controls="release-reel" disabled={ends.start} onClick={() => page(-1)} className={arrowBtn}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
              <path d="M10 4 6 8l4 4" />
            </svg>
          </button>
          <button type="button" aria-label="Next items" aria-controls="release-reel" disabled={ends.end} onClick={() => page(1)} className={arrowBtn}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
              <path d="m6 4 4 4-4 4" />
            </svg>
          </button>
        </div>
      </div>
      <div
        ref={view}
        id="release-reel"
        role="region"
        aria-label={label}
        aria-roledescription="carousel"
        tabIndex={0}
        onKeyDown={onKey}
        style={{
          maskImage: `linear-gradient(to right, transparent 0, #000 ${ends.start ? 0 : FADE}px, #000 calc(100% - ${ends.end ? 0 : FADE}px), transparent 100%)`,
        }}
        className="-mx-1 flex snap-x snap-mandatory scroll-px-1 gap-4 overflow-x-auto overscroll-x-contain px-1 pt-1 pb-3 [scrollbar-width:none] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-scrollbar]:hidden"
      >
        {kits.map((k, i) => (
          <ReelCard key={k.id} href={kitPath(k.id)} title={k.name} note={k.typeLabel}>
            <span className="block aspect-[16/10] overflow-hidden border-b">
              {/* The name under it says what it is. */}
              <KitPicture id={k.id} screen={k.screen} width={1280} alt="" first={i < 3} className="h-full object-cover object-top" />
            </span>
          </ReelCard>
        ))}
        {items.map((it, i) => (
          <ReelCard key={it.slug} href={`/docs/${it.slug}`} title={it.title} note={it.category}>
            {it.n !== null ? (
              <Thumb slug={it.slug} n={it.n} small priority={kits.length + i < 3} fallback={<PicFallback category={it.category} />} className="aspect-[16/10] border-b" />
            ) : (
              <span aria-hidden="true" className="block aspect-[16/10] border-b">
                <PicFallback category={it.category} shape="page" />
              </span>
            )}
          </ReelCard>
        ))}
      </div>
    </div>
  );
}

/** A picture with a name and what kind of thing it is. */
function ReelCard({ href, title, note, children }: { href: string; title: string; note: string; children: ReactNode }) {
  return (
    <NextLink
      href={href}
      data-reel-card=""
      className={cn(
        "group/reel w-[82%] flex-none snap-start rounded-[18px] bg-foreground/[0.03] p-1 shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_8%,transparent)] sm:w-[360px] lg:w-[420px]",
        "transition-[transform,box-shadow] duration-(--su-dur-slow) ease-(--su-ease-out) hover:-translate-y-1 hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_14%,transparent),0_24px_48px_-24px_rgb(0_0_0/0.35)]",
        "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0",
      )}
    >
      <span className="block overflow-hidden rounded-[14px] border bg-card">
        {children}
        <span className="flex items-center gap-2 px-3.5 py-2.5">
          <span className="truncate text-[14px] font-medium">{title}</span>
          <span className="truncate text-[12.5px] text-muted-foreground">{note}</span>
        </span>
      </span>
    </NextLink>
  );
}
