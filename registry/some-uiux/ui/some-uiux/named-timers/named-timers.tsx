"use client";
/** @registry name="named-timers" type="ui" title="Named Timers" description="Several timers at once, each with a name, so the one that rings says what it is about. Pause, add a minute, take a removed one back. They are kept as the moment they end, so a reload, a closed tab or a sleeping phone does not make them late." */

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { Input } from "../input";
import { NumberField } from "../number-field/number-field";
import { addTime, clockText, isDone, leftOf, pauseTimer, restartTimer, resumeTimer, spanText, startTimer, useBell, useNow, useTimers, type NamedTimer } from "./use-timers";

export type { NamedTimer } from "./use-timers";

export interface TimerPreset {
  label: string;
  /** Half minutes and less are fine: 0.5 is thirty seconds. */
  minutes: number;
}

export interface NamedTimersProps {
  title?: ReactNode;
  /** One press starts these. */
  presets?: readonly TimerPreset[];
  /** Running at the first visit; `gone` minutes of them have passed. */
  defaultTimers?: readonly (TimerPreset & { gone?: number })[];
  /** Where they are kept in localStorage; every list needs its own. null keeps nothing. Default "su:timers". */
  storageKey?: string | null;
  /** A bell while one is done and not turned off. Default true. */
  sound?: boolean;
  /** Called when a timer runs out while the page is open. */
  onDone?: (timer: NamedTimer) => void;
  /** The button that gives more time, in minutes. Default 1. */
  extra?: number;
  /** Placeholder of the name field. */
  namePlaceholder?: string;
  /** Said when nothing runs. */
  empty?: ReactNode;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

const PRESETS: readonly TimerPreset[] = [
  { label: "Washing machine", minutes: 47 },
  { label: "Bread in the oven", minutes: 35 },
  { label: "Nap", minutes: 20 },
];

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export function NamedTimers({
  title = "Timers",
  presets = PRESETS,
  defaultTimers = [],
  storageKey = "su:timers",
  sound = true,
  onDone,
  extra = 1,
  namePlaceholder = "What is it for?",
  empty = "Nothing is running.",
  headingLevel = 3,
  className,
}: NamedTimersProps) {
  const id = useId();
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const minutesField = useRef<HTMLInputElement>(null);
  const [label, setLabel] = useState("");
  const [minutes, setMinutes] = useState<number | null>(10);
  const [removed, setRemoved] = useState<{ timer: NamedTimer; at: number } | null>(null);
  const [said, setSaid] = useState("");
  const count = useRef(0);
  const { timers, ready, kept, update } = useTimers(storageKey, (now) => defaultTimers.map((t, i) => ({ ...startTimer(`first-${i}`, t.label, t.minutes * 60000, now), ends: now + (t.minutes - (t.gone ?? 0)) * 60000 })));
  const [now, readNow] = useNow(timers.some((t) => t.ends !== null));
  const ringing = now === null ? [] : timers.filter((t) => isDone(t, now) && !t.quiet);
  const bell = useBell(sound ? ringing.map((t) => t.id).join() : "");
  const next = now === null ? undefined : timers.filter((t) => t.ends !== null && t.ends > now).sort((a, b) => a.ends! - b.ends!)[0];

  // Tells the page once for each time one runs out in front of it. One that was done before the page came is old news.
  const seen = useRef(new Map<string, boolean>());
  const tell = useRef(onDone);
  useEffect(() => {
    tell.current = onDone;
  });
  useEffect(() => {
    if (now === null || !ready) return;
    for (const t of timers) {
      const done = isDone(t, now);
      if (done && seen.current.get(t.id) === false) tell.current?.(t);
      seen.current.set(t.id, done);
    }
  }, [now, ready, timers]);

  /** Focus goes on once React has drawn what replaces the button that was pressed. */
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => {
    if (!target) return;
    root.current?.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a request that has been met
    setTarget(null);
  }, [target]);

