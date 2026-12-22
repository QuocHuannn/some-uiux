"use client";
/** @registry part-of="template-conference" */
/**
 * One day of the programme. Wide: a loom, with a column of warp per room and time running down, where your thread goes
 * over what you picked and under what you skipped. Narrow: the same list in order. It is one list either way, sorted by
 * time, so the keyboard and a screen reader walk the day in order.
 */
import type { CSSProperties } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import type { Conference, Session, SessionKind } from "./conference-data";
import { endOf, inOrder, overlap, pickable, readIn, startOf } from "./conference-utils";

/** Pixels an hour takes on the loom: 45 minutes hold a time, two lines of title and a name. Shorter sessions stretch it. */
const HOUR = 156;
const TALLEST_HOUR = 440;
const GAP = 6;

export const KINDS: Record<Exclude<SessionKind, "break">, string> = { talk: "Talk", demo: "Demonstration", workshop: "Workshop", together: "Everyone together" };

export const Plus = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d={on ? "m3.5 8.5 3 3 6-7" : "M8 3v10M3 8h10"} />
  </svg>
);

export interface ProgrammeProps {
  conf: Conference;
  day: string;
  picked: Session[];
  /** Zone the times read in. */
  zone: string;
  /** Kinds to show; the others step back. Empty shows all. */
  kinds: string[];
  onToggle: (s: Session) => void;
  onOpen: (s: Session) => void;
}

