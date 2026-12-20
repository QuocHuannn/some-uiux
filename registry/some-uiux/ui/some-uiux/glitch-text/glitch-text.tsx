"use client";
/* Adapted from goosen-x/gooseui (MIT, © 2024 GooseUI) registry/gooseui/effects/glitch-text.tsx @2898c0d. */

/**
 * GlitchText: a word that misbehaves like a bad signal. Two tinted copies of the text sit over it, offset to the left
 * and right and cut into thin horizontal slices that jump around, the word skews for a frame now and then, faint
 * scanlines run through the strokes and a soft glow sits behind. It reads as one piece of text: the copies are hidden
 * from screen readers and from copy and paste.
 *
 * `trigger="loop"` glitches all the time; `trigger="hover"` stays clean until the pointer or focus is on it (or
 * `active` is set, e.g. by a parent card's hover). Changing `text` plays one short burst, so a status that changes
 * catches the eye once. The loop pauses offscreen and in a hidden tab. Reduced motion: a still chromatic fringe, no
 * movement.
 *
 * Changes from the source: a client component that pauses offscreen and in hidden tabs, a hover trigger with an
 * `active` override, a burst on text change, sizes in em so the effect scales with the type, a still fringe under
 * reduced motion instead of plain text, scanlines that move in the paint (not the glyphs), copies excluded from
 * selection, a semantic `as` element, our own slice timings and tints.
 */

import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type GlitchIntensity = "low" | "medium" | "high";

const INTENSITY: Record<GlitchIntensity, { off: string; skew: string; cycle: string }> = {
  low: { off: "0.02em", skew: "4deg", cycle: "7s" },
  medium: { off: "0.035em", skew: "9deg", cycle: "4.5s" },
  high: { off: "0.06em", skew: "16deg", cycle: "2.6s" },
};

/*
 * Tints: a cool and a warm copy that mix to the text colour where they overlap (multiply on light, screen on dark).
 * Override with --su-glitch-a / --su-glitch-b. The slices are clip-path insets: paint only, no layout.
 */
const CSS = `
[data-su-glitch]{--su-glitch-a:oklch(0.62 0.14 215);--su-glitch-b:oklch(0.6 0.24 352);--su-glitch-blend:multiply;--su-glitch-glow:.12;--su-glitch-scan:rgb(255 255 255/.32)}
.dark [data-su-glitch]{--su-glitch-a:oklch(0.86 0.14 200);--su-glitch-b:oklch(0.72 0.27 345);--su-glitch-blend:screen;--su-glitch-glow:.45;--su-glitch-scan:rgb(0 0 0/.34)}
@keyframes su-glitch-jitter{0%,100%{translate:0 0}25%{translate:calc(var(--su-g-off)*-1) calc(var(--su-g-off)*.6)}50%{translate:var(--su-g-off) calc(var(--su-g-off)*-.6)}75%{translate:calc(var(--su-g-off)*-.6) calc(var(--su-g-off)*-1)}}
@keyframes su-glitch-skew{0%,91%,100%{transform:none}92%{transform:skewX(var(--su-g-skew))}94%{transform:skewX(calc(var(--su-g-skew)*-.5))}95%{transform:none}}
@keyframes su-glitch-slice-a{0%{clip-path:inset(12% 0 70% 0)}9%{clip-path:inset(78% 0 4% 0)}18%{clip-path:inset(33% 0 52% 0)}27%{clip-path:inset(6% 0 86% 0)}36%{clip-path:inset(61% 0 21% 0)}45%{clip-path:inset(44% 0 47% 0)}54%{clip-path:inset(88% 0 2% 0)}63%{clip-path:inset(22% 0 63% 0)}72%{clip-path:inset(55% 0 30% 0)}81%{clip-path:inset(2% 0 80% 0)}90%{clip-path:inset(70% 0 17% 0)}100%{clip-path:inset(12% 0 70% 0)}}
@keyframes su-glitch-slice-b{0%{clip-path:inset(58% 0 24% 0)}10%{clip-path:inset(4% 0 83% 0)}20%{clip-path:inset(72% 0 12% 0)}30%{clip-path:inset(27% 0 61% 0)}40%{clip-path:inset(83% 0 6% 0)}50%{clip-path:inset(15% 0 74% 0)}60%{clip-path:inset(49% 0 38% 0)}70%{clip-path:inset(9% 0 79% 0)}80%{clip-path:inset(66% 0 26% 0)}90%{clip-path:inset(38% 0 50% 0)}100%{clip-path:inset(58% 0 24% 0)}}
@keyframes su-glitch-scan{to{background-position:0 3px}}
@keyframes su-glitch-burst{0%,100%{transform:none}20%{transform:skewX(var(--su-g-skew))}45%{transform:skewX(calc(var(--su-g-skew)*-.7))}70%{transform:skewX(calc(var(--su-g-skew)*.3))}}
[data-su-glitch-main]{animation:su-glitch-skew var(--su-g-cycle) linear infinite}
[data-su-glitch-layer]{position:absolute;inset:0;mix-blend-mode:var(--su-glitch-blend);-webkit-user-select:none;user-select:none;pointer-events:none;animation:su-glitch-jitter .3s linear infinite alternate-reverse,su-glitch-slice-a var(--su-g-cycle) steps(1,end) infinite}
[data-su-glitch-layer=a]{color:var(--su-glitch-a);transform:translateX(calc(var(--su-g-off)*-1))}
[data-su-glitch-layer=b]{color:var(--su-glitch-b);transform:translateX(var(--su-g-off));animation-name:su-glitch-jitter,su-glitch-slice-b;animation-duration:.27s,calc(var(--su-g-cycle)*.83)}
[data-su-glitch-glow]{position:absolute;inset:0;opacity:var(--su-glitch-glow);filter:blur(.45em);-webkit-user-select:none;user-select:none;pointer-events:none}
[data-su-glitch-scan]{position:absolute;inset:0;color:transparent;background:repeating-linear-gradient(to bottom,transparent 0 2px,var(--su-glitch-scan) 2px 3px);-webkit-background-clip:text;background-clip:text;-webkit-user-select:none;user-select:none;pointer-events:none;animation:su-glitch-scan 1.2s linear infinite}
[data-su-glitch][data-trigger=hover]:not([data-active]):not(:hover):not(:focus-within):not([data-burst]) [data-su-glitch-layer]{opacity:0;animation-play-state:paused}
[data-su-glitch][data-trigger=hover]:not([data-active]):not(:hover):not(:focus-within):not([data-burst]) [data-su-glitch-main]{animation:none}
[data-su-glitch][data-trigger=hover]:not([data-active]):not(:hover):not(:focus-within):not([data-burst]) [data-su-glitch-scan]{animation-play-state:paused}
[data-su-glitch][data-burst] [data-su-glitch-main]{animation:su-glitch-burst .6s linear 1}
[data-su-glitch][data-paused] *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){
  [data-su-glitch] *{animation:none!important}
  [data-su-glitch] [data-su-glitch-layer]{opacity:.55!important;clip-path:none}
  [data-su-glitch] [data-su-glitch-layer=a]{transform:translateX(calc(var(--su-g-off)*-.5))}
  [data-su-glitch] [data-su-glitch-layer=b]{transform:translateX(calc(var(--su-g-off)*.5))}
}
`;

