"use client";
/** @registry name="signed-footer" type="ui" title="Signed Footer" description="A site footer signed by hand. The name is written as it scrolls into view, and the ink of its flourish runs to underline the link you point at or focus. Writes names in Latin letters, with accents." */

/**
 * SignedFooter: link columns, the legal line and the name of the site in handwriting. One line of ink lies under the name.
 * Point at a link, or reach it with the keyboard, and the line leaves the name, runs over the paper and lies down under
 * that link; let go and it runs home. The name is written with the letters of hand.ts, or with strokes of your own.
 */
/* Adapted from kyh/uicapsule (MIT, Copyright (c) 2023 Kaiyu Hsu) references/script-footer/{script-footer,use-pen}.tsx at 00caacd: the idea of
   one ink for the name and the links, and how it gets from one to the next. The hand, the layout and the words are some-uiux's own. */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FocusEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing, layoutScale } from "@/lib/some-uiux/utils";
import { useHomeLink } from "@/lib/some-uiux/home";
import { FooterColumn, FooterLegal, type FooterLinkColumn, type FooterLinkItem, type FooterNavigate } from "../blocks/marketing/footer-parts";
import { usePageVisible, useReducedMotion } from "../illustrations/use-in-view";
import type { HandwritingStrokes } from "../handwriting/handwriting-words";
import { writeName, type Point, type Writing } from "./hand";
import { createRunner, inkPath, linePath, makeInk, sampleAt, type Ink } from "./ink";

export { writeName } from "./hand";
export type { FooterLinkColumn, FooterLinkItem };

/** A name in Latin letters as strokes for the Handwriting component: `<Handwriting strokes={nameStrokes("Ada")} text="Ada" />`. */
export function nameStrokes(name: string): HandwritingStrokes {
  const w = writeName(name);
  return { viewBox: `0 0 ${Math.ceil(w.width)} ${Math.ceil(w.height)}`, paths: w.strokes.map(linePath) };
}

export interface SignedFooterProps {
  /** What is written, and the name of the link home. */
  name: string;
  /** Where the name leads. Default "/". */
  href?: string;
  /** Your own signature instead of the kit's hand: one path per pen stroke, in writing order, small letters about 50 units high. */
  strokes?: HandwritingStrokes;
  /** A line above the name. */
  tagline?: ReactNode;
  columns?: readonly FooterLinkColumn[];
  legal?: readonly FooterLinkItem[];
  copyright?: ReactNode;
  /** More of your own beside the columns: an address, a form. Its links get the ink too. */
  children?: ReactNode;
  /** Time to write the name in ms. Default: by its length, 1 to 2.8 seconds. */
  duration?: number;
  /** Width of the pen in units of the letters, which are 50 high. Default 8.5. */
  nib?: number;
  /** Change it to write the name again. */
  playKey?: string | number;
  /** Called when the name is written. */
  onSigned?: () => void;
  onNavigate?: FooterNavigate;
  className?: string;
}

const never = () => () => {};
const PIECE = 90;
const LIFT = 80;
/** Pen lifts and strokes on one clock. */
interface Part {
  ink: Ink;
  from: number;
  ms: number;
  pieces: { a: number; b: number; first: boolean; last: boolean }[];
}

/** Strokes given as SVG paths, as points. Measured by the browser. */
function readStrokes({ viewBox, paths }: HandwritingStrokes): Writing {
  const [x = 0, y = 0, width = 0, height = 0] = viewBox.split(/[\s,]+/).map(Number);
  const strokes = paths.map((d) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    const n = Math.max(2, Math.round(path.getTotalLength() / 5));
    return Array.from({ length: n + 1 }, (_, i): Point => {
      const p = path.getPointAtLength((path.getTotalLength() * i) / n);
      return [p.x - x, p.y - y];
    });
  });
  return { strokes, width, height, baseline: height * 0.86, missing: [] };
}