export function Programme({ conf, day, picked, zone, kinds, onToggle, onOpen }: ProgrammeProps) {
  const sessions = inOrder(conf, conf.sessions.filter((s) => s.day === day));
  const mine = picked.filter((s) => s.day === day);
  const count = conf.rooms.length;
  const from = Math.floor(Math.min(...sessions.map(startOf)) / 30) * 30;
  const to = Math.max(...sessions.map(endOf));
  const shortest = Math.min(45, ...sessions.filter((s) => s.kind !== "break").map((s) => endOf(s) - startOf(s)));
  const hour = shortest < 45 ? Math.min(TALLEST_HOUR, Math.max(HOUR, (110 * 60) / shortest)) : HOUR;
  const y = (t: number) => ((t - from) / 60) * hour;
  const columnOf = (s: Session) => conf.rooms.findIndex((r) => r.id === s.room);
  const hours: number[] = [];
  for (let h = Math.ceil(from / 60) * 60; h < to; h += 60) hours.push(h);

  // The weft under the sessions: down the lane of one pick, across in the gap before the next, down again.
  const lane = (column: number) => `calc(${(column * 100) / count}% + 10px)`;
  const thread: CSSProperties[] = [];
  mine.forEach((s, i) => {
    const column = columnOf(s);
    const before = mine[i - 1];
    const at = y(startOf(s)) - GAP / 2 - 1;
    const back = before ? columnOf(before) : column;
    const top = before ? Math.min(y(endOf(before)) - GAP, at) : 0;
    thread.push({ left: lane(back), top, height: at + 4 - top, width: 4 });
    if (back !== column) thread.push({ left: lane(Math.min(back, column)), width: `calc(${(Math.abs(back - column) * 100) / count}% + 4px)`, top: at, height: 4 });
    thread.push({ left: lane(column), top: at, height: GAP + 2, width: 4 });
  });
  const last = mine[mine.length - 1];
  if (last) thread.push({ left: lane(columnOf(last)), top: y(endOf(last)) - GAP, bottom: 0, width: 4 });

  const shiftText = (n: number) => (n ? ` ${n > 0 ? "+" : "−"}${Math.abs(n)} day` : "");

  if (!sessions.length) return <p className="py-10 text-[17px] leading-7">Nothing is on this day yet.</p>;

  return (
    <div>
      <ul aria-label="Rooms" className="grid grid-cols-1 gap-x-1.5 gap-y-1 pb-3 @min-[56rem]/cf:sticky @min-[56rem]/cf:top-0 @min-[56rem]/cf:z-20 @min-[56rem]/cf:grid-cols-[repeat(var(--n),minmax(0,1fr))] @min-[56rem]/cf:bg-background @min-[56rem]/cf:pt-3 @min-[56rem]/cf:pl-16" style={{ "--n": count } as CSSProperties}>
        {conf.rooms.map((r, i) => (
          <li key={r.id} className="flex items-baseline gap-x-2 @min-[56rem]/cf:block @min-[56rem]/cf:border-t-4 @min-[56rem]/cf:pt-2" style={{ borderColor: `var(--room-${i})` }}>
            <span aria-hidden="true" className="size-3 flex-none self-center @min-[56rem]/cf:hidden" style={{ background: `var(--room-${i})` }} />
            <span className="min-w-0 text-[17px] leading-6 font-bold @min-[56rem]/cf:block">{r.name}</span>
            <span className="min-w-0 text-[14px] leading-5 text-muted-foreground @min-[56rem]/cf:block">{r.note}</span>
          </li>
        ))}
      </ul>

      <div className="@min-[56rem]/cf:flex @min-[56rem]/cf:pt-2.5">
        {/* The clock face of the loom. Each session says its own time, so this is for the eye only. */}
        <div aria-hidden="true" className="relative hidden w-16 flex-none @min-[56rem]/cf:block" style={{ height: y(to) }}>
          {hours.map((h) => {
            const r = readIn(day, h, conf.timeZone, zone);
            return (
              <p key={h} className="absolute left-0 -translate-y-1/2 text-[14px] leading-4 font-semibold tabular-nums" style={{ top: y(h) }}>
                {r.time}
                {r.shift !== 0 && <span className="block text-[12px] font-normal text-muted-foreground">{shiftText(r.shift).trim()}</span>}
              </p>
            );
          })}
        </div>

        <div className="relative min-w-0 flex-1 @min-[56rem]/cf:h-(--h)" style={{ "--h": `${y(to)}px`, "--n": count } as CSSProperties}>
          <div aria-hidden="true" className="absolute inset-0 hidden @min-[56rem]/cf:block">
            {conf.rooms.map((r, i) => (
              <span
                key={r.id}
                className="absolute inset-y-0"
                style={{
                  left: `${(i * 100) / count}%`,
                  width: `calc(${100 / count}% - 6px)`,
                  background: `repeating-linear-gradient(90deg, color-mix(in srgb, var(--room-${i}) 42%, transparent) 0 1px, transparent 1px 9px)`,
                }}
              />
            ))}
            {thread.map((style, i) => (
              <span key={i} className="absolute bg-(--weft)" style={style} />
            ))}
          </div>

          {/* Narrow: one thread down the list. What you skipped lies over it, what you picked draws its own piece. */}
          {mine.length > 0 && <span aria-hidden="true" className="absolute inset-y-0 left-[10px] w-1 bg-(--weft) @min-[56rem]/cf:hidden" />}
          <ol className="relative grid grid-cols-1 gap-1.5 @min-[56rem]/cf:block">
            {sessions.map((s) => {
              const column = columnOf(s);
              const start = readIn(s.day, startOf(s), conf.timeZone, zone);
              const end = readIn(s.day, endOf(s), conf.timeZone, zone);
              const wide = s.kind === "together" || s.kind === "break";
              const place = {
                "--top": `${y(startOf(s))}px`,
                "--tall": `${y(endOf(s)) - y(startOf(s)) - GAP}px`,
                "--left": wide ? "0%" : `${(column * 100) / count}%`,
                "--wide": wide ? "calc(100% - 6px)" : `calc(${100 / count}% - 6px)`,
                "--lines": y(endOf(s)) - y(startOf(s)) < 128 ? 2 : 3,
                "--c": `var(--room-${column})`,
                "--on": `var(--on-room-${column})`,
              } as CSSProperties;
              const box = "@min-[56rem]/cf:absolute @min-[56rem]/cf:top-(--top) @min-[56rem]/cf:left-(--left) @min-[56rem]/cf:h-(--tall) @min-[56rem]/cf:w-(--wide)";
              const time = (
                <span className="tabular-nums">
                  {start.time}–{end.time}
                  {start.shift !== 0 && <span>{shiftText(start.shift)}</span>}
                </span>
              );

              if (s.kind === "break")
                return (
                  <li key={s.id} className={cn(box, "flex items-center gap-x-3 py-2 pl-7 text-[14px] text-muted-foreground @min-[56rem]/cf:py-0")} style={place}>
                    <span className="bg-background py-0.5 @min-[56rem]/cf:px-2">
                      {time} {s.title}
                    </span>
                  </li>
                );

              const on = mine.some((p) => p.id === s.id);
              const full = !pickable(s);
              const dim = kinds.length > 0 && !kinds.includes(s.kind);
              const hits = on ? mine.filter((p) => overlap(p, s) > 0) : [];
              return (
                <li
                  key={s.id}
                  data-session={s.id}
                  data-picked={on || undefined}
                  className={cn(
                    box,
                    "relative overflow-hidden rounded-[3px] border transition-[background-color,border-color,opacity] duration-150 motion-reduce:transition-none",
                    on ? "border-(--c) bg-(--c) text-(--on)" : "border-border bg-background hover:border-(--c)",
                    dim && !on && "text-muted-foreground @max-[56rem]/cf:hidden @min-[56rem]/cf:border-dashed @min-[56rem]/cf:[&_h3]:font-normal @min-[56rem]/cf:[&>span]:hidden",
                  )}
                  style={place}
                >
                  {/* The warp of this room, and your thread over it. */}
                  <span aria-hidden="true" className="absolute inset-y-0 left-1 w-4" style={{ background: `repeating-linear-gradient(90deg, ${on ? "color-mix(in srgb, var(--on) 45%, transparent)" : "var(--c)"} 0 2px, transparent 2px 4.6px)` }} />
                  {on && <span aria-hidden="true" className="absolute inset-y-0 left-[9px] w-1 bg-(--weft) shadow-[0_0_0_2px_var(--c)]" />}
                  {hits.map((h) => {
                    const a = Math.max(startOf(h), startOf(s)) - startOf(s);
                    const long = endOf(s) - startOf(s);
                    return <span key={h.id} aria-hidden="true" className="absolute right-0 w-2" style={{ top: `${(a / long) * 100}%`, height: `${(overlap(h, s) / long) * 100}%`, background: "repeating-linear-gradient(135deg, var(--on) 0 2px, transparent 2px 5px)" }} />;
                  })}
                  <div className="flex h-full items-start gap-2 py-2.5 pr-3.5 pl-7">
                    <div className="min-w-0 flex-1">
                      <p className={cn("text-[13px] leading-4", !on && "text-muted-foreground")}>
                        {time}
                        <span className="@min-[56rem]/cf:hidden">, {conf.rooms[column]!.name}</span>
                        {s.kind === "together" && <span className="hidden @min-[56rem]/cf:inline">, {conf.rooms[column]!.name}</span>}
                      </p>
                      <h3 className="mt-1 text-[16px] leading-5 font-bold text-pretty [overflow-wrap:anywhere]">
                        <button type="button" onClick={() => onOpen(s)} aria-haspopup="dialog" className="cursor-pointer text-left align-top outline-none after:absolute after:inset-0 after:rounded-[3px] focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-current focus-visible:after:outline-solid">
                          <span className="@min-[56rem]/cf:line-clamp-(--lines)">{s.title}</span>
                        </button>
                      </h3>
                      <p className="mt-1 text-[14px] leading-[18px]">
                        {(s.by ?? []).map((id) => conf.speakers.find((p) => p.id === id)?.name).filter(Boolean).join(" and ")}
                        {s.left !== undefined && s.left > 0 && s.left < 10 && <span className={cn("ml-2 whitespace-nowrap", !on && "text-muted-foreground")}>{s.left} places left</span>}
                      </p>
                      {/* Long sessions have the room to say who they are for. */}
                      {s.bring && endOf(s) - startOf(s) >= 75 && <p className="mt-3 hidden max-w-[34ch] text-[14px] leading-5 text-pretty @min-[56rem]/cf:block">{s.bring}</p>}
                    </div>
                    {full ? (
                      <span className="relative flex-none text-[13px] leading-5 font-semibold">Full</span>
                    ) : (
                      <button
                        type="button"
                        aria-pressed={on}
                        aria-label={`${s.title}: in your days`}
                        onClick={() => onToggle(s)}
                        className={cn(
                          "relative z-10 -mt-0.5 -mr-1 inline-flex size-8 flex-none cursor-pointer items-center justify-center rounded-[3px] border pointer-coarse:size-10",
                          focusRing,
                          on ? "border-(--on) focus-visible:outline-(--on) focus-visible:-outline-offset-4" : "border-foreground/45 hover:border-foreground hover:bg-foreground hover:text-background",
                        )}
                      >
                        <Plus on={on} />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
