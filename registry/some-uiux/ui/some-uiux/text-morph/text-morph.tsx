"use client";
/** @registry name="text-morph" type="ui" title="Text Morph" description="A label that morphs into its next value: letters both words share glide to their new place, the rest fade out and in. Pass every value and it keeps the widest width, so nothing around it moves." */

/**
 * Adapted from ibelick/motion-primitives (MIT, © 2024 ibelick) components/core/text-morph.tsx @120f64f.
 *
 * Text Morph: each letter is keyed by itself and its count so far ("o2" is the second o), so when the text changes,
 * the letters the old and new text share are the same elements. After the change they are measured at their new place
 * and played back from the old one (FLIP, with WAAPI): shared letters glide, new ones fade in, and the leaving ones fade
 * out where they were, as ghosts outside React's tree. Only transform and opacity animate. With `values`, every value
 * sits invisibly in the same grid cell, so the label keeps the widest one's width and a button or a sentence around it
 * never moves; without it the width follows the text at once. Interrupting a morph starts the next one from where the
 * letters are on screen.
 */

import { useLayoutEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { TextShell, useLive } from "@/components/ui/some-uiux/text-animation/text-core";

export interface TextMorphProps {
  /** The text. Changing it morphs from the old text to the new one. */
  text: string;
  /** Ms of a morph. Default 420. */
  duration?: number;
  /** Every value the label can take. It keeps the widest one's width, so the layout around it never shifts. */
  values?: string[];
  /** Where the text sits in the reserved width (with `values`). Default "start". */
  align?: "start" | "center" | "end";
  paused?: boolean;
  className?: string;
}

export interface MorphChar {
  /** Stable across texts: the letter (case-insensitive) and how many of it came before, e.g. "o2". */
  key: string;
  char: string;
}

/** Keys letters by themselves and their occurrence, so "Copy" → "Copied" keeps C, o and p. */
export function morphChars(text: string): MorphChar[] {
  const seen: Record<string, number> = {};
  return Array.from(text, (char) => {
    const lower = char.toLowerCase();
    seen[lower] = (seen[lower] ?? 0) + 1;
    return { key: `${lower}${seen[lower]}`, char };
  });
}

const EASE = "cubic-bezier(.22,1,.36,1)";

/** Where a letter was last laid out (offset box, unaffected by transforms) and what it showed. */
type Snapshot = Map<string, { x: number; y: number; char: string }>;

/**
 * A label that morphs into its next value, e.g. "Copy" → "Copied", "Follow" → "Following", a price or a status. Use it
 * inside a button or a sentence. Screen readers get the current text (announce changes with your own live region when
 * they matter). Reduced motion, offscreen and hidden tabs swap the text at once.
 */
export function TextMorph({ text, duration = 420, values, align = "start", paused, className }: TextMorphProps) {
  const root = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const ghosts = useRef<HTMLSpanElement>(null);
  const { live } = useLive(root, paused);
  const chars = useMemo(() => morphChars(text), [text]);
  const snapshot = useRef<Snapshot | null>(null);
  const liveRef = useRef(live);
  useLayoutEffect(() => {
    liveRef.current = live;
  });

  useLayoutEffect(() => {
    const el = layer.current;
    const ghostBox = ghosts.current;
    if (!el || !ghostBox) return;
    const nodes = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-key]"));
    const prev = snapshot.current;
    const next: Snapshot = new Map();
    for (const n of nodes) next.set(n.dataset.key ?? "", { x: n.offsetLeft, y: n.offsetTop, char: n.textContent ?? "" });
    snapshot.current = next;
    if (!prev || !liveRef.current) return;

    const timing: KeyframeAnimationOptions = { duration, easing: EASE };
    for (const n of nodes) {
      const key = n.dataset.key ?? "";
      const was = prev.get(key);
      const now = next.get(key);
      if (!now) continue;
      // Where the letter shows right now (a running glide included), relative to its new place.
      const m = new DOMMatrixReadOnly(getComputedStyle(n).transform === "none" ? undefined : getComputedStyle(n).transform);
      n.getAnimations().forEach((a) => a.cancel());
      if (was) {
        const dx = was.x + m.m41 - now.x;
        const dy = was.y + m.m42 - now.y;
        if (dx || dy) n.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], timing);
      } else {
        n.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], { ...timing, delay: duration * 0.25, fill: "backwards" });
      }
    }
    // Letters that left fade out where they stood, drawn in a layer React does not manage.
    for (const [key, was] of prev) {
      if (next.has(key)) continue;
      const g = document.createElement("span");
      g.textContent = was.char;
      g.style.cssText = `position:absolute;left:${was.x}px;top:${was.y}px;white-space:pre`;
      ghostBox.appendChild(g);
      g.animate([{ opacity: 1 }, { opacity: 0, transform: "scale(.6)" }], { duration: duration * 0.6, easing: EASE, fill: "forwards" }).onfinish = () => g.remove();
    }
  }, [chars, duration]);

  return (
    <TextShell kind="text-morph" label={text} live={live} rootRef={root} className={cn("inline-block whitespace-pre", className)}>
      {/* One grid cell: the invisible values hold the widest width, the letters sit on top of them. */}
      <span className="inline-grid">
        {/* Laid out letter by letter like the live text (no kerning across letters), so the widths match exactly. */}
        {values?.map((v, i) => (
          <span key={i} className="invisible inline-block [grid-area:1/1]">
            {Array.from(v, (c, j) => (
              <span key={j} className="inline-block">
                {c}
              </span>
            ))}
          </span>
        ))}
        <span ref={layer} className={cn("inline-block [grid-area:1/1]", align === "center" ? "justify-self-center" : align === "end" ? "justify-self-end" : "justify-self-start")}>
          {chars.map((c) => (
            <span key={c.key} data-key={c.key} className="inline-block">
              {c.char}
            </span>
          ))}
        </span>
      </span>
      <span ref={ghosts} className="pointer-events-none absolute top-0 left-0" />
    </TextShell>
  );
}

export default TextMorph;
