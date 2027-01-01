"use client";
/** @registry name="ring-planner" type="ui" title="Ring Planner" description="A day planner in a ring binder. Turn the day and its leaf bends over the rings; write, tick and move entries right on the paper. One page on a phone." */

/**
 * RingPlanner: a spread for every day, the hours on the left and a list on the right. The pages that lie flat are plain
 * HTML with real fields and buttons; only a leaf in the air is 3D, and it is a copy nobody can press. The date changes at
 * once and the leaf follows it, so quick turns are never lost, and a leaf can be caught on its way and sent back.
 */
/* Adapted from kyh/uicapsule (MIT, Copyright (c) 2023 Kaiyu Hsu) references/ring-planner/{ring-binder,ring-planner}.tsx at 00caacd: the idea of
   a planner whose leaf bends over its rings. The pages, the words and what can be done on them are some-uiux's own. */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, dateText, focusRing, layoutScale } from "@/lib/some-uiux/utils";
import { EASE } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { useReducedMotion } from "../illustrations/use-in-view";
import { dayNumber, noon, shiftDay, todayIn } from "../tear-off-calendar/tear-off-calendar-utils";
import { chainTo, createLeaves, DEPTH, leafKey, stripEdges, type Leaves } from "./leaves";
import { addEntry, changeEntry, entriesOn, findEntry, freshId, linesOf, minutesOf, moveEntry, onLine, onList, removeEntry, timeOf, weekOf, type Place, type PlannerBook, type PlannerChange, type PlannerEntry } from "./planner-book";
import { PlannerLeaf } from "./planner-leaf";
import { DayHead, HOLES, ListHead, ListPart, PlanPart, Sheet, type PlannerDesk } from "./planner-pages";

export type { PlannerBook, PlannerChange, PlannerEntry } from "./planner-book";

export const PLANNER_MESSAGES = {
  label: "Planner",
  plan: "Hours of the day",
  list: "To do",
  count: "{done} of {n} done",
  add: "Write something",
  writeAt: "Write at {time}",
  editLabel: "Change “{text}”",
  tick: "Done: {text}",
  menu: "Move or delete “{text}”",
  earlier: "Earlier",
  later: "Later",
  up: "Up",
  down: "Down",
  toList: "To the list",
  toPlan: "Give it a time",
  tomorrow: "To the next day",
  remove: "Delete",
  today: "Today",
  week: "Days of the week",
  written: "{n} entries",
  writtenOne: "1 entry",
  waiting: "Finding today’s page",
  keys: "Page Up and Page Down turn the day.",
  moved: "“{text}” is now on {place}",
  atTime: "{day}, {time}",
  atList: "{day}, the list",
  added: "“{text}” is written",
  removed: "“{text}” is deleted",
};
export type PlannerMessages = typeof PLANNER_MESSAGES;

export interface RingPlannerProps {
  /** Everything that is written, by date. Give it with `onChange` to keep it yourself. */
  value?: PlannerBook;
  defaultValue?: PlannerBook;
  /** The whole book after a change, and what the change was. */
  onChange?: (book: PlannerBook, change: PlannerChange) => void;
  /** The day it is open at, "2027-01-05". Give it with `onDateChange` to keep it yourself. */
  date?: string;
  /** The day to start with. Default today, read after mount. */
  defaultDate?: string;
  onDateChange?: (date: string) => void;
  /** The day that is marked as today. Default the device's, read after mount. */
  today?: string;
  /** Whose today it is. Default the device's zone. */
  timeZone?: string;
  /** The first and the last day one can turn to. */
  min?: string;
  max?: string;
  /** The hours on the page, "08:00" to "18:00". An entry outside them makes its day longer. */
  start?: string;
  end?: string;
  /** Minutes from one line to the next. Default 30. */
  step?: number;
  /** The first tab. 0 is Sunday. Default 1, Monday. */
  weekStart?: number;
  readOnly?: boolean;
  /** Language of the dates and times. Default "en-US". */
  locale?: string;
  messages?: Partial<PlannerMessages>;
  className?: string;
}

const NO_BOOK: PlannerBook = {};
const fill = (text: string, words: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key: string) => String(words[key] ?? all));
const between = (from: string, to: string, share: number) => shiftDay(from, Math.round((dayNumber(to) - dayNumber(from)) * share));

