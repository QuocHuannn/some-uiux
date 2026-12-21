"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { useReveal } from "@/components/ui/some-uiux/blocks/marketing/use-reveal";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { WindowChrome } from "@/components/ui/some-uiux/window-chrome/window-chrome";
import { cn } from "@/lib/some-uiux/utils";
import type { PicItem } from "../data";
import { FOCUS } from "../section";
import { PicFallback, Thumb } from "./thumb";

/** Cards drawn either side of the front one; one more each side waits invisible so it can slide in. */
const SIDE = 2;

/**
 * Where card `d` places sit from the front one: sideways, turned toward the middle, set back and smaller. Before the
 * section is seen (`stacked`) every card sits in one pile, so the fan opens as it scrolls in.
 */
function pose(d: number, stacked: boolean): CSSProperties {
  const a = Math.abs(d);
  if (stacked) return { transform: `translate3d(-50%, ${a * 10}px, ${-a * 40}px) rotateZ(${d * 1.5}deg)`, opacity: a > SIDE ? 0 : 1, zIndex: 10 - a };
  return {
    transform: `translate3d(calc(-50% + ${d} * var(--fan-step)), 0, ${-a * 140}px) rotateY(${-d * 16}deg) scale(${1 - a * 0.08})`,
    opacity: a > SIDE ? 0 : 1,
    zIndex: 10 - a,
  };
}

/** The first two words of a title: "Agent Ops Dashboard" and "Agent Ops Template" read as one thing side by side. */
const stem = (t: string) => t.split(" ").slice(0, 2).join(" ");

/** The same order, except that a title is never next to one with the same first two words (when another fits there). */
function apart(list: PicItem[]): PicItem[] {
  const out = [...list];
  for (let i = 1; i < out.length; i++) {
    if (stem(out[i].title) !== stem(out[i - 1].title)) continue;
    const j = out.findIndex((x, k) => k > i && stem(x.title) !== stem(out[i - 1].title));
    if (j > 0) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * The front template running for real: its first preview page in a frame, in a browser-like window inside a modal
 * dialog. The frame is only in the page while the dialog is open, so the fan costs nothing until it is asked for.
 * The kit's Dialog traps focus and closes on Escape or the backdrop; focus goes back to the button that opened it.
 * Keys pressed inside the frame go to the frame's own document, so Escape is listened for there too (same origin).
 */
function LivePreview({ item, open, onOpenChange }: { item: PicItem; open: boolean; onOpenChange: (open: boolean) => void }) {
  const src = `/preview/${item.slug}/${item.n}`;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={item.title}
      description="The template running live. Scroll and click inside it; open its page for the code and install command."
      size="lg"
      className="max-w-[min(1200px,calc(100vw-2rem))]!"
      bodyClassName="px-3 pb-3 sm:px-5"
      footer={
        <>
          <a
            href={src}
            target="_blank"
            rel="noopener"
            className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground pointer-coarse:h-11", FOCUS)}
          >
            Open in new tab
            <span aria-hidden="true">↗</span>
            <span className="sr-only"> (opens a new tab)</span>
          </a>
          <Link href={`/docs/${item.slug}`} prefetch={false} className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13.5px] font-medium hover:bg-muted pointer-coarse:h-11", FOCUS)}>
            Open the template page
            <span aria-hidden="true">→</span>
          </Link>
        </>
      }
    >
      <WindowChrome title={item.title} collapsible={false} expandable={false} active bodyClassName="p-0">
        {open && (
          <iframe
            src={src}
            title={`${item.title}, live preview`}
            onLoad={(e) => e.currentTarget.contentWindow?.addEventListener("keydown", (k) => k.key === "Escape" && onOpenChange(false))}
            className="block h-[min(68vh,760px)] w-full bg-background"
          />
        )}
      </WindowChrome>
    </Dialog>
  );
}

