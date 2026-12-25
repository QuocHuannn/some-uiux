"use client";

import { memo, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { Dropdown, DropdownIconButton } from "@/components/ui/some-uiux/dropdown";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Input } from "@/components/ui/some-uiux/input";
import { LOG_LEVELS, RowHeights, createScanner, elapsedText, lineText, lowerBound, markRuns, parseAnsi, parseRangeHash, rangeHash, shortCount, said, textRows, writtenAt, type AnsiColor, type LogLevel, type LogLine, type LogRange } from "./log-viewer-utils";

// Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/tail-view.tsx @8433f0e: when to follow the
// end and when to let go, and matching only the lines that are new. The list, levels, colours, selection and links are ours.

export * from "./log-viewer-utils";

export type LogState = "loading" | "live" | "ended" | "lost";
export type LogTimeFormat = "clock" | "elapsed" | "hidden";

export interface LogViewerProps {
  /** Oldest first. Pass a new array when lines come in; keep the line objects, so only the new ones are read. */
  lines: readonly LogLine[];
  /** Names the log for screen readers. */
  label: string;
  /** Number of the first line. Raise it by as many as you drop when you keep only the latest lines. Default 1. */
  firstLineNumber?: number;
  /** "live" (default) follows the end. "lost" says so and offers Reconnect. "loading" shows placeholders until lines come. */
  state?: LogState;
  onReconnect?: () => void;
  /** Start at the end and stay there. Default true while live. */
  defaultFollow?: boolean;
  onFollowChange?: (follow: boolean) => void;
  /** Levels on show at first. Empty (default) shows all. */
  defaultLevels?: readonly LogLevel[];
  defaultSearch?: string;
  /** Default true: long lines wrap. */
  defaultWrap?: boolean;
  /** "clock" (default) is the time of day in `timeZone`, "elapsed" the time since `origin`. */
  defaultTimeFormat?: LogTimeFormat;
  /** IANA zone of the clock. Default "UTC", so the server and the browser agree. */
  timeZone?: string;
  /** Where elapsed time starts, ms since epoch. Default the first line. Set it when old lines are dropped. */
  origin?: number;
  /** Lines picked at first. */
  defaultSelection?: LogRange | null;
  onSelectionChange?: (range: LogRange | null) => void;
  /** Link to a line or a range. Default: this page with #L120-L128 at the end, which the viewer opens again by itself. */
  linkFor?: (range: LogRange) => string;
  /** What goes before a line number in the link. Give two viewers on one page their own. Null: do not read the address. Default "L". */
  hashPrefix?: string | null;
  /** A line as copied and downloaded. Default time, level, source and message. */
  formatLine?: (line: LogLine) => string;
  /** File name of the download. Default "log.log". */
  fileName?: string;
  /** Height of the lines in px. Default 440. */
  height?: number;
  /** Said when there are no lines at all. */
  empty?: ReactNode;
  className?: string;
}

const LINE = 20;
const OVERSCAN = 12;
/** The scroll position is tracked in steps of this many px: fine enough for the overscan, coarse enough to skip most renders. */
const STEP = LINE * 4;
/** Height of the bar over the picked lines, with the space around it. */
const BAR = 60;
const LEVEL_NAME: Record<LogLevel, string> = { error: "Error", warn: "Warn", info: "Info", debug: "Debug" };
const LEVEL_TEXT: Record<LogLevel, string> = {
  error: "text-red-700 dark:text-red-300",
  warn: "text-amber-700 dark:text-amber-300",
  info: "text-sky-700 dark:text-sky-300",
  debug: "text-muted-foreground",
};
const LEVEL_DOT: Record<LogLevel, string> = { error: "bg-red-500", warn: "bg-amber-500", info: "bg-sky-500", debug: "bg-muted-foreground/60" };
/** The eight terminal colours in inks that read on a light and a dark card; the bright ones share them. */
const INK = ["text-muted-foreground", "text-red-700 dark:text-red-300", "text-emerald-700 dark:text-emerald-300", "text-amber-700 dark:text-amber-300", "text-blue-700 dark:text-blue-300", "text-fuchsia-700 dark:text-fuchsia-300", "text-cyan-700 dark:text-cyan-300", "text-foreground"];
const FILL = ["bg-foreground/10", "bg-red-500/18", "bg-emerald-500/18", "bg-amber-500/22", "bg-blue-500/18", "bg-fuchsia-500/18", "bg-cyan-500/18", "bg-foreground/12"];
const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const count = (n: number) => n.toLocaleString("en-US");
const lines_ = (n: number) => `${count(n)} ${n === 1 ? "line" : "lines"}`;
const noop = () => {};

/** 256 and 24-bit colours are mixed with the text colour, so a yellow meant for a black terminal still reads on white. */
const ink = (c: AnsiColor | undefined) => (typeof c === "string" ? { color: `color-mix(in oklab, ${c} 55%, var(--foreground))` } : undefined);
const wash = (c: AnsiColor | undefined) => (typeof c === "string" ? { backgroundColor: `color-mix(in oklab, ${c} 20%, transparent)` } : undefined);

