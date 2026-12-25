"use client";
/**
 * Manifesto Scroll: a short manifesto set large on a pinned stage and read by scrolling. A reading head several words
 * wide moves through the text: words ahead of it wait in the muted colour, slightly below the line, words under it ease into their
 * place and darken. When the head clears a sentence it locks: its marked phrase gets a highlighter stroke and a bar
 * in the progress row fills. The last stretch of scroll traces a signature line, then the signatory fades in.
 *
 * Scroll progress goes through a spring, and every word's style is written straight to the DOM from that one number;
 * React renders again only when the count of locked sentences changes. Nothing runs between scroll events once the
 * spring settles.
 */

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { stepSpring, type SpringState } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface ManifestoSignatory {
  name: string;
  role?: string;
}

export interface ManifestoScrollProps {
  /** The sentences, first to last. Wrap one phrase per sentence in asterisks to mark it: "We say *no* early." */
  sentences?: readonly string[];
  /** Who signs it, under the drawn signature. null leaves the signature out. */
  signatory?: ManifestoSignatory | null;
  /** "container": a rounded frame with its own scrollbar. "page": the section grows to length × the viewport and its stage sticks while the window scrolls. Default "container". */
  scroll?: "container" | "page";
  /** How many stage heights of scrolling the piece takes. Default 3.2. */
  length?: number;
  /** Gets the count of locked sentences each time it goes up or down. */
  onLockedChange?: (count: number) => void;
  className?: string;
}

export const manifestoSample: readonly string[] = [
  "Anything held together with screws can be *opened again.*",
  "We keep the worn part, show you why it gave out and charge for the fix, *not the visit.*",
  "If a repair would cost more than the thing is worth, you hear it before we start.",
  "Each month we publish *what we could not mend,* and why.",
];
const SAMPLE_SIGNATORY: ManifestoSignatory = { name: "Odile Brenner", role: "Bench lead, Second Turn Repair" };

interface Word {
  text: string;
  /** Index among all words. */
  i: number;
}
interface Piece {
  marked: boolean;
  words: Word[];
}
interface Sentence {
  pieces: Piece[];
  first: number;
  last: number;
}

/** Splits sentences into words, grouping runs between asterisks into marked pieces. */
function parse(sentences: readonly string[]): { list: Sentence[]; count: number } {
  let i = 0;
  const list = sentences.map((s) => {
    const pieces: Piece[] = [];
    let marked = false;
    const first = i;
    for (const raw of s.split(/\s+/).filter(Boolean)) {
      const opens = raw.startsWith("*");
      const closes = raw.length > 1 && raw.endsWith("*");
      const text = raw.replace(/\*/g, "");
      if (opens) marked = true;
      const cur = pieces.at(-1);
      if (cur && cur.marked === marked) cur.words.push({ text, i });
      else pieces.push({ marked, words: [{ text, i }] });
      i++;
      if (closes) marked = false;
    }
    return { pieces, first, last: i - 1 };
  });
  return { list, count: i };
}

/** Share of the scroll spent reading; the rest draws the signature. */
const READ_END = 0.8;
const SIGN_START = 0.83;
const SIGN_END = 0.95;
/** Words under the reading head at once. */
const HEAD = 3.5;
const PROGRESS_SPRING = { stiffness: 150, damping: 26 };
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

/** A signature line in a 220 × 70 box: a loop, a joined run of strokes and an underline flick. Drawn for this item. */
const SIGNATURE =
  "M14 50c8-20 20-38 30-38 7 0 6 12-2 22-7 9-15 14-13 6 3-11 18-19 26-14 6 4-3 18 2 20 5 2 10-12 16-14 5-2 3 10 7 11 5 1 9-14 14-15 4-1 2 11 7 11 6 0 10-18 17-18 6 0 1 17 8 17 7 0 12-12 18-14M34 60c40-6 92-9 168-7";

/**
 * Big-type statement read by scrolling: words darken as the reading head passes, sentences lock one after another,
 * and a traced signature closes it. Suits an about page's values block or a deliberate pause in a long page.
 */
export function ManifestoScroll(props: ManifestoScrollProps) {
  // The sample manifesto shows when no data is given; your own is signed only by who you name.
  const data = orSample(props, { sentences: manifestoSample, signatory: SAMPLE_SIGNATORY });
  return <ManifestoScrollView key={data === props ? "data" : "sample"} data={data} />;
}

