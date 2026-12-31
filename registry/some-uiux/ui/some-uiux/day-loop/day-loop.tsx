"use client";
/** @registry name="day-loop" type="ui" title="Day Loop" description="A day of stops held by one rubber band. Pull the band over a stop to add it, pull it off to drop it: the fuller the day the thinner the band, and past the end of the day it snaps." */

/**
 * DayLoop: the plan of a day as a rubber band that runs from home around every stop and back. The board, the list beside
 * it and the keyboard change the same ordered plan, and the band goes where the plan says: a change from outside moves
 * it just as a hand does. A stop that does not fit never gets into the plan: the band snaps and a new one comes out of home.
 */
/* Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/tight-schedule.tsx at f353814.
   Rewritten for some-uiux: the plan is also a list with buttons, stops can be moved, travel times can come from anywhere,
   and the board takes a map of your own. */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { EASE, prefersReducedMotion, TickNumber, useFlip } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { bandWidth, createBand, pathOf, restingLine, type Band, type Peg } from "./day-loop-band";
import { placeNames, SIDES, type Spot } from "./day-loop-labels";
import { cheapestPlace, distance, knownPlan, minutesOf, putAt, samePlan, timeDay, type DayPlace, type DayPoint, type DayTiming, type Travel } from "./day-loop-plan";

export { minutesOf, timeDay } from "./day-loop-plan";
export type { DayPlace, DayTiming, DayVisit, Travel } from "./day-loop-plan";

export interface DayStop extends DayPoint {
  /** Drawn on the peg instead of the minutes. */
  icon?: ReactNode;
  /** Where the name goes. Default: the side with the most room, off the band and the other names. */
  label?: "below" | "above";
}

export const DAY_LOOP_MESSAGES = {
  back: "Back at {time}",
  free: "{span} free",
  over: "{span} over",
  full: "Full day",
  total: "{stay} at {n} stops, {travel} on the way",
  totalOne: "{stay} at 1 stop, {travel} on the way",
  totalNone: "No stops yet",
  plan: "Today’s plan",
  rest: "Not on the plan",
  leave: "Leave",
  home: "Back",
  onWay: "{span} on the way",
  adds: "{span} more",
  tooLong: "{span} too long",
  add: "Add {name}",
  remove: "Take {name} out",
  earlier: "Move {name} earlier",
  later: "Move {name} later",
  peg: "{name}, {span}",
  board: "Board of stops",
  hint: "Pull the band over a stop, or tap the stop.",
  keys: "Arrow keys go from stop to stop, Enter adds or takes out, Shift and an arrow key moves the stop in the plan.",
  added: "{name} is in, stop {i} of {n}. {left}.",
  removed: "{name} is out. {left}.",
  moved: "{name} is now stop {i} of {n}. {left}.",
  snapped: "Snap! {name} makes the day {span} too long.",
  snappedMove: "Snap! In that order the day is {span} too long.",
  torn: "Snap! That is further than the day goes.",
  hours: "{n} h",
  minutes: "{n} min",
};
export type DayLoopMessages = typeof DAY_LOOP_MESSAGES;

export interface DayLoopProps {
  /** Where the day begins and ends. */
  home: DayPlace & { icon?: ReactNode };
  stops: readonly DayStop[];
  /** The ids of the day's stops, in order. Give it with `onChange` to keep it yourself. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  /** The new plan in order, and its times. */
  onChange?: (plan: string[], timing: DayTiming) => void;
  /** A stop was refused because the day would be `minutes` too long. */
  onSnap?: (id: string | null, minutes: number) => void;
  /** When you leave home and when you have to be back, "09:00". */
  start?: string;
  end?: string;
  /** Minutes from one place to another. Default: the distance on the board times `pace`. */
  travel?: Travel;
  /** Minutes for one board unit. Default 0.1. */
  pace?: number;
  /** Size of the board in board units. Default 560 by 420. */
  board?: { width: number; height: number };
  /** A map to lie under the pegs, as large as the board. Default: a pegboard. */
  children?: ReactNode;
  /** Only to look at. */
  readOnly?: boolean;
  /** Language of the times. Default "en-US". */
  locale?: string;
  messages?: Partial<DayLoopMessages>;
  /** Accessible name. Default: `messages.plan`. */
  label?: string;
  className?: string;
}

const NO_PLAN: readonly string[] = [];
const BOARD = { width: 560, height: 420 };
const HOME_R = 20;
/** Pixels a peg is wide at least, however small the board. */
const LEAST = 15;
const fill = (text: string, words: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, key: string) => String(words[key] ?? all));
/** A longer stay is a bigger peg. */
const pegSize = (stay: number) => Math.min(34, 13.5 + Math.max(0, stay) * 0.115);

