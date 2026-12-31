"use client";
/** @registry name="mood-slider" type="ui" title="Mood Slider" description="How was it, answered with one face instead of five. Pull its smile up or down, or slide along the track, until it looks the way you feel; the word for it changes along the way. A real range input underneath, nothing chosen until you choose." */
/* Adapted from olioDuan/delulu-ui (MIT, Copyright (c) 2026 delulu-ui) components/mouth-slide.tsx at 6b1967e.
   Rewritten for some-uiux: a native range input, a track beside the smile, a state for "not answered yet", drags that can
   be cancelled, form value, right to left, and the kit's spring in place of a motion library. */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, createSpring, prefersReducedMotion, type SpringHandle } from "@/lib/some-uiux/motion";
import { faceAt, moodOf, stepAt } from "./mood-face";

export interface MoodSliderProps {
  /** The question. */
  label: ReactNode;
  /** Keep the question for screen readers only. Default false. */
  hideLabel?: boolean;
  /** A word for every step, from the lowest to the highest. Default five, "Rough" to "Great". */
  moods?: readonly string[];
  /** The chosen step, from 0. null while nothing is chosen. */
  value?: number | null;
  defaultValue?: number | null;
  /** Once per answer: when the smile or the track is let go, and after each key. */
  onValueChange?: (step: number) => void;
  /** What to do, in place of the word until something is chosen. Default "Pull the smile until it fits". */
  prompt?: string;
  /** Read out while nothing is chosen. Default "Not answered". */
  unsetText?: string;
  /** Size of the face in px. Default 148. */
  size?: number;
  disabled?: boolean;
  /** Sends the step with a form. Nothing is sent while nothing is chosen. */
  name?: string;
  className?: string;
}

const MOODS = ["Rough", "Low", "Okay", "Good", "Great"] as const;
const SETTLE = { stiffness: 340, damping: 19, rest: 0.01 };
/** From the middle of the scale to one end, in parts of the face's size. */
const PULL = 0.36;

