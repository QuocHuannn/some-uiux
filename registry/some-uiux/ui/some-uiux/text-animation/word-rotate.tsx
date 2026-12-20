"use client";
/** @registry name="word-rotate" type="ui" title="Word rotate" description="One word in a headline that changes in place, keeping its width." */
// The "chromatic" transition is adapted from starc007/ui-components (MIT, © 2026 Saurabh Chauhan) components/motion/chromatic-text-reveal.tsx @3dab42e.

import { useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, TextShell, useLive, useStep } from "./text-core";

export interface WordRotateProps {
  /** Words that take turns in place, e.g. ["work", "plan", "ship"]. */
  words: string[];
  /** Ms each word stays. Default 2200. */
  interval?: number;
  /** Line them up at the start (default) or centre them in the widest word's space. */
  align?: "start" | "center";
  /** How a word hands over: "rise" (default) lifts the old one away; "morph" blurs it into the next; "chromatic" paints the next one in behind a band of colour. */
  transition?: "rise" | "morph" | "chromatic";
  /** Colours of the band that leads a "chromatic" reveal, any CSS colours. Default sky, violet, pink and orange. */
  colors?: string[];
  /** Classes for the words, e.g. a gradient or accent colour. */
  wordClassName?: string;
  /** Screen reader text. Default the words as a list ("work, plan, or ship"). */
  label?: string;
  paused?: boolean;
  className?: string;
}

/** "work, plan or ship" (locale-aware where Intl.ListFormat exists). */
export function listWords(words: string[], locale = "en"): string {
  try {
    return new Intl.ListFormat(locale, { type: "disjunction" }).format(words);
  } catch {
    return words.join(", ");
  }
}

/** Where word `i` sits when `cur` is showing and `prev` just left. */
export function wordPlace(i: number, cur: number, prev: number | null): "in" | "out" | "wait" {
  if (i === cur) return "in";
  if (i === prev) return "out";
  return "wait";
}

/** Morph: the outgoing word blurs and fades while the incoming one sharpens, overlapping in the same slot. */
export function morphStyle(place: "in" | "out" | "wait"): CSSProperties {
  const on = place === "in";
  return {
    opacity: on ? 1 : 0,
    filter: on ? "blur(0)" : "blur(.28em)",
    transform: on ? "none" : "scale(.96)",
    transition: place === "wait" ? "none" : `opacity 600ms ${EASE}, filter 600ms ${EASE}, transform 600ms ${EASE}`,
  };
}

/** The band a "chromatic" reveal is led by. */
export const CHROMATIC_COLORS = ["#38bdf8", "#a78bfa", "#f472b6", "#fb923c"];

/**
 * The chromatic fill: three widths of the word, ink on the left third, the colour band in the middle, nothing on the
 * right. Sliding the background from the right end to the left end paints the word in from its start, led by the band.
 * The text itself is transparent (text-fill-color, so currentColor in the gradient is still the ink).
 */
export function chromaticFill(colors: string[]): string {
  const list = colors.length ? colors : CHROMATIC_COLORS;
  const stops = list.map((c, i) => `${c} ${(36 + (i / Math.max(1, list.length - 1)) * 28).toFixed(2)}%`).join(", ");
  return `linear-gradient(90deg, currentColor 0%, currentColor 33.33%, ${stops}, transparent 66.67%, transparent 100%)`;
}

/** The reveal is a moving clipped gradient: the background slides; the word also settles from a soft blur. */
const CHROMA_CSS = `
@keyframes su-wr-chroma { from { background-position: 100% 0; } to { background-position: 0% 0; } }
@keyframes su-wr-settle { from { opacity: .56; filter: blur(6px); transform: translateY(5px); } to { opacity: 1; filter: none; transform: none; } }
@media (forced-colors: active) { [data-su-wr-chroma] { -webkit-text-fill-color: currentColor !important; } }
`;