type Tag = "span" | "div" | "p" | "h1" | "h2" | "h3" | "h4";

export interface GlitchTextProps {
  /** The words. A plain string: the tinted copies repeat it. */
  text: string;
  /** How far the copies split and how often the word skews. Default "medium". */
  intensity?: GlitchIntensity;
  /** "loop" glitches all the time; "hover" only while the pointer or focus is on it, or while `active`. Default "loop". */
  trigger?: "loop" | "hover";
  /** Forces the glitch on with `trigger="hover"`, e.g. while a parent card is hovered. */
  active?: boolean;
  /** Scanlines through the strokes. Default true. */
  scanlines?: boolean;
  /** A soft glow behind the text. Default true. */
  glow?: boolean;
  /** The element to render. Default "span". */
  as?: Tag;
  className?: string;
  style?: CSSProperties;
  id?: string;
}

export function GlitchText({ text, intensity = "medium", trigger = "loop", active, scanlines = true, glow = true, as: Tag = "span", className, style, id }: GlitchTextProps) {
  const ref = useRef<HTMLElement>(null);
  const first = useRef(true);
  const cfg = INTENSITY[intensity] ?? INTENSITY.medium;

  // Pause every loop while offscreen or in a background tab.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let visible = true;
    const apply = () => el.toggleAttribute("data-paused", !visible || document.hidden);
    const io = typeof IntersectionObserver === "function" ? new IntersectionObserver(([e]) => ((visible = e.isIntersecting), apply())) : null;
    io?.observe(el);
    document.addEventListener("visibilitychange", apply);
    apply();
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", apply);
    };
  }, []);

  // A new text plays one short burst (not on first render).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = ref.current;
    if (!el) return;
    el.removeAttribute("data-burst");
    void el.offsetWidth; // restart the burst when changes come quickly
    el.setAttribute("data-burst", "");
    const t = window.setTimeout(() => el.removeAttribute("data-burst"), 650);
    return () => window.clearTimeout(t);
  }, [text]);

  return (
    <Tag
      ref={ref as never}
      id={id}
      data-su-glitch=""
      data-intensity={intensity}
      data-trigger={trigger}
      data-active={trigger === "hover" && active ? "" : undefined}
      className={cn("relative isolate inline-block", className)}
      style={{ "--su-g-off": cfg.off, "--su-g-skew": cfg.skew, "--su-g-cycle": cfg.cycle, ...style } as CSSProperties}
    >
      <style href="su-glitch-text" precedence="default">
        {CSS}
      </style>
      {glow && (
        <span aria-hidden="true" data-su-glitch-glow="">
          {text}
        </span>
      )}
      <span data-su-glitch-main="" className="relative inline-block">
        {text}
        <span aria-hidden="true" data-su-glitch-layer="a">
          {text}
        </span>
        <span aria-hidden="true" data-su-glitch-layer="b">
          {text}
        </span>
      </span>
      {scanlines && (
        <span aria-hidden="true" data-su-glitch-scan="">
          {text}
        </span>
      )}
    </Tag>
  );
}

export default GlitchText;
