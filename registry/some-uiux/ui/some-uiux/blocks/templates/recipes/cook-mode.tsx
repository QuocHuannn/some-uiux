"use client";
/** @registry part-of="template-recipes" */
/*
 * Cooking: one step at a time in letters you can read from the sink, buttons you can hit with a knuckle, and the hob
 * with its timers. The arrow keys turn the steps too.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Hob, type RingState } from "./pan";
import type { Kitchen, Recipe, Step } from "./recipes-data";
import { batchesOf, clockText, minutesText, plain, schedule, stepWords, type Units, type Words } from "./recipes-utils";
import { useFocusAfter } from "./use-focus-after";
import { useAwake, type Alarm, type Cooking, type KitchenTimer } from "./use-kitchen";

export const DISPLAY = "font-(family-name:--display) font-bold tracking-[-0.02em]";

export function Say({ words }: { words: Words }) {
  return words.map((w, i) =>
    typeof w === "string" ? (
      w
    ) : (
      <strong key={i} className="font-semibold text-(--amount)">
        {w.strong}
      </strong>
    ),
  );
}

const HEAT = ["off", "low", "medium", "high"] as const;
/** The rings as they are at a step: the last heat set on each, and the pan once something has gone into it. */
export function ringsAt(k: Kitchen, r: Recipe, step: number): Record<string, RingState> {
  const out: Record<string, RingState> = {};
  for (const ring of k.rings) {
    const used = r.steps.slice(0, step + 1).filter((s) => s.place === ring.id || s.allOff);
    if (used.some((s) => s.place === ring.id)) out[ring.id] = { recipe: r, step: step + 1, heat: used.reduce<number>((h, s) => (s.allOff ? 0 : (s.heat ?? h)), 0) };
  }
  return out;
}

export interface CookModeProps {
  kitchen: Kitchen;
  recipe: Recipe;
  cooking: Cooking;
  /** Epoch ms. */
  now: number;
  units: Units;
  /** The bell. It belongs to the page, so it also rings while somebody looks at another recipe. */
  alarm: Alarm;
  /** False when the browser will not remember the timers. */
  kept: boolean;
  onChange: (next: (old: Cooking) => Cooking) => void;
  /** Look at something else; the timers go on. */
  onLeave: () => void;
  /** Dinner is served, or given up. */
  onEnd: (finished: boolean) => void;
}