/** Today, looked at again when midnight has passed or the tab comes back. Null until mounted. */
function useToday(given?: string, timeZone?: string): string | null {
  const [found, setFound] = useState<string | null>(null);
  useEffect(() => {
    if (given) return;
    const read = () => setFound(todayIn(timeZone));
    read();
    const timer = setInterval(() => document.visibilityState === "visible" && read(), 30_000);
    document.addEventListener("visibilitychange", read);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [given, timeZone]);
  return given ?? found;
}

/** Its height in its own px, also when the page is zoomed. 0 when it is not shown. */
const tall = (el: Element) => parseFloat(getComputedStyle(el).height) || 0;
/** How tall the longest page is that can be seen: those below, and both sides of every leaf in the air. */
function tallest(book: HTMLElement): number {
  const sheets = [...book.querySelectorAll<HTMLElement>(":scope > div > [data-su-sheet], [data-su-strip='0'] [data-su-sheet]")];
  for (const s of sheets) s.style.height = "auto";
  const most = Math.max(0, ...sheets.map(tall));
  for (const s of sheets) s.style.height = "";
  return most;
}

/** What the hand is doing: turning a leaf, or carrying an entry. */
type Hand =
  | { kind: "leaf"; id: number; x: number; y: number; gain: number; far: number; speed: number; time: number; locked: boolean }
  | { kind: "entry"; id: number; x: number; y: number; date: string; entry: PlannerEntry; locked: boolean };

export function RingPlanner({ value, defaultValue, onChange, date: dateProp, defaultDate, onDateChange, today: todayProp, timeZone, min, max, start = "08:00", end = "18:00", step = 30, weekStart = 1, readOnly = false, locale = "en-US", messages, className }: RingPlannerProps) {
  const t = { ...PLANNER_MESSAGES, ...messages };
  const reduced = useReducedMotion();
  const today = useToday(todayProp, timeZone);
  const [ownDate, setOwnDate] = useState<string | null>(defaultDate ?? null);
  // The page found on arrival stays open when midnight passes.
  if (ownDate === null && today) setOwnDate(today);
  const clampDay = (d: string) => (min && d < min ? min : max && d > max ? max : d);
  const wanted = dateProp ?? ownDate ?? today;
  const date = wanted === null ? null : clampDay(wanted);
  const [ownBook, setOwnBook] = useState<PlannerBook>(defaultValue ?? NO_BOOK);
  const book = value ?? ownBook;

  /* ── Words ── */
  const f = useMemo(() => {
    const make = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" });
    // "8:00" or "08:00" for a 24-hour clock depends on the browser's own data, and the server's may differ: always two figures.
    const hour = make({ hour: "numeric" }).resolvedOptions().hour12 ? "numeric" : "2-digit";
    return { weekday: make({ weekday: "long" }), short: make({ weekday: "short" }), month: make({ month: "long", year: "numeric" }), full: make({ weekday: "long", month: "long", day: "numeric" }), clock: make({ hour, minute: "2-digit" }) };
  }, [locale]);
  const full = (d: string) => dateText(f.full, noon(d));
  const clock = (time: string) => dateText(f.clock, minutesOf(time) * 60_000);
  /** The last message, and what has to be true for it: a change the page refuses was never made. */
  const [said, setSaid] = useState<{ text: string; date: string } | { text: string; change: PlannerChange } | null>(null);
  const holds = (s: NonNullable<typeof said>) => {
    if ("date" in s) return s.date === date;
    const { type, to, entry } = s.change;
    const now = findEntry(book, to, entry.id);
    return type === "remove" ? !now : !!now && now.text === entry.text && now.time === entry.time;
  };

  /* ── The leaves ── */
  // Every day between the page on the left and the page on the right; more than one while leaves are in the air.
  const [chain, setChain] = useState<string[]>(date ? [date] : []);
  const [open, setOpen] = useState(date);
  if (open !== date) {
    setOpen(date);
    setChain(date === null ? [] : open === null || reduced || !chain.length ? [date] : chainTo(chain, date, between));
  }
  const turning = chain.length > 1;
  const root = useRef<HTMLElement>(null);
  const bookEl = useRef<HTMLDivElement>(null);
  const leftEl = useRef<HTMLDivElement>(null);
  const rightEl = useRef<HTMLDivElement>(null);
  const shadows = useRef<{ left: HTMLElement | null; right: HTMLElement | null }>({ left: null, right: null });
  const leaves = useRef<Leaves | null>(null);
  const [size, setSize] = useState({ width: 0, single: false });
  /** As it was last drawn: how tall the binder is, and 1, or -1 where it opens to the right. */
  const drawn = useRef<{ height: number; side: 1 | -1 }>({ height: 0, side: 1 });
  useLayoutEffect(() => {
    const el = bookEl.current;
    if (!el) return;
    const read = () => {
      const single = !leftEl.current?.offsetWidth;
      const width = single ? el.clientWidth : el.clientWidth / 2;
      const side = getComputedStyle(el).direction === "rtl" ? -1 : 1;
      drawn.current = { height: tall(el), side };
      root.current?.style.setProperty("--su-side", `${side}`);
      root.current?.style.setProperty("--su-flip", side < 0 ? "-1 1" : "none");
      leaves.current?.resize(drawn.current);
      setSize((was) => (was.width === width && was.single === single ? was : { width, single }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    // Turned to the other direction nothing changes its size.
    const turned = new MutationObserver(read);
    turned.observe(document.documentElement, { subtree: true, attributeFilter: ["dir"] });
    return () => {
      ro.disconnect();
      turned.disconnect();
    };
  }, []);
  const engine = () =>
    (leaves.current ??= createLeaves(
      () => shadows.current,
      (from, to) =>
        setChain((c) => {
          const [i, j] = [c.indexOf(from), c.indexOf(to)];
          return i < 0 || j < i || (i === 0 && j === c.length - 1) ? c : c.slice(i, j + 1);
        }),
    ));
  useLayoutEffect(() => {
    engine().resize({ ...size, ...drawn.current });
  }, [size]);
  useLayoutEffect(() => {
    if (!date || !chain.length) return;
    // The pages take no input while a leaf is in the air: whoever was writing on them goes on from the binder.
    const at = document.activeElement;
    if (chain.length > 1 && (leftEl.current?.contains(at) || rightEl.current?.contains(at))) root.current?.focus({ preventScroll: true });
    engine().sync(chain, date);
  }, [chain, date]);
  // Days are of different lengths. While leaves are in the air the binder is as tall as the longest page that can be seen,
  // and never gets shorter, so the buttons below stay under the pointer. Once they lie it closes up in one go.
  const laid = useRef(chain);
  const sizing = useRef<{ to: number; run: Animation | null }>({ to: 0, run: null });
  useLayoutEffect(() => {
    const el = bookEl.current;
    if (!el) return;
    const [before, from, s] = [laid.current, drawn.current.height, sizing.current];
    laid.current = chain;
    const aim = turning ? Math.max(from, tallest(el)) : 0;
    // On its way there or there already; or at rest, and no page was turned.
    if (turning ? aim === s.to : before === chain) return;
    s.run?.cancel();
    s.run = null;
    s.to = aim;
    engine().resize({ full: aim });
    el.style.height = turning ? `${aim}px` : "";
    el.toggleAttribute("data-su-sized", turning);
    const to = turning ? aim : tall(el);
    // It grows only under a leaf: where a longer page is simply there, half of its words would be cut.
    if (reduced || before === chain || !before.length || !from || (turning ? to - from : from - to) <= 1) return;
    const key = turning ? "height" : "minHeight";
    const run = (s.run = el.animate([{ [key]: `${from}px` }, { [key]: `${to}px` }], { duration: 280, easing: EASE.out }));
    if (!turning) return;
    // Lifting a leaf makes one long frame. It grows from the next one on, or most of the way would be one jump.
    run.pause();
    requestAnimationFrame(() => requestAnimationFrame(() => s.run === run && run.play()));
  }, [chain, turning, book, size, reduced]);
  useEffect(() => {
    leaves.current?.wake();
    return () => leaves.current?.stop();
  }, []);

  const go = (to: string) => {
    if (!date) return;
    const next = clampDay(to);
    if (next === date) return;
    if (dateProp === undefined) setOwnDate(next);
    onDateChange?.(next);
    const n = entriesOn(book, next).length;
    setSaid({ text: `${full(next)}${n ? `. ${fill(n === 1 ? t.writtenOne : t.written, { n })}` : ""}`, date: next });
  };

  /* ── Writing ── */
  const [editing, setEditing] = useState<string | null>(null);
  const [line, setLine] = useState<string | null>(null);
  /** Where the focus goes after a change, the first of these that is there. */
  const goal = useRef<string[] | null>(null);
  useLayoutEffect(() => {
    const wishes = goal.current;
    if (!wishes) return;
    goal.current = null;
    for (const w of wishes) {
      const el = [...(bookEl.current?.querySelectorAll<HTMLElement>(w) ?? [])].find((x) => x.offsetParent !== null && !x.closest("[inert]"));
      if (el) return el.focus({ preventScroll: true });
    }
    root.current?.focus({ preventScroll: true });
  });
  // A page that is turned, or an entry taken away from outside, can take the control in use with it.
  const inUse = useRef<Element | null>(null);
  useLayoutEffect(() => {
    if (!inUse.current || inUse.current.isConnected) return;
    inUse.current = null;
    if (document.activeElement === document.body) root.current?.focus({ preventScroll: true });
  });
  const textOf = (id: string) => `[data-su-text="${CSS.escape(id)}"]`;
  const change = (next: PlannerBook, what: PlannerChange, words: string) => {
    if (value === undefined) setOwnBook(next);
    onChange?.(next, what);
    setSaid(words ? { text: words, change: what } : null);
  };
  const write = (day: string, key: string, text: string, byKey: boolean) => {
    setEditing(null);
    if (key.startsWith("@")) {
      const time = key.slice(1);
      if (byKey && time) goal.current = [`[data-su-write="${time}"]`];
      if (!text) return;
      const entry: PlannerEntry = { id: freshId(book), text, ...(time && { time }) };
      if (byKey && time) goal.current = [textOf(entry.id), `[data-su-write="${time}"]`];
      return change(addEntry(book, day, entry), { type: "add", date: day, to: day, entry }, fill(t.added, { text }));
    }
    const entry = findEntry(book, day, key);
    if (!entry) return;
    if (byKey) goal.current = [textOf(key)];
    if (!text) return remove(day, entry, byKey);
    if (text === entry.text) return;
    change(changeEntry(book, day, key, { text }), { type: "edit", date: day, to: day, entry: { ...entry, text } }, fill(t.added, { text }));
  };
  const beside = (day: string, entry: PlannerEntry) => {
    const all = entriesOn(book, day);
    const same = entry.time ? all.filter((e) => e.time).sort((a, b) => minutesOf(a.time!) - minutesOf(b.time!)) : onList(all);
    const i = same.findIndex((e) => e.id === entry.id);
    return [same[i + 1], same[i - 1]].flatMap((e) => (e ? [textOf(e.id)] : []));
  };
  const remove = (day: string, entry: PlannerEntry, byKey = true) => {
    if (byKey) goal.current = beside(day, entry);
    change(removeEntry(book, day, entry.id), { type: "remove", date: day, to: day, entry }, fill(t.removed, { text: entry.text }));
  };
  const tick = (day: string, entry: PlannerEntry) => {
    const done = !entry.done;
    change(changeEntry(book, day, entry.id, { done }), { type: "tick", date: day, to: day, entry: { ...entry, done } }, "");
  };
  const move = (day: string, entry: PlannerEntry, to: Place) => {
    const next = moveEntry(book, day, entry.id, to);
    if (next === book || (to.date === day && (entry.time ?? null) === to.time && to.before === undefined)) return;
    const moved = findEntry(next, to.date, entry.id)!;
    change(next, { type: "move", date: day, to: to.date, entry: moved }, fill(t.moved, { text: entry.text, place: fill(to.time ? t.atTime : t.atList, { day: full(to.date), time: to.time ? clock(to.time) : "" }) }));
  };
  const act = (day: string, entry: PlannerEntry, action: string) => {
    goal.current = [textOf(entry.id), ...beside(day, entry)];
    const entries = entriesOn(book, day);
    if (action === "remove") return remove(day, entry);
    if (action === "tomorrow") return move(day, entry, { date: shiftDay(day, 1), time: entry.time ?? null });
    if (action === "untime") return move(day, entry, { date: day, time: null });
    if (action === "time") {
      const free = linesOf(entries, start, end, step).find((l) => !onLine(entries, l, step).length);
      return move(day, entry, { date: day, time: free ?? start });
    }
    const by = action === "earlier" ? -1 : 1;
    if (entry.time) {
      const at = Math.floor(minutesOf(entry.time) / step + (by < 0 ? -0.001 : 1)) * step;
      if (at >= 0 && at < 1440) move(day, entry, { date: day, time: timeOf(at) });
      return;
    }
    const list = onList(entries);
    const i = list.findIndex((e) => e.id === entry.id);
    const other = list[i + by];
    if (!other) return;
    move(day, entry, { date: day, time: null, before: by < 0 ? other.id : (list[i + 2]?.id ?? null) });
  };

  /* ── By hand ── */
  const hand = useRef<Hand | null>(null);
  const suppressed = useRef(false);
  const ghost = useRef<HTMLDivElement>(null);
  const [carried, setCarried] = useState<PlannerEntry | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const target = useRef<{ key: string; place: Place } | null>(null);

  const locate = (e: { clientX: number; clientY: number }) => {
    const r = bookEl.current!.getBoundingClientRect();
    const scale = r.width / bookEl.current!.offsetWidth || 1;
    // From the rings towards the page on the right, or on the left where the book opens that way.
    const along = drawn.current.side < 0 ? r.right - e.clientX : e.clientX - r.left;
    return { x: along / scale - (size.single ? 0 : size.width), tilt: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2)) * 0.05 };
  };
  const hold = (e: PointerEvent<HTMLElement>, day: string, entry: PlannerEntry) => {
    // Keys and presses in the menu of an entry come through here too: it is drawn elsewhere on the page.
    if (!e.currentTarget.contains(e.target as Node) || e.button !== 0 || !e.isPrimary || hand.current) return;
    const el = e.target as Element;
    if (el.closest("[data-su-still], input")) return;
    // A finger scrolls the page and turns the leaf; it carries an entry by the dots.
    if (e.pointerType !== "mouse" && !el.closest("[data-su-grip]")) return;
    hand.current = { kind: "entry", id: e.pointerId, x: e.clientX, y: e.clientY, date: day, entry, locked: false };
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.target as Node) || hand.current?.locked) return;
    suppressed.current = false;
    if (e.button !== 0 || !e.isPrimary || hand.current || !date || (e.target as Element).closest("input, [data-su-still], [data-su-grip]")) return;
    hand.current = { kind: "leaf", id: e.pointerId, x: locate(e).x, y: e.clientY, gain: 1, far: 0, speed: 0, time: e.timeStamp, locked: false };
  };
  /** Takes a leaf, if there is one to take that way. */
  const take = (h: Extract<Hand, { kind: "leaf" }>, x: number): boolean => {
    if (!date) return false;
    if (reduced) return true;
    if (turning) return !!engine().catch(x);
    const forward = x < h.x;
    const to = shiftDay(date, forward ? 1 : -1);
    if (clampDay(to) !== to || (!size.single && forward !== h.x > 0)) return false;
    // On one page the leaf that comes back is out of sight on the left: it follows the finger faster.
    const back = !forward && size.single;
    h.gain = back ? 2.1 : 1;
    const arm = back ? size.width * 0.8 : Math.abs(h.x);
    engine().grab(forward ? leafKey(date, to) : leafKey(to, date), arm, forward ? x : -arm, forward ? 1 : -1);
    setChain(forward ? [date, to] : [to, date]);
    return true;
  };
  const findPlace = (x: number, y: number, h: Extract<Hand, { kind: "entry" }>): { key: string; place: Place } | null => {
    for (const el of document.elementsFromPoint(x, y)) {
      if (!root.current?.contains(el)) continue;
      const tab = el.closest<HTMLElement>("[data-su-tab]")?.dataset.suTab;
      if (tab) return { key: `tab ${tab}`, place: { date: tab, time: h.entry.time ?? null } };
      const at = el.closest<HTMLElement>("[data-su-line]")?.dataset.suLine;
      if (at) return { key: `line ${at}`, place: { date: h.date, time: at } };
      const list = onList(entriesOn(book, h.date));
      const item = el.closest<HTMLElement>("[data-su-item]");
      if (item) {
        const r = item.getBoundingClientRect();
        const i = list.findIndex((o) => o.id === item.dataset.suItem) + (y > r.top + r.height / 2 ? 1 : 0);
        const before = list[i]?.id ?? null;
        return { key: before ? `before ${before}` : "end", place: { date: h.date, time: null, before } };
      }
      if (el.closest("[data-su-list]")) return { key: "end", place: { date: h.date, time: null, before: null } };
    }
    return null;
  };
  const drawGhost = (x: number, y: number) => {
    const el = ghost.current;
    const cover = el?.parentElement;
    if (!el || !cover) return;
    const r = cover.getBoundingClientRect();
    const scale = layoutScale(cover);
    const { side } = drawn.current;
    el.style.transform = `translate(${(x - (side < 0 ? r.right : r.left)) / scale.x + 10 * side}px, ${(y - r.top) / scale.y - 14}px) rotate(${-1.5 * side}deg)`;
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    if (h.kind === "entry") {
      if (!h.locked) {
        if (Math.hypot(e.clientX - h.x, e.clientY - h.y) < 5) return;
        h.locked = suppressed.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        setCarried(h.entry);
      }
      drawGhost(e.clientX, e.clientY);
      target.current = findPlace(e.clientX, e.clientY, h);
      setOver(target.current?.key ?? null);
      return;
    }
    const { x, tilt } = locate(e);
    if (h.locked) {
      const ms = Math.max(1, e.timeStamp - h.time);
      h.speed += (((x - h.x) * 1000) / ms - h.speed) * Math.min(1, ms / 40);
      h.time = e.timeStamp;
      h.far += x - h.x;
      engine().pull((x - h.x) * h.gain, tilt);
      h.x = x;
      return;
    }
    const [across, down] = [Math.abs(x - h.x), Math.abs(e.clientY - h.y)];
    if (Math.max(across, down) < 6) return;
    // A finger that goes up or down scrolls the page. A mouse does not scroll by pulling: it may start at a slant.
    if (down > across) return void (e.pointerType !== "mouse" && (hand.current = null));
    if (!take(h, x)) return void (hand.current = null);
    Object.assign(h, { locked: true, x, time: e.timeStamp });
    suppressed.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const letGo = (cancelled: boolean, now = 0) => {
    const h = hand.current;
    hand.current = null;
    if (!h) return;
    if (h.locked && bookEl.current?.hasPointerCapture(h.id)) bookEl.current.releasePointerCapture(h.id);
    if (h.kind === "entry") {
      const to = target.current;
      target.current = null;
      setCarried(null);
      setOver(null);
      if (h.locked && !cancelled && to) move(h.date, h.entry, to.place);
      return;
    }
    if (!h.locked || !date) return;
    if (reduced) {
      if (!cancelled && Math.abs(h.far) > 50) go(shiftDay(date, h.far < 0 ? 1 : -1));
      return;
    }
    const to = engine().release(cancelled || now - h.time > 90 ? 0 : h.speed);
    if (to && !cancelled) go(to);
  };
  const latest = useRef(letGo);
  useEffect(() => {
    latest.current = letGo;
  });
  useEffect(() => {
    const stop = () => latest.current(true);
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || !hand.current?.locked) return;
      e.stopPropagation();
      stop();
    };
    window.addEventListener("blur", stop);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("blur", stop);
      window.removeEventListener("keydown", key, true);
    };
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    if (!date || (e.key !== "PageUp" && e.key !== "PageDown") || e.altKey || e.ctrlKey || e.metaKey || !e.currentTarget.contains(e.target as Node)) return;
    e.preventDefault();
    go(shiftDay(date, e.key === "PageDown" ? 1 : -1));
  };

  /* ── What is drawn ── */
  const desk: PlannerDesk = {
    t, start, end, step, readOnly, today, clock, fill, editing, over, line, setLine, write, tick, act, hold,
    lifted: carried?.id ?? null,
    entries: (d) => entriesOn(book, d),
    weekday: (d) => dateText(f.weekday, noon(d)),
    month: (d) => dateText(f.month, noon(d)),
    edit: setEditing,
  };
  const left = (d: string, live: boolean): ReactNode => (
    <Sheet side="left">
      <DayHead desk={desk} date={d} live={live} />
      <PlanPart desk={desk} date={d} entries={entriesOn(book, d)} live={live} />
    </Sheet>
  );
  const right = (d: string, live: boolean): ReactNode => {
    const entries = entriesOn(book, d);
    return (
      <Sheet side="right">
        <div className="mb-5 @3xl:hidden">
          <DayHead desk={desk} date={d} live={live} />
          <PlanPart desk={desk} date={d} entries={entries} live={live} />
        </div>
        <ListHead desk={desk} entries={onList(entries)} className="mb-1.5 @3xl:mb-3 @3xl:h-12 @3xl:items-center" />
        <ListPart desk={desk} date={d} entries={entries} live={live} blank={linesOf(entries, start, end, step).length} />
      </Sheet>
    );
  };
  const first = chain[0];
  const lastDay = chain[chain.length - 1];
  const week = date ? weekOf(date, weekStart) : [];
  const previous = date ? shiftDay(date, -1) : null;
  const next = date ? shiftDay(date, 1) : null;
  const edges = stripEdges(size.width || 1);
  const hasToday = !!today && clampDay(today) === today;

  // A turn at the end of the days switches its own button off, and would drop the focus.
  const feet = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const at = document.activeElement;
    if (at instanceof HTMLButtonElement && at.disabled && feet.current?.contains(at)) (feet.current.querySelector<HTMLElement>("button:not(:disabled)") ?? root.current)?.focus();
  });

  return (
    <section ref={root} data-slot="ring-planner" aria-label={t.label} tabIndex={-1} onKeyDown={onKeyDown} onFocus={(e) => void (inUse.current = e.currentTarget.contains(e.target) ? e.target : null)} onBlur={() => void (inUse.current = null)} aria-busy={!date || undefined} className={cn("@container w-full min-w-0 overflow-x-clip outline-none [--su-side:1] in-[[dir=rtl]]:[--su-flip:-1_1] in-[[dir=rtl]]:[--su-side:-1]", className)}>
      {/* The binder is bound on the right where the page runs from right to left. `--su-side` turns round what CSS has
          no word for: from a class until the planner has looked for itself. */}
      <div className="relative mx-auto max-w-5xl @3xl:pe-12">
        {/* The tabs of the week stand out over the paper: on top of one page, beside two. */}
        <nav aria-label={t.week} className="flex gap-1 px-4 @3xl:absolute @3xl:top-12 @3xl:end-0 @3xl:w-[3.35rem] @3xl:flex-col @3xl:px-0">
          {(week.length ? week : Array.from({ length: 7 }, () => null)).map((d, i) => {
            const here = d === date && !!d;
            const off = !d || clampDay(d) !== d;
            return (
              <button
                key={i}
                type="button"
                data-su-tab={d && !off ? d : undefined}
                disabled={off}
                aria-label={d ? full(d) : undefined}
                aria-current={here ? "page" : undefined}
                onClick={() => d && go(d)}
                className={cn(
                  "relative flex h-11 min-w-0 flex-1 flex-col items-center justify-center pb-1 text-[11.5px] leading-[14px] transition-[background-color,color,translate] duration-200 ease-out motion-reduce:transition-none @max-3xl:rounded-t-[9px] @3xl:h-13 @3xl:flex-none @3xl:rounded-e-[9px] @3xl:ps-[calc(0.4375rem-var(--su-side)*0.1875rem)] @3xl:pb-0",
                  focusRing,
                  here
                    ? "z-10 translate-y-0.5 bg-card font-semibold text-foreground shadow-[0_-1px_0_var(--border),1px_0_0_var(--border),-1px_0_0_var(--border)] @3xl:translate-x-0 @3xl:translate-y-0 @3xl:shadow-[0_-1px_0_var(--border),calc(var(--su-side)*1px)_0_0_var(--border),0_1px_0_var(--border)]"
                    : "translate-y-1 bg-[color-mix(in_oklab,var(--foreground)_8%,var(--card))] text-[color:color-mix(in_oklab,var(--foreground)_72%,var(--card))] @3xl:translate-x-[calc(var(--su-side)*-0.375rem)] @3xl:translate-y-0",
                  !here && !off && "cursor-pointer hover:text-foreground",
                  off && "opacity-50",
                  over === `tab ${d}` && "bg-[color-mix(in_oklab,var(--su-planner-ink,var(--chart-1))_26%,var(--card))]! text-foreground",
                )}
              >
                <bdi suppressHydrationWarning className="max-w-full truncate">{d ? dateText(f.short, noon(d)) : ""}</bdi>
                <span className="text-[14px] leading-4 font-semibold tabular-nums">{d ? Number(d.slice(8)) : ""}</span>
                {d && d === today && <span aria-hidden="true" className="absolute end-1.5 top-1 size-1.5 rounded-full bg-[var(--su-planner-ink,var(--chart-1))]" />}
              </button>
            );
          })}
        </nav>

        {/* The cover. */}
        <div data-su-cover="" className="relative rounded-[16px] bg-[var(--su-planner-cover,color-mix(in_oklab,var(--chart-1)_56%,black))] py-2.5 ps-6 pe-2.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.22),inset_0_-2px_3px_rgb(0_0_0/0.35),0_1px_2px_rgb(0_0_0/0.12),0_18px_32px_-16px_rgb(0_0_0/0.4)] @3xl:p-3.5">
          <span aria-hidden="true" className="absolute inset-[5px] rounded-[12px] border border-dashed border-white/25" />
          <div
            ref={bookEl}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => hand.current?.id === e.pointerId && letGo(false, e.timeStamp)}
            onPointerCancel={(e) => hand.current?.id === e.pointerId && letGo(true)}
            // A finger is first held by what it touched: that one losing it to the book is not the end.
            onLostPointerCapture={(e) => e.target === e.currentTarget && hand.current?.id === e.pointerId && letGo(true)}
            onClickCapture={(e) => {
              if (!suppressed.current) return;
              suppressed.current = false;
              e.stopPropagation();
              e.preventDefault();
            }}
            className="relative grid touch-pan-y grid-cols-1 select-none data-su-sized:grid-rows-[minmax(0,1fr)] @3xl:grid-cols-2 [&_input]:select-text"
          >
            {/* The pages underneath, seen at their edges. */}
            <span aria-hidden="true" className="absolute inset-y-[3px] -end-[5px] w-3 rounded-e-[7px] bg-[repeating-linear-gradient(calc(var(--su-side)*90deg),var(--card)_0_1px,color-mix(in_oklab,var(--foreground)_18%,var(--card))_1px_2px)]" />
            <span aria-hidden="true" className="absolute inset-y-[3px] -start-[5px] hidden w-3 rounded-s-[7px] bg-[repeating-linear-gradient(calc(var(--su-side)*-90deg),var(--card)_0_1px,color-mix(in_oklab,var(--foreground)_18%,var(--card))_1px_2px)] @3xl:block" />
            <div ref={leftEl} inert={turning} className={cn("hidden min-w-0 in-data-su-sized:overflow-clip @3xl:block", turning ? "absolute inset-y-0 start-0 w-1/2" : "relative")}>
              {first ? left(first, !turning) : <Blank side="left" />}
            </div>
            <div ref={rightEl} inert={turning} className={cn("relative min-w-0 in-data-su-sized:overflow-clip", turning && "@3xl:col-start-2")}>
              {lastDay ? right(lastDay, !turning) : <Blank side="right">{t.waiting}</Blank>}
            </div>
            <span ref={(el) => void (shadows.current.left = el)} aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-0 hidden w-1/2 origin-[calc(50%+var(--su-side)*50%)_50%] bg-linear-[calc(var(--su-side)*-90deg)_in_oklab] from-black/5 via-black/20 via-60% to-transparent opacity-0 @3xl:block" />
            <span ref={(el) => void (shadows.current.right = el)} aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-0 w-full origin-[calc(50%-var(--su-side)*50%)_50%] bg-linear-[calc(var(--su-side)*90deg)_in_oklab] from-black/5 via-black/20 via-60% to-transparent opacity-0 @3xl:start-1/2 @3xl:w-1/2" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20" style={{ perspective: DEPTH }}>
              <div className="absolute inset-y-0 start-0 [transform-style:preserve-3d] @3xl:start-1/2">
                {size.width > 0 &&
                  chain.slice(1).map((b, i) => {
                    const a = chain[i]!;
                    const key = leafKey(a, b);
                    return <PlannerLeaf key={key} front={right(a, false)} back={size.single ? <Ruled /> : left(b, false)} width={size.width} edges={edges} register={(parts) => engine().register(key, parts)} />;
                  })}
                {HOLES.map(({ edge, px }) => (
                  <span key={edge + px} className="absolute start-0 h-[9px] w-12 translate-x-[calc(var(--su-side)*-50%)] rounded-full bg-[linear-gradient(to_bottom,rgb(255_255_255/0.85),rgb(255_255_255/0.1)_38%,rgb(0_0_0/0.35)),linear-gradient(calc(var(--su-side)*90deg),#8d8f94,#eceef0_28%,#a4a7ab_70%,#76787c)] shadow-[0_3px_4px_rgb(0_0_0/0.28)] [transform:translateZ(24px)]" style={{ [edge]: px - 4.5 }} />
                ))}
              </div>
            </div>
          </div>
          {carried && (
            <div ref={ghost} aria-hidden="true" className="pointer-events-none absolute start-0 top-0 z-30 max-w-64 rounded-md border bg-card px-3 py-1.5 text-[13.5px] leading-5 text-card-foreground shadow-lg">
              <span dir="auto" className="line-clamp-2 break-words">{carried.text}</span>
            </div>
          )}
        </div>

        <div ref={feet} className="mt-4 flex items-center justify-between gap-2">
          <Button variant="ghost" icon={<Chevron back />} disabled={!previous || clampDay(previous) !== previous} onClick={() => previous && go(previous)} aria-label={previous ? full(previous) : t.week}>
            {previous ? dateText(f.weekday, noon(previous)) : "…"}
          </Button>
          <Button variant="secondary" disabled={!hasToday || date === today} onClick={() => today && go(today)}>
            {t.today}
          </Button>
          <Button variant="ghost" iconRight={<Chevron />} disabled={!next || clampDay(next) !== next} onClick={() => next && go(next)} aria-label={next ? full(next) : t.week}>
            {next ? dateText(f.weekday, noon(next)) : "…"}
          </Button>
        </div>
      </div>
      <p className="sr-only">{t.keys}</p>
      <p role="status" className="sr-only">
        {said && holds(said) ? said.text : ""}
      </p>
    </section>
  );
}

const Blank = ({ side, children }: { side: "left" | "right"; children?: ReactNode }) => (
  <Sheet side={side} className="min-h-[640px]">
    {children && <span className="sr-only">{children}</span>}
  </Sheet>
);

/** The back of a leaf when one page is seen: lines, and nothing written. */
const Ruled = () => (
  <Sheet side="left">
    <span className="mt-15 flex-1 bg-[repeating-linear-gradient(to_bottom,transparent_0_26px,color-mix(in_oklab,var(--foreground)_9%,var(--card))_26px_27px)]" />
  </Sheet>
);

const Chevron = ({ back = false }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="[scale:var(--su-flip,none)]">
    <path d={back ? "M9.75 3.75 5.5 8l4.25 4.25" : "M6.25 3.75 10.5 8l-4.25 4.25"} />
  </svg>
);

export default RingPlanner;
