"use client";
/** @registry part-of="template-guesthouse" */
/* The quilt: a strip for each room, a patch for each night. Strips lie across a wide page and hang down a narrow one; the markup is the same, the grid turns. */
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import type { BlockId, House, Piece, Room } from "./guesthouse-data";
import { addDays, closedOn, dayText, isFree, isWeekend, nightsBetween, rateOn, type Book } from "./guesthouse-utils";

/* ── Patches ── */

const L = (o1: number, i2: number, o2: number) => `M${i2} ${o1}H${o2}V${o2}H${o1}V${i2}H${i2}Z`;
const STAR = Array.from({ length: 16 }, (_, i) => {
  const a = (i * Math.PI) / 8 - Math.PI / 2;
  const r = i % 2 ? 12.5 : 22.5;
  return `${(24 + r * Math.cos(a)).toFixed(1)} ${(24 + r * Math.sin(a)).toFixed(1)}`;
}).join("L");
/** What lies on the ground cloth: the first path in the first cloth, the second in the other. */
const BLOCK: Record<BlockId, [string, string]> = {
  geese: ["M1 1L23 12L1 23ZM25 1L47 12L25 23ZM25 25L47 36L25 47Z", "M1 25L23 36L1 47Z"],
  pinwheel: ["M24 24L1 1H24ZM24 24L47 47H24Z", "M24 24L47 1V24ZM24 24L1 47V24Z"],
  cabin: [`${L(12, 30, 35)}${L(6, 36, 41)}${L(0, 42, 48)}`, "M18 18H30V30H18Z"],
  star: [`M${STAR}Z`, "M24 15L33 24L24 33L15 24Z"],
  petals: ["M0 0Q24 0 24 24Q0 24 0 0ZM48 48Q24 48 24 24Q48 24 48 48Z", "M48 0Q48 24 24 24Q24 0 48 0ZM0 48Q0 24 24 24Q24 48 0 48Z"],
  nine: ["M0 0H16V16H0ZM32 0H48V16H32ZM16 16H32V32H16ZM0 32H16V48H0ZM32 32H48V48H32Z", "M21 21H27V27H21Z"],
  diamond: ["M24 2L46 24L24 46L2 24Z", "M24 13L35 24L24 35L13 24Z"],
  steps: ["M0 0H12V12H24V24H36V36H48V48H36V36H24V24H12V12H0Z", "M24 0H36V12H48V24H36V12H24ZM0 24H12V36H24V48H12V36H0Z"],
};

export function Patch({ room, weekend, className }: { room: Pick<Room, "quilt">; weekend?: boolean; className?: string }) {
  const { block, ground, pieces } = room.quilt;
  const [one, other] = BLOCK[block];
  return (
    <svg viewBox="0 0 48 48" preserveAspectRatio="none" aria-hidden="true" className={cn("block size-full", className)}>
      <rect width="48" height="48" fill={ground[weekend ? 1 : 0]} />
      {block === "cabin" && <path d="M18 12V30M12 18H30M12 6V36M6 12H36M6 0V42M0 6H42" stroke="#000" strokeOpacity=".2" strokeWidth=".8" fill="none" />}
      <path d={one} fill={pieces[0]} />
      <path d={other} fill={pieces[1]} />
      {/* The quilting itself: small stitches through all layers. */}
      <path d="M3 3H45V45H3ZM3 24H45M24 3V45" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth=".9" strokeDasharray="1.8 1.6" />
    </svg>
  );
}

/** Cloth with some loft to it, over a patch. */
export const PUFF = "after:pointer-events-none after:absolute after:inset-0 after:shadow-[inset_0_0_9px_rgb(20_10_40/0.28),inset_1px_1px_1px_rgb(255_255_255/0.35)] after:content-['']";

/* ── The quilt ── */

