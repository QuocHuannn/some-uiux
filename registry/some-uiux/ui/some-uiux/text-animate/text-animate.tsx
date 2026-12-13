"use client";
/** @registry name="text-animate" type="ui" title="Text Animate" description="Text that enters word by word, letter by letter or line by line: fade, blur, slide or scale, on mount or when scrolled into view." */

/**
 * Adapted from magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/text-animate.tsx @2ef6969.
 *
 * Text Animate: splits a string into words, letters (grapheme clusters, so emoji and accents stay whole) or lines and
 * plays one CSS keyframe per piece, a stagger apart. Every piece is an inline-block laid out at its final place before
 * anything moves, and the motion is transform, opacity (and a blur for the blur preset), so the line never reflows.
 * Words keep the spaces between them as real text, so wrapping is the same as plain text, and letters never split a
 * word across lines. Screen readers get the whole string once; the pieces are aria-hidden.
 */

import { useEffect, useMemo, useRef, useState, type AnimationEvent, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, TextShell, useLive } from "@/components/ui/some-uiux/text-animation/text-core";

export type TextAnimateBy = "word" | "char" | "line";
export type TextAnimatePreset = "fade" | "blur" | "slide" | "scale";
export type TextAnimateDirection = "up" | "down" | "left" | "right";

export interface TextAnimateProps {
  /** The text. Changing it plays the entrance again. "\n" starts a new line when `by` is "line". */
  text: string;
  /** Pieces that move on their own: words (default), letters or lines. */
  by?: TextAnimateBy;
  /** How a piece enters. Default "fade" (a short rise). */
  preset?: TextAnimatePreset;
  /** Where a piece comes from for fade, blur and slide ("up" rises into place); for scale, "up" grows and "down" shrinks into place. Default "up". */
  direction?: TextAnimateDirection;
  /** Start when the text mounts, or when it scrolls into view (default). */
  trigger?: "mount" | "view";
  /** With trigger "view": play only the first time (default), or every time it comes back into view. */
  once?: boolean;
  /** Ms one piece takes. Default 600. */
  duration?: number;
  /** Ms between pieces. Default 60 per word, 24 per letter, 140 per line. */
  stagger?: number;
  /** Ms before the first piece. Default 0. */
  delay?: number;
  /** Classes on each moving piece, e.g. a gradient. */
  segmentClassName?: string;
  /** Called when the last piece has landed (at once with reduced motion). */
  onDone?: () => void;
  paused?: boolean;
  className?: string;
}

const STAGGER: Record<TextAnimateBy, number> = { word: 60, char: 24, line: 140 };

/** Keyframe and easing per preset; slide and fade share a keyframe and differ in distance. */
const PRESET: Record<TextAnimatePreset, { name: string; ease: string; distance: string }> = {
  fade: { name: "su-ta-rise", ease: EASE, distance: "0.35em" },
  slide: { name: "su-ta-rise", ease: EASE, distance: "1em" },
  blur: { name: "su-ta-blur", ease: EASE, distance: "0.25em" },
  scale: { name: "su-ta-scale", ease: "cubic-bezier(.34,1.56,.64,1)", distance: "0" },
};

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

/** A string's user-perceived characters: "é", a flag or a family emoji stay one piece. */
export function graphemes(s: string): string[] {
  return segmenter ? Array.from(segmenter.segment(s), (g) => g.segment) : Array.from(s);
}

/**
 * A layout of the text: lines, each a list of words or spaces, each word one piece or several letters. Pieces carry
 * their order (for the stagger); spaces are plain text so the line wraps as usual.
 */
export type TextPiece = { kind: "space"; text: string } | { kind: "word"; parts: { text: string; index: number }[] };

export function splitText(text: string, by: TextAnimateBy): { lines: TextPiece[][]; count: number } {
  let index = 0;
  const lineTexts = by === "line" ? text.split("\n") : [text];
  const lines = lineTexts.map((line) => {
    // An empty line keeps its height (a no-break space), like a blank line in the source.
    if (by === "line") return [{ kind: "word" as const, parts: [{ text: line || "\u00a0", index: index++ }] }];
    return line
      .split(/(\s+)/)
      .filter(Boolean)
      .map((tok): TextPiece => {
        if (/^\s+$/.test(tok)) return { kind: "space", text: tok };
        return { kind: "word", parts: by === "char" ? graphemes(tok).map((c) => ({ text: c, index: index++ })) : [{ text: tok, index: index++ }] };
      });
  });
  return { lines, count: index };
}