/** Where a word in the "chromatic" transition is: painting in, fading out, or out of sight. */
export function chromaticStyle(place: "in" | "out" | "wait", fill: string): CSSProperties {
  if (place === "in") {
    return {
      backgroundImage: fill,
      backgroundSize: "300% 100%",
      backgroundRepeat: "no-repeat",
      backgroundClip: "text",
      WebkitBackgroundClip: "text",
      WebkitTextFillColor: "transparent",
      contain: "paint",
      animation: `su-wr-chroma 1100ms cubic-bezier(.65,0,.35,1) both, su-wr-settle 360ms ${EASE} both`,
    };
  }
  return {
    opacity: 0,
    filter: place === "out" ? "blur(4px)" : undefined,
    transition: place === "out" ? `opacity 220ms ${EASE}, filter 220ms ${EASE}` : "none",
  };
}

/**
 * One word in a sentence that changes in place: the old word lifts away as the next rises in.
 * Use it inline, e.g. "Show your agents while they <WordRotate words={…} />". The slot keeps the
 * widest word's width so the line never jumps. Screen readers hear all the words; reduced motion
 * shows the first. Pauses offscreen and in hidden tabs.
 */
export function WordRotate({ words, interval = 2200, align = "start", transition = "rise", colors = CHROMATIC_COLORS, wordClassName, label, paused, className }: WordRotateProps) {
  const root = useRef<HTMLSpanElement>(null);
  const { live, reduced } = useLive(root, paused);
  const [{ cur, prev }, set] = useState<{ cur: number; prev: number | null }>({ cur: 0, prev: null });
  const n = words.length;
  useStep(live && n > 1, interval, () => set(({ cur: c }) => ({ cur: (c + 1) % n, prev: c })), `${cur}:${n}`);
  const morph = transition === "morph";
  const chroma = transition === "chromatic";
  const fill = chroma ? chromaticFill(colors) : "";
  const at = reduced ? 0 : Math.min(cur, Math.max(0, n - 1));

  return (
    <TextShell kind="word-rotate" label={label ?? listWords(words)} live={live} css={chroma ? CHROMA_CSS : undefined} rootRef={root} className={cn("inline-block", className)}>
      {/*
        All words share one grid cell: the cell is the widest word, the clip hides the travel. The clip reaches
        .3em past the line box (padding, cancelled by a negative margin, so layout never shifts) so ascenders
        and descenders survive tight display leading.
      */}
      <span className={cn("inline-grid overflow-hidden py-[.3em] -my-[.3em] align-bottom", (morph || chroma) && "px-[.2em] -mx-[.2em]")}>
        {words.map((w, i) => {
          const place = reduced ? (i === 0 ? "in" : "wait") : wordPlace(i, at, prev);
          // Reduced motion: the first word in plain ink, no band and no blur.
          const style = chroma ? (reduced ? { opacity: place === "in" ? 1 : 0 } : chromaticStyle(place, fill)) : morph ? morphStyle(place) : undefined;
          return (
            <span
              key={`${i}-${w}`}
              // Forced colours drop the clipped background, so a chromatic word must get its text fill back there.
              data-su-wr-chroma={chroma ? "" : undefined}
              // A chromatic word hugs its own width, so the band crosses that word rather than the widest one.
              className={cn("[grid-area:1/1] whitespace-nowrap", align === "center" && "text-center", chroma && (align === "center" ? "justify-self-center" : "justify-self-start"), wordClassName)}
              style={style ?? {
                opacity: place === "in" ? 1 : 0,
                transform: place === "in" ? "none" : place === "out" ? "translateY(-.5em)" : "translateY(.5em)",
                // A clean hand-over: the outgoing word is mostly gone (fast fade) before the incoming one, which
                // waits a beat, becomes legible. Waiting words snap back below without being seen.
                transition:
                  place === "wait"
                    ? "none"
                    : place === "out"
                      ? `transform 360ms ${EASE}, opacity 200ms ${EASE}`
                      : `transform 520ms ${EASE} 160ms, opacity 360ms ${EASE} 180ms`,
              }}
            >
              {w}
            </span>
          );
        })}
      </span>
    </TextShell>
  );
}

export default WordRotate;
