"use client";

import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { onLine, onList, linesOf, type PlannerEntry } from "./planner-book";
import type { PlannerMessages } from "./ring-planner";

/** What the pages can do, and how they write things. */
export interface PlannerDesk {
  t: PlannerMessages;
  start: string;
  end: string;
  step: number;
  readOnly: boolean;
  today: string | null;
  clock: (time: string) => string;
  /** "Tuesday", "January 2027", "Tuesday, January 5". */
  weekday: (date: string) => string;
  month: (date: string) => string;
  fill: (text: string, words: Record<string, string | number>) => string;
  entries: (date: string) => readonly PlannerEntry[];
  /** The entry that is being written: an id, or "@09:30" for a new one on that line. */
  editing: string | null;
  /** What a drag would land on. */
  over: string | null;
  lifted: string | null;
  /** The line of the plan the Tab key stops at. */
  line: string | null;
  setLine: (line: string) => void;
  edit: (key: string | null) => void;
  write: (date: string, key: string, text: string, byKey: boolean) => void;
  tick: (date: string, entry: PlannerEntry) => void;
  act: (date: string, entry: PlannerEntry, action: string) => void;
  hold: (e: PointerEvent<HTMLElement>, date: string, entry: PlannerEntry) => void;
}

const row = "relative flex min-h-[27px] items-start border-b border-[color-mix(in_oklab,var(--foreground)_9%,var(--card))]";
const words = "min-w-0 flex-1 py-[3px] text-start text-[13.5px] leading-5";

/** What is in a field when the page is turned under it, or the planner leaves the page: a field that is removed says nothing itself. */
function useKept(field: RefObject<HTMLInputElement | null>, keep: (value: string) => void) {
  const latest = useRef(keep);
  useLayoutEffect(() => {
    latest.current = keep;
  });
  useLayoutEffect(() => {
    const el = field.current;
    return () => {
      if (el) latest.current(el.value);
    };
  }, [field]);
}

