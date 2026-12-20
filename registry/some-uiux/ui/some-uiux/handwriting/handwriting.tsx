"use client";
/* Adapted from ncdai/chanhdai.com (MIT, © 2026 Chánh Đại) src/registry/components/apple-hello-effect/apple-hello-effect-english.tsx @a9d52ba.
   The words themselves are not from the source: they were drawn for some-uiux (handwriting-words.ts). */

/**
 * Handwriting: a word written out by an invisible pen. Each pen stroke of the word draws in order at an even pace, the
 * pen lifting briefly between strokes, so a dot or a cross stroke lands last the way a hand would add it. Ships three
 * words drawn for the kit (welcome, hi, thanks) and takes your own strokes.
 *
 * The word is one role="img" named by its text. It starts writing the first time it scrolls into view (or at once, or
 * only when you ask), can loop with a pause, and replays when `playKey` changes. A looping word pauses off screen and
 * in a hidden tab. Reduced motion shows the finished word; with trigger="manual" the finished word rests until the first replay.
 *
 * Changes from the source: no motion library (WAAPI on stroke-dashoffset with pathLength 1), our own word paths
 * instead of the source's lettering, stroke timing from each stroke's real length, a start-on-view trigger, a loop that
 * sleeps when nobody can see it, and an accessible name.
 */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { usePageVisible, useReducedMotion } from "../illustrations/use-in-view";
import { HANDWRITING_WORDS, type HandwritingStrokes, type HandwritingWord } from "./handwriting-words";

export type { HandwritingStrokes, HandwritingWord };

export interface HandwritingProps {
  /** One of the drawn words. Default "welcome". Ignored when `strokes` is set. */
  word?: HandwritingWord;
  /** Your own word: a viewBox and one path per pen stroke, in writing order. */
  strokes?: HandwritingStrokes;
  /** What the word says, for screen readers. Defaults to `word`. */
  text?: string;
  /** Time to write the whole word in ms, pen lifts included. Default: about 1.9ms per drawing unit of ink. */
  duration?: number;
  /** "view" (default): write the first time it scrolls into view. "mount": at once. "manual": only when playKey changes. */
  trigger?: "view" | "mount" | "manual";
  /** Change it to write the word again from the start. */
  playKey?: string | number;
  /** Write it again and again, with `loopDelay` ms of rest between. */
  loop?: boolean;
  loopDelay?: number;
  /** Called each time the word is finished. */
  onComplete?: () => void;
  /** Pen width in viewBox units. Default 7. */
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
}

const PEN_LIFT = 110;
const INK_MS = 1.9;
const MIN_STROKE = 140;
const EASE_LONG = "cubic-bezier(0.42, 0, 0.36, 1)";
const EASE_SHORT = "cubic-bezier(0.2, 0, 0.2, 1)";

