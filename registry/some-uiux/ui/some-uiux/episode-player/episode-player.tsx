"use client";
/* Adapted from Malay146/uibrik (MIT, Copyright (c) 2026 uibrik) components/podcast-chapters/podcast-chapters.tsx at 5752467.
   Rewritten for some-uiux: a real audio element with loading, failure and resume, any peaks you pass, tabs for chapters,
   transcript and bookmarks with arrow keys inside them, and a player hook the rest of the page can drive. */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { MotionStyle, useChangeCount } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu } from "@/components/ui/some-uiux/menu";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Waveform } from "@/components/ui/some-uiux/waveform/waveform";
import { clock, clocks, indexAt, inOrder, lengthText, rateText, spoken, type EpisodeChapter, type EpisodeLine } from "./episode-utils";
import { useEpisode, type Episode, type EpisodeSource } from "./use-episode";

export * from "./episode-utils";
export { useEpisode, type Episode, type EpisodeOptions, type EpisodeSource, type EpisodeStatus } from "./use-episode";

export type EpisodePanel = "chapters" | "transcript" | "bookmarks";

export interface EpisodePlayerProps {
  /** The sound: a URL, or a function that returns one, called on the first Play. Leave it out when you pass `player`. */
  src?: EpisodeSource;
  /** Your own `useEpisode()`, so other parts of the page can play, pause and jump too. */
  player?: Episode;
  title: string;
  /** The podcast's name. */
  show?: string;
  /** A muted line after the show: a date, a number, who is on. */
  meta?: ReactNode;
  /** An image or drawing, shown square. */
  cover?: ReactNode;
  /** Length in seconds, shown before the file has loaded. */
  duration?: number;
  /** Loudness from 0 to 1, oldest first. Without it the waveform is a flat track. */
  peaks?: readonly number[];
  chapters?: readonly EpisodeChapter[];
  transcript?: readonly EpisodeLine[];
  /** Saved moments in seconds. Controlled with `onBookmarksChange`, or start from `defaultBookmarks`. */
  bookmarks?: readonly number[];
  defaultBookmarks?: readonly number[];
  onBookmarksChange?: (seconds: number[]) => void;
  /** Offer bookmarks. Default true. */
  bookmarkable?: boolean;
  /** Where to start, in seconds. With `player`, give it to the hook. */
  defaultTime?: number;
  onTimeChange?: (seconds: number) => void;
  onPlayingChange?: (playing: boolean) => void;
  onEnded?: () => void;
  /** Seconds back and forward. Default [15, 30]. */
  skip?: readonly [number, number];
  /** Speeds in the menu. Default [0.75, 1, 1.25, 1.5, 2]; an empty list hides it. */
  speeds?: readonly number[];
  /** The list open at first. Default the first one there is. */
  defaultPanel?: EpisodePanel;
  /** Height of the lists in px. Default 264. */
  panelHeight?: number;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

const ACCENT = "var(--su-accent, var(--primary))";
const SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;
/** A bookmark this close to now counts as "here", so the button takes it away again. */
const NEAR = 3;

const PlayGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
    <path d="M8 5.1v13.8c0 .7.77 1.13 1.37.76l11-6.9a.9.9 0 0 0 0-1.52l-11-6.9A.9.9 0 0 0 8 5.1Z" fill="currentColor" />
  </svg>
);
const PauseGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
    <rect x="6" y="4.5" width="4.25" height="15" rx="1.4" fill="currentColor" />
    <rect x="13.75" y="4.5" width="4.25" height="15" rx="1.4" fill="currentColor" />
  </svg>
);
const SkipGlyph = ({ seconds, forward }: { seconds: number; forward?: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-6">
    <g transform={forward ? "matrix(-1 0 0 1 24 0)" : undefined}>
      <path d="M4.2 12.6a7.9 7.9 0 1 0 2.6-5.9" />
      <path d="M6.3 3.2v3.9h3.9" />
    </g>
    <text x="12" y="15.6" textAnchor="middle" fontSize="7.4" fontWeight="650" fill="currentColor" stroke="none">
      {seconds}
    </text>
  </svg>
);
const MarkGlyph = ({ filled }: { filled?: boolean }) => (
  <svg viewBox="0 0 16 16" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d="M4.25 3.5c0-.55.45-1 1-1h5.5c.55 0 1 .45 1 1v9.6c0 .32-.35.5-.6.32L8 11.2l-3.15 2.22a.38.38 0 0 1-.6-.32Z" />
  </svg>
);
const CrossGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="size-3.5">
    <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
  </svg>
);