function ManifestoScrollView({ data }: { data: ManifestoScrollProps }) {
  const { sentences = NONE, signatory, scroll = "container", length = 3.2, onLockedChange, className } = data;
  const reduced = useReducedMotion();
  const { list, count } = useMemo(() => parse(sentences), [sentences]);
  const [locked, setLocked] = useState(0);

  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const words = useRef<(HTMLSpanElement | null)[]>([]);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const sigPath = useRef<SVGPathElement>(null);
  const sigName = useRef<HTMLDivElement>(null);
  const stageEl = useRef<HTMLDivElement>(null);
  const contentEl = useRef<HTMLDivElement>(null);
  const textEl = useRef<HTMLParagraphElement>(null);

  const signName = signatory?.name;
  const signRole = signatory?.role;
  // The type is sized from the width in CSS; on a short stage it shrinks until text, signature and bars fit.
  useLayoutEffect(() => {
    const st = stageEl.current;
    const content = contentEl.current;
    const text = textEl.current;
    if (!st || !content || !text) return;
    const fit = () => {
      text.style.fontSize = "";
      const cs = getComputedStyle(st);
      const room = st.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      for (let i = 0; i < 4; i++) {
        const used = content.offsetHeight;
        if (used <= room) return;
        const fs = parseFloat(getComputedStyle(text).fontSize);
        const rest = used - text.offsetHeight;
        text.style.fontSize = `${Math.max(16, Math.floor(((fs * (room - rest)) / text.offsetHeight) * 0.98))}px`;
      }
    };
    fit();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    ro?.observe(st);
    void document.fonts?.ready.then(fit);
    return () => ro?.disconnect();
  }, [list, signName, signRole]);

  const onLockedRef = useRef(onLockedChange);
  useEffect(() => {
    onLockedRef.current = onLockedChange;
  }, [onLockedChange]);
  const lockedRef = useRef(0);
  useEffect(() => {
    if (lockedRef.current === locked) return;
    lockedRef.current = locked;
    onLockedRef.current?.(locked);
  }, [locked]);

  useEffect(() => {
    const el = root.current;
    const box = frame.current;
    if (!el) return;
    let raf = 0;
    let last = 0;
    let spring: SpringState = { x: 0, v: 0 };
    let target = 0;
    let lockedNow = -1;

    const read = () => {
      if (scroll === "container") {
        if (!box) return 0;
        const max = box.scrollHeight - box.clientHeight;
        return max > 0 ? box.scrollTop / max : 0;
      }
      const r = el.getBoundingClientRect();
      const max = r.height - window.innerHeight;
      return max > 0 ? clamp01(-r.top / max) : 0;
    };

    const paint = (q: number) => {
      const head = clamp01(q / READ_END) * (count + HEAD);
      for (let i = 0; i < count; i++) {
        const w = words.current[i];
        if (!w) continue;
        const lit = clamp01((head - i) / HEAD);
        // Unread words keep the muted text colour, which passes contrast for large type; reading mixes them to ink.
        w.style.color = lit >= 1 ? "var(--foreground)" : lit <= 0 ? "var(--muted-foreground)" : `color-mix(in oklab, var(--foreground) ${(lit * 100).toFixed(1)}%, var(--muted-foreground))`;
        w.style.transform = reduced || lit >= 1 ? "" : `translate(${((1 - lit) * 0.08).toFixed(3)}em, ${((1 - lit) * 0.24).toFixed(3)}em)`;
      }
      let n = 0;
      list.forEach((s, si) => {
        const done = head - s.last >= HEAD;
        if (done) n++;
        const bar = bars.current[si];
        if (bar) bar.style.transform = `scaleX(${clamp01((head - s.first) / (s.last - s.first + HEAD)).toFixed(3)})`;
      });
      if (n !== lockedNow) {
        lockedNow = n;
        for (const m of el.querySelectorAll<HTMLElement>("[data-su-manifesto-mark]")) m.toggleAttribute("data-locked", Number(m.dataset.s) < n);
        setLocked(n);
      }
      const sig = clamp01((q - SIGN_START) / (SIGN_END - SIGN_START));
      sigPath.current?.style.setProperty("stroke-dashoffset", (1 - sig).toFixed(4));
      sigName.current?.toggleAttribute("data-shown", sig >= 0.92);
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - (last || now)) / 1000;
      last = now;
      spring = stepSpring(spring, target, dt * 1000, PROGRESS_SPRING);
      const settled = Math.abs(spring.x - target) < 0.0005 && Math.abs(spring.v) < 0.001;
      if (settled) spring = { x: target, v: 0 };
      paint(spring.x);
      raf = settled ? 0 : requestAnimationFrame(tick);
    };
    const onScroll = () => {
      target = read();
      if (reduced) {
        spring = { x: target, v: 0 };
        paint(target);
        return;
      }
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    target = read();
    spring = { x: target, v: 0 };
    paint(target);
    const src: HTMLElement | Window = scroll === "container" && box ? box : window;
    src.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      src.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [scroll, reduced, list, count]);

  const stageH = scroll === "page" ? "100svh" : "var(--su-manifesto-h)";
  const stage = (
    <div ref={stageEl} className="@container sticky top-0 flex flex-col justify-center overflow-hidden px-6 py-8 sm:px-12 sm:py-10" style={{ height: stageH }}>
      <div ref={contentEl} className="flex flex-col">
      <p ref={textEl} className="max-w-[22ch] font-heading text-[clamp(24px,6.2cqw,64px)] leading-[1.12] font-semibold tracking-[-0.025em] text-foreground @3xl:max-w-[24ch]">
        {list.map((s, si) => (
          <Fragment key={si}>
            {si > 0 && " "}
            {s.pieces.map((p, pi) => {
              const inner = p.words.map((w, wi) => (
                <Fragment key={w.i}>
                  {wi > 0 && " "}
                  <span
                    ref={(n) => {
                      words.current[w.i] = n;
                    }}
                    className="inline-block text-muted-foreground will-change-transform motion-reduce:transform-none"
                  >
                    {w.text}
                  </span>
                </Fragment>
              ));
              return (
                <Fragment key={pi}>
                  {pi > 0 && " "}
                  {p.marked ? (
                    <span
                      data-su-manifesto-mark=""
                      data-s={si}
                      className="[box-decoration-break:clone] bg-[linear-gradient(color-mix(in_oklab,var(--chart-4)_42%,transparent),color-mix(in_oklab,var(--chart-4)_42%,transparent))] bg-no-repeat [background-position:0_88%] [background-size:0%_0.36em] transition-[background-size] duration-[640ms] ease-(--su-ease-out) data-[locked]:[background-size:100%_0.36em] motion-reduce:transition-none"
                    >
                      {inner}
                    </span>
                  ) : (
                    inner
                  )}
                </Fragment>
              );
            })}
          </Fragment>
        ))}
      </p>

      {signatory && (
        <div className="mt-6 flex items-end gap-4 sm:mt-8">
          <svg viewBox="0 0 220 70" role="img" aria-label={`Signature of ${signatory.name}`} className="h-[clamp(44px,8cqw,64px)] w-auto shrink-0 text-foreground">
            <path ref={sigPath} d={SIGNATURE} pathLength={1} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 1, strokeDashoffset: 1 }} />
          </svg>
          <div ref={sigName} className="translate-y-1 pb-1 opacity-0 transition-[opacity,transform] duration-(--su-dur-slow) ease-(--su-ease-out) data-[shown]:translate-y-0 data-[shown]:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none">
            <p className="text-[14px] font-semibold">{signatory.name}</p>
            {signatory.role && <p className="text-[12.5px] text-muted-foreground">{signatory.role}</p>}
          </div>
        </div>
      )}

      <div aria-hidden="true" className="mt-6 flex gap-1.5 sm:mt-8">
        {list.map((_, si) => (
          <span key={si} className="relative h-1 w-5 overflow-hidden rounded-full bg-foreground/12 sm:w-7">
            <span
              ref={(n) => {
                bars.current[si] = n;
              }}
              style={{ transform: "scaleX(0)" }}
              className={cn("absolute inset-0 origin-left rounded-full", si < locked ? "bg-foreground" : "bg-foreground/45")}
            />
          </span>
        ))}
      </div>
      </div>
    </div>
  );

  if (scroll === "page") {
    return (
      <section ref={root} aria-label="Manifesto" className={cn("relative bg-background", className)} style={{ height: `calc(100svh * ${length})` }}>
        {stage}
      </section>
    );
  }
  return (
    <div ref={root as RefObject<HTMLDivElement>} className={cn("relative w-full", className)} style={{ "--su-manifesto-h": "clamp(520px, 82vh, 820px)" } as CSSProperties}>
      <div ref={frame} role="region" aria-label={signatory ? `Manifesto, signed by ${signatory.name}` : "Manifesto"} tabIndex={0} className={cn("relative h-(--su-manifesto-h) overflow-y-auto overscroll-contain rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)] [scrollbar-width:thin]", focusRing)}>
        <div style={{ height: `calc(var(--su-manifesto-h) * ${length})` }}>{stage}</div>
      </div>
    </div>
  );
}

export default ManifestoScroll;
