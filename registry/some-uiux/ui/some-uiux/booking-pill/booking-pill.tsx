"use client";

/**
 * BookingPill: a reservation flow in one floating pill. Closed it is a single button; opened it reshapes itself for
 * each step (party size, a day strip you drag or step through, a grid of start times, a ticket to check and confirm,
 * then the booked state). The outline glides from one step's size to the next while the new step's content slides
 * in from the side it came from. Availability and booking are your functions; dates are ISO strings throughout.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, Odometer, type SpringHandle } from "@/lib/some-uiux/motion";
import { SPRING, releaseVelocity, rubberBand, springEasing } from "@/lib/some-uiux/motion-utils";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Button } from "@/components/ui/some-uiux/button";

export type BookingStep = "closed" | "party" | "day" | "time" | "ticket" | "done";

export interface Booking {
  /** ISO day, e.g. "2027-05-08". */
  day: string;
  /** Start as 24-hour "HH:MM". */
  time: string;
  party: number;
}

export interface BookingPillProps {
  /** Printed on the ticket. */
  venue: string;
  /** A smaller line under the venue on the ticket (room, court, street). */
  venueLine?: string;
  /** The strip opens on this ISO day ("2027-05-03"); take it from data, never from the clock during render. */
  firstDay: string;
  /** How many days the strip offers. */
  days?: number;
  /** 24-hour "HH:MM" start times, earliest first. */
  times?: string[];
  /** Answers whether a slot can be booked. Without it every slot is open. */
  isOpen?: (slot: Booking) => boolean;
  /** Chosen first when free; otherwise the closest free time. */
  preferredTime?: string;
  minParty?: number;
  maxParty?: number;
  defaultParty?: number;
  /** Words for the party count: [one, many], e.g. ["player", "players"]. */
  partyNoun?: [one: string, many: string];
  /** Makes the booking. When it resolves the pill shows the done line; when it rejects the ticket stays with the message. */
  onConfirm?: (booking: Booking) => Promise<void> | void;
  onStepChange?: (step: BookingStep) => void;
  /** Display clock only; data stays "HH:MM". Defaults to the locale's clock. */
  hourCycle?: 12 | 24;
  locale?: string;
  /** Text of the closed pill, also the name of the group. */
  label?: string;
  className?: string;
}

const STEP_ORDER: BookingStep[] = ["closed", "party", "day", "time", "ticket", "done"];
const DEFAULT_TIMES = Array.from({ length: 12 }, (_, i) => `${String(10 + i).padStart(2, "0")}:00`);
const CHIP = 48;
const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function addDays(iso: string, n: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y ?? 2027, (m ?? 1) - 1, (d ?? 1) + n));
  return dt.toISOString().slice(0, 10);
}
const asDate = (iso: string) => new Date(`${iso}T12:00:00Z`);

function localeCycle(locale: string): 12 | 24 {
  try {
    const h = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
    return h === "h11" || h === "h12" ? 12 : 24;
  } catch {
    return 12;
  }
}

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("size-4", className)} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const BACK = "M15 6l-6 6 6 6";
const NEXT = "M9 6l6 6-6 6";
const MINUS = "M6 12h12";
const PLUS = "M12 6v12M6 12h12";
const CALENDAR = "M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z";
const CHECK = "M5 12.5l4.5 4.5L19 7.5";

/** A round icon button in the pill. */
function Round({ label, d, onClick, disabled, solid, buttonRef }: { label: string; d: string; onClick: () => void; disabled?: boolean; solid?: boolean; buttonRef?: (el: HTMLButtonElement | null) => void }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none",
        solid ? "bg-primary text-primary-foreground hover:bg-primary/90" : "text-foreground hover:bg-muted",
        focusRing,
      )}
    >
      <Icon d={d} />
    </button>
  );
}