export function Handwriting({ word = "welcome", strokes, text, duration, trigger = "view", playKey, loop = false, loopDelay = 1600, onComplete, strokeWidth = 7, className, style }: HandwritingProps) {
  const drawing = strokes ?? HANDWRITING_WORDS[word];
  const svg = useRef<SVGSVGElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const [seen, setSeen] = useState(trigger === "mount");
  const [onScreen, setOnScreen] = useState(true);
  const done = useRef(onComplete);
  useEffect(() => {
    done.current = onComplete;
  });

  // Whether it has been seen (for trigger="view") and whether it is on screen now (to pause a loop).
  useEffect(() => {
    const el = svg.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      setOnScreen(e.isIntersecting);
      if (e.isIntersecting) setSeen(true);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const live = visible && onScreen;
  const liveRef = useRef(live);
  const player = useRef<{ anims: Animation[]; timer: number; resume: (() => void) | null }>({ anims: [], timer: 0, resume: null });

  const key = drawing.paths.join("|");
  // Manual words write only once playKey has changed after mount; until then they rest finished.
  const [firstKey] = useState(playKey);
  const shouldPlay = !reduced && (trigger === "manual" ? playKey !== firstKey : trigger === "view" ? seen : true);

  useEffect(() => {
    const els = paths.current.filter((p): p is SVGPathElement => p !== null);
    const root = svg.current;
    const p = player.current;
    const clear = () => {
      for (const a of p.anims) a.cancel();
      p.anims = [];
      clearTimeout(p.timer);
      p.timer = 0;
      p.resume = null;
    };
    const show = (drawn: boolean) => {
      for (const el of els) {
        el.style.strokeDashoffset = drawn ? "0" : "1";
        el.style.opacity = drawn ? "1" : "0";
      }
    };
    clear();
    if (reduced) {
      show(true);
      return clear;
    }
    if (!shouldPlay) {
      if (trigger === "manual") show(true);
      return clear;
    }
    if (typeof Element.prototype.animate !== "function") {
      show(true);
      return clear;
    }

    const lengths = els.map((el) => el.getTotalLength());
    const ink = lengths.reduce((s, l) => s + l, 0);
    const lifts = PEN_LIFT * Math.max(0, els.length - 1);
    const total = duration ?? ink * INK_MS + lifts;
    const share = Math.max(0, total - lifts);

    const write = () => {
      show(false);
      let at = 0;
      p.anims = els.map((el, i) => {
        const ms = Math.max(MIN_STROKE, ink ? (lengths[i] / ink) * share : share / els.length);
        const long = ms > 400;
        const a = el.animate(
          [
            { strokeDashoffset: 1, opacity: 0 },
            { strokeDashoffset: 0.97, opacity: 1, offset: 0.03 },
            { strokeDashoffset: 0, opacity: 1 },
          ],
          { duration: ms, delay: at, easing: long ? EASE_LONG : EASE_SHORT, fill: "both" },
        );
        at += ms + PEN_LIFT;
        return a;
      });
      const last = p.anims[p.anims.length - 1];
      last?.finished
        .then(() => {
          show(true);
          for (const a of p.anims) a.cancel();
          p.anims = [];
          done.current?.();
          if (!loop) return;
          // Rest, then fade the word out and write it again; the rest waits while nobody can see it.
          const again = () => {
            p.resume = null;
            if (!liveRef.current) {
              p.resume = again;
              return;
            }
            const fade = root?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: "ease-in", fill: "forwards" });
            if (!fade) return write();
            p.anims = [fade];
            fade.finished.then(() => {
              // The paths are hidden before the faded word comes back, so no frame shows it whole.
              write();
              fade.cancel();
            }, () => {});
          };
          p.timer = window.setTimeout(again, loopDelay);
        })
        .catch(() => {});
    };
    write();
    return clear;
  }, [key, playKey, shouldPlay, reduced, loop, loopDelay, duration, trigger]);

  // A looping word sleeps off screen and in a hidden tab, and carries on from where it was.
  useEffect(() => {
    liveRef.current = live;
    const p = player.current;
    if (!loop) return;
    for (const a of p.anims) {
      if (live && a.playState === "paused") a.play();
      else if (!live && a.playState === "running") a.pause();
    }
    if (live && p.resume) p.resume();
  }, [live, loop]);

  return (
    <svg
      ref={svg}
      role="img"
      aria-label={text ?? (strokes ? "Handwritten word" : word)}
      viewBox={drawing.viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("block h-16 w-auto max-w-full overflow-visible", className)}
      style={style}
    >
      {drawing.paths.map((d, i) => (
        <path
          key={`${i}-${d.length}`}
          ref={(el) => {
            paths.current[i] = el;
          }}
          d={d}
          pathLength={1}
          strokeDasharray="1 1"
          // Hidden until the pen reaches it (also in the server HTML, so nothing flashes); reduced motion sees the finished word.
          className={cn("[stroke-dashoffset:1] opacity-0 motion-reduce:[stroke-dashoffset:0]! motion-reduce:opacity-100!", trigger === "manual" && "[stroke-dashoffset:0] opacity-100")}
        />
      ))}
    </svg>
  );
}
