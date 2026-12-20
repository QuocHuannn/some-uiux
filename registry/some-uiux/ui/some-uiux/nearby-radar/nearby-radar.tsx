"use client";
/* Adapted from kyh/uicapsule (MIT, © 2023 Kaiyu Hsu) content/airdrop-radar/airdrop-radar.tsx @bbef4bc. */

/**
 * NearbyRadar: send something to a person close by. Pulses spread from you in the middle and the people found pop in
 * around the rings. Tap one and a progress ring wraps their picture while the others dim; it closes into a tick when the
 * file has gone. Tap the same person again while it sends to cancel. A real transfer plugs in through `send` (with an
 * AbortSignal); without it the send is simulated for demos.
 *
 * Changes from the source: any people and positions, a real async `send` with cancel and failure, buttons that stay
 * focusable while busy (aria-disabled, not disabled), names that say what a press will do, one polite status line,
 * pulses that stop off screen and in a hidden tab, a responsive square stage, our own glyph and avatars, theme tokens,
 * and reduced motion (still rings, no pop; the progress ring still fills because it carries information).
 */

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, MotionStyle } from "@/lib/some-uiux/motion";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface NearbyPerson {
  id: string;
  name: string;
  /** Picture inside the 52px circle. Default: initials. */
  avatar?: ReactNode;
  /** Classes for the 52px circle (fill and ink), e.g. "bg-muted text-foreground". Default: the primary colour behind initials. */
  tone?: string;
  /** Where on the radar, in degrees clockwise from 12 o'clock. Default: spread evenly. */
  angle?: number;
  /** Distance from you, 0 (centre) to 1 (edge). Default: alternates 0.62 and 0.78. */
  distance?: number;
}

export type NearbyPhase = "sending" | "sent" | "failed";

export interface NearbyRadarProps {
  people: NearbyPerson[];
  /** The real transfer. Resolve when it is done, reject on failure; stop when the signal aborts (a second tap). */
  send?: (person: NearbyPerson, signal: AbortSignal) => Promise<void>;
  /** Milliseconds the ring takes to go round: the simulated send's length, or an estimate for `send`. */
  duration?: number;
  /** What is being sent, for the status line ("3 photos"). */
  what?: string;
  /** Your mark in the middle (initials, an icon). */
  you?: ReactNode;
  /** Heading over the radar. */
  title?: string;
  /** Milliseconds the tick (or the failure) stays before the radar is ready again. */
  hold?: number;
  onSent?: (person: NearbyPerson) => void;
  /** The status line while nobody is picked, from how many are around and `what`. Use it to say devices instead of people. */
  idleText?: (count: number, what: string) => string;
  /** Read the status line out (polite). Turn off when several radars share a page. */
  announce?: boolean;
  className?: string;
  style?: CSSProperties;
}

const R = 26;

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