/** One face to answer with. */
export function MoodSlider({
  label,
  hideLabel = false,
  moods = MOODS,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  prompt = "Pull the smile until it fits",
  unsetText = "Not answered",
  size = 148,
  disabled = false,
  name,
  className,
}: MoodSliderProps) {
  const id = useId();
  const count = Math.max(1, moods.length);
  const middle = Math.floor((count - 1) / 2);
  const [own, setOwn] = useState(defaultValue);
  const raw = valueProp === undefined ? own : valueProp;
  const value = raw === null ? null : Math.min(count - 1, Math.max(0, Math.round(raw)));
  /** The step under the hand, while something is being pulled. */
  const [held, setHeld] = useState<number | null>(null);
  const shown = held ?? value;
  const home = moodOf(value ?? middle, count);
  const [first] = useState(() => ({ face: faceAt(home), mood: home }));

  const root = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const eyes = useRef<SVGGElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  const drag = useRef<{ id: number; from: number; y: number; by: "smile" | "track"; el: HTMLElement; pulled: boolean } | null>(null);

  const draw = useCallback((mood: number) => {
    const el = root.current;
    if (!el) return;
    const f = faceAt(mood);
    const part = (p: string) => el.querySelector(`[data-su-part=${p}]`);
    part("mouth")?.setAttribute("d", f.mouth);
    part("eyes")?.setAttribute("d", f.eyes);
    part("eyes")?.setAttribute("stroke-width", `${f.eyeWidth}`);
    part("brows")?.setAttribute("d", f.brows);
    part("brows")?.setAttribute("opacity", `${f.browOpacity}`);
    part("left")?.setAttribute("transform", `translate(${f.corners[0]} ${f.corners[1]})`);
    part("right")?.setAttribute("transform", `translate(${f.corners[2]} ${f.corners[3]})`);
    if (head.current) head.current.style.transform = `translateY(${f.lift}px) rotate(${f.tilt}deg)`;
    const m = Math.min(1, Math.max(-1, mood));
    el.style.setProperty("--su-mood-up", `${(Math.max(0, m) * 100).toFixed(1)}%`);
    el.style.setProperty("--su-mood-down", `${(Math.max(0, -m) * 100).toFixed(1)}%`);
    el.style.setProperty("--su-mood-at", ((m + 1) / 2).toFixed(4));
  }, []);

  useLayoutEffect(() => {
    spring.current ??= createSpring(first.mood, { config: SETTLE, onUpdate: draw });
    return () => spring.current?.stop();
  }, [draw, first]);
  // Whatever the page says the answer is, that is where the face goes once it is let go.
  useEffect(() => {
    if (held === null) spring.current?.set(home);
  }, [home, held]);

  const answer = (step: number) => {
    if (!prefersReducedMotion()) eyes.current?.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(0.08)", offset: 0.4 }, { transform: "scaleY(1)" }], { duration: 260, delay: 90, easing: "ease-in-out" });
    if (step === value) return;
    if (valueProp === undefined) setOwn(step);
    onValueChange?.(step);
  };

  const onTrack = (e: PointerEvent) => {
    const r = track.current!.getBoundingClientRect();
    const share = (e.clientX - r.left) / Math.max(1, r.width);
    return (getComputedStyle(track.current!).direction === "rtl" ? 1 - share : share) * 2 - 1;
  };
  const follow = (e: PointerEvent, d: NonNullable<typeof drag.current>) => {
    const scale = head.current ? head.current.getBoundingClientRect().height / head.current.offsetHeight || 1 : 1;
    const mood = Math.min(1, Math.max(-1, d.by === "track" ? onTrack(e) : d.from - (e.clientY - d.y) / (size * PULL * scale)));
    spring.current?.jump(mood);
    setHeld(stepAt(mood, count));
  };
  const start = (by: "smile" | "track", e: PointerEvent<HTMLElement>) => {
    if (disabled || e.button !== 0 || drag.current) return;
    e.preventDefault();
    range.current?.focus({ preventScroll: true });
    drag.current = { id: e.pointerId, from: spring.current?.value ?? home, y: e.clientY, by, el: e.currentTarget, pulled: by === "track" };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (by === "track") follow(e, drag.current);
    else {
      spring.current?.stop();
      setHeld(shown ?? middle);
    }
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    // A tap on the face is not an answer: it has to be pulled.
    if (!d.pulled && Math.abs(e.clientY - d.y) < 3) return;
    d.pulled = true;
    follow(e, d);
  };
  /** Let go. Cancelled, the face goes back to the answer it had. */
  const end = (done: boolean) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const keep = done && d.pulled;
    if (d.el.hasPointerCapture(d.id)) d.el.releasePointerCapture(d.id);
    const step = stepAt(spring.current?.value ?? home, count);
    setHeld(null);
    if (keep) answer(step);
    // The answer may be the same as before, and then nothing else would send the face home.
    spring.current?.set(keep && valueProp === undefined ? moodOf(step, count) : home);
  };
  const cancel = useRef(end);
  useEffect(() => {
    cancel.current = end;
  });
  useEffect(() => {
    if (held === null) return;
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      cancel.current(false);
    };
    const blur = () => cancel.current(false);
    window.addEventListener("keydown", key, true);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", blur);
    };
  }, [held]);
  useEffect(() => {
    if (disabled) cancel.current(false);
  }, [disabled]);
  // A form that is reset takes the first answer back.
  useEffect(() => {
    const form = range.current?.form;
    const back = () => setOwn(defaultValue);
    form?.addEventListener("reset", back);
    return () => form?.removeEventListener("reset", back);
  }, [defaultValue]);

  const pull = {
    onPointerMove: move,
    onPointerUp: (e: PointerEvent) => drag.current?.id === e.pointerId && end(true),
    onPointerCancel: () => end(false),
    onLostPointerCapture: () => end(false),
  };

  const word = shown === null ? null : moods[shown];
  const vars = {
    "--su-mood-up": `${Math.max(0, first.mood) * 100}%`,
    "--su-mood-down": `${Math.max(0, -first.mood) * 100}%`,
    "--su-mood-at": (first.mood + 1) / 2,
    "--su-mood-fill": "color-mix(in oklab, var(--su-mood-high, #ffc53d) var(--su-mood-up), color-mix(in oklab, var(--su-mood-low, #93b0ee) var(--su-mood-down), var(--su-mood-mid, #ffcdb8)))",
  } as CSSProperties;

  return (
    <div ref={root} data-slot="mood-slider" data-unset={shown === null || undefined} style={vars} className={cn("group/mood flex w-full max-w-xs flex-col items-center select-none", disabled && "opacity-50", className)}>
      <MotionStyle />
      <span id={`${id}-label`} className={hideLabel ? "sr-only" : "mb-4 text-center text-[16px] leading-snug font-semibold tracking-[-0.01em] text-balance"}>
        {label}
      </span>

      <div
        ref={head}
        onPointerDown={(e) => start("smile", e)}
        {...pull}
        style={{ width: size, height: size, transform: `translateY(${first.face.lift}px) rotate(${first.face.tilt}deg)` }}
        className={cn("relative flex-none rounded-full", !disabled && (held === null ? "cursor-grab" : "cursor-grabbing"))}
      >
        <svg viewBox="-82 -82 164 164" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round" className="size-full overflow-visible text-[#2a2118]">
          <circle
            r="80"
            className="fill-[var(--su-mood-fill)] stroke-black/10 group-data-[unset]/mood:fill-[color-mix(in_oklab,var(--foreground)_9%,var(--card))] dark:stroke-white/10"
            strokeWidth="1"
          />
          <g className="group-data-[unset]/mood:text-muted-foreground" stroke="currentColor">
            <g ref={eyes} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
              <path data-su-part="eyes" d={first.face.eyes} strokeWidth={first.face.eyeWidth} />
            </g>
            <path data-su-part="brows" d={first.face.brows} strokeWidth="5" opacity={first.face.browOpacity} />
            <path data-su-part="mouth" d={first.face.mouth} strokeWidth="6.5" fill="currentColor" />
            {(["left", "right"] as const).map((side, i) => (
              <g key={side} data-su-part={side} transform={`translate(${first.face.corners[i * 2]} ${first.face.corners[i * 2 + 1]})`}>
                <circle
                  r="7"
                  fill="currentColor"
                  stroke="none"
                  className={cn("transition-[scale] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", held !== null ? "scale-[1.35]" : value === null ? "scale-100 [@media(hover:hover)]:group-hover/mood:scale-[1.2]" : "scale-[.62] [@media(hover:hover)]:group-hover/mood:scale-100", disabled && "scale-[.62]!")}
                />
              </g>
            ))}
          </g>
        </svg>
        {/* Only the smile keeps a finger from scrolling the page. */}
        {!disabled && <span aria-hidden="true" className="absolute inset-x-[14%] top-[48%] bottom-[6%] touch-none" />}
      </div>

      <p aria-hidden="true" className="mt-4 flex h-8 items-center text-center">
        {word === null || word === undefined ? (
          <span className="text-[13.5px] text-muted-foreground">{prompt}</span>
        ) : (
          <SwapText value={word} className="text-[22px] leading-8 font-semibold tracking-[-0.02em]">
            {word}
          </SwapText>
        )}
      </p>

      <div
        onPointerDown={(e) => start("track", e)}
        {...pull}
        className={cn(
          "relative mt-1 flex h-10 w-full max-w-[232px] touch-pan-y items-center rounded-full px-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-solid",
          disabled ? "cursor-not-allowed" : "cursor-pointer",
        )}
      >
        <div ref={track} className="@container relative h-1.5 w-full rounded-full bg-foreground/10 forced-colors:bg-[GrayText]">
          {moods.map((m, i) => (
            <span key={i} aria-hidden="true" style={{ insetInlineStart: `${count < 2 ? 50 : (i / (count - 1)) * 100}%` }} className="absolute top-1/2 size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/30 rtl:translate-x-1/2" />
          ))}
          <span
            aria-hidden="true"
            className="absolute start-0 top-1/2 -ms-2.5 -mt-2.5 block size-5 translate-x-[calc(var(--su-mood-at)*100cqw)] rounded-full border border-black/15 bg-[var(--su-mood-fill)] shadow-[0_1px_3px_rgb(0_0_0/0.22)] forced-color-adjust-none group-data-[unset]/mood:border-foreground/25 group-data-[unset]/mood:bg-card rtl:translate-x-[calc(var(--su-mood-at)*-100cqw)]"
          />
        </div>
        <input
          ref={range}
          type="range"
          min={0}
          max={count - 1}
          step={1}
          value={shown ?? middle}
          disabled={disabled}
          aria-labelledby={`${id}-label`}
          aria-valuetext={word ?? unsetText}
          onChange={(e) => answer(Number(e.target.value))}
          onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
            const side = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (held !== null || !(side || e.key.startsWith("Arrow") || e.key === " ")) return;
            // The first key takes the middle, which is where the face already stands.
            if (value === null) {
              e.preventDefault();
              answer(middle);
            } else if (side) {
              // The way the thumb goes: engines do not agree on it from right to left.
              e.preventDefault();
              answer(Math.min(count - 1, Math.max(0, value + (getComputedStyle(e.currentTarget).direction === "rtl" ? -side : side))));
            }
          }}
          className="pointer-events-none absolute inset-0 m-0 size-full appearance-none opacity-0"
        />
      </div>
      {name && value !== null && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </div>
  );
}

export default MoodSlider;