  const start = (name: string, ms: number) => {
    bell.unlock();
    setRemoved(null);
    readNow();
    update((all, at) => [...all, startTimer(`${at}-${++count.current}`, name, ms, at)]);
    setSaid(`${name}, ${spanText(ms)}, started`);
  };
  const edit = (t: NamedTimer, fn: (t: NamedTimer, at: number) => NamedTimer) => {
    bell.unlock();
    readNow();
    update((all, at) => all.map((x) => (x.id === t.id ? fn(x, at) : x)));
  };
  const own = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    if (!minutes) return minutesField.current?.focus();
    start(label.trim() || "Timer", minutes * 60000);
    setLabel("");
    // Enter in a field: on to the next one. After a press on Start the focus stays there, so a phone keeps its keyboard away.
    if (document.activeElement instanceof HTMLInputElement) nameField.current?.focus();
  };

  return (
    <section ref={root} data-slot="named-timers" aria-labelledby={`${id}-t`} className={cn("@container w-full max-w-lg rounded-2xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}>
      <Heading id={`${id}-t`} className="text-[16px] leading-snug font-semibold tracking-[-0.01em] text-balance">
        {title}
      </Heading>
      <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
        {!ready || now === null ? "\u00a0" : next ? `Next: ${next.label}, at ${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(next.ends!)}` : ringing.length ? "" : timers.length ? "" : empty}
        {ready && now !== null && !next && timers.length > 0 && (ringing.length ? `${ringing.length === 1 ? "One is" : `${ringing.length} are`} done` : "Nothing is counting down")}
      </p>

      <ul ref={list} aria-label="Timers" className="mt-3 grid gap-2 empty:hidden">
        {timers.map((t) => {
          const left = now === null ? t.left : leftOf(t, now);
          const done = now !== null && isDone(t, now);
          const loud = done && !t.quiet;
          const paused = t.ends === null;
          return (
            <li
              key={t.id}
              data-timer={t.id}
              className={cn("relative isolate flex flex-wrap items-center gap-x-3 gap-y-2 overflow-hidden rounded-xl border px-3 py-2.5", loud && "border-[color:var(--su-accent,var(--primary))] shadow-[inset_0_0_0_1px_var(--su-accent,var(--primary))]")}
            >
              {/* What is left of it, as the part of the row that is still tinted. */}
              <span aria-hidden="true" style={{ transform: `scaleX(${Math.max(0, Math.min(1, left / t.total))})` }} className="absolute inset-0 -z-10 origin-left bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_9%,transparent)] transition-transform duration-250 ease-linear motion-reduce:transition-none rtl:origin-right" />
              <div className="min-w-0 flex-1 basis-32">
                <p className="text-[14px] leading-snug font-medium break-words">{t.label}</p>
                <p className="text-[12.5px] leading-snug text-muted-foreground">{done ? `Done ${-left < 60000 ? "just now" : `${spanText(Math.floor(-left / 60000) * 60000)} ago`}` : paused ? "Paused" : `of ${spanText(t.total)}`}</p>
              </div>
              <div className="ms-auto flex items-center gap-2">
                <span role="timer" aria-label={`${t.label}, time left`} className={cn("me-1 text-[22px] leading-none font-semibold tracking-[-0.02em] tabular-nums", paused && "text-muted-foreground")}>
                  {now === null ? "\u00a0" : clockText(left)}
                </span>
                <Button variant="secondary" aria-label={`${spanText(extra * 60000)} more for ${t.label}`} onClick={() => edit(t, (x, at) => addTime(x, extra * 60000, at))}>
                  +{extra}
                </Button>
                {/* One button all along, so the focus stays when the timer runs out under it, and a late press on Pause only turns the bell off. */}
                <Button
                  variant={loud ? "primary" : "secondary"}
                  className="min-w-[5.4rem]"
                  aria-label={`${loud ? "Turn off" : done ? "Again" : paused ? "Resume" : "Pause"}: ${t.label}`}
                  onClick={() => edit(t, (x, at) => (isDone(x, at) ? (x.quiet ? restartTimer(x, at) : { ...x, quiet: true }) : x.ends === null ? resumeTimer(x, at) : pauseTimer(x, at)))}
                >
                  {loud ? "Turn off" : done ? "Again" : paused ? "Resume" : "Pause"}
                </Button>
                <Button
                  variant="ghost"
                  aria-label={`Remove ${t.label}`}
                  icon={<Icon d="M4.5 4.5l7 7M11.5 4.500l-7 7" />}
                  onClick={() => {
                    setRemoved({ timer: t, at: timers.indexOf(t) });
                    update((all) => all.filter((x) => x.id !== t.id));
                    setTarget("[data-undo]");
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {removed && (
        <p className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 rounded-xl bg-muted px-3 py-2 text-[13px]">
          <span className="min-w-0 break-words">Removed {removed.timer.label}.</span>
          <button
            type="button"
            data-undo=""
            className="cursor-pointer rounded-sm font-medium underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid pointer-coarse:py-2"
            onClick={() => {
              const { timer, at } = removed;
              update((all) => [...all.slice(0, at), timer, ...all.slice(at)]);
              setRemoved(null);
              setTarget(`[data-timer="${CSS.escape(timer.id)}"] button`);
            }}
          >
            Take it back
          </button>
        </p>
      )}

      {presets.length > 0 && (
        <div role="group" aria-label="Start a timer" className="mt-4 flex flex-wrap gap-2">
          {presets.map((p) => (
            <Button key={p.label} variant="secondary" disabled={!ready} aria-label={`Start ${p.label}, ${spanText(p.minutes * 60000)}`} onClick={() => start(p.label, p.minutes * 60000)} className="max-w-full">
              {p.label} <span className="ms-1 font-normal text-muted-foreground">{spanText(p.minutes * 60000)}</span>
            </Button>
          ))}
        </div>
      )}
      <form noValidate onSubmit={own} aria-label="A timer of your own" className="mt-3 flex flex-wrap items-center gap-2">
        <Input ref={nameField} aria-label="Name" size="lg" maxLength={60} autoComplete="off" placeholder={namePlaceholder} value={label} onChange={(e) => setLabel(e.target.value)} className="min-w-0 flex-1 basis-full @min-[27rem]:basis-40" />
        <NumberField ref={minutesField} aria-label="Minutes" size="lg" min={1} max={1440} value={minutes} onValueChange={setMinutes} suffix="min" locale="en-US" className="w-40 flex-none @min-[27rem]:pointer-fine:w-36" />
        <Button type="submit" size="lg" disabled={!ready} className="ms-auto">
          Start
        </Button>
      </form>

      <p role="status" className="sr-only">
        {said}
      </p>
      <p role="alert" className="sr-only">
        {ringing.length ? `Done: ${ringing.map((t) => t.label).join(", ")}` : ""}
      </p>
      {/* Any press unlocks it, and the bell joins in at its next stroke. */}
      {sound && bell.blocked && <p className="mt-3 text-[13px] leading-relaxed font-medium">The browser keeps this page silent until you press something on it.</p>}
      <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">{storageKey === null ? "Closing the page clears the timers." : !ready || kept ? (sound ? "Keep the page open to hear the bell. The timers go on without it." : "The timers go on when the page is closed.") : "This browser won’t remember the timers, so closing the page clears them."}</p>
    </section>
  );
}

export default NamedTimers;
