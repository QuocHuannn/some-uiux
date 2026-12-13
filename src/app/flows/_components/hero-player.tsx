"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { FlowEntry } from "../_lib/data";
import { FLOW_STATE_LABEL } from "../_lib/spec";
import { Film } from "./film-strip";
import { FlowFrame } from "./frame";

const pad2 = (n: number) => String(n).padStart(2, "0");
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid";
const CTRL = cn("inline-flex h-8 cursor-pointer items-center rounded-[8px] border bg-card px-3 text-[13px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted pointer-coarse:h-10", FOCUS);
/** How long a frame stays before the next one, while playing. */
const BEAT_MS = 4200;

/**
 * Fig. 1 of the sheet: one flow played frame by frame. It plays only for people who have not asked for less motion,
 * and stops while the pointer or focus is on it or once Pause is pressed. Prev and Next step through by hand.
 */
export function HeroPlayer({ flow }: { flow: FlowEntry }) {
  const [n, setN] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(true);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const playing = !paused && !still;
  useEffect(() => {
    if (!playing || held) return;
    const id = setTimeout(() => setN((x) => (x + 1) % flow.steps.length), BEAT_MS);
    return () => clearTimeout(id);
  }, [playing, held, n, flow.steps.length]);
  const step = flow.steps[n];
  const go = (d: number) => setN((x) => (x + d + flow.steps.length) % flow.steps.length);

  return (
    <figure
      aria-label={`${flow.title}, frame by frame`}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
      className="grid gap-5 rounded-[24px] border bg-card p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_24px_48px_-32px_rgb(0_0_0/0.3)] sm:p-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8"
    >
      <Film className="py-[26px]">
        <Link href={`/flows/${flow.slug}?step=${n}`} className="block rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white focus-visible:outline-solid">
          <span className="sr-only">
            Open {flow.title} at {step.label}
          </span>
          <div className="grid">
            {flow.steps.map((s, i) => (
              <div
                key={s.id}
                aria-hidden="true"
                className={cn("[grid-area:1/1] transition-opacity duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", i === n ? "opacity-100" : "pointer-events-none opacity-0")}
              >
                <FlowFrame item={flow.item} n={i} priority={i === 0} className="rounded-[4px]" />
              </div>
            ))}
          </div>
        </Link>
      </Film>
      <figcaption className="flex min-w-0 flex-col gap-4 px-1 pb-1 lg:py-2">
        <p className="flex items-center gap-2 font-mono text-[10.5px] tracking-[0.1em] text-muted-foreground uppercase">
          <span>Fig. 1 · {flow.title}</span>
          <span aria-hidden="true" className={cn("ml-auto inline-flex items-center gap-1.5", playing && !held ? "text-[color:var(--flow-mark)]" : "")}>
            <span className={cn("size-1.5 rounded-full", playing && !held ? "bg-[color:var(--flow-mark)]" : "bg-muted-foreground/50")} />
            {playing && !held ? "Playing" : "Paused"}
          </span>
        </p>
        <ol className="flex flex-col border-t">
          {flow.steps.map((s, i) => (
            <li key={s.id} className="border-b">
              <button
                type="button"
                aria-current={i === n ? "step" : undefined}
                onClick={() => setN(i)}
                className={cn("flex w-full cursor-pointer items-center gap-3 py-2 text-left font-mono text-[11px] tracking-[0.08em] uppercase pointer-coarse:py-3", FOCUS, i === n ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                <span className="tabular-nums">{pad2(i + 1)}</span>
                <span className="flex-1">{s.label}</span>
                {i === n && <span aria-hidden="true" className="h-px w-8 bg-[color:var(--flow-mark)]" />}
              </button>
            </li>
          ))}
        </ol>
        <div aria-live="polite" className="flex min-h-[124px] flex-col gap-1.5">
          <p className="font-mono text-[10.5px] tracking-[0.1em] text-muted-foreground uppercase">
            Step {pad2(n + 1)} of {pad2(flow.steps.length)} · {FLOW_STATE_LABEL[step.state]}
          </p>
          <p className="text-[20px] leading-7 font-semibold tracking-[-0.02em]">{step.label}</p>
          <p className="text-[13.5px] leading-5 text-muted-foreground text-pretty">{step.caption}</p>
        </div>
        <div className="mt-auto flex flex-wrap gap-2">
          {!still && (
            <button type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused} className={CTRL}>
              {paused ? "Play" : "Pause"}
            </button>
          )}
          <button type="button" onClick={() => go(-1)} className={CTRL}>
            Prev
          </button>
          <button type="button" onClick={() => go(1)} className={CTRL}>
            Next
          </button>
        </div>
      </figcaption>
    </figure>
  );
}
