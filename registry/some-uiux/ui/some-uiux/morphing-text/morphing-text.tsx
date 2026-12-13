"use client";
/** @registry name="morphing-text" type="ui" title="Morphing Text" description="Words that melt into each other like liquid: both words blur and cross over through an SVG alpha-threshold filter, so their strokes merge into one shape before the next word sharpens. Cycles a list, keeps the widest word's width, pauses offscreen and in hidden tabs, and shows the first word with reduced motion." */

// Adapted from magicuidesign/magicui (MIT, © Magic UI; morphing text credited to @luis-code) apps/www/registry/magicui/morphing-text.tsx @56da040.

/**
 * MorphingText stacks the current and the next word in one grid cell. During a morph a requestAnimationFrame loop
 * blurs the current word out and the next one in; the parent's SVG filter (on only during the morph) then cuts every pixel's alpha at about
 * half (an feColorMatrix threshold) and a light blur smooths the edge, so where the two blurred words overlap their
 * strokes fuse into one liquid shape instead of a cross-fade. Between morphs nothing runs (a timeout waits). The
 * blur scales with the font size (em). Invisible copies of every word reserve the widest one's width, so the line
 * never jumps. Upstream ran its loop forever; here it only runs while the text is live, and stopping mid-morph settles
 * on the word that was showing.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { TextShell, useLive } from "@/components/ui/some-uiux/text-animation/text-core";
import { listWords } from "@/components/ui/some-uiux/text-animation/word-rotate";

export interface MorphingTextProps {
  /** The words or short phrases to cycle through, in order. */
  texts: string[];
  /** Ms of one morph. Default 1200. */
  morphMs?: number;
  /** Ms each word holds before the next morph. Default 1800. */
  holdMs?: number;
  /** Where the words sit in the reserved width. Default "center". */
  align?: "start" | "center" | "end";
  /** What screen readers hear. Default every text, joined with "or". */
  label?: string;
  paused?: boolean;
  className?: string;
}

/** Blur (em) and opacity of a word that is `f` (0..1) of the way in; upstream's curve, in em instead of px. */
export function morphStyle(f: number): { blur: number; opacity: number } {
  if (f <= 0) return { blur: 1.6, opacity: 0 };
  return { blur: Math.min((8 / f - 8) / 64, 1.6), opacity: Math.pow(f, 0.4) };
}

/** The resting pair: the current word solid, the next one hidden, and no threshold (crisp, anti-aliased text). */
function rest(grid: HTMLElement, a: HTMLElement, b: HTMLElement) {
  grid.style.filter = "";
  a.style.filter = "";
  a.style.opacity = "";
  b.style.filter = "";
  b.style.opacity = "0";
}

/**
 * A headline word that melts into the next one, e.g. "Build → Ship → Scale". Use it for one word or a short phrase
 * in a display heading; the threshold filter makes small text look rough, so keep it at 24px and up.
 */
export function MorphingText({ texts, morphMs = 1200, holdMs = 1800, align = "center", label, paused, className }: MorphingTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const grid = useRef<HTMLSpanElement>(null);
  const out = useRef<HTMLSpanElement>(null);
  const into = useRef<HTMLSpanElement>(null);
  const filterId = `su-morph-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { live, reduced } = useLive(root, paused);
  const [cur, setCur] = useState(0);
  const n = texts.length;
  const at = reduced || n === 0 ? 0 : cur % n;

  // After every word change, on mount, and when motion stops mid-morph (offscreen, paused), the pair rests before
  // paint: the current word solid, the next one hidden.
  useLayoutEffect(() => {
    const g = grid.current;
    const a = out.current;
    const b = into.current;
    if (g && a && b) rest(g, a, b);
  }, [at, live]);

  useEffect(() => {
    if (!live || n < 2) return;
    const g = grid.current;
    const a = out.current;
    const b = into.current;
    if (!g || !a || !b) return;
    let raf = 0;
    let start = 0;
    const set = (el: HTMLElement, f: number) => {
      const s = morphStyle(f);
      el.style.filter = s.blur > 0.001 ? `blur(${s.blur.toFixed(3)}em)` : "";
      el.style.opacity = s.opacity.toFixed(3);
    };
    const step = (now: number) => {
      if (!start) {
        start = now;
        // The threshold only applies while morphing; at rest the text keeps its normal anti-aliasing.
        g.style.filter = `url(#${filterId}) blur(0.6px)`;
      }
      const f = Math.min(1, (now - start) / morphMs);
      set(b, f);
      set(a, 1 - f);
      if (f < 1) raf = requestAnimationFrame(step);
      else setCur((c) => (c + 1) % n);
    };
    const timer = setTimeout(() => {
      raf = requestAnimationFrame(step);
    }, holdMs);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      // A frame may have run since the layout reset when motion stopped mid-morph.
      rest(g, a, b);
    };
  }, [live, n, at, morphMs, holdMs, filterId]);

  const word = "[grid-area:1/1] whitespace-nowrap";
  const place = align === "center" ? "text-center" : align === "end" ? "text-end" : "text-start";

  return (
    <TextShell kind="morphing-text" label={label ?? listWords(texts)} live={live} rootRef={root} className={cn("inline-block", className)}>
      <span ref={grid} className={cn("relative inline-grid", place)}>
        {texts.map((t, i) => (
          <span key={`size-${i}`} className={cn(word, "invisible")}>
            {t}
          </span>
        ))}
        {/*
          The two moving words draw their text from a pseudo-element: they are decoration (screen readers get the
          label), and mid-morph they are half transparent, which a contrast checker would read as faint text although
          the threshold filter paints them solid.
        */}
        <span ref={out} data-text={texts[at]} className={cn(word, "before:content-[attr(data-text)]")} />
        <span ref={into} data-text={n > 1 ? texts[(at + 1) % n] : ""} className={cn(word, "before:content-[attr(data-text)]")} style={{ opacity: 0 }} />
        <svg aria-hidden="true" focusable="false" className="pointer-events-none absolute size-0">
          <defs>
            <filter id={filterId}>
              {/* Alpha × 255 − 140: everything over about 55% opacity becomes solid, the rest vanishes. */}
              <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140" />
            </filter>
          </defs>
        </svg>
      </span>
    </TextShell>
  );
}

export default MorphingText;