const clocks = new Map<string, Intl.DateTimeFormat>();
function clockText(at: number, timeZone: string, day: boolean) {
  const key = `${timeZone}|${day}`;
  let f = clocks.get(key);
  if (!f) clocks.set(key, (f = new Intl.DateTimeFormat("sv-SE", { timeZone, hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit", ...(day && { month: "2-digit", day: "2-digit" }) })));
  const text = f.format(at);
  return { main: text, ms: `.${String(((at % 1000) + 1000) % 1000 | 0).padStart(3, "0")}` };
}

interface RowProps {
  id: string;
  n: number;
  line: LogLine;
  /** The time and its milliseconds, which a narrow log leaves out. Undefined: no time column. */
  time?: string;
  ms?: string;
  numberWidth: number;
  timeWidth: number;
  levels: boolean;
  search: string;
  current: boolean;
  selected: boolean;
  active: boolean;
  wrap: boolean;
  position: number;
  total: number;
}

const Row = memo(function Row({ id, n, line, time, ms = "", numberWidth, timeWidth, levels, search, current, selected, active, wrap, position, total }: RowProps) {
  const at = writtenAt(line);
  const runs = markRuns([...(line.source ? [{ text: `${line.source} `, dim: true }] : []), ...parseAnsi(line.text)], search);
  return (
    <div
      id={id}
      role="option"
      aria-selected={selected}
      aria-posinset={position}
      aria-setsize={total}
      data-n={n}
      title={at !== undefined ? new Date(at).toISOString() : undefined}
      className={cn(
        "relative flex cursor-default gap-x-3 px-3 sm:px-4",
        line.level === "error" ? "bg-red-500/[0.07]" : line.level === "warn" ? "bg-amber-500/[0.07]" : "hover:bg-[color-mix(in_srgb,var(--muted)_55%,transparent)]",
        selected && "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_11%,transparent)] [&_.text-muted-foreground]:text-foreground/80 before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-[color:var(--su-accent,var(--primary))]",
        active && "group-focus-visible/log:outline-1 group-focus-visible/log:-outline-offset-1 group-focus-visible/log:outline-solid group-focus-visible/log:outline-ring",
      )}
    >
      <span data-gutter="" className="hidden flex-none cursor-pointer text-end text-muted-foreground tabular-nums select-none hover:text-foreground @xl/log:block" style={{ width: `${numberWidth}ch` }}>
        {n}
      </span>
      {time !== undefined && (
        <span className="flex-none text-muted-foreground tabular-nums select-none" style={{ "--w": `${timeWidth}ch`, "--n": `${timeWidth - 4}ch` } as Record<string, string>}>
          <span className="inline-block w-(--n) text-end whitespace-pre @xl/log:w-(--w)">
            {time}
            <span className="hidden @xl/log:inline">{ms}</span>
          </span>
        </span>
      )}
      {levels && (
        <span className={cn("w-[1ch] flex-none font-medium select-none @xl/log:w-[5ch]", line.level && LEVEL_TEXT[line.level])}>
          {line.level && (
            <>
              <span aria-hidden="true" className="@xl/log:hidden">
                {LEVEL_NAME[line.level][0]}
              </span>
              <span className="sr-only @xl/log:not-sr-only">{LEVEL_NAME[line.level]}</span>
            </>
          )}
        </span>
      )}
      <span className={cn("min-w-0 flex-1", wrap ? "[overflow-wrap:anywhere] whitespace-pre-wrap" : "whitespace-pre", line.level === "debug" && "text-muted-foreground")}>
        {runs.map((r, i) => {
          const cls = cn(typeof r.fg === "number" && INK[r.fg % 8], typeof r.bg === "number" && FILL[r.bg % 8], r.bold && "font-semibold", r.dim && !r.fg && "text-muted-foreground", r.italic && "italic", r.underline && "underline underline-offset-2");
          const style = typeof r.fg === "string" || typeof r.bg === "string" ? { ...ink(r.fg), ...wash(r.bg) } : undefined;
          if (r.hit)
            return (
              <mark key={i} className={cn(cls, "rounded-[2px]", current ? "bg-amber-400 text-black dark:bg-amber-300" : "bg-amber-400/35 text-foreground dark:bg-amber-300/30")}>
                {r.text}
              </mark>
            );
          return cls || style ? (
            <span key={i} className={cls} style={style}>
              {r.text}
            </span>
          ) : (
            r.text
          );
        })}
        {!runs.length && "\u200b"}
      </span>
    </div>
  );
});

export function LogViewer({
  lines,
  label,
  firstLineNumber: first = 1,
  state = "live",
  onReconnect,
  defaultFollow,
  onFollowChange,
  defaultLevels = [],
  defaultSearch = "",
  defaultWrap = true,
  defaultTimeFormat = "clock",
  timeZone = "UTC",
  origin,
  defaultSelection = null,
  onSelectionChange,
  linkFor,
  hashPrefix = "L",
  formatLine = lineText,
  fileName = "log.log",
  height = 440,
  empty,
  className,
}: LogViewerProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const block = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const searchBox = useRef<HTMLInputElement>(null);

  const [levels, setLevels] = useState<readonly LogLevel[]>(defaultLevels);
  const [query, setQuery] = useState(defaultSearch);
  const [onlyMatches, setOnlyMatches] = useState(false);
  const [wrap, setWrap] = useState(defaultWrap);
  const [timeFormat, setTimeFormat] = useState<LogTimeFormat>(defaultTimeFormat);
  // Typing stays quick in a long log: the search runs a moment behind the keys.
  const search = useDeferredValue(query);

  const [scan] = useState(createScanner);
  const { view, matches, counts } = useMemo(() => scan({ lines, first, levels, search, onlyMatches }), [scan, lines, first, levels, search, onlyMatches]);
  const total = view ? view.length : lines.length;
  const end = first + lines.length;
  const numberAt = (index: number) => (view ? (view[index] ?? end) : first + index);
  const indexOf = (n: number) => (view ? lowerBound(view, n) : Math.max(0, Math.min(n, end) - first));

  /** Picked from `a`, last moved to `b`. */
  const [picked, setPicked] = useState<{ a: number; b: number } | null>(defaultSelection && { a: defaultSelection.from, b: defaultSelection.to });
  const range = useMemo(() => picked && { from: Math.min(picked.a, picked.b), to: Math.max(picked.a, picked.b) }, [picked]);

  /* ── Following the end ── */
  const [follow, setFollowState] = useState(defaultFollow ?? (state === "live" || state === "loading" || state === "lost"));
  /** Where the log ended when the person let go of it: what came after counts as new. */
  const [seenEnd, setSeenEnd] = useState(end);
  // A finished log that was still loading starts at the top, like one that was there from the beginning.
  const [begun, setBegun] = useState(lines.length > 0);
  if (!begun && lines.length) {
    setBegun(true);
    if (state === "ended" && defaultFollow === undefined) setFollowState(false);
  }
  if (seenEnd !== end && (follow || end < seenEnd)) setSeenEnd(end);
  const setFollow = (next: boolean) => {
    if (next === follow) return;
    setFollowState(next);
    onFollowChange?.(next);
  };
  const fresh = follow ? 0 : total - indexOf(seenEnd);

  /* ── Row places ── */
  const [box, setBox] = useState<{ h: number; cols: number | null }>({ h: height, cols: null });
  const cols = wrap ? box.cols : null;
  const [heights] = useState(() => new RowHeights());
  /** Real heights by line number, for as long as the width stays and the line is the same. */
  const [measured] = useState(() => new Map<number, { line: LogLine; h: number }>());
  const [built] = useState(() => ({ lines: [] as readonly LogLine[], first: 1, cols: null as number | null, wrap: true, filter: "" }));
  const filter = view ? `${levels.join()}|${onlyMatches ? search : ""}` : "";
  const layout = useMemo(() => {
    const b = built;
    if (b.cols !== cols || b.wrap !== wrap) {
      measured.clear();
      heights.clear();
    }
    // Lines only came in at the end: the rows before them keep their places.
    const grew = heights.size > 0 && b.first === first && b.filter === filter && lines.length >= b.lines.length && lines[0] === b.lines[0] && lines[b.lines.length - 1] === b.lines[b.lines.length - 1] && (!view || view.length >= heights.size);
    if (!grew) heights.clear();
    const size = view ? view.length : lines.length;
    for (let i = heights.size; i < size; i++) {
      const n = view ? view[i]! : first + i;
      const line = lines[n - first]!;
      const known = measured.get(n);
      heights.push(known?.line === line ? known.h : LINE * textRows(said(line), cols));
    }
    Object.assign(b, { lines, first, cols, wrap, filter });
    return { size };
  }, [built, heights, measured, lines, view, first, cols, wrap, filter]);
  /** Goes up when a row turned out taller or shorter than reckoned, or when the view has to move somewhere. */
  const [moves, setMoves] = useState(0);
  const [top, setTop] = useState(0);

  // Without wrapping the width comes from the longest line on show so far, so the scrollbar does not jump about.
  const [widest, setWidest] = useState(0);

  const { from, to, start, tall } = useMemo(() => {
    void layout;
    void moves;
    const from = Math.max(0, heights.at(top) - OVERSCAN);
    const to = Math.min(heights.size, heights.at(top + box.h + STEP) + 1 + OVERSCAN);
    return { from, to, start: heights.offset(from), tall: heights.total };
  }, [layout, moves, heights, top, box.h]);

  /** The line at the top edge and how far into it the edge is: everything else may change size, this stays put. */
  const anchor = useRef<{ n: number; dy: number } | null>(null);
  const ownTop = useRef(0);
  const [pressed, setPressed] = useState(false);

  // The size of the window and how many characters fit in a row.
  useLayoutEffect(() => {
    const el = viewport.current;
    const p = probe.current;
    if (!el || !p) return;
    const read = () => {
      const zero = (p.firstElementChild as HTMLElement).offsetWidth / 50;
      if (!zero || !el.clientHeight) return;
      const next = { h: el.clientHeight, cols: Math.max(8, Math.floor(p.offsetWidth / zero)) };
      setBox((b) => (b.h === next.h && b.cols === next.cols ? b : next));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    ro.observe(p);
    return () => ro.disconnect();
  }, []);

  // Rows are taken at their word once they are on screen.
  useLayoutEffect(() => {
    let changed = false;
    let wide = widest;
    for (const el of block.current?.children ?? []) {
      const n = Number((el as HTMLElement).dataset.n);
      if (!wrap) wide = Math.max(wide, (el as HTMLElement).scrollWidth);
      const line = lines[n - first];
      if (!line || measured.get(n)?.line === line) continue;
      const h = (el as HTMLElement).offsetHeight;
      if (!h) continue;
      measured.set(n, { line, h });
      if (heights.set(indexOf(n), h)) changed = true;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- heights are only known after layout, and the correction has to land before paint
    if (changed) setMoves((m) => m + 1);
    if (!wrap && wide > widest) setWidest(wide);
    // Only when other rows are drawn, or the same ones at another width.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, layout, moves, wrap]);

  // Keep the end, or the line somebody is reading, where it is while rows come, go and change size around it.
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    let y = el.scrollTop;
    // Safari scrolls first and tells later. A place that is neither where we left it nor the end it was cut to is the hand's: it goes on from there.
    const moved = el.scrollHeight - el.clientHeight - y > 1 ? y - ownTop.current : 0;
    if (follow && !pressed && moved < -1) return;
    if (follow && !pressed) y = el.scrollHeight - el.clientHeight;
    else if (!follow && anchor.current) {
      const i = indexOf(anchor.current.n);
      y = heights.offset(i) + (numberAt(i) === anchor.current.n ? anchor.current.dy : 0) + moved;
    }
    if (Math.abs(el.scrollTop - y) >= 1) el.scrollTop = y;
    ownTop.current = el.scrollTop;
    // The rows to draw follow from where the scroll landed.
    setTop(Math.floor(el.scrollTop / STEP) * STEP);
    // The rest is read as it is when one of these changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, moves, follow, pressed, box.h, tall, !range]);

  const hold = () => {
    const y = viewport.current?.scrollTop ?? 0;
    // A filter that leaves nothing keeps the place for when it goes.
    if (!heights.size) return;
    const i = heights.at(y);
    anchor.current = { n: numberAt(i), dy: y - heights.offset(i) };
  };
  const letGo = () => {
    if (!follow) return;
    hold();
    setFollow(false);
  };
  const onScroll = () => {
    const el = viewport.current!;
    const y = el.scrollTop;
    const was = ownTop.current;
    ownTop.current = y;
    const gap = el.scrollHeight - el.clientHeight - y;
    if (y < was && gap > 1) setFollow(false);
    else if (y > was && gap <= 2 && !pressed && state !== "ended") setFollow(true);
    hold();
    setTop(Math.floor(y / STEP) * STEP);
  };

  /** Puts a line in sight. `centre` for a jump from far away; otherwise only as far as needed. */
  const show = (n: number, centre = false) => {
    const el = viewport.current;
    if (!el) return;
    const i = indexOf(n);
    const y = heights.offset(i);
    const h = heights.height(i);
    const now = el.scrollTop;
    const inside = y >= now && y + h <= now + el.clientHeight - BAR;
    let to = now;
    if (centre ? !inside : y < now) to = centre ? y - el.clientHeight / 3 : y;
    else if (!inside) to = Math.min(y, y + h - el.clientHeight + BAR);
    to = Math.max(0, to);
    setFollow(false);
    const at = heights.at(to);
    anchor.current = { n: numberAt(at), dy: to - heights.offset(at) };
    setMoves((m) => m + 1);
  };

  /* ── Picking lines ── */
  const [extending, setExtending] = useState(false);
  const pick = (next: { a: number; b: number } | null) => {
    setPicked(next);
    setExtending(false);
    onSelectionChange?.(next && { from: Math.min(next.a, next.b), to: Math.max(next.a, next.b) });
  };
  const rangeStart = range ? indexOf(range.from) : 0;
  const rangeCount = range ? Math.max(0, indexOf(range.to + 1) - rangeStart) : 0;
  const pickedText = () => {
    const out: string[] = [];
    for (let i = rangeStart; i < rangeStart + rangeCount; i++) out.push(formatLine(lines[numberAt(i) - first]!));
    return out.join("\n");
  };
  const link = () => (range ? (linkFor ? linkFor(range) : `${location.href.replace(/#.*$/, "")}#${rangeHash(range, hashPrefix ?? "L")}`) : "");

  // A line asked for before it has arrived (a link into a log that is still loading, a selection given at first) waits here.
  const wanted = useRef<LogRange | null>(defaultSelection);
  const [gone, setGone] = useState<number | null>(null);
  useEffect(() => {
    if (hashPrefix === null) return;
    const read = () => {
      const r = parseRangeHash(location.hash, hashPrefix);
      if (!r) return;
      wanted.current = r;
      setMoves((m) => m + 1);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [hashPrefix]);
  useLayoutEffect(() => {
    const r = wanted.current;
    if (!r || !lines.length || box.cols === null || r.from >= end) return;
    wanted.current = null;
    if (r.to < first) return setGone(r.from);
    setGone(null);
    pick({ a: Math.max(r.from, first), b: Math.min(r.to, end - 1) });
    show(Math.max(r.from, first), true);
    // Runs when lines arrive or an address asks for one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, moves, box.cols]);

  /* ── Search ── */
  const [hit, setHit] = useState<number | null>(null);
  const hitIndex = hit === null ? -1 : lowerBound(matches, hit);
  const onHit = hitIndex >= 0 && matches[hitIndex] === hit;
  const step = (dir: 1 | -1) => {
    if (!matches.length) return;
    let i: number;
    if (onHit) i = (hitIndex + dir + matches.length) % matches.length;
    else {
      // The first jump starts from what is on screen: the next match below it, or the last one above.
      const topLine = numberAt(heights.at(viewport.current?.scrollTop ?? 0));
      const below = lowerBound(matches, topLine);
      i = dir === 1 ? Math.min(below, matches.length - 1) : (below - 1 + matches.length) % matches.length;
    }
    const n = matches[i]!;
    setHit(n);
    sought.current = true;
    show(n, true);
  };
  /** Set until the match itself is in sight: it can be far down a long line, or far along one that does not wrap. */
  const sought = useRef(false);
  useLayoutEffect(() => {
    const el = viewport.current;
    const mark = sought.current && el?.querySelector(`[data-n="${hit}"] mark`);
    if (!el || !mark) return;
    sought.current = false;
    const v = el.getBoundingClientRect();
    const m = mark.getBoundingClientRect();
    if (m.left < v.left || m.right > v.right) el.scrollLeft += m.left - v.left - v.width / 3;
    if (m.top >= v.top && m.bottom <= v.bottom - BAR) return;
    el.scrollTop += m.top - v.top - v.height / 3;
    ownTop.current = el.scrollTop;
    hold();
  });

  /* ── Keys and pointer ── */
  const onKeyDown = (e: KeyboardEvent) => {
    const mod = e.metaKey || e.ctrlKey;
    if (mod && !e.altKey && e.key.toLowerCase() === "c") {
      if (range && document.getSelection()?.isCollapsed !== false) {
        e.preventDefault();
        void writeClipboard(pickedText()).catch(noop);
      }
      return;
    }
    if (e.key === "/" && !mod) {
      e.preventDefault();
      searchBox.current?.focus();
      return;
    }
    if (e.key === "Escape" && picked) {
      e.preventDefault();
      pick(null);
      return;
    }
    if (!total || mod || e.altKey) return;
    const el = viewport.current!;
    const now = el.scrollTop;
    const seenFirst = heights.at(now + LINE - 1);
    const seenLast = heights.at(now + el.clientHeight - LINE);
    const page = Math.max(1, seenLast - seenFirst);
    const at = picked ? indexOf(picked.b) : -1;
    const dir = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey) ? 1 : e.key === "ArrowUp" || e.key === "PageUp" || e.key === " " ? -1 : 0;
    const room = el.clientHeight - BAR;
    if (dir && at >= 0 && heights.height(at) > room) {
      // A line taller than the window is read to its end before the next one.
      const y = heights.offset(at);
      const rest = dir > 0 ? y + heights.height(at) - now - room : now - y;
      if (rest > 1 && y < now + room && y + heights.height(at) > now) {
        e.preventDefault();
        el.scrollTop += dir * Math.min(rest, e.key.startsWith("Arrow") ? LINE * 3 : room - LINE);
        return;
      }
    }
    const inSight = at >= 0 && at >= seenFirst - 1 && at <= seenLast + 1;
    let i: number;
    if (e.key === "ArrowDown") i = picked ? at + 1 : seenFirst;
    else if (e.key === "ArrowUp") i = picked ? at - 1 : seenLast;
    else if (e.key === "PageDown" || (e.key === " " && !e.shiftKey)) i = (inSight ? at : seenFirst) + page;
    else if (e.key === "PageUp" || e.key === " ") i = (inSight ? at : seenLast) - page;
    else if (e.key === "Home") i = 0;
    else if (e.key === "End") i = total - 1;
    else return;
    e.preventDefault();
    i = Math.max(0, Math.min(total - 1, i));
    // A page does not jump over a line that is taller than itself.
    if (dir) for (let k = (inSight ? at : dir > 0 ? seenFirst : seenLast) + dir; (i - k) * dir > 0; k += dir) if (heights.height(k) > room) i = k;
    const n = numberAt(i);
    pick({ a: e.shiftKey && picked && e.key !== " " ? picked.a : n, b: n });
    if (e.key === "End" && state !== "ended" && !e.shiftKey) setFollow(true);
    else show(n);
  };

  const rowAt = (clientY: number) => {
    const el = viewport.current!;
    const r = el.getBoundingClientRect();
    return numberAt(heights.at(el.scrollTop + ((clientY - r.top) / (r.height || 1)) * el.offsetHeight));
  };
  /** The press already picked its lines; the click that ends it has nothing to add. */
  const byNumber = useRef(false);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    const row = (e.target as Element).closest<HTMLElement>("[data-n]");
    byNumber.current = false;
    if (e.button !== 0 || !row) return;
    const doc = e.currentTarget.ownerDocument;
    const end = new AbortController();
    const { signal } = end;
    // While a button is down nothing moves under it.
    setPressed(true);
    if ((e.target as Element).closest("[data-gutter]") && e.pointerType === "mouse" && !e.shiftKey) {
      // From a line number: a drag picks the lines it passes.
      e.preventDefault();
      byNumber.current = true;
      viewport.current?.focus({ preventScroll: true });
      const a = Number(row.dataset.n);
      letGo();
      pick({ a, b: a });
      doc.addEventListener(
        "pointermove",
        (m) => {
          const el = viewport.current;
          if (!el) return;
          const r = el.getBoundingClientRect();
          if (m.clientY < r.top) el.scrollTop -= LINE;
          else if (m.clientY > r.bottom) el.scrollTop += LINE;
          pick({ a, b: rowAt(Math.max(r.top, Math.min(r.bottom - 1, m.clientY))) });
        },
        { signal },
      );
    } else if (e.shiftKey) e.preventDefault();
    else doc.addEventListener("selectionchange", () => !doc.getSelection()?.isCollapsed && letGo(), { signal });
    const up = () => {
      end.abort();
      setPressed(false);
    };
    for (const type of ["pointerup", "pointercancel", "contextmenu"]) doc.addEventListener(type, up, { signal });
  };
  const onClick = (e: MouseEvent) => {
    const row = (e.target as Element).closest<HTMLElement>("[data-n]");
    // The end of a drag over text is a text selection, not a pick.
    if (!row || byNumber.current || document.getSelection()?.isCollapsed === false) return;
    const n = Number(row.dataset.n);
    viewport.current?.focus({ preventScroll: true });
    letGo();
    if ((e.shiftKey || extending) && picked) pick({ a: picked.a, b: n });
    else if (picked && picked.a === n && picked.b === n) pick(null);
    else pick({ a: n, b: n });
  };

  /* ── Drawing ── */
  const firstAt = writtenAt(lines[0]);
  const zero = origin ?? firstAt ?? 0;
  const lastAt = writtenAt(lines.at(-1));
  const days = timeFormat === "clock" && firstAt !== undefined && lastAt !== undefined && clockText(firstAt, timeZone, true).main.slice(0, 5) !== clockText(lastAt, timeZone, true).main.slice(0, 5);
  const timeOf = (line: LogLine) => {
    const at = writtenAt(line);
    if (at === undefined) return { main: "", ms: "" };
    if (timeFormat === "clock") return clockText(at, timeZone, days);
    const t = elapsedText(at - zero);
    return { main: t.slice(0, -4), ms: t.slice(-4) };
  };
  const timed = timeFormat !== "hidden" && (firstAt !== undefined || lastAt !== undefined);
  const timeWidth = timeFormat === "clock" ? (days ? 18 : 12) : elapsedText((lastAt ?? zero) - zero).length;
  const levelled = LOG_LEVELS.some((l) => counts[l] > 0);
  const numberWidth = Math.max(3, String(Math.max(first, end - 1)).length);
  const rows = [];
  for (let i = from; i < Math.min(to, total); i++) {
    const n = numberAt(i);
    const line = lines[n - first];
    if (!line) continue;
    const time = timed ? timeOf(line) : null;
    rows.push({ n, line, time, i });
  }
  const activeId = picked && rows.some((r) => r.n === picked.b) ? `${uid}-${picked.b}` : undefined;
  const filtered = levels.length > 0 || (onlyMatches && !!search);
  const waiting = state === "loading" && !lines.length;
  /** Room under the last line, so the bar for picked lines never covers it. */
  const foot = range ? BAR : 8;
  const atEnd = tall - top <= box.h + STEP;

  const download = () => {
    const out: string[] = [];
    for (let i = 0; i < total; i++) out.push(formatLine(lines[numberAt(i) - first]!));
    const url = URL.createObjectURL(new Blob([out.join("\n"), "\n"], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: url, download: fileName }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const clearFilters = () => {
    setLevels([]);
    setQuery("");
    setOnlyMatches(false);
    searchBox.current?.focus();
  };

  const found = !search ? "" : !matches.length ? "No matches" : onHit ? `${count(hitIndex + 1)} of ${count(matches.length)}` : `${count(matches.length)} found`;
  const cellClass = "font-mono text-[12px] leading-5";

  return (
    <section
      ref={root}
      data-slot="log-viewer"
      aria-label={label}
      onKeyDown={(e) => {
        // The browser's own find only sees the lines that are drawn.
        if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "f") {
          e.preventDefault();
          searchBox.current?.focus();
          searchBox.current?.select();
        }
      }}
      className={cn("@container/log flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs", className)}
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-2.5">
        <div className="flex min-w-0 flex-1 basis-full items-center gap-1 @2xl/log:basis-0">
          <Input
            ref={searchBox}
            type="search"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            placeholder="Search the log"
            aria-label={`Search ${label}`}
            className="min-w-0 flex-1 [&_input::-webkit-search-cancel-button]:hidden"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHit(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                step(e.shiftKey ? -1 : 1);
              } else if (e.key === "Escape" && query) {
                e.preventDefault();
                e.stopPropagation();
                setQuery("");
                setHit(null);
              }
            }}
            icon={
              <svg {...S}>
                <circle cx="7" cy="7" r="4.25" />
                <path d="m10.25 10.25 3 3" />
              </svg>
            }
            trailing={
              <span role="status" className="flex-none text-[12px] whitespace-nowrap text-muted-foreground tabular-nums">
                {found}
              </span>
            }
          />
          <Button
            variant="ghost"
            aria-label="Previous match"
            title="Previous match (Shift Enter)"
            disabled={!matches.length}
            onClick={() => step(-1)}
            icon={
              <svg {...S}>
                <path d="m4 9.75 4-4 4 4" />
              </svg>
            }
          />
          <Button
            variant="ghost"
            aria-label="Next match"
            title="Next match (Enter)"
            disabled={!matches.length}
            onClick={() => step(1)}
            icon={
              <svg {...S}>
                <path d="m4 6.25 4 4 4-4" />
              </svg>
            }
          />
          <Button
            variant="ghost"
            aria-label="Only matching lines"
            title="Only matching lines"
            aria-pressed={onlyMatches}
            disabled={!query && !onlyMatches}
            onClick={() => setOnlyMatches((v) => !v)}
            className={cn(onlyMatches && "bg-muted text-foreground")}
            icon={
              <svg {...S}>
                <path d="M2.5 4h11M4.75 8h6.5M6.75 12h2.5" />
              </svg>
            }
          />
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-1 @2xl/log:flex-none">
          <div role="group" aria-label="Levels" className="flex min-w-0 flex-1 items-center gap-0.5 @md/log:gap-1">
            {LOG_LEVELS.map((l) => {
              const on = levels.includes(l);
              return (
                <button
                  key={l}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${LEVEL_NAME[l]}, ${lines_(counts[l])}`}
                  onClick={() => setLevels(on ? levels.filter((x) => x !== l) : LOG_LEVELS.filter((x) => x === l || levels.includes(x)))}
                  className={cn(
                    "flex h-7 min-w-0 cursor-pointer items-center gap-1 rounded-[min(8px,calc(var(--radius,1rem)*99))] px-1.5 text-[12.5px] @md/log:gap-1.5 @md/log:px-2 font-medium transition-colors duration-(--su-dur-fast) pointer-coarse:h-9",
                    on ? "bg-muted text-foreground shadow-[inset_0_0_0_1px_var(--border)]" : "text-muted-foreground hover:bg-[color-mix(in_srgb,var(--muted)_70%,transparent)] hover:text-foreground",
                    focusRing,
                  )}
                >
                  <span aria-hidden="true" className={cn("size-1.5 flex-none rounded-full", LEVEL_DOT[l])} />
                  <span>{LEVEL_NAME[l]}</span>
                  <span className="font-normal text-muted-foreground tabular-nums">{shortCount(counts[l])}</span>
                </button>
              );
            })}
          </div>
          <Dropdown
            aria-label="View"
            align="end"
            trigger={
              <DropdownIconButton
                aria-label="View options"
                icon={
                  <svg {...S}>
                    <path d="M2.5 5h6.25M12.25 5h1.25M2.5 11h1.25M7.25 11h6.25" />
                    <circle cx="10.5" cy="5" r="1.75" />
                    <circle cx="5.5" cy="11" r="1.75" />
                  </svg>
                }
              />
            }
            items={[
              { id: "text", items: [{ id: "wrap", kind: "toggle", label: "Wrap long lines", checked: wrap }] },
              {
                id: "time",
                label: "Time",
                items: [
                  { id: "clock", kind: "radio", label: `Clock (${timeZone})`, checked: timeFormat === "clock" },
                  { id: "elapsed", kind: "radio", label: "Since the start", checked: timeFormat === "elapsed" },
                  { id: "hidden", kind: "radio", label: "Hidden", checked: timeFormat === "hidden" },
                ],
              },
              { id: "file", items: [{ id: "download", label: filtered ? `Download ${lines_(total)}` : "Download log", disabled: !total }] },
            ]}
            onSelect={(item) => {
              if (item.id === "wrap") {
                setWrap((w) => !w);
                setWidest(0);
              } else if (item.id === "download") download();
              else setTimeFormat(item.id as LogTimeFormat);
            }}
          />
        </div>
      </div>

      <div className="relative">
        {/* One row that is never seen: it tells how many characters fit. */}
        <div aria-hidden="true" className={cn("pointer-events-none invisible absolute inset-x-0 top-0 flex h-0 gap-x-3 overflow-hidden px-3 sm:px-4", cellClass)} style={{ paddingInlineEnd: 26 }}>
          <span className="hidden flex-none @xl/log:block" style={{ width: `${numberWidth}ch` }} />
          {timed && <span className="w-(--n) flex-none @xl/log:w-(--w)" style={{ "--w": `${timeWidth}ch`, "--n": `${timeWidth - 4}ch` } as Record<string, string>} />}
          {levelled && <span className="w-[1ch] flex-none @xl/log:w-[5ch]" />}
          <span ref={probe} className="min-w-0 flex-1 overflow-hidden">
            <span className="inline-block">{"0".repeat(50)}</span>
          </span>
        </div>
        <div
          ref={viewport}
          role={total ? "listbox" : "region"}
          aria-multiselectable={total ? true : undefined}
          aria-label={`${label}, lines`}
          aria-activedescendant={activeId}
          tabIndex={0}
          dir="ltr"
          onScroll={onScroll}
          onWheel={(e) => {
            if (e.deltaY < 0 && !e.shiftKey && !e.ctrlKey && (viewport.current?.scrollTop ?? 0) > 0) letGo();
          }}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onClick={onClick}
          className={cn("group/log su-scroll relative overflow-auto overscroll-contain [overflow-anchor:none]", cellClass, focusRing, "focus-visible:-outline-offset-2")}
          style={{ height }}
        >
          <div className="relative" style={{ height: tall + foot, minWidth: wrap ? undefined : widest || undefined }}>
            <div ref={block} className={cn("absolute top-0 left-0", wrap ? "w-full" : "w-max min-w-full")} style={{ transform: `translateY(${start}px)` }}>
              {rows.map(({ n, line, time, i }) => (
                <Row key={n} id={`${uid}-${n}`} n={n} line={line} time={time?.main} ms={time?.ms} numberWidth={numberWidth} timeWidth={timeWidth} levels={levelled} search={search} current={hit === n} selected={!!range && n >= range.from && n <= range.to} active={picked?.b === n} wrap={wrap} position={i + 1} total={total} />
              ))}
            </div>
          </div>
        </div>

        {waiting && (
          <div role="status" aria-label="Loading the log" className="absolute inset-0 grid content-start gap-2 overflow-hidden px-4 pt-2">
            {[62, 48, 71, 39, 55, 66, 44, 58, 35, 69, 51, 60].map((w, i) => (
              <span key={i} className="h-3 animate-pulse rounded bg-muted motion-reduce:animate-none" style={{ width: `${w}%` }} />
            ))}
          </div>
        )}
        {!total && !waiting && (
          <div role="status" className="absolute inset-0 grid place-items-center">
            {lines.length ? (
              <Empty
                size="sm"
                title={search && onlyMatches ? `No line has “${search.length > 28 ? `${search.slice(0, 27)}…` : search}”` : "No line at this level"}
                description={state === "live" ? "It will show here if one comes in." : undefined}
                actions={
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    Show all {lines_(lines.length)}
                  </Button>
                }
              />
            ) : (
              (empty ?? <Empty size="sm" title="Nothing logged yet" description={state === "live" ? "Lines show here as they are written." : undefined} />)
            )}
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-center gap-2">
          {total > 0 && !follow && (fresh > 0 || !atEnd) && (
            <Button
              size="sm"
              variant={fresh > 0 ? "primary" : "secondary"}
              className="pointer-events-auto rounded-full tabular-nums"
              onClick={() => {
                if (state === "ended") show(numberAt(total - 1));
                else setFollow(true);
                viewport.current?.focus({ preventScroll: true });
              }}
              icon={
                <svg {...S}>
                  <path d="M8 3v10M4 9l4 4 4-4" />
                </svg>
              }
            >
              {fresh > 0 ? `${count(fresh)} new ${fresh === 1 ? "line" : "lines"}` : state === "ended" ? "Jump to the end" : "Jump to latest"}
            </Button>
          )}
          {range && lines.length > 0 && (
            <div role="group" aria-label="Picked lines" className="pointer-events-auto flex max-w-full items-center gap-1 rounded-[min(12px,calc(var(--radius,1rem)*99))] border border-border bg-popover p-1 text-[12.5px] text-popover-foreground shadow-[0_8px_24px_rgb(0_0_0/0.12)]">
              <span className="min-w-0 truncate px-2 tabular-nums" role="status">
                {extending ? (
                  "Tap the last line"
                ) : range.from === range.to ? (
                  `Line ${count(range.from)}`
                ) : (
                  <>
                    <span className="hidden @xl/log:inline">
                      {count(range.from)} to {count(range.to)},{" "}
                    </span>
                    {lines_(rangeCount)}
                  </>
                )}
              </span>
              <Button variant="ghost" size="sm" aria-pressed={extending} className="hidden pointer-coarse:inline-flex" onClick={() => setExtending((v) => !v)}>
                {extending ? "Cancel" : "Extend"}
              </Button>
              <CopyButton key={`c${range.from}-${range.to}`} variant="ghost" size="sm" label="Copy" value={pickedText} disabled={!rangeCount} />
              {(linkFor || hashPrefix !== null) && <CopyButton key={`l${range.from}-${range.to}`} variant="ghost" size="sm" label="Link" copiedLabel="Link copied" value={link} />}
              <Button
                variant="ghost"
                size="sm"
                aria-label="Clear the selection"
                onClick={() => {
                  pick(null);
                  viewport.current?.focus({ preventScroll: true });
                }}
                icon={
                  <svg {...S}>
                    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
                  </svg>
                }
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border py-1 ps-4 pe-1.5 text-[12.5px] text-muted-foreground tabular-nums">
        <p role="status" className="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" className={cn("size-1.5 flex-none rounded-full", state === "live" ? "bg-emerald-500" : state === "lost" ? "bg-amber-500" : "bg-muted-foreground/50")} />
          <span className="text-foreground">{state === "live" ? "Live" : state === "lost" ? "Connection lost" : state === "loading" ? "Loading" : "Ended"}</span>
          {/* Read out once, not with every line that comes in. */}
          {gone !== null && <span>Line {count(gone)} is no longer kept.</span>}
          <span aria-hidden="true">{filtered ? `${count(total)} of ${lines_(lines.length)}` : lines_(lines.length)}</span>
        </p>
        <span className="flex min-h-7 items-center">
          {state === "lost" && onReconnect && (
            <Button variant="secondary" size="sm" className="me-1" onClick={onReconnect}>
              Reconnect
            </Button>
          )}
          {(state === "live" || state === "loading") && (
            <Button variant="ghost" size="sm" aria-pressed={follow} onClick={() => (follow ? letGo() : setFollow(true))} className={cn(follow && "text-foreground")}>
              {follow ? "Following" : "Paused"}
            </Button>
          )}
        </span>
      </div>
    </section>
  );
}

export default LogViewer;