export function SignedFooter({ name, href = "/", strokes, tagline, columns = [], legal = [], copyright, children, duration, nib = 8.5, playKey, onSigned, onNavigate, className }: SignedFooterProps) {
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const home = useHomeLink(href);
  const root = useRef<HTMLElement>(null);
  /** The name, drawn or set. */
  const mark = useRef<Element | null>(null);
  const setMark = useCallback((el: Element | null) => {
    mark.current = el;
  }, []);
  const line = useRef<SVGPathElement>(null);
  const pieces = useRef<(SVGPathElement | null)[]>([]);

  /* ── The name ── */
  const given = strokes ? JSON.stringify(strokes) : "";
  const hand = useMemo(() => (given ? null : writeName(name)), [name, given]);
  // Ink is made in the browser: the server sends the name as a plain line, and measuring a path needs the page.
  const live = useSyncExternalStore(never, () => true, () => false);
  const own = useMemo(() => (live && given ? readStrokes(JSON.parse(given) as HandwritingStrokes) : null), [live, given]);
  /** Letters this hand cannot write: the name is set in type instead of losing some of them. */
  const typed = !given && (!!hand?.missing.length || !hand?.strokes.length);
  const [left = 0, top = 0, width = 0, height = 0] = given ? strokes!.viewBox.split(/[\s,]+/).map(Number) : [0, 0, hand!.width, hand!.height];
  // Room for the flourish, also under a name in which no letter goes below the line.
  const box = [left, top, width, Math.max(height, (given ? height * 0.86 : hand!.baseline) + 84)] as const;
  const writing = given ? own : hand;
  const parts = useMemo<Part[]>(() => {
    if (!live || typed || !writing) return [];
    const inks = writing.strokes.filter((s) => s.length > 1).map((s) => makeInk(s, nib));
    const length = inks.reduce((sum, k) => sum + k.length, 0) || 1;
    const lifts = LIFT * (inks.length - 1);
    const ms = Math.max(200, (duration ?? Math.min(2800, Math.max(1000, length * 0.85 + lifts))) - lifts);
    let at = 0;
    return inks.map((ink) => {
      const n = ink.samples.length - 1;
      const many = Math.max(1, Math.round(n / PIECE));
      const part = { ink, from: at, ms: Math.max(60, (ink.length / length) * ms), pieces: Array.from({ length: many }, (_, i) => ({ a: Math.max(0, Math.floor((n * i) / many) - 1), b: i === many - 1 ? n : Math.ceil((n * (i + 1)) / many), first: i === 0, last: i === many - 1 })) };
      at += part.ms + LIFT;
      return part;
    });
  }, [live, typed, writing, nib, duration]);

  /* ── The line ── */
  const runner = useRef<ReturnType<typeof createRunner> | null>(null);
  /** The link the ink is for, or null when it lies under the name. */
  const at = useRef<HTMLElement | null>(null);
  const signed = useRef(false);
  const timer = useRef(0);
  const done = useRef(onSigned);
  useEffect(() => {
    done.current = onSigned;
  });

  /** Screen pixels to the pixels of the paper, which is not the same when the page is zoomed. */
  const paper = () => {
    const el = root.current;
    return el && { base: el.getBoundingClientRect(), scale: layoutScale(el) };
  };
  const onPaper = ({ base, scale }: NonNullable<ReturnType<typeof paper>>, points: readonly Point[]): Point[] => points.map(([x, y]) => [(x - base.left) / scale.x, (y - base.top) / scale.y]);
  /** Under the last line of a link: a hand never draws it quite straight. */
  const under = (link: HTMLElement): Point[] | null => {
    const sheet = paper();
    const range = document.createRange();
    range.selectNodeContents(link);
    const rects = [...range.getClientRects()].filter((r) => r.width > 3 && r.height > 3);
    const low = Math.max(...rects.map((r) => r.bottom));
    const row = rects.filter((r) => low - r.bottom < 6);
    if (!sheet || !row.length) return null;
    const [[left, y], [right]] = onPaper(sheet, [[Math.min(...row.map((r) => r.left)), low], [Math.max(...row.map((r) => r.right)), low]]) as [Point, Point];
    const width = right - left;
    return [
      [left - 2, y + 2.6],
      [left + width * 0.26, y + 1.4],
      [left + width * 0.55, y + 2.9],
      [left + width * 0.8, y + 1.6],
      [right + 3, y + 2.2],
    ];
  };
  /** The flourish: back under the name, a turn, and out to the right. */
  const flourish = (): Point[] | null => {
    const sheet = paper();
    const r = mark.current?.getBoundingClientRect();
    if (!sheet || !r || !r.width) return null;
    const u = typed ? r.height * 0.36 : (r.width / box[2]) * 50;
    const y = r.top + (typed ? r.height * 0.8 : (writing?.baseline ?? height * 0.86) * (r.height / box[3]));
    const p = (fx: number, fy: number): Point => [r.left + r.width * fx, y + u * fy];
    return onPaper(sheet, [p(0.985, 0.42), p(0.8, 0.8), p(0.45, 1.08), p(0.14, 1.16), p(0.035, 1.3), p(0.09, 1.5), p(0.36, 1.42), p(0.7, 1.14), p(0.94, 1.02), p(1.03, 1.1)]);
  };
  const penWidth = () => {
    const r = mark.current?.getBoundingClientRect();
    return r && !typed ? Math.max(1.8, (r.width / (paper()?.scale.x ?? 1) / box[2]) * nib * 0.66) : 3;
  };
  const send = (link: HTMLElement | null, still = false) => {
    clearTimeout(timer.current);
    const goal = link ? under(link) : signed.current ? flourish() : null;
    at.current = link;
    if (!goal) return runner.current?.clear();
    const w = link ? 2.5 : penWidth();
    if (still || reduced) runner.current?.rest(goal, w);
    else runner.current?.run(goal, w, !!link, root.current?.clientWidth ?? 0);
  };
  const latest = useRef(send);
  useEffect(() => {
    latest.current = send;
  });

  useLayoutEffect(() => {
    const run = createRunner((d) => line.current?.setAttribute("d", d));
    runner.current = run;
    const el = root.current;
    // Another width moves everything: the ink is where it was going, at once.
    let width = el?.clientWidth;
    const again = () => latest.current(at.current?.isConnected ? at.current : null, true);
    const ro = new ResizeObserver(() => {
      const now = (el?.clientWidth ?? 0) + (el?.clientHeight ?? 0) * 1e4;
      if (now !== width) again();
      width = now;
    });
    if (el) ro.observe(el);
    void document.fonts?.ready.then(() => runner.current === run && again());
    return () => {
      ro.disconnect();
      run.stop();
      clearTimeout(timer.current);
      runner.current = null;
    };
  }, []);

  /* ── Writing ── */
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = mark.current;
    if (!el || typeof IntersectionObserver === "undefined") return setSeen(true);
    const io = new IntersectionObserver(([e]) => e!.isIntersecting && setSeen(true), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [typed]);
  useEffect(() => {
    const paths = pieces.current;
    let k = 0;
    const all = parts.flatMap((part) => part.pieces.map((p) => ({ part, ...p, path: paths[k++], full: false })));
    const fillTo = (time: number) => {
      for (const p of all) {
        if (p.full || !p.path) continue;
        const head = time >= p.part.from + p.part.ms ? Infinity : time <= p.part.from ? -1 : sampleAt(p.part.ink, (time - p.part.from) / p.part.ms);
        p.full = head >= p.b;
        p.path.setAttribute("d", head <= p.a ? "" : inkPath(p.part.ink, p.a, Math.min(p.b, head), { start: p.first, end: p.full ? p.last : true }));
      }
    };
    const finish = () => {
      signed.current = true;
      if (!at.current) latest.current(null);
      done.current?.();
    };
    if (!typed && !parts.length) return;
    signed.current = false;
    if (!at.current) runner.current?.clear();
    if (reduced) {
      fillTo(Infinity);
      return finish();
    }
    fillTo(-1);
    if (!seen) return;
    if (typed) {
      const t = setTimeout(finish, 350);
      return () => clearTimeout(t);
    }
    const last = parts[parts.length - 1]!;
    let time = 0;
    let before = 0;
    let frame = 0;
    const tick = (now: number) => {
      time += before ? Math.min(100, now - before) : 0;
      before = now;
      fillTo(time);
      if (time < last.from + last.ms) frame = requestAnimationFrame(tick);
      else finish();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [parts, typed, seen, reduced, playKey]);

  /* ── Pointing ── */
  const linkOf = (t: EventTarget | null) => {
    const a = t instanceof Element ? t.closest<HTMLElement>("a[href]") : null;
    return a && root.current?.contains(a) && !a.hasAttribute("data-su-signature") ? a : null;
  };
  const focused = () => {
    const a = linkOf(document.activeElement);
    return a?.matches(":focus-visible") ? a : null;
  };
  const point = (link: HTMLElement) => {
    clearTimeout(timer.current);
    if (at.current !== link) send(link);
  };
  const leave = (wait: number, pointed: () => HTMLElement | null = () => null) => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const to = focused() ?? pointed();
      if (to !== at.current) latest.current(to);
    }, wait);
  };
  const onPointerOver = (e: PointerEvent) => {
    const a = linkOf(e.target);
    if (a) point(a);
  };
  const onPointerOut = (e: PointerEvent) => {
    // From one link straight to the next the ink does not go home first.
    if (linkOf(e.target) && !linkOf(e.relatedTarget)) leave(e.pointerType === "mouse" ? 160 : 1200);
  };
  const onFocus = (e: FocusEvent) => {
    const a = linkOf(e.target);
    if (a?.matches(":focus-visible")) point(a);
  };
  // A link that is taken away does not say goodbye.
  useEffect(() => {
    if (at.current && !at.current.isConnected) latest.current(null);
  });
  // The tab was left with the pointer on a link: nobody says when it goes.
  useEffect(() => {
    if (!visible) latest.current(null, true);
  }, [visible]);

  // A short name is written larger than a long one, but on a phone never larger than a hand would.
  const size = Math.round(box[2] * Math.min(1.5, Math.max(0.8, 660 / Math.max(1, box[2]))));
  return (
    <footer ref={root} data-slot="signed-footer" onPointerOver={onPointerOver} onPointerOut={onPointerOut} onFocus={onFocus} onBlur={() => leave(60, () => linkOf(root.current?.querySelector("a:hover") ?? null))} className={cn("@container relative isolate overflow-hidden border-t bg-background text-foreground", className)}>
      <div className="mx-auto flex w-full max-w-6xl flex-col px-5 pt-12 pb-7 @2xl:px-8 @2xl:pt-16">
        <div className={cn("grid gap-x-12 gap-y-10", (tagline || children) && columns.length > 0 && "@3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]")}>
          {(tagline || children) && (
            <div className="flex min-w-0 flex-col gap-5">
              {tagline && <p className="max-w-sm text-[17px] leading-snug font-medium text-balance">{tagline}</p>}
              {children}
            </div>
          )}
          {columns.length > 0 && (
            <div className="grid grid-cols-2 gap-x-6 gap-y-9 @md:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]">
              {columns.map((c, i) => (
                <FooterColumn key={`${c.title}-${i}`} column={c as FooterLinkColumn} onNavigate={onNavigate} />
              ))}
            </div>
          )}
        </div>
        <a
          href={href}
          data-su-signature=""
          aria-label={name}
          onClick={(e) => {
            onNavigate?.(href, e);
            home(e);
          }}
          className={cn("mt-12 block w-fit max-w-full rounded-lg text-[color:var(--su-ink,var(--foreground))] @2xl:mt-16", focusRing)}
        >
          {typed ? (
            <span className="block pb-2 font-serif text-[clamp(2.5rem,11cqw,6.5rem)] leading-[1.15] tracking-tight break-words italic">
              <span ref={setMark}>{name}</span>
            </span>
          ) : (
            <svg ref={setMark} viewBox={box.join(" ")} aria-hidden="true" fill="currentColor" className="block h-auto max-w-full overflow-visible" style={{ width: `min(100cqw - 2.5rem, ${size}px, ${(box[2] * 0.29).toFixed(1)}cqw)` }}>
              {/* A plain line for the page without scripts and with reduced motion; ink takes over after mount. */}
              {!parts.length &&
                (strokes ? strokes.paths : hand!.strokes.map(linePath)).map((d, i) => <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={nib * 0.8} strokeLinecap="round" strokeLinejoin="round" className="opacity-0 motion-reduce:opacity-100 [@media(scripting:none)]:opacity-100" />)}
              <g transform={box[0] || box[1] ? `translate(${box[0]} ${box[1]})` : undefined}>
                {parts.flatMap((part, i) =>
                  part.pieces.map((p, j) => {
                    const k = parts.slice(0, i).reduce((n, q) => n + q.pieces.length, 0) + j;
                    return (
                      <path
                        key={`${i}-${j}`}
                        ref={(el) => {
                          pieces.current[k] = el;
                        }}
                      />
                    );
                  }),
                )}
              </g>
            </svg>
          )}
        </a>
        <FooterLegal copyright={copyright} legal={legal as FooterLinkItem[]} onNavigate={onNavigate} className="mt-8 @2xl:mt-12" />
      </div>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 size-full text-[color:var(--su-ink,var(--foreground))]" fill="currentColor">
        <path ref={line} />
      </svg>
    </footer>
  );
}

export default SignedFooter;