/** The offset a piece starts from, for the direction and the preset's distance. */
function origin(direction: TextAnimateDirection, distance: string): [string, string] {
  if (direction === "down") return ["0", `-${distance}`];
  if (direction === "left") return [distance, "0"];
  if (direction === "right") return [`-${distance}`, "0"];
  return ["0", distance];
}

/**
 * Text that enters piece by piece: words, letters or lines, with a fade, blur, slide or scale. Plays on mount or when
 * scrolled into view, and again when `text` changes. Nothing reflows while it plays. Screen readers get the text once;
 * prefers-reduced-motion shows it at once. Pauses offscreen and in hidden tabs.
 */
export function TextAnimate({
  text,
  by = "word",
  preset = "fade",
  direction = "up",
  trigger = "view",
  once = true,
  duration = 600,
  stagger,
  delay = 0,
  segmentClassName,
  onDone,
  paused,
  className,
}: TextAnimateProps) {
  const root = useRef<HTMLSpanElement>(null);
  const { live, reduced } = useLive(root, paused);
  const [running, setRunning] = useState(trigger === "mount");
  const { lines, count } = useMemo(() => splitText(text, by), [text, by]);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });

  // Trigger "view": run once a quarter of the text is on screen; with once=false, wait again once it is fully gone.
  useEffect(() => {
    const el = root.current;
    if (trigger !== "view" || !el) return;
    // IntersectionObserver is in every browser the kit supports; without it the text simply stays put.
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && e.intersectionRatio >= 0.25) {
          setRunning(true);
          if (once) io.disconnect();
        } else if (!once && !e.isIntersecting) setRunning(false);
      },
      { threshold: [0, 0.25] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [trigger, once]);

  // Reduced motion shows the text at once, so it is done as soon as it is due.
  useEffect(() => {
    if (reduced && running) doneRef.current?.();
  }, [reduced, running, text]);

  const step = stagger ?? STAGGER[by];
  const p = PRESET[preset];
  const [x, y] = origin(direction, p.distance);
  const vars = {
    "--su-ta-x": x,
    "--su-ta-y": y,
    "--su-ta-scale": direction === "down" || direction === "left" ? "1.5" : "0.5",
  } as CSSProperties;

  const piece = (part: { text: string; index: number }) => (
    <span
      key={part.index}
      data-su-seg=""
      data-last={part.index === count - 1 ? "" : undefined}
      className={cn("inline-block", by === "line" ? "whitespace-pre-wrap" : "whitespace-pre", segmentClassName)}
      style={
        running
          ? {
              animationName: p.name,
              animationDuration: `${duration}ms`,
              animationTimingFunction: p.ease,
              animationDelay: `${delay + part.index * step}ms`,
              animationFillMode: "backwards",
            }
          : undefined
      }
    >
      {part.text}
    </span>
  );

  return (
    <TextShell kind="text-animate" label={text} live={live} rootRef={root} className={cn(by === "line" ? "block" : "inline", className)}>
      {/* Keyed by the text, so a new text mounts fresh pieces and plays again. */}
      <span
        key={`${text}:${by}`}
        data-state={running ? "run" : "wait"}
        className={by === "line" ? "block" : undefined}
        style={vars}
        onAnimationEnd={(e: AnimationEvent<HTMLSpanElement>) => {
          if ((e.target as HTMLElement).dataset.last !== undefined) doneRef.current?.();
        }}
      >
        {lines.map((line, li) =>
          by === "line" ? (
            // A line is an inline-block in its own block: it scales from its own centre and follows text-align.
            <span key={li} className="block">
              {line.map((w) => (w.kind === "word" ? w.parts.map(piece) : null))}
            </span>
          ) : (
            <span key={li}>
              {line.map((w, wi) =>
                w.kind === "space" ? (
                  w.text
                ) : by === "char" ? (
                  // Letters of one word stay together on a line.
                  <span key={wi} className="inline-block whitespace-nowrap">
                    {w.parts.map(piece)}
                  </span>
                ) : (
                  w.parts.map(piece)
                ),
              )}
            </span>
          ),
        )}
      </span>
    </TextShell>
  );
}

export default TextAnimate;