export function NearbyRadar({ people, send, duration = 1900, what = "this", you = "You", title = "Share nearby", hold = 2000, onSent, idleText = (count, w) => `${count} ${count === 1 ? "person" : "people"} nearby. Choose who gets ${w}.`, announce = true, className, style }: NearbyRadarProps) {
  const [job, setJob] = useState<{ id: string; phase: NearbyPhase; run: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const { live, reduced } = useLive(stageRef);
  const abort = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const runRef = useRef(0);
  const titleId = useId();

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      abort.current?.abort();
    },
    [],
  );

  // A person who leaves the list mid-send ends it (state derived during render, the clean-up below).
  if (job !== null && !people.some((p) => p.id === job.id)) setJob(null);
  // Whenever no job is showing, nothing may still be in flight: a late answer is ignored and the transfer aborted.
  useEffect(() => {
    if (job !== null) return;
    runRef.current++;
    abort.current?.abort();
    clearTimeout(timer.current);
  }, [job]);

  const finish = (run: number, person: NearbyPerson, phase: "sent" | "failed") => {
    if (run !== runRef.current) return;
    setJob({ id: person.id, phase, run });
    if (phase === "sent") onSent?.(person);
    timer.current = setTimeout(() => run === runRef.current && setJob(null), hold);
  };

  const press = (person: NearbyPerson) => {
    if (job && job.id === person.id && job.phase === "sending") {
      runRef.current++;
      abort.current?.abort();
      clearTimeout(timer.current);
      setJob(null);
      return;
    }
    // A failed send can be tried again at once on the same person; anything else waits for the radar to be free.
    if (job && !(job.phase === "failed" && job.id === person.id)) return;
    clearTimeout(timer.current);
    const run = ++runRef.current;
    const ctrl = new AbortController();
    abort.current = ctrl;
    setJob({ id: person.id, phase: "sending", run });
    if (send) {
      send(person, ctrl.signal).then(
        () => !ctrl.signal.aborted && finish(run, person, "sent"),
        () => !ctrl.signal.aborted && finish(run, person, "failed"),
      );
    } else {
      timer.current = setTimeout(() => finish(run, person, "sent"), duration);
    }
  };

  const busyWith = job ? people.find((p) => p.id === job.id) : undefined;
  const status = busyWith
    ? job!.phase === "sending"
      ? `Sending ${what} to ${busyWith.name}…`
      : job!.phase === "sent"
        ? `Sent to ${busyWith.name}`
        : `Couldn’t send to ${busyWith.name}. Try again.`
    : people.length === 0
      ? "Looking for people nearby…"
      : idleText(people.length, what);

  return (
    <section data-slot="nearby-radar" aria-labelledby={titleId} className={cn("flex w-full max-w-[420px] flex-col gap-3 rounded-[28px] border border-border bg-card p-4 text-card-foreground shadow-sm", className)} style={style}>
      <MotionStyle />
      <h3 id={titleId} className="flex items-center justify-center gap-2 text-sm font-semibold">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 text-primary" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          <circle cx="5" cy="8" r="1.6" fill="currentColor" stroke="none" />
          <path d="M8.2 5.2a4 4 0 0 1 0 5.6M10.6 3a7.2 7.2 0 0 1 0 10" />
        </svg>
        {title}
      </h3>
      <div ref={stageRef} data-live={live ? "true" : "false"} className="relative aspect-square w-full overflow-hidden rounded-[22px] bg-muted/50 [container-type:inline-size]">
        <svg viewBox="-100 -100 200 200" aria-hidden="true" className="absolute inset-0 size-full text-foreground">
          {[28, 48, 68, 88].map((r) => (
            <circle key={r} r={r} fill="none" stroke="currentColor" strokeOpacity={r === 88 ? 0.16 : 0.08} strokeWidth={r === 88 ? 1.4 : 0.6} strokeDasharray={r === 88 ? "0.1 3.4" : undefined} strokeLinecap="round" />
          ))}
        </svg>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 size-[20%] rounded-full border border-primary/45"
            style={
              reduced
                ? { transform: `translate(-50%, -50%) scale(${1.9 + i * 1.3})`, opacity: 0.35 - i * 0.1 }
                : { animation: `su-radar-pulse 3600ms ${EASE.out} ${i * 1200}ms infinite backwards`, animationPlayState: live ? "running" : "paused", ["--su-radar-reach" as string]: 5 }
            }
          />
        ))}
        <div className="absolute top-1/2 left-1/2 grid size-[19%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-card shadow-sm ring-1 ring-border">
          <span className="grid size-[76%] place-items-center rounded-full border border-primary text-[clamp(11px,3.6cqi,15px)] font-semibold text-primary">{you}</span>
        </div>
        {people.map((person, i) => {
          const angle = ((person.angle ?? -130 + (360 / Math.max(1, people.length)) * i) * Math.PI) / 180;
          const dist = (person.distance ?? (i % 2 ? 0.78 : 0.62)) * 44;
          const phase = job?.id === person.id ? job.phase : null;
          const dimmed = job !== null && job.id !== person.id;
          const locked = dimmed || phase === "sent";
          const name = phase === "sending" ? `Cancel sending to ${person.name}` : phase === "sent" ? `Sent to ${person.name}` : phase === "failed" ? `Send to ${person.name} again` : `Send to ${person.name}`;
          const stroke = phase === "failed" ? "stroke-red-500" : phase === "sent" ? "stroke-emerald-500" : "stroke-primary";
          return (
            <button
              key={person.id}
              type="button"
              aria-label={name}
              aria-disabled={locked || undefined}
              onClick={() => !locked && press(person)}
              className={cn("absolute flex w-[88px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-2xl p-1", focusRing, locked ? "cursor-default" : "cursor-pointer")}
              style={{ left: `${(50 + Math.sin(angle) * dist).toFixed(3)}%`, top: `${(50 - Math.cos(angle) * dist).toFixed(3)}%` }}
            >
              <span
                className="flex flex-col items-center gap-1"
                style={{ opacity: dimmed ? 0.4 : 1, transform: dimmed ? "scale(0.92)" : "none", transition: `opacity ${MOTION.slow}ms ${EASE.out}, transform ${MOTION.glide}ms ${EASE.glide}`, animation: reduced ? undefined : `su-radar-arrive ${MOTION.pop}ms ${EASE.pop} ${300 + i * 160}ms backwards` }}
              >
                <span className="relative grid size-[60px] place-items-center">
                  <svg viewBox="0 0 60 60" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
                    {phase ? (
                      <circle
                        key={`${job!.run}`}
                        cx="30"
                        cy="30"
                        r={R + 2}
                        fill="none"
                        className={cn(stroke, "transition-[stroke] duration-200")}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * (R + 2)}
                        style={{
                          strokeDashoffset: phase === "sending" ? 2 * Math.PI * (R + 2) * 0.04 : 0,
                          animation: phase === "sending" ? `su-radar-fill ${duration}ms ${EASE.inOut} both` : undefined,
                          ["--su-radar-c" as string]: `${2 * Math.PI * (R + 2)}`,
                          transition: `stroke-dashoffset ${MOTION.base}ms ${EASE.out}`,
                        }}
                      />
                    ) : null}
                  </svg>
                  <span className={cn("relative grid size-[52px] place-items-center overflow-hidden rounded-full text-[15px] font-semibold", person.tone ?? (person.avatar ? "" : "bg-primary text-primary-foreground"))}>
                    {person.avatar ?? initialsOf(person.name)}
                    {phase === "sent" ? (
                      <span className="absolute inset-0 grid place-items-center bg-emerald-600 text-white" style={reduced ? undefined : { animation: `su-m-confirm ${MOTION.travel}ms ${EASE.out} backwards` }}>
                        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m3.5 8.5 3 3 6-7" />
                        </svg>
                      </span>
                    ) : null}
                  </span>
                </span>
                <span className="max-w-full truncate text-[12px] font-medium text-muted-foreground">{phase === "sending" ? "Sending…" : phase === "sent" ? "Sent" : phase === "failed" ? "Not sent" : person.name}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p aria-live={announce ? "polite" : undefined} className={cn("min-h-5 text-center text-sm", job?.phase === "failed" ? "text-red-600 dark:text-red-400" : job?.phase === "sent" ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground")}>
        {status}
      </p>
    </section>
  );
}