export interface QuiltProps {
  book: Book;
  /** Undefined while the book is being read: every patch waits. */
  ready: boolean;
  /** First night on the quilt. */
  start: string;
  count: number;
  /** Stitched round. */
  pieces: readonly Piece[];
  /** Tacked round: the nights somebody has now, while they choose others. */
  mine?: readonly Piece[];
  money: (n: number) => string;
  onPress: (room: string, day: string) => void;
  /** Turns to the nights before or after. */
  onTurn: (by: -1 | 1) => void;
}

const AT_ROOM = "[grid-column:calc(var(--r)+2)] @min-[44rem]/cp:[grid-row:calc(var(--r)+2)]";
const at = (n: number, r: number, c = 1) => ({ "--n": n, "--r": r, "--c": c }) as CSSProperties;

export function Quilt({ book, ready, start, count, pieces, mine = [], money, onPress, onTurn }: QuiltProps) {
  const h: House = book.house;
  const root = useRef<HTMLDivElement>(null);
  const days = Array.from({ length: count }, (_, i) => addDays(start, i));
  const firstFree = days.find((d) => h.rooms.some((r) => isFree(book, r.id, d)));
  const [spot, setSpot] = useState<{ room: string; day: string } | null>(null);
  const chosen = pieces[0];
  const shown = (s: { room: string; day: string } | null | undefined) => (s && days.includes(s.day) ? s : null);
  const stop = shown(spot) ?? shown(chosen && { room: chosen.room, day: chosen.from }) ?? { room: h.rooms.find((r) => firstFree && isFree(book, r.id, firstFree))?.id ?? h.rooms[0]!.id, day: firstFree ?? start };
  const wantFocus = useRef(false);
  useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    root.current?.querySelector<HTMLElement>('[data-patch][tabindex="0"]')?.focus();
  });

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const cells = root.current?.querySelectorAll<HTMLElement>("[data-patch]");
    // Down a narrow page the nights run downwards, so the arrows swap.
    const down = !!cells?.[1] && cells[1].getBoundingClientRect().top > cells[0]!.getBoundingClientRect().top + 4;
    const night: Record<string, number> = down ? { ArrowDown: 1, ArrowUp: -1 } : { ArrowRight: 1, ArrowLeft: -1 };
    const room: Record<string, number> = down ? { ArrowRight: 1, ArrowLeft: -1 } : { ArrowDown: 1, ArrowUp: -1 };
    let { day } = stop;
    let r = h.rooms.findIndex((x) => x.id === stop.room);
    if (e.key in night) day = addDays(day, night[e.key]!);
    else if (e.key in room) r = Math.min(h.rooms.length - 1, Math.max(0, r + room[e.key]!));
    else if (e.key === "Home") day = start;
    else if (e.key === "End") day = days.at(-1)!;
    else return;
    e.preventDefault();
    if (day < days[0]!) {
      if (days[0]! <= book.now.day) return;
      onTurn(-1);
    } else if (day > days.at(-1)!) {
      if (day > addDays(book.now.day, h.ahead - 1)) return;
      onTurn(1);
    }
    wantFocus.current = true;
    setSpot({ room: h.rooms[r]!.id, day });
  };

  const frame = (list: readonly Piece[], render: (p: Piece, i: number, whole: boolean) => ReactNode) =>
    list.map((p, i) => {
      const s = Math.max(0, nightsBetween(start, p.from));
      const e = Math.min(count, nightsBetween(start, p.to));
      const r = h.rooms.findIndex((x) => x.id === p.room);
      if (e <= s || r < 0) return null;
      return (
        <div key={`${p.room}${p.from}${p.to}`} aria-hidden="true" style={at(s, r, e - s)} className={cn("pointer-events-none relative z-2 [grid-row:calc(var(--n)+2)/span_var(--c)] @min-[44rem]/cp:[grid-column:calc(var(--n)+2)/span_var(--c)]", AT_ROOM)}>
          {render(p, i, addDays(start, count) >= p.to)}
        </div>
      );
    });

  return (
    <div
      ref={root}
      role="group"
      aria-label="Nights by room. Arrow keys move, Enter picks."
      onKeyDown={onKeyDown}
      style={{ "--days": count, "--rooms": h.rooms.length } as CSSProperties}
      className="relative grid grid-cols-[3.3rem_repeat(var(--rooms),minmax(0,1fr))] gap-x-[7px] [--head:7.5rem] @min-[44rem]/cp:grid-cols-[var(--head)_repeat(var(--days),minmax(0,1fr))] @min-[60rem]/cp:[--head:10.5rem] @min-[44rem]/cp:gap-x-0 @min-[44rem]/cp:gap-y-[8px]"
    >
      {/* The cloth the strips are sewn onto, with its binding. */}
      <div aria-hidden="true" className="absolute top-13 right-[-7px] bottom-[-7px] left-[3.3rem] rounded-[6px] bg-(--binding) shadow-[0_18px_30px_-14px_rgb(30_15_0/0.55)] @min-[44rem]/cp:top-[3.1rem] @min-[44rem]/cp:right-[-10px] @min-[44rem]/cp:bottom-[-10px] @min-[44rem]/cp:left-[calc(var(--head)-0.6rem)]" />

      {days.map((day, n) => {
        const on = pieces.some((p) => day >= p.from && day < p.to);
        const shut = closedOn(h, day);
        return (
          <div
            key={day}
            style={at(n, 0)}
            title={shut?.why}
            className={cn(
              "relative col-start-1 flex items-center justify-start text-[13px] leading-tight whitespace-nowrap [grid-row:calc(var(--n)+2)] @min-[44rem]/cp:row-start-1 @min-[44rem]/cp:h-13 @min-[44rem]/cp:justify-center @min-[44rem]/cp:pb-2 @min-[44rem]/cp:text-center @min-[60rem]/cp:text-[14px] @min-[44rem]/cp:[grid-column:calc(var(--n)+2)]",
              isWeekend(day) ? "font-semibold" : "font-normal",
            )}
          >
            <span>
              <span className="@min-[44rem]/cp:block">{dayText(day, h.locale, { weekday: "short" })}</span> <span className={cn("tabular-nums", on && "underline decoration-2 underline-offset-4")}>{Number(day.slice(8)) === 1 || n === 0 ? <><span className="hidden @min-[44rem]/cp:inline">{dayText(day, h.locale, { day: "numeric", month: "short" })}</span><span className="@min-[44rem]/cp:hidden">{Number(day.slice(8))}</span></> : Number(day.slice(8))}</span>
              {(Number(day.slice(8)) === 1 || n === 0) && <span className="block @min-[44rem]/cp:hidden">{dayText(day, h.locale, { month: "short" })}</span>}
            </span>
          </div>
        );
      })}

      {h.rooms.map((room, r) => (
        <div key={room.id} role="group" aria-label={`${room.name}, sleeps ${room.sleeps}`} className="contents">
          <a
            href={`#room-${room.id}`}
            style={at(0, r)}
            className={cn(
              "relative z-1 row-start-1 mb-[-6px] grid h-[3.9rem] min-w-0 place-content-center rounded-[14px_14px_10px_10px/20px_20px_10px_10px] bg-(--pillow) px-1 text-center text-[12px] leading-[1.15] text-(--pillow-ink) shadow-[inset_0_-6px_10px_rgb(40_30_90/0.13),inset_0_2px_3px_rgb(255_255_255/0.9),0_2px_5px_rgb(30_15_0/0.25)] outline-offset-2 focus-visible:z-3 focus-visible:outline-2 focus-visible:outline-(--ring) @min-[44rem]/cp:me-[-4px] @min-[44rem]/cp:mb-0 @min-[44rem]/cp:h-auto @min-[44rem]/cp:justify-start @min-[44rem]/cp:justify-items-start @min-[44rem]/cp:rounded-[22px_12px_12px_22px/16px_12px_12px_16px] @min-[44rem]/cp:px-3.5 @min-[44rem]/cp:text-start @min-[44rem]/cp:text-[14.5px] @min-[60rem]/cp:px-5 @min-[60rem]/cp:text-[16px]",
              AT_ROOM,
              "@min-[44rem]/cp:[grid-column:1]",
            )}
          >
            <span className="font-semibold">{room.short ?? room.name}</span>
            <span className="hidden text-[13px] text-(--pillow-soft) @min-[60rem]/cp:block"><span className="whitespace-nowrap">Sleeps {room.sleeps},</span> <span className="whitespace-nowrap">from {money(room.rate.week)}</span></span>
          </a>
          {days.map((day, n) => {
            const free = ready && isFree(book, room.id, day);
            const on = pieces.some((p) => p.room === room.id && day >= p.from && day < p.to);
            const shut = closedOn(h, day);
            const weekend = isWeekend(day);
            const price = money(rateOn(h, room, day));
            return (
              <button
                key={day}
                type="button"
                data-patch={`${room.id} ${day}`}
                tabIndex={stop.room === room.id && stop.day === day ? 0 : -1}
                aria-pressed={on}
                aria-disabled={!free || undefined}
                aria-label={`${room.short ?? room.name}, ${dayText(day, h.locale, { weekday: "long", day: "numeric", month: "long" })}, ${!ready ? "reading" : free ? price : shut ? "closed" : "taken"}`}
                onFocus={() => setSpot({ room: room.id, day })}
                onClick={() => free && onPress(room.id, day)}
                style={at(n, r)}
                className={cn(
                  "group relative aspect-square min-w-0 outline-none [grid-row:calc(var(--n)+2)] @min-[44rem]/cp:[grid-column:calc(var(--n)+2)]",
                  AT_ROOM,
                  "focus-visible:z-3 focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--ring)",
                  free ? cn("cursor-pointer", PUFF) : "cursor-default bg-(--batting) shadow-[inset_0_3px_7px_rgb(40_20_0/0.24)]",
                )}
              >
                {free ? (
                  <>
                    <Patch room={room} weekend={weekend} />
                    <span className="absolute inset-x-[7%] bottom-[8%] z-1 hidden rounded-[4px] bg-(--pillow) py-0.5 text-center text-[13px] leading-none font-semibold text-(--pillow-ink) tabular-nums group-hover:block group-focus-visible:block @max-[44rem]/cp:text-[11px]">{price}</span>
                  </>
                ) : (
                  <svg viewBox="0 0 48 48" aria-hidden="true" className={cn("block size-full", !ready && "animate-pulse")}>
                    <path d="M20 21L28 27M28 21L20 27" stroke="var(--tack)" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      ))}

      {frame(mine, () => (
        <span className="absolute inset-[3px] border-2 border-dotted border-(--thread) shadow-[0_0_0_2px_var(--casing),inset_0_0_0_2px_var(--casing)]" />
      ))}
      {frame(pieces, (p, i, whole) => (
        <span key={`${p.from}${p.to}`} className="su-cp-sew absolute inset-0">
          <span className="absolute inset-[-5px] rounded-[7px] border-[9px] border-(--casing) @max-[44rem]/cp:inset-[-4px] @max-[44rem]/cp:border-[7px]" />
          <span className="absolute inset-[-2px] rounded-[5px] border-[3px] border-dashed border-(--thread)" />
          {whole && i === pieces.length - 1 && (
            <svg viewBox="0 0 90 40" className="absolute -right-[66px] -bottom-[21px] hidden w-[74px] overflow-visible @min-[44rem]/cp:block">
              <path d="M6 14C18 40 34 2 46 22S62 30 66 24" fill="none" stroke="var(--casing)" strokeWidth="6" strokeLinecap="round" />
              <path d="M6 14C18 40 34 2 46 22S62 30 66 24" fill="none" stroke="var(--thread)" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M62 27L98 8" stroke="var(--casing)" strokeWidth="6" strokeLinecap="round" />
              <path d="M62 27L98 8" stroke="#e8edf3" strokeWidth="3" strokeLinecap="round" />
              <path d="M64.5 25.6L69 23.2" stroke="var(--casing)" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          )}
        </span>
      ))}
    </div>
  );
}