/**
 * The templates as a fan of app windows: the chosen one in front, its neighbours turned in behind it. Arrow keys and
 * the buttons step through them; the kinds of site under them (landing pages, dashboards…) jump to that kind's first
 * template and show which kind is in front. The front window opens the template, and "Open live preview" runs it in
 * place. The fan leans a little toward the pointer.
 */
export function TemplateFan({ items: given }: { items: PicItem[] }) {
  const items = useMemo(() => apart(given), [given]);
  const [at, setAt] = useState(0);
  const [live, setLive] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLAnchorElement>(null);
  /** Focus was on the front window when the choice changed: it moves to the new front window. */
  const follow = useRef(false);
  const phase = useReveal(stage);
  const n = items.length;
  const go = (i: number) => {
    follow.current = Boolean(stage.current?.contains(document.activeElement));
    setAt(((i % n) + n) % n);
  };
  useEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    front.current?.focus();
  }, [at]);
  const current = items[at];
  /** The kinds of site, in the order their first template comes, with where that first one is. */
  const kinds = useMemo(() => {
    const first = new Map<string, number>();
    items.forEach((it, i) => {
      if (!first.has(it.category)) first.set(it.category, i);
    });
    return [...first].map(([label, index]) => ({ label, index }));
  }, [items]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(at + 1);
    else if (e.key === "ArrowLeft") go(at - 1);
    else return;
    e.preventDefault();
  };
  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--lean-y", `${(((e.clientX - r.left) / r.width - 0.5) * 6).toFixed(2)}deg`);
    e.currentTarget.style.setProperty("--lean-x", `${(-((e.clientY - r.top) / r.height - 0.5) * 4).toFixed(2)}deg`);
  };
  const unlean = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.removeProperty("--lean-y");
    e.currentTarget.style.removeProperty("--lean-x");
  };

  if (!n) return null;

  return (
    <>
      <div onKeyDown={onKey} role="region" aria-roledescription="carousel" aria-label="Templates">
        <div
          ref={stage}
          onPointerMove={lean}
          onPointerLeave={unlean}
          className="relative h-[300px] [--fan-step:22%] [perspective:1800px] min-[480px]:h-[360px] sm:h-[440px] sm:[--fan-step:30%] lg:h-[540px] lg:[--fan-step:34%]"
        >
          {/* The container is a flat plane at depth 0 and the cards behind are pushed back past it: it lets the pointer
              through (pointer-events-none) so a click reaches the card, which takes the pointer again. */}
          <div className="pointer-events-none absolute inset-0 [transform-style:preserve-3d] [transform:rotateX(var(--lean-x,0deg))_rotateY(var(--lean-y,0deg))] transition-transform duration-700 ease-(--su-ease-out) motion-reduce:transition-none">
            {items.map((it, i) => {
              // Shortest way round the ring, so the last template sits left of the first.
              let d = i - at;
              if (d > n / 2) d -= n;
              if (d < -n / 2) d += n;
              if (Math.abs(d) > SIDE + 1) return null;
              const isFront = d === 0;
              const frame = (
                <WindowChrome
                  title={it.title}
                  collapsible={false}
                  expandable={false}
                  active={isFront}
                  className="pointer-events-none"
                  bodyClassName="p-0"
                >
                  <Thumb slug={it.slug} n={it.n} fallback={<PicFallback category={it.category} shape="page" />} className="aspect-[16/10]" />
                </WindowChrome>
              );
              return (
                <div
                  key={it.slug}
                  className={cn(
                    "absolute top-0 left-1/2 w-[82%] transition-[transform,opacity] duration-700 ease-(--su-ease-out) motion-reduce:transition-none sm:w-[64%] lg:w-[60%]",
                    Math.abs(d) > SIDE ? "pointer-events-none" : "pointer-events-auto",
                  )}
                  style={pose(d, phase === "armed")}
                >
                  {/* One element for every card, so focus survives a change of front window. A card behind is not a stop
                      for Tab or a screen reader: a click brings it forward, the buttons and the list are its keyboard route. */}
                  <Link
                    ref={isFront ? front : undefined}
                    href={`/docs/${it.slug}`}
                    prefetch={false}
                    aria-label={isFront ? `Open the ${it.title} template` : undefined}
                    aria-hidden={isFront ? undefined : true}
                    tabIndex={isFront ? undefined : -1}
                    onClick={(e) => {
                      if (isFront) return;
                      e.preventDefault();
                      go(i);
                    }}
                    className={cn("group/front relative block rounded-xl", FOCUS)}
                  >
                    <span className={cn("block transition-transform duration-(--su-dur-slow) ease-(--su-ease-out)", isFront && "group-hover/front:-translate-y-1.5")}>{frame}</span>
                    {/* Cards behind are solid and dimmed, not see-through: no headline bleeds through another. */}
                    <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0 rounded-xl bg-background transition-opacity duration-700 ease-(--su-ease-out)", isFront ? "opacity-0" : "opacity-45")} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
  
        <div className="mx-auto mt-8 flex max-w-xl items-center justify-between gap-4">
          <button type="button" onClick={() => go(at - 1)} aria-label="Previous template" className={cn("grid size-11 flex-none place-items-center rounded-full border bg-card text-muted-foreground transition-[color,translate] duration-(--su-dur) ease-(--su-ease-out) hover:text-foreground active:scale-95", FOCUS)}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
              <path d="M10 3.5 5.5 8l4.5 4.5" />
            </svg>
          </button>
          <div className="flex min-w-0 flex-col items-center gap-3 text-center">
            <p aria-live="polite" className="flex min-w-0 max-w-full flex-col items-center">
              <span className="max-w-full truncate text-[15px] font-semibold">{current.title}</span>
              <span className="text-[13px] text-muted-foreground tabular-nums">
                {current.category} · {at + 1} of {n}
              </span>
            </p>
            <button
              ref={opener}
              type="button"
              onClick={() => setLive(true)}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-4 text-[13.5px] font-medium text-background pointer-coarse:h-11 shadow-[0_8px_24px_-12px_color-mix(in_oklab,var(--su-accent,#7c6cff)_70%,transparent)] transition-transform duration-(--su-dur) ease-(--su-ease-out) hover:-translate-y-px active:scale-[0.98] motion-reduce:transition-none",
                FOCUS,
              )}
            >
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
                <rect x="2" y="3" width="12" height="10" rx="2" />
                <path d="M2 6h12M7 8.5l2.5 1.5L7 11.5Z" />
              </svg>
              Open live preview
            </button>
          </div>
          <button type="button" onClick={() => go(at + 1)} aria-label="Next template" className={cn("grid size-11 flex-none place-items-center rounded-full border bg-card text-muted-foreground transition-[color,translate] duration-(--su-dur) ease-(--su-ease-out) hover:text-foreground active:scale-95", FOCUS)}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
              <path d="M6 3.5 10.5 8 6 12.5" />
            </svg>
          </button>
        </div>
  
        {kinds.length > 1 && (
          <ul aria-label="Kinds of site" className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-2 px-2">
            {kinds.map((k) => {
              const on = k.label === current.category;
              return (
                <li key={k.label}>
                  <button
                    type="button"
                    aria-current={on ? "true" : undefined}
                    onClick={() => go(k.index)}
                    className={cn(
                      "h-9 cursor-pointer rounded-full border px-3.5 text-[13.5px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-11",
                      on ? "border-transparent bg-foreground text-background" : "bg-card/70 text-muted-foreground hover:border-foreground/25 hover:text-foreground",
                      FOCUS,
                    )}
                  >
                    {k.label}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {/* Outside the carousel, so arrow keys in the dialog do not turn the fan behind it. */}
      <LivePreview
        item={current}
        open={live}
        onOpenChange={(o) => {
          setLive(o);
          if (!o) opener.current?.focus();
        }}
      />
    </>
  );
}