const iconBtn = cn("grid size-10 shrink-0 cursor-pointer place-items-center rounded-full text-foreground/80 transition-[background-color,color,scale] duration-(--su-dur-fast) hover:bg-muted hover:text-foreground active:scale-[.94] motion-reduce:transform-none pointer-coarse:size-11", focusRing);
const rowBtn = cn("relative w-full cursor-pointer rounded-[min(10px,calc(var(--radius,1rem)*99))] text-left transition-colors duration-(--su-dur-fast) hover:bg-muted/60 focus-visible:-outline-offset-2", focusRing);

export function EpisodePlayer({
  src = "",
  player: outside,
  title,
  show,
  meta,
  cover,
  duration: durationProp,
  peaks = [],
  chapters: chaptersProp = [],
  transcript: transcriptProp = [],
  bookmarks: marksProp,
  defaultBookmarks = [],
  onBookmarksChange,
  bookmarkable = true,
  defaultTime,
  onTimeChange,
  onPlayingChange,
  onEnded,
  skip = [15, 30],
  speeds = SPEEDS,
  defaultPanel,
  panelHeight = 264,
  headingLevel = 3,
  className,
}: EpisodePlayerProps) {
  const id = useId();
  const own = useEpisode({ src, duration: durationProp, defaultTime, onTimeChange, onPlayingChange, onEnded });
  const player = outside ?? own;
  const { duration, status, playing, rate } = player;
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";

  /** The position under the pointer while the waveform is dragged; the sound moves when it is let go. */
  const [drag, setDrag] = useState<number | null>(null);
  const time = Math.min(duration || Infinity, drag ?? player.time);
  const chapters = useMemo(() => inOrder(chaptersProp, duration), [chaptersProp, duration]);
  const lines = useMemo(() => inOrder(transcriptProp, duration), [transcriptProp, duration]);
  const chapter = indexAt(chapters, time);
  const line = indexAt(lines, time);
  const chapterEnd = (i: number) => chapters[i + 1]?.start ?? duration;

  const [ownMarks, setOwnMarks] = useState<readonly number[]>(defaultBookmarks);
  const marks = useMemo(() => [...(marksProp ?? ownMarks)].sort((a, b) => a - b), [marksProp, ownMarks]);
  const [say, setSay] = useState("");
  const setMarks = (next: number[]) => {
    if (marksProp === undefined) setOwnMarks(next);
    onBookmarksChange?.(next);
  };
  const here = marks.find((m) => Math.abs(m - time) < NEAR);
  const toggleMark = () => {
    const at = Math.min(duration, Math.floor(time));
    setMarks(here === undefined ? [...marks, at].sort((a, b) => a - b) : marks.filter((m) => m !== here));
    setSay(here === undefined ? `Bookmarked ${spoken(at)}.` : `Bookmark at ${spoken(here)} removed.`);
  };

  const panels = [
    ...(chapters.length ? [{ value: "chapters" as const, label: "Chapters" }] : []),
    ...(lines.length ? [{ value: "transcript" as const, label: "Transcript" }] : []),
    ...(bookmarkable ? [{ value: "bookmarks" as const, label: marks.length ? `Bookmarks ${marks.length}` : "Bookmarks" }] : []),
  ];
  const [picked, setPicked] = useState<EpisodePanel | undefined>(defaultPanel);
  const panel = panels.find((p) => p.value === picked)?.value ?? panels[0]?.value;

  const [hot, setHot] = useState<number | null>(null);
  const jump = (seconds: number, name: string) => {
    player.seek(seconds);
    player.play();
    setSay(`Playing from ${name}.`);
  };

  // Lock screens, headphone buttons and media keys work on whichever episode is playing.
  const latest = useRef(player);
  useLayoutEffect(() => {
    latest.current = player;
  });
  const [back, forward] = skip;
  useEffect(() => {
    if (!playing || !("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    const ms = navigator.mediaSession;
    ms.metadata = new MediaMetadata({ title, artist: show ?? "" });
    const set = (action: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, fn);
      } catch {
        // This browser does not know the action.
      }
    };
    set("play", () => latest.current.play());
    set("pause", () => latest.current.pause());
    set("seekbackward", () => latest.current.seek(latest.current.time - back));
    set("seekforward", () => latest.current.seek(latest.current.time + forward));
  }, [playing, title, show, back, forward]);

  const switched = useChangeCount(playing) > 0;
  const { elapsed, left } = clocks(time, duration);

  return (
    <section
      data-slot="episode-player"
      data-status={status}
      aria-labelledby={`${id}-title`}
      className={cn("@container w-full max-w-xl rounded-2xl border bg-card p-4 text-card-foreground shadow-xs @md:p-5", className)}
    >
      <MotionStyle />
      <div className="flex items-start gap-3.5">
        {cover && <div className="size-16 shrink-0 overflow-hidden rounded-xl bg-muted @md:size-[72px] [&>img]:size-full [&>img]:object-cover">{cover}</div>}
        <div className="min-w-0 flex-1 self-center">
          <Heading id={`${id}-title`} className="text-[16px] leading-snug font-semibold tracking-[-0.01em] text-balance [overflow-wrap:anywhere]">
            {title}
          </Heading>
          {(show || meta) && (
            <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
              {show && <span className="text-foreground/80">{show}</span>}
              {show && meta && " · "}
              {meta}
            </p>
          )}
        </div>
      </div>

      <Track player={player} time={time} drag={drag} setDrag={setDrag} peaks={peaks} chapters={chapters} chapter={chapter} chapterEnd={chapterEnd} marks={bookmarkable ? marks : []} hot={hot} />
      <div className="mt-1.5 flex items-baseline gap-3 text-[12px] text-muted-foreground tabular-nums">
        <span className="shrink-0">{elapsed}</span>
        <span className="min-w-0 flex-1 truncate text-center">{chapter >= 0 && `${chapter + 1} of ${chapters.length} · ${chapters[chapter]?.title}`}</span>
        {duration > 0 && (
          <span className="shrink-0">
            <span className="sr-only">Remaining </span>−{left}
          </span>
        )}
      </div>

      <div className="mt-2.5 grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex">
          {speeds.length > 0 && (
            <Menu
              aria-label="Speed"
              width={136}
              items={speeds.map((s) => ({ id: String(s), label: s === 1 ? "1× Normal" : rateText(s), kind: "radio" as const, checked: s === rate }))}
              onSelect={(item) => player.setRate(Number(item.id))}
              trigger={
                <button type="button" aria-label={`Speed ${rateText(rate)}`} className={cn(iconBtn, "w-auto min-w-10 px-2.5 text-[13.5px] font-medium tabular-nums")}>
                  {rateText(rate)}
                </button>
              }
            />
          )}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label={`Back ${back} seconds`} onClick={() => player.seek(player.time - back)} className={iconBtn}>
            <SkipGlyph seconds={back} />
          </button>
          <button
            type="button"
            aria-label={playing ? "Pause" : status === "ended" ? "Play again" : "Play"}
            aria-busy={status === "loading" || undefined}
            onClick={player.toggle}
            className={cn("relative grid size-13 shrink-0 cursor-pointer place-items-center rounded-full bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))] transition-[scale] duration-(--su-dur-fast) active:scale-[.95] motion-reduce:transform-none", focusRing)}
          >
            <span key={playing ? "pause" : "play"} data-su-m={switched ? "pop" : undefined} className="grid">
              {playing ? <PauseGlyph /> : <PlayGlyph />}
            </span>
            {status === "loading" && (
              <svg viewBox="0 0 60 60" aria-hidden="true" className="pointer-events-none absolute -inset-1 animate-spin text-[color:var(--su-accent,var(--primary))] motion-reduce:animate-none">
                <circle cx="30" cy="30" r="29" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="46 137" />
              </svg>
            )}
          </button>
          <button type="button" aria-label={`Forward ${forward} seconds`} onClick={() => player.seek(player.time + forward)} className={iconBtn}>
            <SkipGlyph seconds={forward} forward />
          </button>
        </div>
        <div className="flex justify-end">
          {bookmarkable && (
            <button type="button" aria-label="Bookmark this moment" aria-pressed={here !== undefined} onClick={toggleMark} disabled={!duration} className={cn(iconBtn, here !== undefined && "text-[color:var(--su-accent,var(--primary))] hover:text-[color:var(--su-accent,var(--primary))]")}>
              <span key={here === undefined ? "off" : "on"} data-su-m={here === undefined ? undefined : "pop"} className="grid">
                <MarkGlyph filled={here !== undefined} />
              </span>
            </button>
          )}
        </div>
      </div>

      {status === "error" && (
        <p role="alert" className={cn("mt-3 rounded-xl bg-muted/60 px-3.5 py-2.5 text-center text-[13px]", STATE_TEXT.failed)}>
          This episode couldn’t be loaded. Your place is kept. Press Play to try again.
        </p>
      )}

      {panel && (
        <div className="mt-4 border-t pt-3.5">
          {panels.length > 1 ? (
            <SegmentedControl
              role="tablist"
              size="sm"
              aria-label="Episode details"
              className="w-full"
              value={panel}
              onValueChange={(v) => setPicked(v as EpisodePanel)}
              options={panels.map((p) => ({ ...p, id: `${id}-tab-${p.value}`, controls: `${id}-panel` }))}
            />
          ) : (
            <p id={`${id}-tab-${panel}`} className="px-1 text-[13px] font-medium">
              {panels[0]?.label}
            </p>
          )}
          <div key={panel} id={`${id}-panel`} role={panels.length > 1 ? "tabpanel" : "group"} aria-labelledby={`${id}-tab-${panel}`} className="mt-2.5">
            {panel === "chapters" && (
              <Rows count={chapters.length} current={chapter} height={panelHeight} fixed={panels.length > 1} follow={playing} noun="chapter">
                {(row) =>
                  chapters.map((c, i) => {
                    const on = i === chapter;
                    const share = (time - c.start) / Math.max(0.01, chapterEnd(i) - c.start);
                    return (
                      <li key={`${c.start}-${c.title}`}>
                        <button
                          type="button"
                          {...row(i)}
                          aria-current={on ? "true" : undefined}
                          onClick={() => jump(c.start, c.title)}
                          onPointerEnter={(e) => e.pointerType === "mouse" && setHot(i)}
                          onPointerLeave={() => setHot(null)}
                          className={cn(rowBtn, "grid min-h-10 grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-2.5 overflow-hidden px-2.5 py-2 text-[13.5px]", on && "bg-muted hover:bg-muted")}
                        >
                          {on && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-[color:var(--su-accent,var(--primary))]" style={{ transform: `scaleX(${Math.min(1, Math.max(0, share))})` }} />}
                          <span className={cn("text-[12px] tabular-nums", on ? "font-medium" : "text-muted-foreground")}>{i + 1}</span>
                          <span className={cn("leading-snug", on && "font-medium")}>{c.title}</span>
                          <span className="text-[12px] text-muted-foreground tabular-nums">
                            <span className="sr-only">, starts at </span>
                            {clock(c.start)}
                            <span className="hidden @sm:inline"> · {lengthText(chapterEnd(i) - c.start)}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })
                }
              </Rows>
            )}
            {panel === "transcript" && (
              <Rows count={lines.length} current={line} height={panelHeight} fixed={panels.length > 1} follow={playing} noun="line">
                {(row) =>
                  lines.map((l, i) => (
                    <li key={`${l.start}-${i}`}>
                      {l.speaker && l.speaker !== lines[i - 1]?.speaker && <p className="px-2.5 pt-3 pb-0.5 text-[12px] font-medium text-muted-foreground">{l.speaker}</p>}
                      <button
                        type="button"
                        {...row(i)}
                        aria-current={i === line ? "true" : undefined}
                        onClick={() => jump(l.start, clock(l.start))}
                        className={cn(rowBtn, "grid grid-cols-[2.75rem_minmax(0,1fr)] gap-1 px-2.5 py-1.5 text-[14.5px] leading-relaxed", i === line ? "bg-muted hover:bg-muted" : i > line && "text-muted-foreground")}
                      >
                        <span className="pt-[3px] text-[12px] leading-[1.35rem] text-muted-foreground tabular-nums">{clock(l.start)}</span>
                        <span className="text-pretty">{l.text}</span>
                      </button>
                    </li>
                  ))
                }
              </Rows>
            )}
            {panel === "bookmarks" && (
              <Bookmarks
                marks={marks}
                height={panelHeight}
                chapters={chapters}
                lines={lines}
                onPick={(m) => jump(m, clock(m))}
                onRemove={(m) => {
                  setMarks(marks.filter((x) => x !== m));
                  setSay(`Bookmark at ${spoken(m)} removed.`);
                }}
              />
            )}
          </div>
        </div>
      )}
      <p role="status" className="sr-only">
        {say}
      </p>
    </section>
  );
}

/* ── The waveform you drag ── */

function Track({ player, time, drag, setDrag, peaks, chapters, chapter, chapterEnd, marks, hot }: { player: Episode; time: number; drag: number | null; setDrag: (v: number | null) => void; peaks: readonly number[]; chapters: EpisodeChapter[]; chapter: number; chapterEnd: (i: number) => number; marks: number[]; hot: number | null }) {
  const { duration } = player;
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const pct = (s: number) => (duration > 0 ? Math.min(100, Math.max(0, (s / duration) * 100)) : 0);
  const at = (e: PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    return r && r.width > 0 ? Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * duration : 0;
  };
  // A small gap where each chapter starts, cut out of the bars so the whole width stays true to time.
  const mask = useMemo(() => {
    const cuts = chapters.filter((c) => c.start > 0).map((c) => `${(c.start / duration) * 100}%`);
    if (!cuts.length || !duration) return undefined;
    return `linear-gradient(to right, ${cuts.map((c) => `#000 calc(${c} - 2px), transparent calc(${c} - 2px), transparent calc(${c} + 2px), #000 calc(${c} + 2px)`).join(", ")})`;
  }, [chapters, duration]);
  const lit = drag === null && hover !== null ? indexAt(chapters, hover) : (hot ?? -1);
  const tip = drag ?? hover;
  const tipChapter = tip === null ? undefined : chapters[indexAt(chapters, tip)];

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!duration) return;
    const to =
      e.key === "ArrowLeft" || e.key === "ArrowDown" ? time - 5
      : e.key === "ArrowRight" || e.key === "ArrowUp" ? time + 5
      : e.key === "PageDown" ? (chapters.length ? (chapters[chapter - (time - (chapters[chapter]?.start ?? 0) > 2 ? 0 : 1)]?.start ?? 0) : time - duration / 10)
      : e.key === "PageUp" ? (chapters.length ? chapterEnd(chapter) : time + duration / 10)
      : e.key === "Home" ? 0
      : e.key === "End" ? duration
      : null;
    if (e.key === " ") player.toggle();
    else if (to !== null) player.seek(to);
    else return;
    e.preventDefault();
  };
  const bars = { data: peaks, height: "100%", barWidth: 2, barGap: 2, minBarHeight: 3 } as const;

  return (
    <div className="relative mt-5">
      {/* Bookmarks: marks only, to look at. The Bookmarks list has the buttons. */}
      <div aria-hidden="true" className="pointer-events-none relative h-3">
        {marks.map((m) => (
          <svg key={m} viewBox="0 0 8 10" data-su-m="arrive" className="absolute top-0 -ml-1 h-2.5 w-2 text-[color:var(--su-accent,var(--primary))]" style={{ left: `${pct(m)}%` }}>
            <path d="M1 .5h6V9.5L4 7.2 1 9.5Z" fill="currentColor" />
          </svg>
        ))}
      </div>
      <div
        ref={box}
        role="slider"
        tabIndex={0}
        aria-label="Position"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(time)}
        aria-valuetext={`${spoken(time)} of ${spoken(duration)}${chapters[chapter] ? `, ${chapters[chapter]!.title}` : ""}`}
        aria-disabled={!duration || undefined}
        data-dragging={drag !== null || undefined}
        onPointerDown={(e) => {
          if (e.button !== 0 || !duration) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDrag(at(e));
        }}
        onPointerMove={(e) => {
          if (drag !== null) setDrag(at(e));
          else if (e.pointerType === "mouse" && duration) setHover(at(e));
        }}
        onPointerUp={(e) => {
          if (drag === null) return;
          player.seek(at(e));
          setDrag(null);
          setHover(e.pointerType === "mouse" ? at(e) : null);
        }}
        // The page took the gesture for scrolling: nothing moves.
        onPointerCancel={() => setDrag(null)}
        onPointerLeave={() => setHover(null)}
        onKeyDown={onKeyDown}
        className={cn("group/track relative h-14 touch-pan-y rounded-md select-none", duration ? "cursor-pointer" : "opacity-60", focusRing)}
      >
        <div className="absolute inset-0" style={{ maskImage: mask }}>
          <Waveform {...bars} color="color-mix(in oklab, var(--foreground) 26%, transparent)" />
          {lit >= 0 && (
            <Waveform {...bars} color="color-mix(in oklab, var(--foreground) 36%, transparent)" className="!absolute inset-0" style={{ clipPath: `inset(0 ${100 - pct(chapterEnd(lit))}% 0 ${pct(chapters[lit]?.start ?? 0)}%)` }} />
          )}
          <Waveform {...bars} color={ACCENT} className="!absolute inset-0" style={{ clipPath: `inset(0 ${100 - pct(time)}% 0 0)` }} />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0" style={{ left: `${pct(time)}%` }}>
          <div className="absolute -inset-y-1 left-0 -ml-px w-0.5 rounded-full bg-foreground" />
          <div className="absolute -top-2 left-0 size-3 -translate-x-1/2 scale-0 rounded-full border-2 border-card bg-foreground transition-[scale] duration-(--su-dur-fast) group-hover/track:scale-100 group-focus-visible/track:scale-100 group-data-[dragging]/track:scale-125 motion-reduce:transition-none" />
        </div>
        {tip !== null && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-full mb-2.5 flex">
            {/* Two springs share the free width, so the label stays over the pointer and inside the card. */}
            <span className="min-w-0" style={{ flex: `${pct(tip)} 0 0px` }} />
            <span className="max-w-full shrink-0 truncate rounded-[min(8px,calc(var(--radius,1rem)*99))] bg-foreground px-2 py-1 text-[12px] text-background tabular-nums">
              {clock(tip)}
              {tipChapter && ` · ${tipChapter.title}`}
            </span>
            <span className="min-w-0" style={{ flex: `${100 - pct(tip)} 0 0px` }} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Lists: one tab stop, arrows inside ── */

type RowProps = { "data-row": number; tabIndex: number; ref?: Ref<HTMLButtonElement> };

function useRows(count: number, current: number) {
  const list = useRef<HTMLUListElement>(null);
  const [focused, setFocused] = useState<number | null>(null);
  /** Somebody walks the rows with the keyboard. A row that was only clicked does not count. */
  const [walking, setWalking] = useState(false);
  const stop = Math.min(count - 1, focused ?? Math.max(0, current));
  const focusRow = (i: number) => list.current?.querySelector<HTMLElement>(`[data-row="${i}"]`)?.focus();
  const listProps = {
    ref: list,
    onFocus: (e: { target: EventTarget }) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>("[data-row]");
      if (!row) return;
      setFocused(Number(row.dataset.row));
      setWalking(row.matches(":focus-visible"));
    },
    onBlur: (e: { relatedTarget: EventTarget | null }) => {
      if (list.current?.contains(e.relatedTarget as Node | null)) return;
      setFocused(null);
      setWalking(false);
    },
    onKeyDown: (e: KeyboardEvent) => {
      const to = e.key === "ArrowDown" ? stop + 1 : e.key === "ArrowUp" ? stop - 1 : e.key === "Home" ? 0 : e.key === "End" ? count - 1 : null;
      if (to === null) return;
      e.preventDefault();
      focusRow(Math.min(count - 1, Math.max(0, to)));
    },
  };
  const row = (i: number): RowProps => ({ "data-row": i, tabIndex: i === stop ? 0 : -1 });
  return { list, listProps, row, focusRow, walking };
}

const listClass = "relative flex flex-col gap-px overflow-y-auto overscroll-contain -mx-1 px-1 [scrollbar-width:thin]";

/** A list that keeps the current row in view while the episode plays, until the reader scrolls away. */
function Rows({ count, current, height, fixed, follow, noun, children }: { count: number; current: number; height: number; fixed: boolean; follow: boolean; noun: string; children: (row: (i: number) => RowProps) => ReactNode }) {
  const { list, listProps, row, focusRow, walking } = useRows(count, current);
  const reduced = useReducedMotion();
  /** The reader holds the list and the current row is out of sight: leave it alone until they come back. */
  const [away, setAway] = useState(false);
  const ours = useRef(0);
  const currentEl = () => list.current?.querySelector<HTMLElement>(`[data-row="${current}"]`) ?? null;
  const bring = (smooth: boolean) => {
    const box = list.current;
    const el = currentEl();
    if (!box || !el) return;
    const top = el.offsetTop - (box.clientHeight - el.offsetHeight) / 2;
    if (Math.abs(top - box.scrollTop) < 1) return;
    ours.current = performance.now();
    box.scrollTo({ top, behavior: smooth && !reduced ? "smooth" : "auto" });
  };
  const lookAway = () => {
    const box = list.current;
    const el = currentEl();
    if (box && el) setAway(el.offsetTop + el.offsetHeight < box.scrollTop || el.offsetTop > box.scrollTop + box.clientHeight);
  };
  const bringRef = useRef(bring);
  const lookRef = useRef(lookAway);
  useLayoutEffect(() => {
    bringRef.current = bring;
    lookRef.current = lookAway;
  });
  // Opening the list lands on the current row; after that it follows only while playing, and never under the keyboard.
  useLayoutEffect(() => bringRef.current(false), []);
  const held = away || walking;
  useEffect(() => {
    if (!follow) return;
    if (held) lookRef.current();
    else bringRef.current(true);
  }, [current, follow, held]);
  const onScroll = () => {
    if (performance.now() - ours.current >= 900) lookAway();
  };
  return (
    <div className="relative">
      <ul {...listProps} onScroll={onScroll} onWheel={() => (ours.current = 0)} onTouchMove={() => (ours.current = 0)} className={listClass} style={{ [fixed ? "height" : "maxHeight"]: height, scrollPaddingBlock: 40 }}>
        {children(row)}
      </ul>
      {away && (
        <Button
          variant="secondary"
          size="sm"
          className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full"
          onClick={() => {
            focusRow(current);
            bring(true);
            setAway(false);
          }}
        >
          Back to the current {noun}
        </Button>
      )}
    </div>
  );
}

function Bookmarks({ marks, height, chapters, lines, onPick, onRemove }: { marks: number[]; height: number; chapters: EpisodeChapter[]; lines: EpisodeLine[]; onPick: (m: number) => void; onRemove: (m: number) => void }) {
  const { listProps, row, focusRow } = useRows(marks.length, 0);
  const empty = useRef<HTMLParagraphElement>(null);
  // The row that was removed takes its button with it: focus goes to the next one, or to the empty note.
  const moveTo = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (moveTo.current === null) return;
    if (marks.length) focusRow(Math.min(marks.length - 1, moveTo.current));
    else empty.current?.focus();
    moveTo.current = null;
  }, [marks.length, focusRow]);
  if (!marks.length)
    return (
      <div className="grid place-items-center px-6 text-center" style={{ height }}>
        <p ref={empty} tabIndex={-1} className="max-w-64 text-[13.5px] leading-relaxed text-pretty text-muted-foreground outline-none">
          No bookmarks yet. Press the bookmark button when you hear something worth coming back to.
        </p>
      </div>
    );
  return (
    <ul {...listProps} className={listClass} style={{ height }}>
      {marks.map((m, i) => {
        const chapter = chapters[indexAt(chapters, m)];
        const text = lines[indexAt(lines, m)]?.text;
        return (
          <li key={m} className="flex items-start gap-1">
            <button type="button" {...row(i)} onClick={() => onPick(m)} className={cn(rowBtn, "grid min-w-0 flex-1 grid-cols-[2.75rem_minmax(0,1fr)] gap-1 px-2.5 py-2 text-[13.5px]")}>
              <span className="text-[12px] leading-5 font-medium tabular-nums">{clock(m)}</span>
              <span className="min-w-0">
                <span className="block truncate">{chapter?.title ?? (text || "Bookmark")}</span>
                {chapter && text && <span className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">{text}</span>}
              </span>
            </button>
            <button
              type="button"
              aria-label={`Remove the bookmark at ${clock(m)}`}
              onClick={() => {
                moveTo.current = i;
                onRemove(m);
              }}
              className={cn(iconBtn, "size-9 text-muted-foreground")}
            >
              <CrossGlyph />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default EpisodePlayer;