/** Words whose first letter is written from right to left: that is where the line through them begins. */
const FROM_RIGHT = /^\P{L}*[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u;
/** What is typed runs its own way and stands where the words will stand. */
const typed = "[text-align:-webkit-match-parent] supports-[text-align:match-parent]:[text-align:match-parent] placeholder:[unicode-bidi:plaintext]";

/** A field on the paper. Enter and leaving it write, Escape does not. */
function Pen({ text, label, placeholder, onDone, className }: { text: string; label: string; placeholder?: string; onDone: (text: string | null, byKey: boolean) => void; className?: string }) {
  const field = useRef<HTMLInputElement>(null);
  const closed = useRef(false);
  const done = (value: string | null, byKey: boolean) => {
    if (closed.current) return;
    closed.current = true;
    onDone(value === null ? null : value.trim(), byKey);
  };
  useEffect(() => {
    closed.current = false;
    field.current?.focus({ preventScroll: true });
    field.current?.select();
  }, []);
  useKept(field, (value) => value !== text && done(value, false));
  return (
    <input
      ref={field}
      dir="auto"
      defaultValue={text}
      aria-label={label}
      placeholder={placeholder}
      autoComplete="off"
      enterKeyHint="done"
      onBlur={(e) => done(e.currentTarget.value, false)}
      onKeyDown={(e) => {
        // While an input method is choosing a word these keys are its own.
        if (e.nativeEvent.isComposing || e.keyCode === 229) return;
        if (e.key === "Enter") {
          e.preventDefault();
          done(e.currentTarget.value, true);
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          done(null, true);
        } else if (e.key === "PageUp" || e.key === "PageDown") done(e.currentTarget.value, true);
      }}
      className={cn("min-w-0 flex-1 rounded-[3px] bg-[color-mix(in_oklab,var(--ring)_14%,transparent)] py-[3px] text-[13.5px] leading-5 outline-none placeholder:text-muted-foreground pointer-coarse:text-[16px]", typed, className)}
    />
  );
}

function Written({ desk, date, entry, line, live }: { desk: PlannerDesk; date: string; entry: PlannerEntry; line?: string; live: boolean }) {
  const { t, fill } = desk;
  // On pages that are only read there is nothing to tick: a point stands there instead.
  const mark = desk.readOnly && !entry.done ? (
    <span className="mt-[10px] ml-[5px] mr-[5px] size-1.5 flex-none rounded-full bg-[var(--su-planner-ink,var(--chart-1))]" />
  ) : (
    <span className={cn("mt-[5px] grid size-4 flex-none place-items-center rounded-full border transition-colors", entry.done ? "border-transparent bg-[var(--su-planner-ink,var(--chart-1))] text-white" : "border-[color-mix(in_oklab,var(--foreground)_42%,var(--card))]")}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("size-3 transition-opacity", entry.done ? "opacity-100" : "opacity-0")}>
        <path d="M4 8.4 6.9 11 12 5.4" />
      </svg>
    </span>
  );
  const time = entry.time && entry.time !== line ? <span className="me-1.5 text-[12px] text-muted-foreground tabular-nums"><bdi>{desk.clock(entry.time)}</bdi></span> : null;
  // The words run their own way, whatever the page around them does. The line through them is drawn over them, also when they wrap.
  const text = (
    <>
      {time}
      <span dir="auto" className={cn("box-decoration-clone bg-linear-to-r from-current to-current bg-no-repeat break-words transition-[background-size,color] duration-300 ease-out motion-reduce:transition-none", FROM_RIGHT.test(entry.text) ? "bg-[position:100%_54%]" : "bg-[position:0_54%]", entry.done ? "bg-size-[100%_1px] text-muted-foreground" : "bg-size-[0%_1px]")}>{entry.text}</span>
    </>
  );
  if (!live || desk.readOnly)
    return (
      <span className="flex w-full items-start gap-2">
        {mark}
        <span className={words}>{text}</span>
        {/* As wide as the menu button, so that the words do not break anew when the page lies down. */}
        {!desk.readOnly && <span className="w-6 flex-none pointer-coarse:w-9" />}
      </span>
    );
  if (desk.editing === entry.id)
    return (
      <span className="flex w-full items-start gap-2">
        {mark}
        <Pen text={entry.text} label={fill(t.editLabel, { text: entry.text })} onDone={(v, byKey) => desk.write(date, entry.id, v ?? entry.text, byKey)} />
      </span>
    );
  const timed = !!entry.time;
  const list = onList(desk.entries(date));
  const at = list.findIndex((e) => e.id === entry.id);
  const items: MenuItem[] = [
    { id: "earlier", label: timed ? t.earlier : t.up, shortcut: "Alt ↑", disabled: !timed && at <= 0 },
    { id: "later", label: timed ? t.later : t.down, shortcut: "Alt ↓", disabled: !timed && at === list.length - 1 },
    { id: timed ? "untime" : "time", label: timed ? t.toList : t.toPlan },
    { id: "tomorrow", label: t.tomorrow },
    { id: "remove", label: t.remove, danger: true },
  ];
  return (
    <span data-su-entry={entry.id} className={cn("group/entry relative flex w-full items-start gap-2 transition-opacity", desk.lifted === entry.id && "opacity-25")} onPointerDown={(e) => desk.hold(e, date, entry)}>
      <button
        type="button"
        role="checkbox"
        aria-checked={!!entry.done}
        aria-label={fill(t.tick, { text: entry.text })}
        data-su-still=""
        onClick={() => desk.tick(date, entry)}
        className={cn("-mx-1 h-[26px] flex-none cursor-pointer rounded-[5px] px-1 [&>span]:mt-0", focusRing, "outline-offset-0!")}
      >
        {mark}
      </button>
      <button
        type="button"
        data-su-text={entry.id}
        onClick={() => desk.edit(entry.id)}
        onKeyDown={(e) => {
          if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) desk.act(date, entry, e.key === "ArrowUp" ? "earlier" : "later");
          else if (e.key === "Delete") desk.act(date, entry, "remove");
          else return;
          e.preventDefault();
        }}
        className={cn(words, "cursor-grab rounded-[3px] outline-offset-0! active:cursor-grabbing", focusRing)}
      >
        {text}
      </button>
      <Menu
        aria-label={fill(t.menu, { text: entry.text })}
        align="end"
        items={items}
        onSelect={(item) => desk.act(date, entry, item.id)}
        trigger={
          <button
            type="button"
            aria-label={fill(t.menu, { text: entry.text })}
            data-su-grip=""
            className={cn(
              "grid h-[26px] w-6 flex-none cursor-pointer touch-none place-items-center rounded-[5px] text-muted-foreground opacity-0 transition-opacity group-hover/entry:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 hover:text-foreground pointer-coarse:w-9 pointer-coarse:opacity-100",
              focusRing,
            )}
          >
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="size-4">
              {[3.5, 8, 12.5].map((y) => [5.5, 10.5].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" />))}
            </svg>
          </button>
        }
      />
    </span>
  );
}

/** The hours of the day. */
export function PlanPart({ desk, date, entries, live, className }: { desk: PlannerDesk; date: string; entries: readonly PlannerEntry[]; live: boolean; className?: string }) {
  const { t, fill } = desk;
  const lines = linesOf(entries, desk.start, desk.end, desk.step);
  const stop = desk.line && lines.includes(desk.line) ? desk.line : (lines.find((l) => !onLine(entries, l, desk.step).length) ?? null);
  const onKey = (e: KeyboardEvent<HTMLElement>, i: number) => {
    const by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!by || e.altKey) return;
    e.preventDefault();
    // The next line that is still empty.
    const root = e.currentTarget.closest("[data-su-plan]");
    for (let n = i + by; n >= 0 && n < lines.length; n += by) {
      const el = root?.querySelector<HTMLElement>(`[data-su-write="${lines[n]}"]`);
      if (el) return el.focus();
    }
  };
  return (
    <div data-su-plan="" role={live ? "group" : undefined} aria-label={live ? t.plan : undefined} className={className}>
      {lines.map((line, i) => {
        const here = onLine(entries, line, desk.step);
        const hour = line.endsWith(":00");
        const key = `@${line}`;
        return (
          <div key={line} data-su-line={live ? line : undefined} className={cn(row, desk.over === `line ${line}` && live && "bg-[color-mix(in_oklab,var(--su-planner-ink,var(--chart-1))_14%,transparent)]")}>
            <span className={cn("w-[4.4rem] flex-none pt-[4px] pe-3 text-end text-[12px] leading-[18px] whitespace-nowrap text-muted-foreground tabular-nums", !hour && "invisible")}>
              <bdi>{desk.clock(line)}</bdi>
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              {here.map((entry) => (
                <Written key={entry.id} desk={desk} date={date} entry={entry} line={line} live={live} />
              ))}
              {live && desk.editing === key && <Pen text="" label={fill(t.writeAt, { time: desk.clock(line) })} onDone={(v, byKey) => desk.write(date, key, v ?? "", byKey)} />}
              {live && !here.length && desk.editing !== key && !desk.readOnly && (
                <button
                  type="button"
                  data-su-write={line}
                  tabIndex={stop === line ? 0 : -1}
                  aria-label={fill(t.writeAt, { time: desk.clock(line) })}
                  onFocus={() => desk.setLine(line)}
                  onKeyDown={(e) => onKey(e, i)}
                  onClick={() => desk.edit(key)}
                  className={cn("h-[26px] w-full cursor-text rounded-[3px] outline-offset-0! transition-colors hover:bg-[color-mix(in_oklab,var(--foreground)_4%,transparent)]", focusRing)}
                />
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** What has no hour. */
export function ListPart({ desk, date, entries, live, blank = 0, className }: { desk: PlannerDesk; date: string; entries: readonly PlannerEntry[]; live: boolean; blank?: number; className?: string }) {
  const { t } = desk;
  const list = onList(entries);
  const adds = live && !desk.readOnly;
  return (
    <div data-su-list={live ? "" : undefined} className={className}>
      <ul aria-label={live ? t.list : undefined}>
        {list.map((entry) => (
          <li key={entry.id} data-su-item={live ? entry.id : undefined} className={cn(row, live && desk.over === `before ${entry.id}` && "before:absolute before:inset-x-0 before:-top-px before:h-0.5 before:rounded-full before:bg-[var(--su-planner-ink,var(--chart-1))]")}>
            <Written desk={desk} date={date} entry={entry} live={live} />
          </li>
        ))}
      </ul>
      <div className={cn(row, live && desk.over === "end" && "before:absolute before:inset-x-0 before:-top-px before:h-0.5 before:rounded-full before:bg-[var(--su-planner-ink,var(--chart-1))]")}>
        {adds ? (
          <NewLine key={date} label={t.add} onAdd={(text) => desk.write(date, "@", text, true)} />
        ) : (
          !desk.readOnly && (
            <span className="flex items-start gap-2 text-muted-foreground">
              <PlusMark />
              <span className={words}>{t.add}</span>
            </span>
          )
        )}
      </div>
      {Array.from({ length: Math.max(0, blank - list.length - 1) }, (_, i) => (
        <div key={i} aria-hidden="true" className={cn(row, list.length + i > 2 && "hidden @3xl:flex")} />
      ))}
    </div>
  );
}
const PlusMark = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="mt-[5px] size-4 flex-none">
    <path d="M8 4v8M4 8h8" />
  </svg>
);

/** The line after the last entry is always ready to be written on. */
function NewLine({ label, onAdd }: { label: string; onAdd: (text: string) => void }) {
  const field = useRef<HTMLInputElement>(null);
  const add = (el: HTMLInputElement) => {
    const text = el.value.trim();
    el.value = "";
    if (text) onAdd(text);
  };
  useKept(field, () => field.current && add(field.current));
  return (
    <span className="flex w-full items-start gap-2 text-muted-foreground">
      <PlusMark />
      <input
        ref={field}
        dir="auto"
        data-su-new=""
        aria-label={label}
        placeholder={label}
        autoComplete="off"
        enterKeyHint="done"
        onBlur={(e) => add(e.currentTarget)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === "Enter") {
            e.preventDefault();
            add(e.currentTarget);
          } else if (e.key === "Escape" && e.currentTarget.value) {
            e.stopPropagation();
            e.currentTarget.value = "";
          }
        }}
        className={cn("min-w-0 flex-1 rounded-[3px] bg-transparent py-[3px] text-[13.5px] leading-5 text-foreground outline-none placeholder:text-muted-foreground focus-visible:bg-[color-mix(in_oklab,var(--ring)_14%,transparent)] pointer-coarse:text-[16px]", typed)}
      />
    </span>
  );
}

/** The sheet itself: paper, the holes, and what is printed at its head. The paper lies as the binder does, so in one that opens to the right
    the `left` sheet is on the right; what is written on it runs its own way. */
export function Sheet({ side, className, children }: { side: "left" | "right"; className?: string; children?: ReactNode }) {
  return (
    <div
      data-su-sheet=""
      className={cn(
        "relative flex h-full flex-col bg-card pt-5 pb-6 text-card-foreground",
        side === "left" ? "rounded-s-[8px] ps-5 pe-11 @3xl:ps-7" : "rounded-e-[8px] ps-11 pe-5 @3xl:pe-7",
        // Paper bends down towards the rings.
        side === "left" ? "bg-linear-[calc(var(--su-side)*-90deg)_in_oklab]" : "bg-linear-[calc(var(--su-side)*90deg)_in_oklab]",
        "from-[color-mix(in_oklab,var(--foreground)_7%,var(--card))] to-card to-12%",
        className,
      )}
    >
      <div dir="auto" className="contents">
        {children}
      </div>
      {HOLES.map(({ edge, px }) => (
        <span key={edge + px} aria-hidden="true" className={cn("absolute size-3 rounded-full bg-[color-mix(in_oklab,var(--foreground)_38%,var(--card))] shadow-[inset_0_1px_2px_rgb(0_0_0/0.4)]", side === "left" ? "end-[14px]" : "start-[14px]")} style={{ [edge]: px - 6 }} />
      ))}
    </div>
  );
}
/** Two groups of three, as in a binder one buys: this many px from its upper and its lower edge, however long the day is. */
export const HOLES = (["top", "bottom"] as const).flatMap((edge) => [76, 128, 180].map((px) => ({ edge, px })));

export function DayHead({ desk, date, live }: { desk: PlannerDesk; date: string; live: boolean }) {
  const Name = live ? "h2" : "p";
  return (
    <div className="mb-3 flex h-12 items-center gap-3">
      <span aria-hidden="true" className="text-[42px] leading-none font-semibold tracking-[-0.05em] tabular-nums">
        {Number(date.slice(8))}
      </span>
      <span className="min-w-0">
        <Name suppressHydrationWarning className="truncate text-[15px] leading-5 font-semibold first-letter:uppercase">{desk.weekday(date)}</Name>
        <span suppressHydrationWarning className="block truncate text-[13px] leading-[18px] text-muted-foreground first-letter:uppercase">{desk.month(date)}</span>
      </span>
      {desk.today === date && <span className="ms-auto rounded-full bg-[color-mix(in_oklab,var(--su-planner-ink,var(--chart-1))_12%,var(--card))] px-2 py-0.5 text-[12px] font-medium text-foreground">{desk.t.today}</span>}
    </div>
  );
}
export function ListHead({ desk, entries, className }: { desk: PlannerDesk; entries: readonly PlannerEntry[]; className?: string }) {
  const done = entries.filter((e) => e.done).length;
  return (
    <div className={cn("flex items-baseline justify-between gap-3", className)}>
      <span className="text-[15px] font-semibold">{desk.t.list}</span>
      {entries.length > 0 && (!desk.readOnly || done > 0) && <span className="text-[13px] text-muted-foreground tabular-nums"><bdi>{desk.fill(desk.t.count, { done, n: entries.length })}</bdi></span>}
    </div>
  );
}
