/** @registry part-of="template-clinic-booking" */
/**
 * One bench: a cushion for every stretch of the day, the animals that already have one, and buttons on the free ones.
 * The hero draws it large and slides it; the day view wraps it. Both are the same bench, so what you see is the book.
 */
import type { CSSProperties, KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Animal, Belongings, type Look, type Sitter } from "./animals";
import type { Booked, ClinicWords, Kind, Practice } from "./clinic-booking-data";
import { clock, minutes, neighbours, seatState, sitterFor, type Bench, type Seat, type Wish } from "./clinic-booking-utils";

export interface BenchRowProps {
  practice: Practice;
  words: ClinicWords;
  booked: readonly Booked[];
  bench: Bench;
  wish: Wish;
  now: { day: string; minute: number } | null;
  /** The seat that is offered or chosen on this bench. */
  seat: Seat | null;
  /** The visitor's animal: a full drawing once the seat is theirs, an outline while it is only offered. */
  mine: Sitter;
  ghost?: boolean;
  /** Leave it out for a bench that is only looked at. */
  onPick?: (seat: Seat) => void;
  /** The visitor's current seat, while they look for another one. */
  held?: Seat | null;
  /** The one seat Tab stops at; the arrow keys go to the others. */
  stop?: Seat | null;
  /** Names the bench for a screen reader, where no heading does. */
  label?: string;
  /** Cushions on one line when the bench wraps on a phone. Default: it never wraps. */
  wrap?: number;
  className?: string;
  style?: CSSProperties;
}

/** "a dog before you, nobody after", from whoever sits on the two sides. */
export function besideLine(p: Practice, w: ClinicWords, booked: readonly Booked[], bench: Bench, at: number, length: number): string {
  const name = (x: Booked | undefined) => (x ? (p.kinds.find((k) => k.id === x.kind)?.a ?? w.someone) : w.nobody);
  const [a, b] = neighbours(booked, bench, at, length);
  if (!a && !b) return w.alone;
  if (a && b && a.kind === b.kind) return w.both(name(a));
  return `${w.before(name(a))}, ${w.after(name(b))}`;
}

/** Arrow keys walk the free seats of everything inside `root`, in reading order; Home and End go to the ends. With `press` each one is also pressed. */
export function walkSeats(e: KeyboardEvent<HTMLElement>, root: HTMLElement | null, press = false) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -Infinity, End: Infinity }[e.key];
  const seats = [...(root?.querySelectorAll<HTMLElement>("button[data-su-seat]") ?? [])];
  const at = seats.indexOf(e.target as HTMLElement);
  if (step === undefined || at < 0) return;
  e.preventDefault();
  const next = seats[Math.min(seats.length - 1, Math.max(0, at + step))];
  if (press) next?.click();
  next?.focus({ preventScroll: press });
}

/** No two carriers in a row are the same colour. */
const CARRIERS = ["#e3643f", "#8d9a45", "#cfd6d4"];

const PLATE = "relative z-10 mx-auto mt-2 block w-fit rounded-[5px] px-1.5 py-0.5 text-center text-[length:var(--plate,13px)] leading-tight tabular-nums";