interface Drag {
  pointer: number;
  x: number;
  y: number;
  /** The planned stop that was pulled off, or null for a free part of the band. */
  from: string | null;
  /** Where in the plan (without `from`) it goes. */
  gap: number;
  over: string | null;
  moved: boolean;
}

export function DayLoop({ home, stops, value, defaultValue, onChange, onSnap, start = "09:00", end = "17:00", travel, pace = 0.1, board = BOARD, children, readOnly = false, locale = "en-US", messages, label, className }: DayLoopProps) {
  const t = { ...DAY_LOOP_MESSAGES, ...messages };
  const uid = useId();
  const [own, setOwn] = useState<readonly string[]>(defaultValue ?? NO_PLAN);
  const raw = value ?? own;
  const plan = useMemo(() => knownPlan(raw, stops), [raw, stops]);
  const from = minutesOf(start);
  const until = minutesOf(end);
  const time = (ids: readonly string[]) => timeDay(home, stops, ids, from, until, travel ?? ((a, b) => distance(a, b) * pace));
  const timing = time(plan);
  const window_ = Math.max(1, until - from);
  const loadOf = (free: number) => 1 - free / window_;
  const load = loadOf(timing.free);

  /* ── Words ── */
  const clockFormat = useMemo(() => new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: "UTC" }), [locale]);
  const clock = (min: number) => dateText(clockFormat, Math.round(min) * 60_000);
  const span = (min: number) => {
    const m = Math.round(Math.abs(min));
    const h = Math.floor(m / 60);
    return [h ? fill(t.hours, { n: h }) : "", m % 60 || !h ? fill(t.minutes, { n: m % 60 }) : ""].filter(Boolean).join(" ");
  };
  const left = (free: number) => (Math.round(free) === 0 ? t.full : fill(free < 0 ? t.over : t.free, { span: span(free) }));
  const stopOf = (id: string) => stops.find((s) => s.id === id);
  const nameOf = (id: string) => stopOf(id)?.name ?? id;

  /** The last message, and the plan it is about: a change the page refuses, or one of its own, takes the words with it. */
  const [note, setNote] = useState<{ plan: readonly string[]; text: string } | null>(null);
  const said = note && samePlan(note.plan, plan) ? note.text : "";
  /** The stop that was too much, and by how many minutes. */
  const [refused, setRefused] = useState<{ id: string; over: number } | null>(null);
  /** The day as it would be if the hand let go now. */
  const [held, setHeld] = useState<{ ids: string[]; over: string | null; free: number; back: number } | null>(null);

  /* ── The board ── */
  const boardRef = useRef<HTMLDivElement>(null);
  const pegRefs = useRef(new Map<string, HTMLButtonElement>());
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const band = useRef<Band | null>(null);
  const [scale, setScale] = useState(1);
  const radius = useCallback((stay: number | null) => Math.max(stay === null ? HOME_R : pegSize(stay), LEAST / scale), [scale]);
  const homePeg: Peg = { id: "", x: home.x, y: home.y, r: radius(null) + 2 };
  const pegOf = (s: DayStop): Peg => ({ id: s.id, x: s.x, y: s.y, r: radius(s.stay) + 2 });
  const pegs = [homePeg, ...plan.map((id) => pegOf(stopOf(id)!))];
  // Drawn once: from then on the band is moved by hand, and React must not put it back.
  const [resting] = useState(() => pathOf(restingLine(pegs, load), true));

  useLayoutEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const read = () => setScale(Math.max(0.1, el.clientWidth / board.width));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [board.width]);

  const drawnAt = useRef(scale);
  const shape = JSON.stringify([pegs, Math.round(load * 1e4)]);
  /* The names stand where the band will lie, not where it is on its way: they move once, and never while it is pulled. */
  const letter = Math.max(11.5, Math.min(0.0235 * board.width * scale, 14)) / scale;
  const nameBox = (name: string, r: Peg, second: boolean, side?: "below" | "above") => {
    const most = board.width * 0.24;
    const long = Math.max(name.length, second ? 7 : 0) * letter * 0.56;
    return { ...r, width: Math.min(most, long), height: (Math.ceil(long / most) + (second ? 1 : 0)) * letter * 1.18, sides: side && [SIDES[side === "above" ? 1 : 0]!], first: second };
  };
  const names = [{ ...nameBox(home.name, homePeg, false), first: true }, ...stops.map((s) => ({ ...nameBox(s.name, pegOf(s), plan.includes(s.id) || !!s.icon, s.label), id: ` ${s.id}` }))];
  const written = JSON.stringify(names);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `shape` and `written` say when something it reads has changed
  const spots = useMemo(() => placeNames(names, restingLine(pegs, load), bandWidth(load) / 2 + 2, board), [shape, written, board.width, board.height]);
  /** Counts answers to `onChange`: a plan the parent refuses has to go back too. */
  const [asked, setAsked] = useState(0);
  const [atFirst] = useState(plan);
  /** Names go to their first places without a glide. */
  const lively = asked > 0 || !samePlan(atFirst, plan);
  const drag = useRef<Drag | null>(null);
  /** The hand is empty again. Changes nothing. */
  const endDrag = () => {
    const d = drag.current;
    drag.current = null;
    setHeld(null);
    if (d && boardRef.current?.hasPointerCapture(d.pointer)) boardRef.current.releasePointerCapture(d.pointer);
  };
  useLayoutEffect(() => {
    const first = !band.current;
    band.current ??= createBand(() => ({ band: paths.current.slice(0, 4), torn: paths.current.slice(4) }), prefersReducedMotion);
    // The plan changed under the hand: the hand has nothing to hold any more.
    if (drag.current) endDrag();
    // A board of another size is not a change of plan.
    band.current.sync(pegs, load, first || drawnAt.current !== scale);
    drawnAt.current = scale;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `shape` says when the pegs or the load changed
  }, [shape, asked]);
  useEffect(
    () => () => {
      band.current?.stop();
      band.current = null;
    },
    [],
  );

  /* ── Changing the plan ── */
  const words = (free: number) => left(free);
  const commit = (next: string[], say: (timing: DayTiming) => string) => {
    const timed = time(next);
    setRefused(null);
    setNote({ plan: next, text: say(timed) });
    if (value === undefined) setOwn(next);
    onChange?.(next, timed);
    setAsked((n) => n + 1);
  };
  /** A longer day that is over the limit does not happen. A day that was too long already may still get shorter. */
  const fits = (next: DayTiming) => next.free >= 0 || next.back <= timing.back;
  const refuse = (id: string, over: number, move = false) => {
    setRefused({ id, over });
    setNote({ plan, text: fill(move ? t.snappedMove : t.snapped, { name: nameOf(id), span: span(over) }) });
    onSnap?.(id, over);
    if (!prefersReducedMotion()) pegRefs.current.get(id)?.animate([{ transform: "none" }, { transform: "translate(3px, -16px)", offset: 0.35, easing: EASE.inOut }, { transform: "none", offset: 0.78 }, { transform: "translateY(-3px)", offset: 0.89 }, { transform: "none" }], { duration: 520, delay: move ? 0 : 230, easing: EASE.out });
  };
  const place = (id: string) => cheapestPlace(plan, id, (p) => time(p).back);
  const add = (id: string): boolean => {
    const at = place(id);
    const next = putAt(plan, id, at);
    const timed = time(next);
    if (!fits(timed)) {
      band.current?.reach(at, pegOf(stopOf(id)!));
      refuse(id, -timed.free);
      return false;
    }
    commit(next, (d) => fill(t.added, { name: nameOf(id), i: at + 1, n: next.length, left: words(d.free) }));
    return true;
  };
  const remove = (id: string) =>
    commit(
      plan.filter((x) => x !== id),
      (d) => fill(t.removed, { name: nameOf(id), left: words(d.free) }),
    );
  const moveTo = (next: string[], id: string) => {
    const timed = time(next);
    if (!fits(timed)) {
      const s = stopOf(id)!;
      band.current?.snap(s.x, s.y);
      band.current?.sync(pegs, load);
      return refuse(id, -timed.free, true);
    }
    commit(next, (d) => fill(t.moved, { name: nameOf(id), i: next.indexOf(id) + 1, n: next.length, left: words(d.free) }));
  };
  const shift = (id: string, by: 1 | -1) => {
    const i = plan.indexOf(id);
    if (i < 0 || i + by < 0 || i + by >= plan.length) return;
    const next = [...plan];
    [next[i], next[i + by]] = [next[i + by]!, next[i]!];
    moveTo(next, id);
  };

  /* ── By hand ── */
  const where = (e: { clientX: number; clientY: number }) => {
    const r = boardRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * board.width, y: ((e.clientY - r.top) / r.height) * board.height };
  };
  const pegUnder = (x: number, y: number, room: number) => {
    let best: DayStop | null = null;
    let least = room;
    for (const s of stops) {
      const d = Math.hypot(s.x - x, s.y - y) - radius(s.stay);
      if (d < least) [best, least] = [s, d];
    }
    return best;
  };
  const room = Math.max(12, 20 / scale);
  const suppressed = useRef(false);

  /** What would be planned if the hand let go at `over`. */
  const proposal = (d: Drag): string[] => {
    const rest = d.from ? plan.filter((x) => x !== d.from) : plan;
    return d.over ? putAt(rest, d.over, d.gap) : rest;
  };
  const show = (d: Drag, x: number, y: number) => {
    const ids = proposal(d);
    const timed = time(ids);
    let { free, back } = timed;
    if (!d.over) {
      // A detour to the hand, at the speed of the rest of the day.
      const all = [home, ...ids.map((id) => stopOf(id)!), home] as DayPlace[];
      const a = all[d.gap]!;
      const b = all[d.gap + 1]!;
      const far = all.reduce((sum, p, i) => (i ? sum + distance(p, all[i - 1]!) : 0), 0);
      const rate = far > 1 && timed.travel ? timed.travel / far : pace;
      const more = (distance(a, { x, y }) + distance({ x, y }, b) - distance(a, b)) * rate;
      free -= more;
      back += more;
    }
    if (!d.over && free < -Math.max(30, window_ * 0.2)) {
      // Pulled further than the day is long.
      band.current?.snap(x, y);
      setNote({ plan, text: t.torn });
      onSnap?.(null, Math.round(-free));
      endDrag();
      band.current?.sync(pegs, load);
      return;
    }
    band.current?.pull(x, y, d.over ? pegOf(stopOf(d.over)!) : null, loadOf(free), free < 0);
    setHeld((was) => (was && was.over === d.over && samePlan(was.ids, ids) && Math.round(was.free) === Math.round(free) ? was : { ids, over: d.over, free: Math.round(free), back: Math.round(back) }));
  };
  const cancelDrag = () => {
    if (!drag.current) return;
    endDrag();
    band.current?.letGo();
    band.current?.sync(pegs, load);
  };
  const lay = useRef(cancelDrag);
  useEffect(() => {
    lay.current = cancelDrag;
  });
  useEffect(() => {
    const el = boardRef.current;
    const stop = () => lay.current();
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || !drag.current) return;
      e.stopPropagation();
      stop();
    };
    // A finger on the band pulls it. Anywhere else it scrolls the page.
    const touch = (e: TouchEvent) => {
      if (drag.current && e.cancelable) e.preventDefault();
    };
    window.addEventListener("blur", stop);
    window.addEventListener("keydown", key, true);
    el?.addEventListener("touchmove", touch, { passive: false });
    return () => {
      window.removeEventListener("blur", stop);
      window.removeEventListener("keydown", key, true);
      el?.removeEventListener("touchmove", touch);
    };
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current) return;
    suppressed.current = false;
    if (readOnly || e.button !== 0 || !e.isPrimary) return;
    const { x, y } = where(e);
    const id = (e.target as Element).closest<HTMLElement>("[data-su-peg]")?.dataset.suPeg;
    if (id !== undefined) {
      const at = plan.indexOf(id);
      if (at >= 0) drag.current = { pointer: e.pointerId, x, y, from: id, gap: at, over: id, moved: false };
      return;
    }
    const gap = band.current?.near(x, y, Math.max(14, 18 / scale)) ?? -1;
    if (gap < 0) return;
    drag.current = { pointer: e.pointerId, x, y, from: null, gap, over: null, moved: true };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.style.cursor = "grabbing";
    setRefused(null);
    band.current?.grab(gap, x, y);
    show(drag.current, x, y);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const { x, y } = where(e);
    const d = drag.current;
    if (!d) {
      const near = !readOnly && e.pointerType === "mouse" && (band.current?.near(x, y, 14) ?? -1) >= 0;
      e.currentTarget.style.cursor = near ? "grab" : "";
      return;
    }
    if (d.pointer !== e.pointerId) return;
    if (!d.moved) {
      if (Math.hypot(x - d.x, y - d.y) * scale < 6) return;
      d.moved = true;
      suppressed.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.cursor = "grabbing";
      setRefused(null);
      band.current?.lift(d.from!);
    }
    const s = pegUnder(x, y, d.over ? room + 8 : room * 0.7);
    const at = s ? plan.indexOf(s.id) : -1;
    // A stop beside the hand's own gap is where it is already; one pulled off only trades places with a new one.
    const taken = at >= 0 && s!.id !== d.from && (d.from !== null || at === d.gap || at === d.gap - 1);
    d.over = s && !taken ? s.id : null;
    show(d, x, y);
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    e.currentTarget.style.cursor = "";
    if (!d.moved) {
      drag.current = null;
      return;
    }
    const { x, y } = where(e);
    const next = proposal(d);
    endDrag();
    if (samePlan(next, plan)) {
      if (d.over) band.current?.adopt(d.over);
      else band.current?.letGo();
      return band.current?.sync(pegs, load);
    }
    if (!d.over) return remove(d.from!);
    const timed = time(next);
    if (!fits(timed)) {
      band.current?.snap(x, y);
      band.current?.sync(pegs, load);
      return refuse(d.over, -timed.free, plan.includes(d.over));
    }
    band.current?.adopt(d.over);
    if (plan.includes(d.over)) moveTo(next, d.over);
    else commit(next, (day) => fill(t.added, { name: nameOf(d.over!), i: next.indexOf(d.over!) + 1, n: next.length, left: words(day.free) }));
  };

  /* ── By keys ── */
  const [focused, setFocused] = useState<string | null>(null);
  const tabStop = stops.some((s) => s.id === focused) ? focused : (stops[0]?.id ?? null);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!way || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (e.shiftKey) {
      if (!readOnly) shift(id, way[0]! + way[1]! > 0 ? 1 : -1);
      return;
    }
    const here = stopOf(id)!;
    // The nearest stop that way: straight ahead counts double.
    const next = stops
      .map((s) => {
        const [dx, dy] = [s.x - here.x, s.y - here.y];
        const ahead = dx * way[0]! + dy * way[1]!;
        return { s, ahead, cost: ahead + 2 * Math.abs(dx * way[1]! + dy * way[0]!) };
      })
      .filter((c) => c.s.id !== id && c.ahead > 4)
      .sort((a, b) => a.cost - b.cost)[0]?.s;
    if (next) pegRefs.current.get(next.id)?.focus();
  };

  /* ── The list ── */
  /** Everything with buttons in it. */
  const listRef = useRef<HTMLDivElement>(null);
  const planRef = useRef<HTMLOListElement>(null);
  useFlip(planRef);
  /** Which button gets the focus once the list has changed: a row that goes takes its buttons with it. */
  const goal = useRef<{ kind: "remove" | "add" | "earlier" | "later"; id: string }[] | null>(null);
  useLayoutEffect(() => {
    const wanted = goal.current;
    goal.current = null;
    if (!wanted) return;
    for (const { kind, id } of wanted) {
      const el = listRef.current?.querySelector<HTMLButtonElement>(`[data-su-do="${kind}"][data-su-id="${CSS.escape(id)}"]`);
      if (el && !el.disabled) return el.focus();
    }
  });
  const rest = stops.filter((s) => !plan.includes(s.id));
  const near = (list: readonly string[], id: string) => {
    const i = list.indexOf(id);
    return [list[i + 1], list[i - 1]].filter((x): x is string => x !== undefined);
  };
  const press = (e: MouseEvent, kind: "remove" | "add" | "earlier" | "later", id: string) => {
    // After a press the focus stays with the work: the next row, the other arrow, or the same stop in the other list.
    if (kind === "add") {
      if (!add(id)) return;
      goal.current = [{ kind, id }, ...near(rest.map((s) => s.id), id).map((x) => ({ kind, id: x })), { kind: "remove" as const, id }];
    } else if (kind === "remove") {
      goal.current = [{ kind, id }, ...near(plan, id).map((x) => ({ kind, id: x })), { kind: "add" as const, id }];
      remove(id);
    } else {
      goal.current = [{ kind, id }, { kind: kind === "earlier" ? "later" : "earlier", id }];
      shift(id, kind === "earlier" ? -1 : 1);
    }
    // Safari does not focus a button it is pressed on.
    (e.currentTarget as HTMLElement).focus();
  };

  const now = held ?? { ids: plan, over: null, free: timing.free, back: timing.back };
  const shownTimes = held ? time(held.ids) : timing;
  const arrivals = new Map(shownTimes.visits.map((v) => [v.id, v.arrive]));
  const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;
  const unit = `calc(100cqw / ${board.width})`;
  const wide = (r: number) => ({ width: `max(${LEAST * 2}px, calc(${unit} * ${(r * 2).toFixed(2)}))` });

  return (
    <section
      data-slot="day-loop"
      aria-label={label ?? t.plan}
      className={cn("@container w-full min-w-0 overflow-hidden rounded-2xl border bg-card text-card-foreground", className)}
    >
      <div ref={listRef} className="grid @3xl:grid-cols-[minmax(0,1fr)_21.5rem]">
        <div className="flex min-w-0 flex-col">
          <div className="flex items-end justify-between gap-3 px-5 pt-5 pb-3 @3xl:px-6">
            <p className="min-w-0 text-[26px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance @md:text-[32px]">
              <Around text={t.back}><bdi>{held ? <span className="tabular-nums">{clock(now.back)}</span> : <TickNumber value={now.back} format={clock} />}</bdi></Around>
            </p>
            <span
              className={cn(
                "mb-0.5 flex-none rounded-full px-2.5 py-1 text-[13px] font-medium tabular-nums transition-colors",
                now.free < 0 ? "bg-red-500/12 text-red-700 dark:bg-red-500/18 dark:text-red-300" : "bg-muted text-foreground",
              )}
            >
              <bdi>{held ? left(now.free) : <TickNumber value={now.free} format={(n) => left(Math.round(n))} />}</bdi>
            </span>
          </div>

          <div
            ref={boardRef}
            role="group"
            aria-label={t.board}
            aria-describedby={readOnly ? undefined : `${uid}-keys`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={(e) => drag.current?.pointer === e.pointerId && cancelDrag()}
            // A finger is first held by the peg it touched: that one losing it to the board is not the end.
            onLostPointerCapture={(e) => e.target === e.currentTarget && drag.current?.pointer === e.pointerId && cancelDrag()}
            onClickCapture={(e) => {
              if (!suppressed.current) return;
              suppressed.current = false;
              e.stopPropagation();
              e.preventDefault();
            }}
            className="@container relative isolate w-full touch-pan-y overflow-hidden border-y bg-muted/40 select-none [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]"
            style={{ aspectRatio: `${board.width} / ${board.height}` }}
          >
            <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 [&>svg]:block [&>svg]:size-full", !children && "bg-[radial-gradient(circle_at_50%_50%,color-mix(in_oklab,var(--foreground)_14%,transparent)_0_1.5px,transparent_2px)] bg-size-[calc(100cqw/20)_calc(100cqw/20)]")}>
              {children}
            </div>
            <svg viewBox={`0 0 ${board.width} ${board.height}`} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute inset-0 size-full">
              {[0, 4].map((first) => (
                <g key={first}>
                  {[
                    { transform: "translate(3 5)", className: "stroke-black/15 dark:stroke-black/45" },
                    { className: "stroke-[color-mix(in_oklab,var(--su-loop-band,var(--chart-5))_68%,black)]" },
                    { transform: "translate(-0.4 -0.8)", className: "stroke-[color-mix(in_oklab,var(--su-loop-band,var(--chart-5)),white_var(--su-loop-pale,0%))]" },
                    { transform: "translate(-1 -2)", className: "stroke-white/50" },
                  ].map((p, i) => (
                    <path
                      key={i}
                      ref={(el) => {
                        paths.current[first + i] = el;
                      }}
                      {...p}
                      d={first ? "" : resting}
                      strokeWidth={[8, 8, 6, 1.4][i]}
                      suppressHydrationWarning
                    />
                  ))}
                </g>
              ))}
            </svg>

            <span className="pointer-events-none absolute grid aspect-square -translate-1/2 place-items-center rounded-full bg-foreground text-background shadow-[0_2px_0_color-mix(in_oklab,var(--foreground)_60%,black),2px_5px_8px_rgb(0_0_0/0.28)] [&_svg]:size-[52%]" style={{ left: pct(home.x, board.width), top: pct(home.y, board.height), ...wide(HOME_R) }}>
              {home.icon ?? <HouseGlyph />}
            </span>
            <Label x={home.x} y={home.y} board={board} name={home.name} spot={spots.get("")!} lively={lively} />

            {stops.map((s) => {
              const planned = now.ids.includes(s.id);
              const arrive = arrivals.get(s.id);
              const no = refused?.id === s.id ? refused.over : held?.over === s.id && held.free < 0 ? -held.free : 0;
              return (
                <div key={s.id} className="contents">
                  <button
                    type="button"
                    ref={(el) => {
                      if (el) pegRefs.current.set(s.id, el);
                      else pegRefs.current.delete(s.id);
                    }}
                    data-su-peg={s.id}
                    aria-pressed={plan.includes(s.id)}
                    aria-label={fill(t.peg, { name: s.name, span: span(s.stay) })}
                    aria-disabled={readOnly || undefined}
                    tabIndex={tabStop === s.id ? 0 : -1}
                    onFocus={() => setFocused(s.id)}
                    onKeyDown={(e) => onKeyDown(e, s.id)}
                    onClick={() => !readOnly && (plan.includes(s.id) ? remove(s.id) : add(s.id))}
                    className={cn(
                      "peer absolute grid aspect-square -translate-1/2 place-items-center rounded-full border font-semibold tabular-nums outline-offset-4 transition-[background-color,border-color,box-shadow,color,scale] duration-200 ease-out motion-reduce:transition-none [&_svg]:size-[50%]",
                      // The finger gets 44px, however small the peg.
                      "after:absolute after:top-1/2 after:left-1/2 after:size-11 after:-translate-1/2 after:rounded-full",
                      focusRing,
                      readOnly ? "cursor-default" : planned ? "cursor-grab" : "cursor-pointer",
                      planned
                        ? "border-transparent bg-background text-foreground shadow-[0_2px_0_color-mix(in_oklab,var(--foreground)_24%,var(--background)),2px_6px_9px_rgb(0_0_0/0.24)] dark:bg-foreground dark:text-background dark:shadow-[0_2px_0_color-mix(in_oklab,var(--foreground)_55%,black),2px_6px_9px_rgb(0_0_0/0.5)]"
                        : cn("scale-[0.92] border-[color-mix(in_oklab,var(--foreground)_30%,var(--card))] bg-[color-mix(in_oklab,var(--card)_80%,var(--muted))] text-muted-foreground shadow-[inset_0_1px_2px_rgb(0_0_0/0.1)]", !readOnly && "hover:border-foreground hover:text-foreground"),
                    )}
                    style={{ left: pct(s.x, board.width), top: pct(s.y, board.height), fontSize: `max(11px, calc(${unit} * ${(9 + pegSize(s.stay) * 0.22).toFixed(1)}))`, ...wide(pegSize(s.stay)) }}
                  >
                    {s.icon ?? s.stay}
                  </button>
                  <Label x={s.x} y={s.y} board={board} name={s.name} spot={spots.get(` ${s.id}`)!} lively={lively} strong={planned} asked={no > 0 || held?.over === s.id}>
                    {no > 0 ? <span className="text-red-700 dark:text-red-300">+{span(no)}</span> : arrive !== undefined ? clock(arrive) : s.icon ? span(s.stay) : null}
                  </Label>
                </div>
              );
            })}
          </div>
          {!readOnly && (
            <p id={`${uid}-keys`} hidden>
              {t.keys}
            </p>
          )}
          {/* Two lines of room, so nothing below it ever jumps. */}
          <p role="status" className={cn("flex min-h-14 items-center px-5 py-2 text-[13.5px] leading-snug text-pretty @3xl:px-6", refused ? "font-medium text-foreground" : "text-muted-foreground")}>
            <bdi>{said || (readOnly ? fillTotal() : t.hint)}</bdi>
          </p>
          {!readOnly && rest.length > 0 && (
            <div className="border-t px-5 pt-4 pb-3 @3xl:px-6">
              <h3 className="text-[13.5px] font-semibold">{t.rest}</h3>
              <ul className="mt-1 grid gap-x-8 @md:grid-cols-2">
                {rest.map((s) => {
                  const timed = time(putAt(plan, s.id, place(s.id)));
                  const no = !fits(timed);
                  return (
                    <li key={s.id} className="flex min-h-11 min-w-0 items-center gap-3 py-1">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] leading-snug font-medium break-words">{s.name}</span>
                        <span className="block text-[12.5px] leading-snug text-muted-foreground tabular-nums">
                          <bdi>
                            {span(s.stay)}, {no ? <span className="text-red-700 dark:text-red-300">{fill(t.tooLong, { span: span(timed.free) })}</span> : fill(t.adds, { span: span(timed.back - timing.back) })}
                          </bdi>
                        </span>
                      </span>
                      <Button size="sm" variant="secondary" icon={<PlusGlyph />} data-su-do="add" data-su-id={s.id} aria-label={fill(t.add, { name: s.name })} onClick={(e) => press(e, "add", s.id)} />
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col border-t @3xl:border-t-0 @3xl:border-s">
          <h3 className="px-5 pt-5 text-[13.5px] font-semibold">{t.plan}</h3>
          <p className="px-5 pt-0.5 text-[13px] text-muted-foreground tabular-nums">
            <bdi>{fillTotal()}</bdi>
          </p>
          <ol ref={planRef} className="relative mt-3 px-5">
            <Row time={clock(from)} name={t.leave} quiet={home.name} />
            {timing.visits.map((v, i) => {
              const s = stopOf(v.id)!;
              return (
                <Row key={v.id} flip={v.id} time={clock(v.arrive)} name={s.name} quiet={`${span(s.stay)}, ${fill(t.onWay, { span: span(v.travel) })}`}>
                  {!readOnly && (
                    <>
                      <Button size="sm" variant="ghost" icon={<ArrowGlyph />} data-su-do="earlier" data-su-id={v.id} aria-label={fill(t.earlier, { name: s.name })} disabled={i === 0} onClick={(e) => press(e, "earlier", v.id)} />
                      <Button size="sm" variant="ghost" icon={<ArrowGlyph down />} data-su-do="later" data-su-id={v.id} aria-label={fill(t.later, { name: s.name })} disabled={i === plan.length - 1} onClick={(e) => press(e, "later", v.id)} />
                      <Button size="sm" variant="ghost" icon={<CrossGlyph />} data-su-do="remove" data-su-id={v.id} aria-label={fill(t.remove, { name: s.name })} onClick={(e) => press(e, "remove", v.id)} />
                    </>
                  )}
                </Row>
              );
            })}
            <Row time={clock(timing.back)} name={t.home} quiet={plan.length ? `${home.name}, ${fill(t.onWay, { span: span(timing.travelHome) })}` : home.name} last />
          </ol>
        </div>
      </div>
    </section>
  );

  function fillTotal() {
    const n = plan.length;
    return n ? fill(n === 1 ? t.totalOne : t.total, { n, stay: span(timing.stay), travel: span(timing.travel) }) : t.totalNone;
  }
}

/** A sentence with a live number where {time} stands. */
function Around({ text, children }: { text: string; children: ReactNode }) {
  const [before, after] = text.split("{time}");
  return (
    <>
      {before}
      <span className="whitespace-nowrap">{children}</span>
      {after}
    </>
  );
}

/** The name of a peg, on the side where there is room, kept inside the board. Without room it shows while the peg is pointed at. */
function Label({ x, y, board, name, spot: { side, off, hidden }, lively, strong = true, asked = false, children }: { x: number; y: number; board: { width: number; height: number }; name: string; spot: Spot; lively: boolean; strong?: boolean; asked?: boolean; children?: ReactNode }) {
  const cqw = (n: number) => `${((n / board.width) * 100).toFixed(2)}cqw`;
  // Its own size is only known to CSS: that keeps it off the edges.
  const along = (at: number, way: -1 | 0 | 1, all: number) => `max(${cqw(4 - at)}, min(${cqw(way * off)} + ${(way - 1) * 50}%, ${cqw(all - 4 - at)} - 100%))`;
  return (
    <span
      aria-hidden="true"
      // A map is not mirrored, so its labels are not either.
      dir="ltr"
      className={cn(
        "pointer-events-none absolute z-10 flex w-max max-w-[24cqw] flex-col text-[max(11.5px,min(2.35cqw,14px))] leading-[1.18] font-medium [text-shadow:0_0_2px_var(--card),0_0_3px_var(--card),0_0_4px_var(--card),0_0_6px_var(--card)]",
        side[0] ? (side[0] > 0 ? "items-start text-left" : "items-end text-right") : "items-center text-center",
        strong ? "text-foreground" : "text-muted-foreground",
        lively && "transition-[translate] duration-300 ease-(--su-ease-out) motion-reduce:transition-none",
        hidden && (asked ? "z-20 rounded bg-card" : "opacity-0 peer-hover:z-20 peer-hover:rounded peer-hover:bg-card peer-hover:opacity-100 peer-focus-visible:z-20 peer-focus-visible:rounded peer-focus-visible:bg-card peer-focus-visible:opacity-100"),
      )}
      style={{ left: `${((x / board.width) * 100).toFixed(3)}%`, top: `${((y / board.height) * 100).toFixed(3)}%`, translate: `${along(x, side[0], board.width)} ${along(y, side[1], board.height)}` }}
    >
      <bdi className="break-words">{name}</bdi>
      {children && <span className="font-normal tabular-nums">{children}</span>}
    </span>
  );
}

function Row({ time, name, quiet, flip, last = false, children }: { time: string; name: string; quiet?: string; flip?: string; last?: boolean; children?: ReactNode }) {
  return (
    <li data-su-flip={flip} className={cn("relative flex items-start gap-3 bg-card", last ? "pb-5" : "pb-2.5")}>
      <span className="w-[4.25rem] flex-none pt-px text-end text-[13px] leading-5 whitespace-nowrap text-muted-foreground tabular-nums">
        <bdi>{time}</bdi>
      </span>
      <span aria-hidden="true" className="relative mt-[7px] flex-none self-stretch">
        <span className={cn("block size-2 rounded-full", flip ? "bg-[var(--su-loop-band,var(--chart-5))]" : "bg-foreground")} />
        {!last && <span className="absolute top-3 -bottom-[13px] left-[3px] w-0.5 rounded-full bg-[color-mix(in_oklab,var(--su-loop-band,var(--chart-5))_40%,var(--card))]" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start gap-2">
          <span className="min-w-0 flex-1 text-[13.5px] leading-5 font-medium break-words">{name}</span>
          {children && <span className="-my-1 -me-1.5 flex flex-none pointer-coarse:-my-2">{children}</span>}
        </span>
        {quiet && <span className="block text-[12.5px] leading-snug text-muted-foreground tabular-nums"><bdi>{quiet}</bdi></span>}
      </span>
    </li>
  );
}

const GLYPH = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const HouseGlyph = () => (
  <svg {...GLYPH}>
    <path d="M2.5 7.5 8 2.75l5.5 4.75M4 6.5v6.25h8V6.5" />
  </svg>
);
const ArrowGlyph = ({ down = false }: { down?: boolean }) => (
  <svg {...GLYPH}>
    <path d={down ? "M8 3.25v9.5M4.25 9 8 12.75 11.75 9" : "M8 12.75v-9.5M4.25 7 8 3.25 11.75 7"} />
  </svg>
);
const CrossGlyph = () => (
  <svg {...GLYPH}>
    <path d="m4.25 4.25 7.5 7.5M11.75 4.25l-7.5 7.5" />
  </svg>
);
const PlusGlyph = () => (
  <svg {...GLYPH}>
    <path d="M8 3.25v9.5M3.25 8h9.5" />
  </svg>
);

export default DayLoop;