export function BookingPill({
  venue,
  venueLine,
  firstDay,
  days = 14,
  times = DEFAULT_TIMES,
  isOpen,
  preferredTime = "19:00",
  minParty = 1,
  maxParty = 10,
  defaultParty = 2,
  partyNoun = ["person", "people"],
  onConfirm,
  onStepChange,
  hourCycle,
  locale = "en-US",
  label = "Reserve a slot",
  className,
}: BookingPillProps) {
  const cycle = hourCycle ?? localeCycle(locale);
  const reduced = useReducedMotion();
  const [step, setStep] = useState<BookingStep>("closed");
  const [party, setParty] = useState(clamp(defaultParty, minParty, maxParty));
  const [dayIndex, setDayIndex] = useState(0);
  const [time, setTime] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const dir = useRef<1 | -1>(1);
  const shellRef = useRef<HTMLDivElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const lastBox = useRef<{ w: number; h: number } | null>(null);
  const shownStep = useRef<BookingStep>("closed");
  const focusOnStep = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const fewerRef = useRef<HTMLButtonElement | null>(null);
  const moreRef = useRef<HTMLButtonElement | null>(null);
  const dayCount = Math.max(1, days);
  const date = addDays(firstDay, clamp(dayIndex, 0, dayCount - 1));

  const free = useCallback((d: string, t: string) => (isOpen ? isOpen({ day: d, time: t, party }) : true), [isOpen, party]);
  const freeTimes = times.filter((t) => free(date, t));
  const dayFull = (i: number) => times.every((t) => !free(addDays(firstDay, i), t));

  const fmtTime = (t: string) => {
    const m = toMinutes(t);
    const h = Math.floor(m / 60);
    const mm = String(m % 60).padStart(2, "0");
    return cycle === 24 ? `${String(h).padStart(2, "0")}:${mm}` : `${h % 12 === 0 ? 12 : h % 12}:${mm} ${h < 12 ? "AM" : "PM"}`;
  };
  const fmtDay = (iso: string, opts: Intl.DateTimeFormatOptions) => dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), asDate(iso));
  const noun = (n: number) => (n === 1 ? partyNoun[0] : partyNoun[1]);

  const STEP_WORDS: Record<BookingStep, string> = {
    closed: label,
    party: "Party size",
    day: "Choose a day",
    time: "Choose a start time",
    ticket: "Check your booking",
    done: "Booked",
  };

  const go = (next: BookingStep) => {
    dir.current = STEP_ORDER.indexOf(next) >= STEP_ORDER.indexOf(step) ? 1 : -1;
    if (next === "time") {
      // Keep the chosen time if it is still free, else the preferred one, else the closest free time.
      const pool = times.filter((t) => free(date, t));
      const keep = time && pool.includes(time) ? time : pool.includes(preferredTime) ? preferredTime : (pool.slice().sort((a, b) => Math.abs(toMinutes(a) - toMinutes(preferredTime)) - Math.abs(toMinutes(b) - toMinutes(preferredTime)))[0] ?? null);
      setTime(keep);
    }
    if (next !== "ticket") setError(null);
    setStep(next);
    if (next !== "closed") setAnnounce(STEP_WORDS[next]);
    onStepChange?.(next);
  };

  const back = () => {
    const i = STEP_ORDER.indexOf(step);
    if (step === "done" || i <= 0) return;
    go(STEP_ORDER[i - 1] ?? "closed");
  };

  // After each step change: glide the outline from the last size and slide the new content in; then focus the step's
  // main control (registered by the face through `focusOnStep`).
  useLayoutEffect(() => {
    const face = faceRef.current;
    const shell = shellRef.current;
    if (!face || !shell) return;
    const box = { w: face.offsetWidth, h: face.offsetHeight };
    // Only a real step change moves focus and animates: never the first mount (the page must not pull focus into the
    // pill on load) and never a repeated effect run for the same step.
    const changed = shownStep.current !== step;
    shownStep.current = step;
    const prev = changed ? lastBox.current : null;
    lastBox.current = box;
    if (changed) focusOnStep.current?.focus({ preventScroll: true });
    if (!prev || reduced) {
      shell.style.width = `${box.w}px`;
      shell.style.height = `${box.h}px`;
      if (prev && reduced) face.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" });
      return;
    }
    const w = Math.max(prev.w, box.w);
    const h = Math.max(prev.h, box.h);
    const inset = (b: { w: number; h: number }) => `inset(${h - b.h}px ${(w - b.w) / 2}px 0px round ${Math.min(28, b.h / 2)}px)`;
    shell.style.width = `${w}px`;
    shell.style.height = `${h}px`;
    const glide = springEasing(SPRING.glide);
    const anim = shell.animate([{ clipPath: inset(prev) }, { clipPath: inset(box) }], { duration: glide.ms, easing: glide.css });
    const done = () => {
      shell.style.width = `${box.w}px`;
      shell.style.height = `${box.h}px`;
    };
    anim.onfinish = done;
    anim.oncancel = done;
    face.animate(
      [
        { opacity: 0, transform: `translateX(${dir.current * 14}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: 260, delay: 60, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" },
    );
    return () => anim.cancel();
  }, [step, reduced]);

  // The outline follows size changes inside a step too (an error line, the pending label).
  useEffect(() => {
    const face = faceRef.current;
    const shell = shellRef.current;
    if (!face || !shell || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (shell.getAnimations().length) return;
      lastBox.current = { w: face.offsetWidth, h: face.offsetHeight };
      shell.style.width = `${face.offsetWidth}px`;
      shell.style.height = `${face.offsetHeight}px`;
    });
    ro.observe(face);
    return () => ro.disconnect();
  }, [step]);

  const confirm = async () => {
    if (!time || pending) return;
    setPending(true);
    setError(null);
    try {
      await (onConfirm ? onConfirm({ day: date, time, party }) : new Promise<void>((r) => window.setTimeout(r, 900)));
      setPending(false);
      go("done");
      setAnnounce(`Booked: ${fmtDay(date, { weekday: "long", month: "long", day: "numeric" })} at ${fmtTime(time)}, ${party} ${noun(party)}`);
    } catch (e) {
      setPending(false);
      setError(e instanceof Error && e.message ? e.message : "That did not go through. Try again.");
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && step !== "closed" && step !== "done" && !pending) {
      e.preventDefault();
      back();
    }
  };

  const register = (el: HTMLElement | null) => {
    focusOnStep.current = el;
  };

  let face: ReactNode;
  if (step === "closed") {
    face = (
      <button ref={register} type="button" onClick={() => go("party")} className={cn("flex h-12 items-center gap-2.5 rounded-full pr-5 pl-4 text-[15px] font-medium", focusRing)}>
        <Icon d={CALENDAR} className="size-[18px]" />
        {label}
      </button>
    );
  } else if (step === "party") {
    face = (
      <div className="flex h-14 items-center gap-1 px-2.5">
        <Round label="Close" d={BACK} onClick={back} />
        <div role="group" aria-label="Party size" className="flex items-center gap-1">
          <Round
            label={`Fewer ${partyNoun[1]}`}
            d={MINUS}
            disabled={party <= minParty}
            buttonRef={(el) => {
              fewerRef.current = el;
            }}
            onClick={() => {
              const next = Math.max(minParty, party - 1);
              // The button is about to disable under the keyboard: hand focus to its partner first.
              if (next === minParty) moreRef.current?.focus();
              setParty(next);
            }}
          />
          <p aria-live="polite" className="flex w-[6.5rem] items-baseline justify-center gap-1.5 tabular-nums">
            <Odometer value={party} className="text-xl font-semibold" />
            <span className="text-sm text-muted-foreground">{noun(party)}</span>
          </p>
          <Round
            label={`More ${partyNoun[1]}`}
            d={PLUS}
            disabled={party >= maxParty}
            buttonRef={(el) => {
              moreRef.current = el;
            }}
            onClick={() => {
              const next = Math.min(maxParty, party + 1);
              if (next === maxParty) fewerRef.current?.focus();
              setParty(next);
            }}
          />
        </div>
        <Round label="Next, choose a day" d={NEXT} solid onClick={() => go("day")} buttonRef={register} />
      </div>
    );
  } else if (step === "day") {
    face = (
      <div className="w-[min(22rem,calc(100cqw-24px))] p-2.5">
        <div className="flex items-center gap-2">
          <Round label="Back to party size" d={BACK} onClick={back} />
          <div className="min-w-0 flex-1 text-center">
            <p id={titleId} className="truncate text-sm font-semibold">
              {fmtDay(date, { weekday: "long", month: "long", day: "numeric" })}
            </p>
            <p className="truncate text-xs text-muted-foreground">{freeTimes.length ? `${freeTimes.length} start ${freeTimes.length === 1 ? "time" : "times"} open` : "Nothing open this day"}</p>
          </div>
          <Round label="Next, choose a start time" d={NEXT} solid disabled={freeTimes.length === 0} onClick={() => go("time")} />
        </div>
        <DayStrip
          firstDay={firstDay}
          count={dayCount}
          index={dayIndex}
          onIndex={setDayIndex}
          full={dayFull}
          fmtDay={fmtDay}
          labelledBy={titleId}
          stripRef={register}
          onEnter={() => freeTimes.length > 0 && go("time")}
        />
      </div>
    );
  } else if (step === "time") {
    face = (
      <div className="w-[min(22rem,calc(100cqw-24px))] p-2.5">
        <div className="flex items-center gap-2">
          <Round label="Back to days" d={BACK} onClick={back} />
          <div className="min-w-0 flex-1 pr-11 text-center">
            <p className="truncate text-sm font-semibold">{fmtDay(date, { weekday: "short", month: "short", day: "numeric" })}</p>
            <p className="truncate text-xs text-muted-foreground">
              {party} {noun(party)} · {freeTimes.length} open
            </p>
          </div>
        </div>
        <TimeGrid times={times} free={(t) => free(date, t)} value={time} onValue={setTime} fmt={fmtTime} firstRef={register} />
        <Button className="mt-2.5 h-10 w-full rounded-full" disabled={!time} onClick={() => go("ticket")}>
          Check details
        </Button>
      </div>
    );
  } else if (step === "ticket") {
    face = (
      <div className="w-[min(21rem,calc(100cqw-24px))] p-4 pb-3">
        <p className="text-base font-semibold">{venue}</p>
        {venueLine && <p className="text-xs text-muted-foreground">{venueLine}</p>}
        <dl className="mt-3 grid grid-cols-3 gap-2">
          {[
            ["Day", fmtDay(date, { weekday: "short", month: "short", day: "numeric" })],
            ["Starts", time ? fmtTime(time) : ""],
            [partyNoun[1].charAt(0).toUpperCase() + partyNoun[1].slice(1), String(party)],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-[11px] text-muted-foreground">{k}</dt>
              <dd className="truncate text-sm font-medium tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <div aria-hidden="true" className="relative -mx-4 my-3 border-t border-dashed border-border before:absolute before:-top-2 before:-left-2 before:size-4 before:rounded-full before:bg-background after:absolute after:-top-2 after:-right-2 after:size-4 after:rounded-full after:bg-background" />
        {error && (
          <p role="alert" className="mb-2 text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        <div className="flex items-center gap-2">
          <Round label="Change start time" d={BACK} onClick={back} disabled={pending} />
          <Button className="h-10 flex-1 rounded-full" loading={pending} onClick={confirm} ref={register}>
            {error ? "Try again" : pending ? "Booking" : "Confirm booking"}
          </Button>
        </div>
      </div>
    );
  } else {
    face = (
      <div className="flex w-[min(20rem,calc(100cqw-24px))] items-center gap-3 p-3 pl-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950">
          <Icon d={CHECK} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">You&apos;re booked</p>
          <p className="text-xs text-pretty text-muted-foreground">
            {fmtDay(date, { weekday: "short", month: "short", day: "numeric" })} · {time ? fmtTime(time) : ""} · {party} {noun(party)}
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          className="rounded-full"
          ref={register}
          onClick={() => {
            setTime(null);
            go("closed");
          }}
        >
          Done
        </Button>
      </div>
    );
  }

  return (
    <div role="group" aria-label={`${label}, ${venue}`} onKeyDown={onKeyDown} className={cn("@container flex w-full justify-center", className)}>
      <div className="relative">
        <div
          ref={shellRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 rounded-[28px] border border-border bg-card/95 shadow-lg backdrop-blur-xl"
        />
        <div ref={faceRef} key={step} className="relative">
          {face}
        </div>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </div>
  );
}

/* ── Day strip ──────────────────────────────────────────────────────────────────────────────────────────────────── */

function DayStrip({
  firstDay,
  count,
  index,
  onIndex,
  full,
  fmtDay,
  labelledBy,
  stripRef,
  onEnter,
}: {
  firstDay: string;
  count: number;
  index: number;
  onIndex: (i: number) => void;
  full: (i: number) => boolean;
  fmtDay: (iso: string, o: Intl.DateTimeFormatOptions) => string;
  labelledBy: string;
  stripRef: (el: HTMLElement | null) => void;
  onEnter: () => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  const drag = useRef<{ id: number; x: number; from: number; moved: boolean; samples: { x: number; t: number }[] } | null>(null);
  const live = useRef({ onIndex, count });
  useEffect(() => {
    live.current = { onIndex, count };
  });
  const write = (p: number) => {
    if (track.current) track.current.style.transform = `translateX(${(-p * CHIP).toFixed(2)}px)`;
  };

  useLayoutEffect(() => {
    const sp = createSpring(index, { config: { stiffness: 260, damping: 32, rest: 0.002 }, onUpdate: write });
    spring.current = sp;
    sp.jump(index);
    return () => sp.stop();
    // Made once; later index changes go through `toIndex`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // An index set from a key or a tap: glide there.
  useEffect(() => {
    const sp = spring.current;
    if (sp && !drag.current && sp.target !== index) sp.set(index);
  }, [index]);

  const toIndex = (i: number, velocity?: number) => {
    const next = clamp(Math.round(i), 0, live.current.count - 1);
    live.current.onIndex(next);
    spring.current?.set(next, velocity === undefined ? undefined : { velocity });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const map: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageDown: 7, PageUp: -7 };
    if (e.key in map) toIndex(index + (map[e.key] ?? 0));
    else if (e.key === "Home") toIndex(0);
    else if (e.key === "End") toIndex(count - 1);
    else if (e.key === "Enter") onEnter();
    else return;
    e.preventDefault();
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || drag.current) return;
    const sp = spring.current;
    sp?.stop();
    const from = sp?.value ?? index;
    drag.current = { id: e.pointerId, x: e.clientX, from, moved: false, samples: [{ x: from, t: e.timeStamp }] };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 4) return;
    d.moved = true;
    let p = d.from - dx / CHIP;
    const max = live.current.count - 1;
    if (p < 0) p = -rubberBand(-p * CHIP, CHIP) / CHIP;
    else if (p > max) p = max + rubberBand((p - max) * CHIP, CHIP) / CHIP;
    spring.current?.jump(p);
    d.samples.push({ x: p, t: e.timeStamp });
    if (d.samples.length > 12) d.samples.shift();
    const near = clamp(Math.round(p), 0, max);
    if (near !== index) live.current.onIndex(near);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const pos = spring.current?.value ?? index;
    if (!d.moved) {
      // A tap on a day chip: the chip's offset from the centre, in chips.
      const box = e.currentTarget.getBoundingClientRect();
      toIndex(pos + (e.clientX - (box.left + box.width / 2)) / CHIP);
      return;
    }
    const v = releaseVelocity(d.samples, e.timeStamp) * 1000;
    toIndex(pos + clamp(v, -30, 30) * 0.15, v);
  };
  const onPointerCancel = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    toIndex(spring.current?.value ?? index);
  };

  const iso = addDays(firstDay, index);
  return (
    <div
      ref={stripRef}
      role="slider"
      tabIndex={0}
      aria-labelledby={labelledBy}
      aria-valuemin={0}
      aria-valuemax={count - 1}
      aria-valuenow={index}
      aria-valuetext={`${fmtDay(iso, { weekday: "long", month: "long", day: "numeric" })}${full(index) ? ", fully booked" : ""}`}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      className={cn("relative mt-2 h-14 cursor-grab touch-pan-y overflow-hidden rounded-2xl select-none active:cursor-grabbing", focusRing)}
    >
      <div aria-hidden="true" className="absolute top-1 bottom-1 left-1/2 w-11 -translate-x-1/2 rounded-xl bg-primary" />
      {/* The strip is a time axis: it runs left to right in every writing direction, as the drag and the arrow keys do. */}
      <div ref={track} aria-hidden="true" dir="ltr" className="absolute inset-y-0 left-[calc(50%-24px)] flex will-change-transform" style={{ transform: `translateX(${-index * CHIP}px)` }}>
        {Array.from({ length: count }, (_, i) => {
          const d = addDays(firstDay, i);
          const on = i === index;
          const isFull = full(i);
          return (
            <span key={d} className={cn("flex w-12 flex-col items-center justify-center leading-tight transition-colors duration-150 motion-reduce:transition-none", on ? "text-primary-foreground" : "text-muted-foreground")}>
              <span className="text-[11px]">{fmtDay(d, { weekday: "short" })}</span>
              <span className={cn("text-base font-semibold tabular-nums", isFull && "line-through decoration-1 opacity-70", !on && !isFull && "text-foreground")}>{fmtDay(d, { day: "numeric" })}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/* ── Time grid ──────────────────────────────────────────────────────────────────────────────────────────────────── */

function TimeGrid({ times, free, value, onValue, fmt, firstRef }: { times: string[]; free: (t: string) => boolean; value: string | null; onValue: (t: string) => void; fmt: (t: string) => string; firstRef: (el: HTMLElement | null) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const open = times.map((t, i) => (free(t) ? i : -1)).filter((i) => i >= 0);
  const current = value ? times.indexOf(value) : -1;
  const tabStop = current >= 0 ? current : (open[0] ?? -1);

  const move = (from: number, delta: number | "first" | "last") => {
    if (!open.length) return;
    let to: number | undefined;
    if (delta === "first") to = open[0];
    else if (delta === "last") to = open.at(-1);
    else {
      // Next free time in reading order, by one place or by a row of four.
      const step = Math.sign(delta);
      for (let i = from + delta; i >= 0 && i < times.length; i += step * (Math.abs(delta) === 4 ? 4 : 1)) {
        if (open.includes(i)) {
          to = i;
          break;
        }
      }
    }
    if (to === undefined) return;
    const t = times[to];
    if (t) onValue(t);
    refs.current[to]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const map: Record<string, number | "first" | "last"> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4, Home: "first", End: "last" };
    const d = map[e.key];
    if (d === undefined) return;
    e.preventDefault();
    move(i, d);
  };

  return (
    <div role="radiogroup" aria-label="Start time" className="mt-2 grid grid-cols-4 gap-1.5">
      {times.map((t, i) => {
        const ok = free(t);
        const on = t === value;
        return (
          <button
            key={t}
            ref={(el) => {
              refs.current[i] = el;
              if (i === tabStop) firstRef(el);
            }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-disabled={!ok || undefined}
            tabIndex={i === tabStop ? 0 : -1}
            onClick={() => ok && onValue(t)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "h-9 rounded-full border text-[13px] tabular-nums transition-colors duration-150 motion-reduce:transition-none",
              on ? "border-primary bg-primary font-medium text-primary-foreground" : ok ? "border-border bg-background hover:bg-muted" : "cursor-not-allowed border-transparent text-muted-foreground line-through decoration-1",
              focusRing,
            )}
          >
            {fmt(t)}
          </button>
        );
      })}
    </div>
  );
}
