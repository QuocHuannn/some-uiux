"use client";
/** @registry name="split-flap-text" type="ui" title="Split-Flap Text" description="Departure-board lettering: each tile flips through its drum to the next letter on a real hinge, tiles a beat apart. Shows one text or cycles words." */

/**
 * Adapted from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/split-flap-text.tsx @e143ddf.
 *
 * Split-Flap Text: one tile per character. A tile only turns forward through its drum (" A…Z 0…9 :.-/&!?"), so it
 * flips as many flaps as it takes to reach the new letter: the top half of the old letter falls on the hinge (WAAPI
 * rotateX), the bottom half of the new one lands, and the lower half darkens for a moment under the falling flap. The
 * board keeps the widest word's tile count, so it never changes width. Screen readers get the text as written; the
 * tiles are aria-hidden.
 */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { TEXT_GATE, useLive, useStep } from "@/components/ui/some-uiux/text-animation/text-core";

/** The order the flaps are printed in. A tile can only flip forward. */
export const SPLIT_FLAP_CHARSET = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.-/&!?";

export interface SplitFlapTextProps {
  /** Show this text (changes flip to it). Leave out to cycle through `words`. */
  text?: string;
  /** Words to cycle through when `text` is not set. */
  words?: string[];
  /** Ms each word stays up. Default 3600. */
  interval?: number;
  /** Tiles always shown, so the board never changes width. Default the longest text. */
  length?: number;
  /** Ms for one flap to fall. Default 56. */
  flip?: number;
  /** Ms between neighbouring tiles starting. Default 40. */
  stagger?: number;
  /** Screen reader text. Default the text, or the words as a list. */
  label?: string;
  /** Classes for each tile, to recolour the board (e.g. "bg-primary text-primary-foreground"). */
  tileClassName?: string;
  paused?: boolean;
  className?: string;
}

/** Upper-cases and replaces characters the drum does not print with a blank. */
export function splitFlapClean(value: string): string {
  return Array.from(value.toUpperCase(), (c) => (SPLIT_FLAP_CHARSET.includes(c) ? c : " ")).join("");
}

/** The next flap after `char` on the drum. */
export function nextFlap(char: string): string {
  return SPLIT_FLAP_CHARSET[(SPLIT_FLAP_CHARSET.indexOf(char) + 1) % SPLIT_FLAP_CHARSET.length];
}

function Half({ char, half, ref, style }: { char: string; half: "top" | "bottom"; ref?: Ref<HTMLSpanElement>; style?: CSSProperties }) {
  return (
    <span ref={ref} style={style} className={cn("absolute inset-x-0 h-1/2 overflow-hidden bg-inherit backface-hidden", half === "top" ? "top-0 rounded-t-[inherit]" : "bottom-0 rounded-b-[inherit]")}>
      <span className={cn("absolute inset-x-0 flex h-[200%] items-center justify-center text-[.8em]", half === "top" ? "top-0" : "bottom-0")}>{char}</span>
    </span>
  );
}