export function BenchRow({ practice: p, words: w, booked, bench, wish, now, seat, mine, ghost, onPick, held, stop, label, wrap = Infinity, className, style }: BenchRowProps) {
  const length = wish.service.minutes;
  const count = Math.round((bench.to - bench.from) / p.unit);
  const kindOf = (id: string): Kind | undefined => p.kinds.find((k) => k.id === id);
  const on = seat && seat.day === bench.day && seat.who === bench.who && seat.at >= bench.from && seat.at < bench.to ? seat : null;

  // Time runs left to right on every page, like the clock times under it.
  return (
    <div dir="ltr" role={label ? "group" : undefined} aria-label={label} className={cn("grid items-end", className)} style={style}>
      {Array.from({ length: count }, (_, i) => {
        const at = bench.from + i * p.unit;
        const s = seatState(booked, bench, at, length, wish.quiet, now);
        const chosen = !!on && at >= on.at && at < on.at + length;
        // Which of its own cushions this is: the animal sits on the first, what they carry on the second.
        const nth = s.is === "taken" ? Math.floor((at - Math.max(bench.from, minutes(s.by.time))) / p.unit) : -1;
        const long = s.is === "taken" && s.by.minutes >= p.unit * 2;
        // The long dog needs its second cushion on the same line.
        const dog = long && s.is === "taken" && kindOf(s.by.kind)?.sitters.includes("dachshund") && (i - nth) % wrap !== wrap - 1;
        const isHeld = !!held && held.day === bench.day && held.who === bench.who && at >= held.at && at < held.at + length;
        // Whoever has the cushion next to the chosen one looks over.
        const look: Look = on && at < on.at && at + p.unit * 2 >= on.at ? 1 : on && at >= on.at + length && at < on.at + length + p.unit * 2 ? -1 : 0;
        const time = clock(at);
        const mark = s.is === "taken" ? (kindOf(s.by.kind)?.a ?? w.someone) : null;
        const heldHere = isHeld && at === held?.at;

        return (
          <div key={at} data-state={chosen ? "chosen" : s.is} className="group/seat relative min-w-0">
            <div className="relative h-(--animal,7rem)">
              {nth === 0 && s.is === "taken" && (
                <Animal
                  sitter={sitterFor(s.by, kindOf(s.by.kind), !!dog)}
                  look={look}
                  className={cn("absolute bottom-0 left-1/2 h-full max-w-none", dog ? "left-full -translate-x-1/2" : "-translate-x-1/2")}
                  style={{ "--wait": `${(at * 37) % 5200}ms`, "--carrier": CARRIERS[(at / p.unit) % CARRIERS.length] } as CSSProperties}
                />
              )}
              {nth === 1 && !dog && <Belongings className="absolute bottom-0 left-1/2 h-full -translate-x-1/2" />}
              {heldHere && !chosen && <Animal sitter={mine} className="absolute bottom-0 left-1/2 h-full -translate-x-1/2" />}
              {chosen && at === on.at && <Animal key={ghost ? "ghost" : "seated"} sitter={mine} ghost={ghost} className={cn("absolute bottom-0 left-1/2 h-full -translate-x-1/2", !ghost && "su-vet-sit")} />}
              {chosen && at === on.at + p.unit && !ghost && <Belongings className="absolute bottom-0 left-1/2 h-full -translate-x-1/2" />}
            </div>
            {/* The cushion, and the frame it lies on. */}
            <div
              className={cn(
                "relative mx-[3%] h-(--pad,14px) rounded-[5px] bg-(--cushion) transition-[background-color,translate] duration-(--su-dur) before:absolute before:inset-x-1.5 before:top-[3px] before:h-[2px] before:rounded-full before:bg-(--cushion-lit)",
                chosen && "bg-(--cushion-on) before:bg-white/40",
                s.is === "past" && "opacity-45",
              )}
            />
            <div className="h-1.5 bg-(--frame)" />
            <div className="flex h-(--legs,14px) justify-between px-[8%]">
              <span className={cn("w-1.5 bg-(--frame)", i % 3 !== 0 && "invisible")} />
              <span className={cn("w-1.5 bg-(--frame)", i % 3 !== 2 && i !== count - 1 && "invisible")} />
            </div>
            {s.is === "free" && onPick && !heldHere ? (
              <button
                type="button"
                data-su-seat={time}
                data-su-who={bench.who}
                tabIndex={stop === undefined || (stop?.day === bench.day && stop.who === bench.who && stop.at === at) ? 0 : -1}
                data-su-quiet={s.quiet || undefined}
                aria-pressed={!!on && at === on.at}
                onClick={() => onPick({ day: bench.day, who: bench.who, at })}
                aria-label={`${time}, ${s.quiet ? "" : `${w.noNeighbour}, `}${besideLine(p, w, booked, bench, at, length)}`}
                className={cn("peer absolute inset-0 z-20 cursor-pointer rounded-[8px]", focusRing)}
              />
            ) : (
              <span className="sr-only">
                {time} {isHeld ? w.now : chosen ? w.you : s.is === "taken" ? `${w.taken}, ${mark}` : s.is === "short" ? w.short(length) : s.is === "past" ? w.gone : ""}
              </span>
            )}
            <span
              aria-hidden="true"
              className={cn(
                PLATE,
                "transition-[background-color,color] duration-(--su-dur-fast)",
                chosen || heldHere
                  ? "bg-foreground font-semibold text-(--wall)"
                  : s.is === "free" && s.quiet && onPick
                    ? "bg-(--plate-bg) font-semibold text-(--plate-ink) peer-hover:bg-foreground peer-hover:text-(--wall)"
                    : s.is === "free" && onPick
                      ? "font-semibold ring-1 ring-foreground/45 ring-inset peer-hover:bg-foreground peer-hover:text-(--wall)"
                      : "text-(--wall-muted)",
                s.is === "past" && "line-through",
              )}
            >
              {heldHere && !chosen ? w.now : time}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** What stands between two benches, with the name of whoever the next one belongs to. */
export const Plant = ({ name, className }: { name?: string; className?: string }) => (
  <svg viewBox="0 0 160 240" aria-hidden="true" className={cn("block overflow-visible", className)}>
    <path d="M80 176C74 120 52 78 18 62c-6 34 14 84 62 114zM80 176c6-64 34-104 66-116 6 40-14 90-66 116zM78 178C66 110 70 50 86 8c24 40 22 110-8 170z" fill="var(--leaf)" />
    <path d="M80 176C70 130 50 96 24 70m56 106c8-50 30-84 58-108M79 176c-4-60 0-110 8-150" fill="none" stroke="var(--leaf-line)" strokeWidth="3" strokeLinecap="round" />
    <path d="M40 172h80l-9 62c-1 4-3 6-7 6H56c-4 0-6-2-7-6z" fill="var(--pot)" />
    <path d="M36 166h88v16H36z" fill="var(--pot-lit)" />
    {name && (
      <text x="80" y="214" textAnchor="middle" fontSize={name.length > 6 ? 17 : 21} fontWeight="700" fill="#17201f" className="font-(family-name:--display)">
        {name}
      </text>
    )}
  </svg>
);
