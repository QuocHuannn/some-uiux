"use client";
/** @registry part-of="template-magazine" */
/**
 * One article. The rail beside it is the contents, the progress and the bookmark: it is painted down to the furthest line
 * you read, and it keeps that place when you leave. Notes sit in the margin where there is one, and open under their
 * paragraph where there is not.
 */
import { useEffect, useLayoutEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import type { ArtMap } from "./magazine-art";
import type { Article, Block, Magazine } from "./magazine-data";
import { headingOf, inline, isOpen, minutesLeft, minutesOf, shareAt, type Place } from "./magazine-utils";

export type TextSize = "s" | "m" | "l";
const SIZES: Record<TextSize, string> = { s: "17px", m: "19px", l: "23px" };

export interface ReaderProps {
  magazine: Magazine;
  article: Article;
  art: ArtMap;
  place: Place | undefined;
  onPlace: (p: Place) => void;
  /** Go straight to the kept place. */
  resume: boolean;
  size: TextSize;
  onSize: (s: TextSize) => void;
  next: Article | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  slab: string;
  serif: string;
}

function Text({ text, onNote, open, id }: { text: string; onNote: (n: number) => void; open: number[]; id: string }) {
  return inline(text).map((part, i) =>
    "note" in part ? (
      <button
        key={i}
        type="button"
        aria-label={`Note ${part.note}`}
        aria-expanded={open.includes(part.note)}
        aria-controls={`${id}${part.note}`}
        onClick={() => onNote(part.note)}
        className={cn("relative mx-0.5 inline-block cursor-pointer rounded-[2px] bg-(--spot) px-[5px] align-super font-sans text-[11px] leading-[15px] font-bold text-(--on-spot) after:absolute after:-inset-2.5", focusRing)}
      >
        {part.note}
      </button>
    ) : part.em ? (
      <em key={i}>{part.text}</em>
    ) : (
      part.text
    ),
  );
}

/** A place in the text: a block, and how far into it. */
type Point = Pick<Place, "block" | "part">;

const blocksOf = (body: HTMLElement | null) => [...(body?.querySelectorAll<HTMLElement>("[data-block]") ?? [])];

/** Scrolls so that a point of the text sits at `at` of the window's height. Returns its block. */
function bring(body: HTMLElement | null, { block, part }: Point, at: number, behavior: ScrollBehavior = "auto") {
  const el = blocksOf(body)[block];
  if (!el) return;
  const r = el.getBoundingClientRect();
  window.scrollTo({ top: window.scrollY + r.top + r.height * part - innerHeight * at, behavior });
  return el;
}

const Mark = () => <span aria-hidden="true" className="ml-2 inline-block h-[0.62em] w-7 rounded-r-full bg-current align-baseline" />;

export function Reader({ magazine: m, article: a, art, place, onPlace, resume, size, onSize, next, headingRef, slab, serif }: ReaderProps) {
  const root = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const noteId = useId();
  const [open, setOpen] = useState<number[]>([]);
  // What was kept when the article was opened: the offer to go back to it stays put while you read on.
  const [kept, setKept] = useState<Place | null>(() => (isOpen(place) ? place : null));
  const [held, setHeld] = useState<Point | null>(null);
  // Held to the window until the reader moves, so a picture or a font that arrives late cannot push it away.
  const pinned = useRef<Point | null>(null);
  const [now, setNow] = useState({ block: 0, part: 0 });
  const furthest = useRef(place?.share ?? 0);
  const keep = useRef(onPlace);
  useEffect(() => {
    keep.current = onPlace;
  });

  const minutes = minutesOf(a);
  const share = shareAt(a, now.block, now.part);
  const read = place?.share ?? 0;
  const sections = useMemo(() => a.body.flatMap((b, i) => ("h" in b ? [{ title: b.h, block: i, share: shareAt(a, i, 0) }] : [])), [a]);
  const left = Math.max(0, Math.ceil((1 - share) * minutes));

  const goTo = (block: number) => {
    setHeld(null);
    pinned.current = null;
    bring(body.current, { block, part: 0 }, 0.16, matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth")?.focus({ preventScroll: true });
  };
  // After the offer above the text has gone from the page, so the distance is measured without it.
  useLayoutEffect(() => {
    if (!held) return;
    pinned.current = held;
    bring(body.current, held, 0.4)?.focus({ preventScroll: true });
  }, [held]);

  // Follow the line people read at, a little above the middle of the window. A jump to the end is not reading, so a place
  // more than a screen further on only counts after a few seconds there, and opening a short piece takes longer still.
  useEffect(() => {
    let frame = 0;
    let dwell: ReturnType<typeof setTimeout> | undefined;
    let moved = false;
    // The point at the line, and the width and size of type it was read in. When those change the text flows again.
    let line: Point | null = null;
    let flow = "";
    const commit = (block: number, part: number, s: number) => {
      furthest.current = s;
      const done = s >= 0.985;
      keep.current({ block, part, share: done ? 1 : s, ...(done ? { done } : null) });
    };
    const measure = () => {
      frame = 0;
      const els = blocksOf(body.current);
      if (!els.length) return;
      const page = document.documentElement;
      const atEnd = page.scrollHeight - innerHeight - scrollY < 4;
      const flowing = `${body.current!.clientWidth}/${getComputedStyle(body.current!).fontSize}`;
      if (flow && flow !== flowing && line) bring(body.current, line, 0.45);
      flow = flowing;
      const y = innerHeight * 0.45;
      let block = 0;
      let part = 0;
      els.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        if (r.top <= y) {
          block = i;
          part = r.height ? Math.min(1, (y - r.top) / r.height) : 1;
        }
      });
      const lastEl = els[els.length - 1]!.getBoundingClientRect();
      line = els[0]!.getBoundingClientRect().top <= y && lastEl.bottom > y ? { block, part } : null;
      if (atEnd || lastEl.bottom < innerHeight * 0.8) {
        block = els.length - 1;
        part = 1;
      }
      setNow((n) => (n.block === block && Math.abs(n.part - part) < 0.01 ? n : { block, part }));
      const s = shareAt(a, block, part);
      clearTimeout(dwell);
      // Steps too small to see on the rail are not worth writing down.
      if (s <= furthest.current || (s - furthest.current < 0.003 && s < 0.985)) return;
      const text = lastEl.bottom - els[0]!.getBoundingClientRect().top;
      if (moved && (s - furthest.current) * text < innerHeight * 1.1) commit(block, part, s);
      else dwell = setTimeout(() => commit(block, part, s), moved ? 3000 : 10_000);
    };
    const soon = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const onScroll = () => {
      moved = true;
      soon();
    };
    const release = () => {
      pinned.current = null;
    };
    const gestures = ["wheel", "touchmove", "keydown", "pointerdown"] as const;
    measure();
    addEventListener("scroll", onScroll, { passive: true });
    gestures.forEach((g) => addEventListener(g, release, { passive: true }));
    // The page grows and shrinks with late pictures, a turned phone, another text size.
    const grown = new ResizeObserver(() => {
      if (pinned.current) bring(body.current, pinned.current, 0.4);
      else measure();
    });
    grown.observe(root.current!);
    return () => {
      removeEventListener("scroll", onScroll);
      gestures.forEach((g) => removeEventListener(g, release));
      grown.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(dwell);
    };
  }, [a]);

  // Opened through "Take hold again": straight to the line.
  const jumped = useRef(false);
  useEffect(() => {
    if (!resume || jumped.current || !kept) return;
    const t = setTimeout(() => {
      jumped.current = true;
      setHeld(kept);
    }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  const toggle = (n: number) => setOpen((o) => (o.includes(n) ? o.filter((x) => x !== n) : [...o, n]));

  const block = (b: Block, i: number): ReactNode => {
    if ("h" in b)
      return (
        <h2 className={cn(slab, "pt-7 text-[1.42em] leading-[1.15] text-balance")}>
          {b.h}
        </h2>
      );
    if ("quote" in b)
      return (
        <figure className="my-7 @min-[72rem]/mz:-ml-10">
          <blockquote className={cn(slab, "text-[1.75em] leading-[1.36] text-pretty")}>
            <span className="bg-(--spot) box-decoration-clone px-2 py-[0.08em] text-(--on-spot)">{b.quote}</span>
          </blockquote>
          {b.who && <figcaption className="mt-3 font-sans text-[15px] leading-6 text-muted-foreground">{b.who}</figcaption>}
        </figure>
      );
    if ("figure" in b) {
      const Drawing = art[b.figure];
      return (
        <figure className={cn("my-5", b.wide && "mt-9 @min-[72rem]/mz:w-[calc(100%+15rem)]")}>
          <div role="img" aria-label={b.alt} className="bg-(--plate) p-4 @min-[40rem]/mz:p-8">
            {Drawing && <Drawing className="block h-auto w-full" />}
          </div>
          <figcaption className="mt-3 max-w-[60ch] font-sans text-[15px] leading-[22px] text-pretty text-muted-foreground">{b.caption}</figcaption>
        </figure>
      );
    }
    const ids = [...b.p.matchAll(/\[\^(\d+)\]/g)].map((x) => Number(x[1]));
    return (
      <div className="@min-[72rem]/mz:grid @min-[72rem]/mz:grid-cols-[100%_14rem] @min-[72rem]/mz:gap-x-12">
        <p data-su-initial={i === 0 || undefined} className="text-pretty hyphens-auto [overflow-wrap:break-word] [hanging-punctuation:first_last] @min-[40rem]/mz:hyphens-manual">
          <Text text={b.p} onNote={toggle} open={open} id={noteId} />
          {i === a.body.length - 1 && <Mark />}
        </p>
        {ids.length > 0 && (
          <div className="font-sans text-[15px] leading-[22px] @min-[72rem]/mz:grid @min-[72rem]/mz:content-start @min-[72rem]/mz:gap-4 @min-[72rem]/mz:pt-1">
            {ids.map((n) => (
              <p key={n} id={`${noteId}${n}`} role="note" className={cn("border-l-4 border-(--spot) py-0.5 pl-3 text-pretty transition-colors duration-200 @min-[72rem]/mz:mt-0 @min-[72rem]/mz:block", open.includes(n) ? "mt-3 bg-(--plate) py-2 pr-2" : "hidden")}>
                <span className="font-bold">{n}</span> <Text text={a.notes?.[n - 1] ?? ""} onNote={toggle} open={open} id={noteId} />
              </p>
            ))}
          </div>
        )}
      </div>
    );
  };

  const stop = kept && !resume ? headingOf(a, kept.block) : null;

  return (
    <article ref={root} lang={m.locale} style={{ "--size": SIZES[size] } as CSSProperties}>
      <div className="sticky top-0 z-30 bg-background">
        <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-x-4 px-5 py-2.5 @min-[40rem]/mz:px-8">
          <a href="#front" className={cn("inline-flex items-center gap-2 rounded-sm py-1 text-[15px] font-semibold underline-offset-4 hover:underline", focusRing)}>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
              <path d="M13 8H3.5M7 4 3 8l4 4" />
            </svg>
            {a.issue === m.issue.number ? `Issue ${a.issue}` : m.name}
          </a>
          <div className="flex items-center gap-x-4">
            <p className="text-[15px] leading-5 text-muted-foreground tabular-nums">{share >= 0.985 ? "The end" : share < 0.02 ? `${minutes} min` : `${left} min left`}</p>
            <SegmentedControl
              aria-label="Text size"
              size="sm"
              options={[
                { value: "s", label: <span className="text-[12px]">A</span>, ariaLabel: "Small text" },
                { value: "m", label: <span className="text-[15px]">A</span>, ariaLabel: "Medium text" },
                { value: "l", label: <span className="text-[19px] leading-none">A</span>, ariaLabel: "Large text" },
              ]}
              value={size}
              onValueChange={(v) => onSize(v as TextSize)}
            />
          </div>
        </div>
        {/* The rail lies down where there is no room beside the text. */}
        <div aria-hidden="true" className="relative h-2 bg-foreground @min-[72rem]/mz:hidden">
          <div className="absolute inset-0 origin-left bg-(--spot)" style={{ transform: `scaleX(${read})`, clipPath: "inset(2px 0)" }} />
          <div className="absolute inset-y-0 w-3 -translate-x-1/2 rounded-full border-2 border-foreground bg-background" style={{ left: `clamp(6px, ${share * 100}%, calc(100% - 6px))` }} />
        </div>
        <div className="hidden h-px bg-border @min-[72rem]/mz:block" />
      </div>

      <header className="mx-auto grid max-w-[90rem] items-end gap-x-14 gap-y-8 px-5 pt-10 pb-10 @min-[40rem]/mz:px-8 @min-[60rem]/mz:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] @min-[60rem]/mz:pt-14 @min-[60rem]/mz:pb-14">
        <div>
          <h1 ref={headingRef} tabIndex={-1} className={cn(slab, "text-[42px] leading-[1.02] text-balance [overflow-wrap:anywhere] outline-none @min-[40rem]/mz:text-[60px] @min-[80rem]/mz:text-[76px]")}>
            {a.title}
          </h1>
          <p className={cn(serif, "mt-6 max-w-[38ch] text-[21px] leading-[1.42] text-pretty @min-[40rem]/mz:text-[24px]")}>{a.standfirst}</p>
          <p className="mt-6 text-[15px] leading-6">
            By <strong>{a.by}</strong>
            {a.credit && <span className="text-muted-foreground">. {a.credit}</span>}
          </p>
          <p className="text-[15px] leading-6 text-muted-foreground">
            <a href={`#browse/${encodeURIComponent(a.section)}`} className={cn("rounded-sm underline underline-offset-4", focusRing)}>
              {a.section}
            </a>
            , issue {a.issue}
          </p>
          {kept && !resume && held === null && (
            <div className="mt-8 border-l-[12px] border-(--spot) bg-(--plate) px-5 py-4">
              <p className="text-[16px] leading-6 text-pretty">
                You let go {stop ? `in “${stop}”` : "near the start"}, about {minutesLeft(a, kept)} {minutesLeft(a, kept) === 1 ? "minute" : "minutes"} from the end.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="lg" onClick={() => setHeld(kept)}>
                  Take hold again
                </Button>
                <Button
                  size="lg"
                  variant="ghost"
                  onClick={() => {
                    furthest.current = 0;
                    onPlace({ block: 0, part: 0, share: 0 });
                    setKept(null);
                    headingRef.current?.focus({ preventScroll: true });
                  }}
                >
                  Start over
                </Button>
              </div>
            </div>
          )}
        </div>
        {a.art && art[a.art] && (
          <div className="bg-(--spot) p-6 text-(--on-spot) [--plate:#fff]">
            {(() => {
              const Drawing = art[a.art];
              return <Drawing className="mx-auto block h-auto max-h-[420px] w-full" />;
            })()}
          </div>
        )}
      </header>

      <div className="mx-auto grid max-w-[90rem] px-5 @min-[40rem]/mz:px-8 @min-[72rem]/mz:grid-cols-[17rem_minmax(0,1fr)] @min-[72rem]/mz:gap-x-12">
        <nav aria-label="In this article" className="hidden @min-[72rem]/mz:block">
          <div className="sticky top-24 h-[min(560px,calc(100dvh-9rem))]">
            <div aria-hidden="true" className="absolute inset-y-0 left-0 w-3 rounded-full bg-foreground">
              <div className="absolute inset-x-[2.5px] top-[2.5px] bottom-[2.5px] origin-top rounded-full bg-(--spot)" style={{ clipPath: `inset(0 0 ${(1 - read) * 100}% 0 round 6px)` }} />
              <div className="absolute left-1/2 size-6 -translate-1/2 rounded-full border-[5px] border-foreground bg-background" style={{ top: `${share * 100}%` }} />
            </div>
            <ul>
              {[{ title: "Start", block: 0, share: 0 }, ...sections].map((s, i, all) => {
                const on = now.block >= s.block && (i === all.length - 1 || now.block < all[i + 1]!.block);
                return (
                  <li key={s.block} className="absolute left-3 flex items-center" style={{ top: `${s.share * 100}%` }}>
                    <span aria-hidden="true" className="h-1.5 w-5 bg-foreground" />
                    <button type="button" aria-current={on || undefined} onClick={() => goTo(s.block)} className={cn("ml-2.5 max-w-[12.5rem] cursor-pointer rounded-sm text-left text-[15px] leading-5 underline-offset-4 hover:underline", on ? "font-bold" : "text-muted-foreground", focusRing)}>
                      {s.title}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
        <div ref={body} className={cn(serif, "max-w-[34em] min-w-0 text-(length:--size) leading-[1.62] @min-[72rem]/mz:max-w-[min(34em,calc(100%-17rem))]")}>
          {a.body.map((b, i) => (
            <div key={i} data-block="" tabIndex={-1} className={cn("relative mb-[1.05em] outline-none", held?.block === i && "before:absolute before:inset-y-0 before:-left-4 before:w-1.5 before:bg-(--spot) before:outline before:outline-1 before:outline-foreground @min-[72rem]/mz:before:-left-6")}>
              {block(b, i)}
            </div>
          ))}
        </div>
      </div>

      <footer className="mx-auto mt-14 max-w-[90rem] px-5 pb-20 @min-[40rem]/mz:px-8">
        <div className="border-t-[12px] border-foreground pt-6 @min-[72rem]/mz:ml-[20rem]">
          {next ? (
            <a href={`#read/${next.id}`} className={cn("group block rounded-sm", focusRing)}>
              <span className="text-[15px] leading-6 text-muted-foreground">Next on the rail, {minutesOf(next)} min</span>
              <span className={cn(slab, "mt-1 block text-[34px] leading-[1.08] text-balance decoration-[6px] underline-offset-[8px] group-hover:underline group-hover:decoration-(--spot) @min-[40rem]/mz:text-[48px]")}>{next.title}</span>
              <span className={cn(serif, "mt-3 block max-w-[52ch] text-[19px] leading-[1.5]")}>{next.standfirst}</span>
            </a>
          ) : (
            <p className={cn(slab, "text-[30px] leading-9")}>That was all of issue {m.issue.number}.</p>
          )}
          <p className="mt-10 max-w-[56ch] text-[15px] leading-6">
            Something to add, or something we got wrong?{" "}
            <a href={`mailto:${m.email}?subject=${encodeURIComponent(a.title)}`} className={cn("rounded-sm underline underline-offset-4", focusRing)}>
              Write to the desk
            </a>
            . Glad it was written?{" "}
            <a href="#subscribe" className={cn("rounded-sm underline underline-offset-4", focusRing)}>
              Subscribers keep it going
            </a>
            .
          </p>
        </div>
      </footer>
    </article>
  );
}