function Tile({ target, delay, flip, animate, className }: { target: string; delay: number; flip: number; animate: boolean; className?: string }) {
  const [shown, setShown] = useState(target);
  const [flap, setFlap] = useState<{ id: number; from: string; to: string } | null>(null);
  const shownRef = useRef(target);
  const top = useRef<HTMLSpanElement>(null);
  const bottom = useRef<HTMLSpanElement>(null);
  const shade = useRef<HTMLSpanElement>(null);

  // Step through the drum one flap at a time until the target is up; without motion, show it at once.
  useEffect(() => {
    // Without motion the tile renders the target directly; the drum (state and ref) catches up for the next flip.
    if (!animate) {
      shownRef.current = target;
      const sync = setTimeout(() => {
        setShown(target);
        setFlap(null);
      }, 0);
      return () => clearTimeout(sync);
    }
    let timer: ReturnType<typeof setTimeout>;
    let id = 0;
    const step = () => {
      const from = shownRef.current;
      if (from === target) {
        setFlap(null);
        setShown(target);
        return;
      }
      const to = nextFlap(from);
      id += 1;
      setFlap({ id, from, to });
      timer = setTimeout(() => {
        shownRef.current = to;
        setShown(to);
        step();
      }, flip);
    };
    timer = setTimeout(step, delay);
    return () => clearTimeout(timer);
  }, [target, delay, flip, animate]);

  // The top flap falls on its hinge, the next letter's bottom lands, and the lower half darkens under the fall.
  useLayoutEffect(() => {
    if (!flap) return;
    const half = flip / 2;
    top.current?.animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(-90deg)" }], { duration: half, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" });
    bottom.current?.animate([{ transform: "rotateX(90deg)" }, { transform: "rotateX(0deg)" }], { duration: half, delay: half, easing: "cubic-bezier(.2,.6,.3,1)", fill: "both" });
    shade.current?.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: flip, easing: "linear" });
  }, [flap, flip]);

  const active = animate ? flap : null;
  const front = !animate ? target : active ? active.to : shown;
  const back = !animate ? target : active ? active.from : shown;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-block h-[1.2em] w-[.74em] shrink-0 rounded-[min(.12em,calc(var(--radius,1rem)*99))] bg-foreground font-mono text-background shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--background)_10%,transparent),0_1px_2px_rgb(0_0_0/0.18)] [perspective:5em]",
        className,
      )}
    >
      {/* Still halves: the next letter's top, the old letter's bottom. */}
      <Half char={front} half="top" />
      <Half char={back} half="bottom" />
      <span ref={shade} className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 rounded-b-[inherit] bg-black/45 opacity-0" />
      {active && (
        <>
          <Half key={`t-${active.id}`} ref={top} char={active.from} half="top" style={{ transformOrigin: "50% 100%" }} />
          <Half key={`b-${active.id}`} ref={bottom} char={active.to} half="bottom" style={{ transformOrigin: "50% 0%", transform: "rotateX(90deg)" }} />
        </>
      )}
      {/* The hinge: a hairline of the page showing through the split. */}
      <span className="pointer-events-none absolute inset-x-0 top-1/2 h-[max(1px,.035em)] -translate-y-1/2 bg-background/70" />
    </span>
  );
}

/**
 * Departure-board lettering. Give it `text` to show (each change flips to the new text, and screen readers hear it),
 * or `words` to cycle on a timer. Size it with a font size on className. Cycling stops offscreen and in hidden tabs;
 * reduced motion swaps letters without flipping.
 */
export function SplitFlapText({
  text,
  words = ["NOW BOARDING", "GATE 12", "ON TIME", "LAST CALL"],
  interval = 3600,
  length,
  flip = 56,
  stagger = 40,
  label,
  tileClassName,
  paused,
  className,
}: SplitFlapTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const { live, reduced } = useLive(root, paused);
  const [index, setIndex] = useState(0);
  const cycling = text === undefined && words.length > 1;
  useStep(live && cycling, interval, () => setIndex((i) => (i + 1) % words.length), `${index}:${words.length}`);

  const raw = text ?? words[index % Math.max(1, words.length)] ?? "";
  const value = splitFlapClean(raw);
  const size = Math.max(length ?? 0, value.length, ...(text === undefined ? words.map((w) => Array.from(w).length) : [0]));
  const tiles = Array.from(value.padEnd(size, " "));

  return (
    <span ref={root} data-su-text="split-flap" data-live={live} className={cn("inline-flex gap-[.1em] align-middle leading-none font-semibold tabular-nums", className)}>
      <style href="su-text-core" precedence="default">
        {TEXT_GATE}
      </style>
      {/* A board cycling on its own would talk over the reader every few seconds, so only a set text is announced. */}
      <span className="sr-only" aria-live={text !== undefined ? "polite" : undefined}>
        {label ?? (text !== undefined ? raw : words.join(", "))}
      </span>
      {tiles.map((c, i) => (
        <Tile key={i} target={c} delay={i * stagger} flip={Math.max(16, flip)} animate={live && !reduced} className={tileClassName} />
      ))}
    </span>
  );
}

export default SplitFlapText;