export function CookMode({ kitchen: k, recipe: r, cooking: c, now, units, alarm, kept, onChange, onLeave, onEnd }: CookModeProps) {
  const title = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const focusSoon = useFocusAfter();
  const at = Math.min(Math.max(c.step, 0), r.steps.length - 1);
  const s = r.steps[at]!;
  const last = at === r.steps.length - 1;
  const [aloud, setAloud] = useState(false);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
  const words = useMemo(() => stepWords(r, s, c.people, units), [r, s, c.people, units]);

  const done = c.timers.filter((t) => t.ends <= now);
  const awake = useAwake(true);

  const go = (to: number) => {
    if (to < 0 || to >= r.steps.length) return;
    alarm.unlock();
    onChange((o) => ({ ...o, step: to }));
    focusSoon(() => title.current);
  };
  const turn = useRef((by: number) => go(at + by));
  useEffect(() => {
    turn.current = (by) => go(at + by);
  });
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!by || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || (e.target instanceof Element && e.target.closest('[role="dialog"],[role="alertdialog"]'))) return;
      e.preventDefault();
      turn.current(by);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  useEffect(() => {
    if (!aloud || !canSpeak) return;
    const say = new SpeechSynthesisUtterance(`${plain(words)} ${s.look ?? ""} ${s.safe ? plain(stepWords(r, s, c.people, units, s.safe)) : ""}`);
    say.lang = "en-GB";
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(say);
    return () => window.speechSynthesis.cancel();
  }, [aloud, canSpeak, words, r, s, c.people, units]);

  const batches = batchesOf(r, s, c.people);
  const runs = s.timer ? (c.runs[s.timer.id] ?? 0) : 0;
  const running = s.timer && c.timers.find((t) => t.id === s.timer!.id);
  const unset = s.after && !c.runs[s.after] ? r.steps.find((x) => x.timer?.id === s.after)?.timer : undefined;
  const waiting = s.after ? c.timers.find((t) => t.id === s.after && t.ends > now) : undefined;

  const start = (step: Step) => {
    const t = step.timer!;
    alarm.unlock();
    onChange((o) => {
      const run = (o.runs[t.id] ?? 0) + 1;
      const timer: KitchenTimer = { id: t.id, label: t.label, place: t.place ?? step.place, ends: Date.now() + t.minutes * 60000, total: t.minutes * 60000, batch: batches > 1 ? [Math.min(run, batches), batches] : undefined };
      return { ...o, timers: [...o.timers.filter((x) => x.id !== t.id), timer], runs: { ...o.runs, [t.id]: run } };
    });
    // The button that was pressed is replaced by the timer it started.
    focusSoon(() => list.current?.querySelector<HTMLElement>(`[data-timer="${t.id}"] button`));
  };
  const more = (id: string) => onChange((o) => ({ ...o, timers: o.timers.map((t) => (t.id === id ? { ...t, ends: Math.max(t.ends, Date.now()) + 60000, total: (t.ends <= Date.now() ? 0 : t.total) + 60000 } : t)) }));
  const stop = (id: string) => {
    onChange((o) => ({ ...o, timers: o.timers.filter((t) => t.id !== id) }));
    focusSoon(() => list.current?.querySelector<HTMLElement>("button") ?? title.current);
  };

  const rings = ringsAt(k, r, at);
  for (const t of c.timers) {
    // Of two on one ring, the hob shows the one that is over first.
    const ring = t.place ? rings[t.place] : undefined;
    if (ring && (ring.left === undefined || t.ends < (c.timers.find((x) => x.place === t.place && x !== t)?.ends ?? Infinity))) Object.assign(ring, { left: (t.ends - now) / t.total, done: t.ends <= now });
  }
  const plan = schedule(r, c.people);
  const toGo = Math.max(...plan.slice(at).flatMap((p) => [p.to, p.rings ?? 0])) - plan[at]!.from;
  const soonest = (place: string) => {
    const t = c.timers.filter((x) => x.place === place).sort((a, b) => a.ends - b.ends)[0];
    return t && (t.ends <= now ? "done" : clockText((t.ends - now) / 1000));
  };
  const sorted = [...c.timers].sort((a, b) => a.ends - b.ends);

  return (
    <div className="flex min-h-[max(100%,100dvh)] flex-col bg-(--hob) text-(--hob-ink)">
      <header className="mx-auto flex w-full max-w-[84rem] flex-wrap items-center gap-x-5 gap-y-2 px-4 pt-3 @min-[44rem]/rings:px-10 @min-[44rem]/rings:pt-5">
        <p className={cn(DISPLAY, "me-auto text-[17px]")}>
          {r.name} <span className="font-sans text-[15px] font-normal tracking-normal">for {c.people}</span>
        </p>
        <Button variant="secondary" size="lg" onClick={onLeave}>
          Other recipes
        </Button>
        <span className="rounded-[min(9px,calc(var(--radius,1rem)*99))] bg-background">
        <ConfirmPopover align="end" title="Stop cooking this?" description={c.timers.length ? "The timers stop too, and nothing will ring." : "You’ll have to begin again at the first step."} confirmLabel="Stop cooking" cancelLabel="Go on" pendingLabel="Stopping" doneLabel="Stopped" resultDuration={0} onConfirm={() => undefined} onDone={() => onEnd(false)}>
          Stop
        </ConfirmPopover>
        </span>
      </header>

      <div className="mx-auto grid w-full max-w-[84rem] flex-1 content-start gap-x-14 gap-y-5 px-4 pt-3 pb-6 @min-[44rem]/rings:px-10 @min-[60rem]/rings:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] @min-[60rem]/rings:content-center">
        <div className="min-w-0 @min-[60rem]/rings:col-start-2 @min-[60rem]/rings:row-start-1">
          <Hob kitchen={k} people={c.people} rings={rings} className={cn("mx-auto", k.rings.length > 1 ? "max-w-[17rem] @min-[44rem]/rings:max-w-[34rem] @min-[60rem]/rings:max-w-none" : "max-w-[12rem] @min-[44rem]/rings:max-w-[24rem]")} />
          <div className="mt-1 flex text-center text-[14px] @min-[44rem]/rings:text-[15px]">
            {k.rings.map((ring) => (
              <p key={ring.id} className="flex-1">
                {ring.name}: <strong className="font-semibold">{HEAT[rings[ring.id]?.heat ?? 0]}</strong>
                {soonest(ring.id) && <span className="tabular-nums @min-[60rem]/rings:hidden">, {soonest(ring.id)}</span>}
              </p>
            ))}
          </div>
        </div>

        {/* Under the step on a phone, until something is done: then it goes first. */}
        <div className={cn("min-w-0 @min-[60rem]/rings:col-start-2 @min-[60rem]/rings:row-start-2 @min-[60rem]/rings:order-none", !done.length && "order-last")}>
          <ul ref={list} aria-label="Timers" className="grid gap-2">
            {sorted.map((t) => {
              const over = t.ends <= now;
              const ago = Math.floor((now - t.ends) / 60000);
              return (
                <li key={t.id} data-timer={t.id} className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[min(14px,calc(var(--radius,1rem)*99))] py-2 ps-4 pe-2", over ? "bg-(--alarm) text-(--alarm-ink) [--ring:var(--alarm-ink)]" : "bg-background text-foreground")}>
                  <span className={cn(DISPLAY, "w-[4.6ch] text-[26px] leading-none tabular-nums")}>{over ? "Done" : clockText((t.ends - now) / 1000)}</span>
                  <span className="min-w-0 flex-1 text-[15px] leading-snug">
                    {t.label}
                    {t.batch && `, batch ${t.batch[0]} of ${t.batch[1]}`}
                    {over && ago > 0 && `, ${minutesText(ago)} ago`}
                  </span>
                  <span className="flex gap-1.5">
                    <button type="button" onClick={() => more(t.id)} aria-label={`One more minute for ${t.label}`} className={cn("h-11 cursor-pointer rounded-[min(10px,calc(var(--radius,1rem)*99))] px-3 text-[15px] font-semibold", over ? "bg-(--alarm-ink)/15 hover:bg-(--alarm-ink)/25" : "bg-muted hover:bg-accent", focusRing)}>
                      +1 min
                    </button>
                    <button type="button" onClick={() => stop(t.id)} aria-label={`${over ? "Turn off" : "Stop"} the timer for ${t.label}`} className={cn("h-11 cursor-pointer rounded-[min(10px,calc(var(--radius,1rem)*99))] px-3 text-[15px] font-semibold", over ? "bg-(--alarm-ink) text-(--alarm)" : "bg-muted hover:bg-accent", focusRing)}>
                      {over ? "OK" : "Stop"}
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
          <p role="alert" className="sr-only">
            {done.map((t) => `${t.label}: time is up.`).join(" ")}
          </p>
          {alarm.blocked && (
            <Button size="lg" className="mt-2 w-full" onClick={alarm.unlock}>
              Turn the bell on
            </Button>
          )}
        </div>

        <div className="min-w-0 @min-[60rem]/rings:col-start-1 @min-[60rem]/rings:row-span-2 @min-[60rem]/rings:row-start-1 @min-[60rem]/rings:self-center">
          <p className="text-[15px]">
            Step {at + 1} of {r.steps.length}. {last ? `The last one.${c.timers.some((t) => t.ends > now) ? " Finishing stops the timers." : ""}` : `About ${minutesText(Math.max(1, Math.round(toGo)))} to go.`}
          </p>
          <h1 ref={title} tabIndex={-1} className="mt-2 text-[25px] leading-[1.28] font-medium text-pretty outline-none @min-[44rem]/rings:text-[34px] @min-[76rem]/rings:text-[38px]">
            <Say words={words} />
          </h1>
          {batches > 1 && (
            <p className="mt-3 text-[17px] leading-relaxed">
              They don’t all fit. {batches} batches, {Math.ceil(((r.dishes.find((d) => d.place === s.place) ?? r.dishes[0]!).piece!.per * c.people) / batches)} at a time.
            </p>
          )}
          {s.look && <p className="mt-3 max-w-[46ch] text-[17px] leading-relaxed">Ready when: {s.look.charAt(0).toLowerCase() + s.look.slice(1)}</p>}
          {s.safe && (
            <p className="mt-4 max-w-[50ch] border-s-4 border-(--caution) ps-4 text-[16px] leading-relaxed">
              <Say words={stepWords(r, s, c.people, units, s.safe)} />
            </p>
          )}
          {waiting && (
            <p className="mt-4 text-[16px] leading-relaxed font-semibold">
              Wait for {waiting.label.toLowerCase()}: {clockText((waiting.ends - now) / 1000)}.
            </p>
          )}
          {unset && <p className="mt-4 text-[16px] leading-relaxed">You didn’t time “{unset.label.toLowerCase()}”. Check that it’s done first.</p>}
          {s.timer && !running && (
            <button type="button" onClick={() => start(s)} className={cn(DISPLAY, "mt-5 h-16 w-full cursor-pointer rounded-[min(16px,calc(var(--radius,1rem)*99))] bg-(--timer) px-5 text-[19px] text-(--timer-ink) transition-transform active:scale-[.985] motion-reduce:transition-none @min-[44rem]/rings:w-auto", focusRing)}>
              {runs > 0 && runs < batches ? `Batch ${runs + 1} of ${batches}: ${s.timer.minutes} min` : `${runs ? "Start again" : "Start"} ${s.timer.minutes} min`}
            </button>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 z-10 border-t border-(--well-edge) bg-(--hob)">
        <div className="mx-auto grid w-full max-w-[84rem] grid-cols-[1fr_2fr] gap-3 px-4 py-3 @min-[44rem]/rings:px-10">
          <button type="button" onClick={() => go(at - 1)} aria-disabled={at === 0} className={cn("h-[4.5rem] cursor-pointer rounded-[min(16px,calc(var(--radius,1rem)*99))] border-2 border-(--hob-ink) text-[18px] font-semibold aria-disabled:cursor-default aria-disabled:opacity-45", focusRing)}>
            Back
          </button>
          <button type="button" onClick={() => (last ? onEnd(true) : go(at + 1))} className={cn(DISPLAY, "h-[4.5rem] cursor-pointer rounded-[min(16px,calc(var(--radius,1rem)*99))] bg-(--hob-ink) text-[21px] text-(--hob)", focusRing)}>
            {last ? "Dinner’s ready" : "Next"}
          </button>
        </div>
        <div className="mx-auto flex w-full max-w-[84rem] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 pb-3 text-[13.5px] @min-[44rem]/rings:px-10">
          <p>
            {awake === "on" ? "The screen stays on while you’re here." : awake === "off" ? "This browser may turn the screen off. The timers go on." : ""} {kept ? "Keep the page open to hear the bell. If it closes, the timers stay right." : "This browser won’t remember the timers: keep the page open."}
          </p>
          {canSpeak && <Switch checked={aloud} onCheckedChange={setAloud} label="Read steps aloud" />}
        </div>
      </div>
    </div>
  );
}
