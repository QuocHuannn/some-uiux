"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { formatValue, numberSlots, type AnimatedNumberProps } from "@/components/ui/some-uiux/animated-number";
import { EASE } from "@/lib/some-uiux/motion-utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";

/** An odometer digit rolls for 420 ms, carried from the right (Animated Number rolls for 280 ms; live cards are calmer). */
const ROLL_MS = 420;

function Digit({ digit, dir, delay }: { digit: number; dir: 1 | -1; delay: number }) {
  const last = useRef(digit);
  const col = useRef<HTMLSpanElement>(null);
  const [roll, setRoll] = useState<{ from: number; to: number; dir: 1 | -1; id: number } | null>(null);
  const id = useRef(0);

  useLayoutEffect(() => {
    if (last.current === digit) return;
    const from = last.current;
    last.current = digit;
    setRoll(prefersReducedMotion() ? null : { from, to: digit, dir, id: ++id.current });
  }, [digit, dir]);

  useLayoutEffect(() => {
    const el = col.current;
    if (!roll || !el) return;
    if (typeof el.animate !== "function") return setRoll(null);
    const frames = roll.dir === 1 ? [{ transform: "translateY(0)" }, { transform: "translateY(-50%)" }] : [{ transform: "translateY(-50%)" }, { transform: "translateY(0)" }];
    const a = el.animate(frames, { duration: ROLL_MS, delay, easing: EASE.out, fill: "both" });
    const done = () => setRoll((r) => (r && r.id === roll.id ? null : r));
    a.onfinish = done;
    a.oncancel = done;
    a.finished?.catch(() => {});
    return () => a.cancel();
  }, [roll, delay]);

  return (
    <span className="relative inline-block h-[1.15em] overflow-hidden align-bottom leading-[1.15]">
      <span className={roll ? "invisible" : undefined}>{digit}</span>
      {roll && (
        <span ref={col} className="absolute inset-x-0 top-0 flex flex-col text-center" aria-hidden="true">
          {(roll.dir === 1 ? [roll.from, roll.to] : [roll.to, roll.from]).map((d, i) => (
            <span key={i} className="block h-[1.15em]">
              {d}
            </span>
          ))}
        </span>
      )}
    </span>
  );
}

/** Animated Number with a 420 ms roll and a small carry: the rightmost digit moves first, each digit to its left a beat later. */
export function RollingNumber({ value, format, locale, prefix, suffix, className }: AnimatedNumberProps) {
  const text = formatValue(value, format, locale);
  const slots = numberSlots(text);
  // Which way the last change went; every digit rolls that way.
  const [last, setLast] = useState<{ value: number; dir: 1 | -1 }>({ value, dir: 1 });
  if (!Object.is(value, last.value)) setLast({ value, dir: value > last.value ? 1 : -1 });
  const digits = slots.filter((s) => s.digit !== null).length;
  let seen = 0;
  return (
    <span className={cn("inline-flex items-baseline tabular-nums", className)}>
      <span className="sr-only">{`${prefix ?? ""}${text}${suffix ?? ""}`}</span>
      {/* Digits keep their order under dir="rtl" (a flex row would mirror them). */}
      <span aria-hidden="true" dir="ltr" className="inline-flex items-baseline whitespace-pre leading-[1.15]">
        {prefix}
        {slots.map((s) => {
          if (s.digit === null) return <span key={s.key} className="leading-[1.15]">{s.char}</span>;
          const delay = (digits - 1 - seen++) * 18;
          return <Digit key={s.key} digit={s.digit} dir={last.dir} delay={delay} />;
        })}
        {suffix}
      </span>
    </span>
  );
}
