"use client";
/** @registry part-of="template-conference" */
/** The visitor's own two days: the ribbon they weave, what they picked, every clash with ways out of it. */
import { useRef } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Lanyard } from "./cloth";
import type { Conference, Session } from "./conference-data";
import { dayLabel, otherTime, readIn, startOf, toIcs, type Clash } from "./conference-utils";

export interface MyDaysProps {
  conf: Conference;
  picked: Session[];
  /** Clashes nobody has decided about yet. */
  clashes: Clash[];
  /** Pairs the visitor chose to see half of each of. */
  halves: Clash[];
  zone: string;
  onOpen: (s: Session) => void;
  onToggle: (s: Session) => void;
  /** Swap one session for its other sitting. */
  onMove: (from: Session, to: Session) => void;
  onHalf: (c: Clash) => void;
  onRoute: (ids: string[]) => void;
  onClear: () => void;
  ticketsHref: string;
  /** Closes the sheet this sits in, when it does. */
  onLeave?: () => void;
  /** Announced here too when a dialog holds this: the page behind it is silent. */
  said?: string;
}

export function saveIcs(conf: Conference, picked: Session[]) {
  const url = URL.createObjectURL(new Blob([toIcs(conf, picked, Date.now())], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${conf.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-")}-${conf.year}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A button whose words may take two lines. */
const WRAPS = "h-auto! min-h-8 py-1.5 text-left whitespace-normal [overflow-wrap:anywhere] pointer-coarse:min-h-11";

function ClashNote({ clash, conf, picked, onToggle, onMove, onHalf }: { clash: Clash } & Pick<MyDaysProps, "conf" | "picked" | "onToggle" | "onMove" | "onHalf">) {
  const { a, b } = clash;
  const moves = [a, b].map((s) => ({ s, to: otherTime(s, conf.sessions, picked) })).filter((m): m is { s: Session; to: Session } => m.to !== null);
  return (
    <li className="border-l-4 border-(--clash) py-1 pl-4">
      <p className="text-[15px] leading-[22px]">
        <strong>{a.title}</strong> and <strong>{b.title}</strong> overlap by {clash.minutes} minutes.
      </p>
      <div className="mt-2.5 grid grid-cols-1 justify-items-start gap-2 [&>button]:max-w-full">
        {moves.map(({ s, to }) => (
          <Button key={to.id} variant="primary" className={WRAPS} onClick={() => onMove(s, to)}>
            Move “{s.title}” to {dayLabel(to.day, conf.locale, { weekday: "long" })} {to.start}
          </Button>
        ))}
        <Button variant="secondary" className={WRAPS} onClick={() => onToggle(b)}>
          Keep “{a.title}”
        </Button>
        <Button variant="secondary" className={WRAPS} onClick={() => onToggle(a)}>
          Keep “{b.title}”
        </Button>
        <Button variant="secondary" onClick={() => onHalf(clash)}>
          See half of each
        </Button>
      </div>
    </li>
  );
}

export function MyDays({ conf, picked, clashes, halves, zone, onOpen, onToggle, onMove, onHalf, onRoute, onClear, ticketsHref, onLeave, said }: MyDaysProps) {
  const root = useRef<HTMLDivElement>(null);
  // Most buttons here disappear once pressed. Focus then stays in the schedule instead of falling back to the page.
  const keep =
    <A extends unknown[]>(act: (...args: A) => void) =>
    (...args: A) => {
      act(...args);
      requestAnimationFrame(() => {
        if (root.current && !root.current.contains(document.activeElement)) root.current.focus({ preventScroll: true });
      });
    };
  const frame = { ref: root, tabIndex: -1, role: "group", "aria-label": "Your schedule", className: "grid grid-cols-[52px_minmax(0,1fr)] gap-x-5 outline-none" };

  const live = said !== undefined && (
    <p role="status" className="sr-only">
      {said}
    </p>
  );

  if (!picked.length)
    return (
      <div {...frame}>
        {live}
        <Lanyard conf={conf} picked={picked} className="w-[52px]" />
        <div>
          <p className="text-[15px] leading-6 text-pretty">Nothing picked yet, so your lanyard is plain cloth. Add sessions with the plus, or start from one of these and change it.</p>
          <div className="mt-4 grid justify-items-start gap-2">
            {conf.routes.map((r) => (
              <Button key={r.name} variant="secondary" size="lg" onClick={() => keep(onRoute)(r.sessions)}>
                {r.name}
              </Button>
            ))}
          </div>
        </div>
      </div>
    );

  return (
    <div {...frame}>
      {live}
      <Lanyard conf={conf} picked={picked} className="w-[52px]" />
      <div className="min-w-0">
        {clashes.length > 0 && (
          <ul aria-label="Clashes" className="mb-6 grid grid-cols-1 gap-5">
            {clashes.map((c) => (
              <ClashNote key={c.key} clash={c} conf={conf} picked={picked} onToggle={keep(onToggle)} onMove={keep(onMove)} onHalf={keep(onHalf)} />
            ))}
          </ul>
        )}
        {conf.days.map((day) => {
          const mine = picked.filter((s) => s.day === day);
          return (
            <section key={day} className="mb-5">
              <h3 className="text-[15px] leading-6 font-bold">{dayLabel(day, conf.locale)}</h3>
              {mine.length === 0 && <p className="text-[14px] leading-5 text-muted-foreground">Nothing yet</p>}
              <ul>
                {mine.map((s) => {
                  const half = halves.find((h) => h.b.id === s.id);
                  const r = readIn(s.day, startOf(s), conf.timeZone, zone);
                  // Half of each: change rooms in the middle of the overlap, but never before the second one starts.
                  const change = half ? readIn(s.day, Math.round((startOf(half.b) + half.minutes / 2) / 5) * 5, conf.timeZone, zone) : null;
                  return (
                    <li key={s.id} className="grid grid-cols-[44px_minmax(0,1fr)_32px] items-start gap-x-2 border-b border-border py-2">
                      <span className="pt-px text-[14px] leading-5 tabular-nums">{r.time}</span>
                      <div className="min-w-0">
                        <button type="button" onClick={() => onOpen(s)} aria-haspopup="dialog" className={cn("max-w-full cursor-pointer rounded-sm text-left text-[15px] leading-5 font-semibold underline-offset-4 hover:underline", focusRing)}>
                          {s.title}
                        </button>
                        <p className="flex items-center gap-1.5 text-[13.5px] leading-5 text-muted-foreground">
                          <span aria-hidden="true" className="size-2.5 flex-none" style={{ background: `var(--room-${conf.rooms.findIndex((x) => x.id === s.room)})` }} />
                          <span className="min-w-0">
                            {conf.rooms.find((x) => x.id === s.room)?.name}
                            {r.shift !== 0 && `, ${r.shift > 0 ? "next" : "previous"} day`}
                          </span>
                        </p>
                        {half && change && (
                          <p className="text-[13.5px] leading-5 text-muted-foreground">
                            Leave “{half.a.title}” at {change.time}
                          </p>
                        )}
                      </div>
                      <button type="button" aria-label={`Take out ${s.title}`} onClick={() => keep(onToggle)(s)} className={cn("-mt-1 inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground hover:bg-foreground hover:text-background pointer-coarse:size-10", focusRing)}>
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" className="size-3.5">
                          <path d="m4 4 8 8M12 4l-8 8" />
                        </svg>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        <div className="flex flex-wrap gap-2">
          <a href={ticketsHref} onClick={onLeave} className={cn("inline-flex h-9 items-center rounded-[3px] bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 pointer-coarse:h-11", focusRing)}>
            Choose a ticket
          </a>
          <Button variant="secondary" size="lg" onClick={() => saveIcs(conf, picked)}>
            Save to calendar
          </Button>
          <Button variant="ghost" size="lg" onClick={() => keep(onClear)()}>
            Start over
          </Button>
        </div>
      </div>
    </div>
  );
}
