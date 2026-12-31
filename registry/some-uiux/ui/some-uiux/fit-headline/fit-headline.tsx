"use client";
/** @registry name="fit-headline" type="ui" title="Fit Headline" description="A headline that always fills its box from edge to edge." */

/**
 * FitHeadline works out how wide its words are in em, once, and leaves the rest to CSS: the font size is the
 * container's width divided by the line's width, so the letters follow a resize without a script and cannot lag or
 * overflow. Where they would get smaller than `min`, a container query switches to one line more. The server uses
 * average letter widths; the browser puts the real ones in before it paints, and again when a web font arrives or the
 * box has come to rest at another size.
 */
import { createElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes } from "react";
import { createSpring, type SpringHandle } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";
import { guessWidths, settings, type WordWidths } from "./fit-utils";

export interface FitHeadlineProps extends Omit<HTMLAttributes<HTMLHeadingElement>, "children"> {
  /** The headline, as plain text. A line break in it ("\n") is kept. */
  children: string;
  /** The element to render. Default "h2". */
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "div";
  /** Lines to start with, shared out so the letters are as large as they can be. Default 1. */
  lines?: number;
  /** Lines it may grow to in a narrow box, before the letters would go under `min`. Default 4. */
  maxLines?: number;
  /** With several lines: "block" keeps one size and the longest line fills the box, "line" makes every line fill it. Default "block". */
  fit?: "block" | "line";
  /** Smallest letters, in px. Default 28. */
  min?: number;
  /** Largest letters, in px. Default: none. */
  max?: number;
  /** Line height, as a share of the font size. Default 0.95. */
  leading?: number;
  /** Letter spacing, in em. Default -0.03. */
  tracking?: number;
  /** When the text changes, the letters spring to their new height. Default true. */
  spring?: boolean;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const n4 = (n: number) => Math.round(n * 1e4) / 1e4;
/** Scripts whose letters join or stack: a letter on its own says nothing about the edge of the word. */
const JOINED = /[\u0590-\u08ff\u0900-\u0dff\u0e00-\u0eff\u1780-\u17ff]/;

let pen: CanvasRenderingContext2D | null | undefined;
const edges = new Map<string, readonly [number, number]>();

/** Empty space left and right of a letter's ink, in em. */
function bearings(font: string, ch: string): readonly [number, number] {
  if (JOINED.test(ch)) return [0, 0];
  if (pen === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = 340;
    canvas.height = 300;
    pen = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!pen) return [0, 0];
  const key = `${font}|${ch}`;
  const had = edges.get(key);
  if (had) return had;
  // Drawn and looked at: the ink bounds of measureText are the letter's box in some WebKit builds, and wrong for italics.
  pen.font = font;
  pen.clearRect(0, 0, 340, 300);
  pen.fillText(ch, 100, 180);
  const { data } = pen.getImageData(0, 0, 340, 300);
  // The strongest dot of each column. How grey the outermost one is says where in that pixel the ink ends.
  const ink = new Uint8Array(340);
  for (let i = 3; i < data.length; i += 4) {
    const x = ((i - 3) / 4) % 340;
    if (data[i] > ink[x]) ink[x] = data[i];
  }
  const a = ink.findIndex((n) => n > 24);
  const b = ink.findLastIndex((n) => n > 24);
  const left = a + 1 - ink[a] / 255 - 100;
  const right = pen.measureText(ch).width - (b + ink[b] / 255 - 100);
  const safe = (n: number) => Math.max(-0.3, Math.min(0.3, n / 100));
  const out = a < 0 ? ([0, 0] as const) : ([safe(left), safe(right)] as const);
  if (edges.size > 400) edges.clear();
  edges.set(key, out);
  return out;
}

/** Sets the words out of sight at `size` px and reads them. */
function measure(host: HTMLElement, words: readonly string[], size: number): WordWidths | null {
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;line-height:1;inset-inline-start:0;top:0;pointer-events:none;font-size:${size}px`;
  const parts = words.map((word, i) => {
    if (i) probe.append(" ");
    const s = document.createElement("span");
    s.textContent = word;
    probe.append(s);
    return s;
  });
  host.append(probe);
  const css = getComputedStyle(probe);
  const box = probe.getBoundingClientRect();
  // Boxes are in screen pixels: undo a zoomed or scaled ancestor.
  const scale = (probe.offsetWidth ? box.width / probe.offsetWidth : 1) * size;
  const rtl = css.direction === "rtl";
  const gap = (parseFloat(css.letterSpacing) || 0) / size;
  const rects = parts.map((s) => s.getBoundingClientRect());
  const font = `${css.fontStyle} ${css.fontWeight} 100px ${css.fontFamily}`;
  const upper = css.textTransform === "uppercase";
  probe.remove();
  if (!(box.width > 0)) return null;
  const side = (ch: string | undefined, last: boolean) => (ch ? bearings(font, upper ? ch.toUpperCase() : ch)[last ? 1 : 0] : 0);
  const first = words.map((w) => Array.from(w)[0]);
  const last = words.map((w) => Array.from(w).at(-1));
  return {
    start: rects.map((r) => (rtl ? box.right - r.right : r.left - box.left) / scale),
    end: rects.map((r) => (rtl ? box.right - r.left : r.right - box.left) / scale - gap),
    before: (rtl ? last : first).map((ch) => side(ch, rtl)),
    after: (rtl ? first : last).map((ch) => side(ch, !rtl)),
  };
}

const close = (a: WordWidths, b: WordWidths) => a.end.length === b.end.length && a.end.every((v, i) => Math.abs(v - b.end[i]) < 0.002 && Math.abs(a.before[i] - b.before[i]) < 0.002);

/** Fills the width of whatever it is put in. For titles, posters and covers; one per view. */
export function FitHeadline({ children, as = "h2", lines = 1, maxLines = 4, fit = "block", min = 28, max, leading = 0.95, tracking = -0.03, spring = true, className, style, ...rest }: FitHeadlineProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLElement>(null);
  const text = String(children ?? "").trim();

  const { words, written } = useMemo(() => {
    const rows = text.split(/\s*\n\s*/).map((row) => row.split(/\s+/).filter(Boolean)).filter((row) => row.length);
    let at = -1;
    return { words: rows.flat(), written: rows.length > 1 ? rows.map((row) => (at += row.length)) : null };
  }, [text]);

  const [real, setReal] = useState<{ text: string; w: WordWidths } | null>(null);
  const known = real?.text === text ? real.w : null;
  const widths = useMemo(() => known ?? guessWidths(words, tracking), [known, words, tracking]);
  const plan = useMemo(() => settings(widths, written, lines, Math.max(maxLines, lines)), [widths, written, lines, maxLines]);

  // The real widths, before the browser paints: on mount, for new text, when the look changes, when a font arrives.
  const read = useRef<() => void>(() => {});
  const looks = useRef("");
  useIsoLayoutEffect(() => {
    read.current = () => {
      const el = head.current;
      const word = el?.querySelector("[data-su-word]");
      if (!el || !word) return;
      // At the size in use: some fonts draw large letters tighter than small ones.
      const w = measure(el, words, Math.min(400, Math.max(12, parseFloat(getComputedStyle(word).fontSize) || 100)));
      if (w) setReal((was) => (was?.text === text && close(was.w, w) ? was : { text, w }));
    };
  }, [words, text]);
  useIsoLayoutEffect(() => {
    const el = head.current;
    if (!el) return;
    const s = getComputedStyle(el);
    const look = [text, s.fontFamily, s.fontWeight, s.fontStyle, s.letterSpacing, s.textTransform, s.fontStretch, s.direction].join("|");
    if (look === looks.current) return;
    looks.current = look;
    read.current();
  });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let live = true;
    let timer = 0;
    // Once the box has come to rest at another size, read again.
    const settle = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => read.current(), 140);
    };
    const ro = new ResizeObserver(settle);
    ro.observe(el);
    const fonts = document.fonts;
    const arrived = () => {
      if (!live) return;
      edges.clear();
      read.current();
      settle();
    };
    fonts?.addEventListener?.("loadingdone", arrived);
    void fonts?.ready.then(arrived);
    return () => {
      live = false;
      clearTimeout(timer);
      ro.disconnect();
      fonts?.removeEventListener?.("loadingdone", arrived);
    };
  }, []);

  // New text: it fits at once from side to side, and springs from the old height to the new one.
  const bounce = useRef<SpringHandle | null>(null);
  const shown = useRef({ text: "", height: 0 });
  const full = useRef(0);
  useIsoLayoutEffect(() => {
    const el = head.current;
    const wrap = box.current;
    if (!el || !wrap || (words.length && !known)) return;
    const was = shown.current;
    if (was.text === text) return;
    const from = bounce.current?.running ? full.current * bounce.current.value : was.height;
    const speed = bounce.current?.running ? bounce.current.velocity * full.current : 0;
    wrap.style.height = "";
    el.style.transform = "";
    const to = el.offsetHeight;
    full.current = to;
    shown.current = { text, height: to };
    if (!spring || !was.text || !from || !to || Math.abs(from - to) < 1) {
      bounce.current?.stop();
      return;
    }
    bounce.current ??= createSpring(1, {
      config: { stiffness: 420, damping: 21, rest: 0.0015 },
      onUpdate: (x) => {
        if (!head.current || !box.current) return;
        head.current.style.transform = x === 1 ? "" : `scaleY(${x.toFixed(4)})`;
        box.current.style.height = x === 1 ? "" : `${(full.current * x).toFixed(2)}px`;
      },
    });
    bounce.current.jump(Math.min(1.7, Math.max(0.55, from / to)));
    bounce.current.set(1, { velocity: speed / to });
  }, [text, known, words, spring]);
  // A box that changes size in the middle of it takes the height it has now.
  useEffect(() => {
    const el = head.current;
    const wrap = box.current;
    if (!el || !wrap) return;
    const ro = new ResizeObserver(() => {
      full.current = el.offsetHeight;
      shown.current.height = el.offsetHeight;
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      bounce.current?.stop();
      wrap.style.height = "";
    };
  }, [as]);

  const scope = `[data-su-fit="${id}"]`;
  // A hair under the full width, so rounding never pushes a letter out; a little more while the widths are a guess.
  const need = (w: number) => n4(w * (known ? 1.0006 : 1.02));
  const css = `${scope} [data-su-line]{white-space:nowrap}` + plan
    .map((s, k) => {
      const above = k ? min * need(plan[k - 1].widest) : Infinity;
      const below = min * need(s.widest);
      const range = [k < plan.length - 1 && `(inline-size >= ${n4(below)}px)`, k && `(inline-size < ${n4(above)}px)`].filter(Boolean).join(" and ");
      const rules = `${scope} [data-su-word]{--su-fit:var(--su-fit-${k})}${scope} [data-su-break~="${k}"]::after{content:"\\a";white-space:pre}${scope} [data-su-first~="${k}"]{margin-inline-start:calc(var(--su-fit-l)*-1em)}${scope} [data-su-last~="${k}"]{margin-inline-end:calc(var(--su-fit-r)*-1em)}`;
      // The last setting in a box too narrow even for it: the letters stay at `min` and wrap like any text.
      const wrap = k === plan.length - 1 ? `@container su-fit (inline-size < ${n4(below)}px){${scope} [data-su-line]{white-space:normal;overflow-wrap:anywhere}}` : "";
      return (range ? `@container su-fit ${range}{${rules}}` : rules) + wrap;
    })
    .join("");

  /** For each word, in each setting: its line's width, and whether it opens or closes the line. */
  const spans = words.map((word, i) => {
    const vars: Record<string, string | number> = { "--su-fit-l": n4(widths.before[i]), "--su-fit-r": n4(widths.after[i]) };
    const first: number[] = [];
    const last: number[] = [];
    const breaks: number[] = [];
    plan.forEach((s, k) => {
      const line = s.ends.findIndex((end) => i <= end);
      vars[`--su-fit-${k}`] = need(fit === "line" ? s.widths[line] : s.widest);
      if (i === (line ? s.ends[line - 1] + 1 : 0)) first.push(k);
      if (i === s.ends[line]) {
        last.push(k);
        if (line < s.ends.length - 1) breaks.push(k);
      }
    });
    return { word, vars, first: first.join(" "), last: last.join(" "), breaks: breaks.join(" ") };
  });

  const size = `max(${min}px, 100cqi / var(--su-fit))`;
  const inner = spans.flatMap((s, i) => [
    <span key={i} data-su-word="" data-su-first={s.first || undefined} data-su-last={s.last || undefined} style={{ ...s.vars, fontSize: max ? `min(${max}px, ${size})` : size, lineHeight: leading } as CSSProperties}>
      {i < spans.length - 1 ? `${s.word} ` : s.word}
    </span>,
    s.breaks ? <span key={`b${i}`} data-su-break={s.breaks} /> : null,
  ]);

  // The ink ends at the box, the letters' own space does not: clipped, so a headline without padding never widens the page.
  return (
    <div ref={box} data-su-fit={id} className="relative w-full min-w-0 overflow-x-clip @container/su-fit">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      {createElement(
        as,
        {
          ref: head,
          "data-su-line": "",
          className: cn("block origin-top font-heading font-semibold", className),
          // Each line is as high as its letters: the element's own font size must not add a strut.
          style: { letterSpacing: `${tracking}em`, ...style, lineHeight: 0 },
          ...rest,
        },
        inner,
      )}
    </div>
  );
}

export default FitHeadline;
