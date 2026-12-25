"use client";
/**
 * Media Player: a card that plays a short collection of audio tracks on one native <audio> element. A cover (an image,
 * or a pattern drawn in the track's colour), the title and byline, a scrubber with times, transport (back five
 * seconds, previous, play, next, repeat this track), volume with mute, a speed button, and an Up next list where a
 * short accent bar springs to whichever row is playing while small bars move beside it.
 *
 * Sources load lazily: `src` may be a URL or a loader, called on first play of that track. A load that settles after
 * the listener has moved on is ignored. The scrubber updates on the element's time events (no animation frames); the bars run only while
 * playing, on screen and in a visible tab, and never under reduced motion.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { MotionStyle, SwapText, useIndicator } from "@/lib/some-uiux/motion";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Spinner } from "../spinner";
import { clock, SAMPLE_PACK, SAMPLE_TRACKS, type MediaTrack } from "./media-player-data";

export type { MediaTrack } from "./media-player-data";
export { SAMPLE_TRACKS } from "./media-player-data";

export interface MediaPlayerProps {
  tracks?: MediaTrack[];
  /** The collection's name, above the title. */
  collection?: string;
  defaultTrackId?: string;
  /** 0 to 1. Default 0.8. */
  defaultVolume?: number;
  /** Playback speeds the speed button cycles through. Default 0.75, 1 and 1.25. */
  speeds?: number[];
  /** Play the next track when one ends. Default true. */
  autoAdvance?: boolean;
  onTrackChange?: (track: MediaTrack) => void;
  onPlayingChange?: (playing: boolean) => void;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PlayIcon = ({ className = "size-4" }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
    <path d="M5 3.4v9.2c0 .5.55.8.97.53l7.1-4.6a.62.62 0 0 0 0-1.06l-7.1-4.6A.62.62 0 0 0 5 3.4Z" fill="currentColor" />
  </svg>
);
const PauseIcon = ({ className = "size-4" }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={className}>
    <rect x="3.75" y="3" width="3" height="10" rx="1" fill="currentColor" />
    <rect x="9.25" y="3" width="3" height="10" rx="1" fill="currentColor" />
  </svg>
);
const PrevIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
    <rect x="3" y="3.5" width="1.75" height="9" rx=".6" fill="currentColor" />
    <path d="M12.5 4.1v7.8c0 .48-.53.77-.94.5L5.9 8.5a.6.6 0 0 1 0-1l5.66-3.9c.41-.28.94.02.94.5Z" fill="currentColor" />
  </svg>
);
const NextIcon = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
    <rect x="11.25" y="3.5" width="1.75" height="9" rx=".6" fill="currentColor" />
    <path d="M3.5 4.1v7.8c0 .48.53.77.94.5l5.66-3.9a.6.6 0 0 0 0-1L4.44 3.6c-.41-.28-.94.02-.94.5Z" fill="currentColor" />
  </svg>
);
const BackFive = () => (
  <svg {...S} className="size-[18px]">
    <path d="M3.25 8a4.75 4.75 0 1 0 1.4-3.36" />
    <path d="M4.25 2.5v2.25H6.5" />
    <text x="8" y="10.3" textAnchor="middle" fontSize="5.6" fontWeight="600" fill="currentColor" stroke="none">
      5
    </text>
  </svg>
);
const RepeatOne = () => (
  <svg {...S} className="size-[18px]">
    <path d="M2.75 7.25v-.5a2 2 0 0 1 2-2h7.5l-1.75-1.75M13.25 8.75v.5a2 2 0 0 1-2 2h-7.5l1.75 1.75" />
    <path d="M7.4 6.9 8.3 6.4v3.2" />
  </svg>
);
const Speaker = ({ muted }: { muted: boolean }) => (
  <svg {...S} className="size-4">
    <path d="M2.75 6.25v3.5h2.5L8.5 12.5v-9L5.25 6.25Z" />
    {muted ? <path d="m11 6.25 3 3.5M14 6.25l-3 3.5" /> : <path d="M10.75 6a2.75 2.75 0 0 1 0 4M12.5 4.25a5.25 5.25 0 0 1 0 7.5" />}
  </svg>
);

/** A drawn cover for tracks without an image: one of four patterns, picked by position, in the track's colour. */
function DrawnCover({ index, hue }: { index: number; hue: string }) {
  const kind = index % 4;
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true" className="size-full" style={{ color: hue }}>
      <rect width="96" height="96" fill="currentColor" opacity=".16" />
      {kind === 0 && [14, 24, 34, 44].map((r) => <circle key={r} cx="30" cy="66" r={r} fill="none" stroke="currentColor" strokeWidth="3" opacity={1 - r / 60} />)}
      {kind === 1 &&
        [0, 1, 2, 3].map((c) =>
          [0, 1, 2, 3].map((r) => <rect key={`${c}-${r}`} x={16 + c * 18} y={16 + r * 18} width="10" height="10" rx="3" fill="currentColor" opacity={c === 0 ? 0.95 : 0.4} />),
        )}
      {kind === 2 && <path d="M12 80h14V64h14V48h14V32h14V16h16" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />}
      {kind === 3 && [0, 1, 2].map((k) => <path key={k} d={`M0 ${36 + k * 12} C 16 ${24 + k * 12}, 32 ${48 + k * 12}, 48 ${36 + k * 12} S 80 ${24 + k * 12}, 96 ${36 + k * 12}`} fill="none" stroke="currentColor" strokeWidth="3" opacity={1 - k * 0.3} />)}
    </svg>
  );
}

/** A slim range input over a drawn track: native keys and screen reader support with the kit look. */
function Range({ value, max, step, label, valueText, onChange, className }: { value: number; max: number; step: number; label: string; valueText: string; onChange: (v: number) => void; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className={cn("group/range relative flex h-6 min-w-0 items-center pointer-coarse:h-9", className)}>
      <div className="pointer-events-none absolute inset-x-0 h-1 overflow-hidden rounded-full bg-foreground/15">
        <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute size-3 -translate-x-1/2 rounded-full bg-primary shadow-[0_0_0_2px_var(--card)]" style={{ left: `${pct}%` }} />
      <input
        type="range"
        min={0}
        max={max || 0}
        step={step}
        value={Math.min(value, max || 0)}
        aria-label={label}
        aria-valuetext={valueText}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cn("absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none rounded-full bg-transparent opacity-0 focus-visible:opacity-100 [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:opacity-0", focusRing)}
      />
    </div>
  );
}

function IconButton({ label, pressed, onClick, children, className }: { label: string; pressed?: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full text-foreground/80 transition-colors hover:bg-muted hover:text-foreground active:scale-[.94] motion-reduce:transform-none pointer-coarse:size-11",
        pressed && "bg-primary/12 text-primary hover:bg-primary/18 hover:text-primary",
        focusRing,
        className,
      )}
    >
      {children}
    </button>
  );
}

export function MediaPlayer(props: MediaPlayerProps) {
  // The sample pack plays when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { tracks: SAMPLE_TRACKS, collection: SAMPLE_PACK });
  return <MediaPlayerView key={data === props ? "data" : "sample"} data={data} />;
}

function MediaPlayerView({ data }: { data: MediaPlayerProps }) {
  const {
    tracks = NONE,
    collection,
    defaultTrackId,
    defaultVolume = 0.8,
    speeds = [0.75, 1, 1.25],
    autoAdvance = true,
    onTrackChange,
    onPlayingChange,
    className,
  } = data;
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();

  // The track is held by its id, so a list that comes after mount or changes order keeps the right one.
  const [trackId, setTrackId] = useState(defaultTrackId);
  const safeIndex = Math.max(0, tracks.findIndex((t) => t.id === trackId));
  const track = tracks[safeIndex];
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(Math.round(Math.min(1, Math.max(0, defaultVolume)) * 100));
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(speeds.includes(1) ? 1 : (speeds[0] ?? 1));
  const [repeat, setRepeat] = useState(false);
  const [say, setSay] = useState("");
  const [focusRow, setFocusRow] = useState<number | null>(null);

  // Which track id the <audio> element holds, and a counter so a late loader result for an older pick is ignored.
  const loaded = useRef<string | null>(null);
  // The track that was asked for last; `loaded` follows once its URL is known.
  const asked = useRef<string | null>(null);
  const attempt = useRef(0);
  const indexRef = useRef(safeIndex);
  const rows = useRef(new Map<number, HTMLButtonElement>());
  const list = useRef<HTMLOListElement>(null);
  const { ref: railRef, place: placeRail } = useIndicator<HTMLSpanElement>();
  const placed = useRef(false);

  useEffect(() => {
    indexRef.current = safeIndex;
  }, [safeIndex]);
  // The <audio> element is only there with a track to play, which can come after mount.
  const drawn = !!track;
  useEffect(() => {
    const a = audio.current;
    return () => a?.pause();
  }, [drawn]);
  useEffect(() => {
    if (audio.current) audio.current.volume = volume / 100;
  }, [volume, drawn]);
  useEffect(() => {
    if (audio.current) audio.current.muted = muted;
  }, [muted, drawn]);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    a.defaultPlaybackRate = rate;
    a.playbackRate = rate;
  }, [rate, drawn]);
  useEffect(() => {
    if (audio.current) audio.current.loop = repeat;
  }, [repeat, drawn]);

  // The track that was loaded, or still loading, left the list: stop it, the card shows another one now.
  useEffect(() => {
    if (!asked.current || asked.current === track?.id) return;
    asked.current = loaded.current = null;
    attempt.current++;
    audio.current?.pause();
    setTime(0);
    setDuration(0);
    setLoading(false);
    setError("");
    // With no track left the <audio> element is gone, and its pause event with it.
    setPlaying(false);
  }, [track?.id]);

  const notified = useRef({ playing, id: track?.id });
  useEffect(() => {
    if (notified.current.playing !== playing) onPlayingChange?.(playing);
    if (track && notified.current.id !== track.id) onTrackChange?.(track);
    notified.current = { playing, id: track?.id };
  }, [playing, track, onPlayingChange, onTrackChange]);

  /** Points the <audio> element at track `i`, from `from` seconds, and plays it if asked. */
  const load = async (i: number, autoplay: boolean, announce: boolean, from = 0) => {
    const t = tracks[i];
    const a = audio.current;
    if (!t || !a) return;
    const mine = ++attempt.current;
    asked.current = t.id;
    setTrackId(t.id);
    setFocusRow(i);
    setTime(from);
    setError("");
    setDuration(t.duration ?? 0);
    a.pause();
    loaded.current = null;
    let url: string;
    try {
      if (typeof t.src === "function") {
        setLoading(true);
        url = await t.src();
      } else url = t.src;
    } catch {
      if (mine !== attempt.current) return;
      setLoading(false);
      setError(`${t.title} couldn't be loaded.`);
      setSay(`${t.title} couldn't be loaded.`);
      return;
    }
    if (mine !== attempt.current) return;
    loaded.current = t.id;
    a.src = url;
    a.load();
    // Before metadata this sets the start position, so a seek made before the first play is kept.
    if (from > 0) a.currentTime = from;
    a.playbackRate = rate;
    a.loop = repeat;
    if (announce) setSay(`${autoplay ? "Now playing" : "Selected"}: ${t.title}.`);
    if (autoplay) start();
    else setLoading(false);
  };

  const start = () => {
    const a = audio.current;
    if (!a) return;
    const mine = attempt.current;
    setLoading(true);
    a.play().catch((e: unknown) => {
      // A newer pick or a pause interrupts play(); only a refusal for this attempt is worth a word.
      if (mine !== attempt.current) return;
      setLoading(false);
      if (e instanceof DOMException && e.name === "NotAllowedError") setSay("The browser blocked playback. Press Play again.");
    });
  };

  const toggle = () => {
    const a = audio.current;
    if (!a || !track) return;
    if (playing || loading) {
      attempt.current++;
      a.pause();
      setLoading(false);
      return;
    }
    if (loaded.current !== track.id) void load(safeIndex, true, false, time);
    else {
      if (a.ended) a.currentTime = 0;
      start();
    }
  };

  const go = (i: number) => {
    const n = tracks.length;
    if (!n) return;
    void load(((i % n) + n) % n, playing || loading, true);
  };
  const prev = () => {
    const a = audio.current;
    if (a && loaded.current === track?.id && a.currentTime > 3) seek(0);
    else if (safeIndex === 0) seek(0);
    else go(safeIndex - 1);
  };
  const seek = (v: number) => {
    const a = audio.current;
    setTime(v);
    if (a && loaded.current === track?.id) a.currentTime = v;
  };

  const pick = (i: number) => {
    if (i === safeIndex) toggle();
    else void load(i, true, true);
  };
  const onRowKey = (e: KeyboardEvent, i: number) => {
    const n = tracks.length;
    const to = e.key === "ArrowDown" ? (i + 1) % n : e.key === "ArrowUp" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    setFocusRow(to);
    rows.current.get(to)?.focus();
  };

  // The rail follows the current row; the first placement and resizes are instant.
  useLayoutEffect(() => {
    const place = (instant: boolean) => {
      const row = rows.current.get(safeIndex);
      if (!row) return;
      placeRail({ x: row.offsetLeft + 3, y: row.offsetTop + 12, w: 3, h: Math.max(8, row.offsetHeight - 24) }, instant);
    };
    place(!placed.current);
    placed.current = true;
    const el = list.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => place(true));
    ro.observe(el);
    return () => ro.disconnect();
  }, [safeIndex, placeRail, drawn]);

  const total = tracks.reduce((s, t) => s + (t.duration ?? 0), 0);
  const max = duration || track?.duration || 0;
  const live = playing && inView && visible && !reduced;
  const nextRate = speeds[(speeds.indexOf(rate) + 1) % speeds.length] ?? 1;

  if (!track) {
    return (
      <section className={cn("w-full max-w-[440px] rounded-[14px] bg-card p-6 text-center text-sm text-muted-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
        Nothing to play yet.
      </section>
    );
  }

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-h`}
      data-live={live || undefined}
      className={cn("@container w-full max-w-[440px] overflow-hidden rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <div className="p-4 @sm:p-5">
        <div className="flex items-center gap-4">
          <div className="relative size-20 shrink-0 overflow-hidden rounded-[10px] bg-muted shadow-[inset_0_0_0_1px_var(--border)] @sm:size-24">
            <div key={track.id} className="absolute inset-0 [animation:su-media-player-in_280ms_var(--su-ease-out)] motion-reduce:animate-none">
              {track.cover ? (
                // eslint-disable-next-line @next/next/no-img-element -- any URL the app passes; next/image needs config the kit cannot assume
                <img src={track.cover} alt="" className="size-full object-cover" />
              ) : (
                <DrawnCover index={safeIndex} hue={track.hue ?? "var(--primary)"} />
              )}
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] text-muted-foreground">
              {collection && `${collection} · `}{safeIndex + 1} of {tracks.length}
            </p>
            <h2 id={`${uid}-h`} className="mt-0.5 text-base leading-6 font-semibold tracking-tight break-words">
              <SwapText value={track.id}>{track.title}</SwapText>
            </h2>
            {track.byline && <p className="text-[13px] leading-5 text-muted-foreground break-words">{track.byline}</p>}
          </div>
        </div>

        <div className="mt-4">
          <Range value={time} max={max} step={0.5} label={`Seek in ${track.title}`} valueText={`${clock(time)} played, ${clock(Math.max(0, max - time))} left`} onChange={seek} />
          <div className="mt-0.5 flex justify-between text-[11.5px] text-muted-foreground tabular-nums" aria-hidden="true">
            <span>{clock(time)}</span>
            <span>-{clock(Math.max(0, max - time))}</span>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between gap-1">
          <IconButton label="Back 5 seconds" onClick={() => seek(Math.max(0, time - 5))}>
            <BackFive />
          </IconButton>
          <div className="flex items-center gap-1 @sm:gap-3">
            <IconButton label="Previous track" onClick={prev}>
              <PrevIcon />
            </IconButton>
            <button
              type="button"
              aria-label={playing || loading ? "Pause" : "Play"}
              aria-busy={loading || undefined}
              onClick={toggle}
              className={cn("grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform active:scale-[.94] motion-reduce:transform-none", focusRing)}
            >
              {loading ? (
                <Spinner className="size-5" label="" />
              ) : (
                <span key={playing ? "pause" : "play"} className="[animation:su-m-pop_160ms_var(--su-ease-out)] motion-reduce:animate-none">
                  {playing ? <PauseIcon className="size-5" /> : <PlayIcon className="size-5 translate-x-px" />}
                </span>
              )}
            </button>
            <IconButton label="Next track" onClick={() => go(safeIndex + 1)}>
              <NextIcon />
            </IconButton>
          </div>
          <IconButton label="Repeat this track" pressed={repeat} onClick={() => setRepeat((r) => !r)}>
            <RepeatOne />
          </IconButton>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <IconButton label={muted ? "Unmute" : "Mute"} onClick={() => setMuted((m) => !m)} className="size-8 pointer-coarse:size-10">
            <Speaker muted={muted || volume === 0} />
          </IconButton>
          <Range
            className="w-24 @sm:w-32"
            value={muted ? 0 : volume}
            max={100}
            step={5}
            label="Volume"
            valueText={muted ? "Muted" : `${volume}%`}
            onChange={(v) => {
              setVolume(v);
              if (v > 0 && muted) setMuted(false);
            }}
          />
          <button
            type="button"
            aria-label={`Playback speed ${rate}×, switch to ${nextRate}×`}
            onClick={() => setRate(nextRate)}
            className={cn("ml-auto h-7 min-w-12 rounded-full px-2.5 text-[12px] font-medium tabular-nums shadow-[0_0_0_1px_var(--border)] transition-colors hover:bg-muted pointer-coarse:h-9", rate !== 1 && "bg-primary/12 text-primary shadow-none", focusRing)}
          >
            {rate}×
          </button>
        </div>
        {error && (
          <p role="alert" className={cn("mt-2 text-[12.5px]", STATE_TEXT.failed)}>
            {error} Try another track.
          </p>
        )}
      </div>

      <div className="border-t border-border pt-3 pb-2">
        <div className="flex items-baseline justify-between gap-3 px-4 @sm:px-5">
          <h3 className="text-[13px] font-medium">Up next</h3>
          <span className="text-[12px] text-muted-foreground tabular-nums">
            {tracks.length} {tracks.length === 1 ? "track" : "tracks"}
            {total > 0 && ` · ${clock(total)}`}
          </span>
        </div>
        <ol ref={list} className="relative mt-1 px-2 @sm:px-3">
          <span ref={railRef} aria-hidden="true" className="absolute top-0 left-0 rounded-full bg-primary" style={{ width: 0, height: 0 }} />
          {tracks.map((t, i) => {
            const current = i === safeIndex;
            return (
              <li key={t.id}>
                <button
                  ref={(el) => {
                    if (el) rows.current.set(i, el);
                    else rows.current.delete(i);
                  }}
                  type="button"
                  tabIndex={i === Math.min(focusRow ?? safeIndex, tracks.length - 1) ? 0 : -1}
                  aria-current={current || undefined}
                  aria-label={current && (playing || loading) ? `Pause ${t.title}` : `Play ${t.title}`}
                  onClick={() => pick(i)}
                  onKeyDown={(e) => onRowKey(e, i)}
                  onFocus={() => setFocusRow(i)}
                  className={cn("flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors hover:bg-muted/70", current && "bg-muted/50", focusRing)}
                >
                  <span aria-hidden="true" className="grid w-5 shrink-0 place-items-center text-[12px] text-muted-foreground tabular-nums">
                    {current ? (
                      <span className="flex h-3.5 items-end gap-[2px]" style={{ color: t.hue ?? "var(--primary)" }}>
                        {[0, 1, 2].map((b) => (
                          <span
                            key={b}
                            className="w-[3px] origin-bottom rounded-full bg-current [animation:su-media-player-bar_900ms_ease-in-out_infinite] [animation-play-state:paused] in-data-live:[animation-play-state:running] motion-reduce:animate-none"
                            style={{ height: `${[60, 100, 40][b]}%`, animationDelay: `${b * -300}ms` }}
                          />
                        ))}
                      </span>
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-[13.5px] leading-5", current ? "font-medium" : "text-foreground/90")}>{t.title}</span>
                    {t.byline && <span className="block truncate text-[12px] leading-4 text-muted-foreground">{t.byline}</span>}
                  </span>
                  {t.duration !== undefined && <span className="shrink-0 text-[12px] text-muted-foreground tabular-nums">{clock(t.duration)}</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      <audio
        ref={audio}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPlaying={() => setLoading(false)}
        onPause={() => setPlaying(false)}
        onWaiting={() => setLoading(true)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onError={() => {
          if (!loaded.current) return;
          setLoading(false);
          setPlaying(false);
          setError(`${track.title} couldn't be played.`);
          setSay(`${track.title} couldn't be played.`);
        }}
        onEnded={() => {
          const i = indexRef.current;
          if (autoAdvance && i < tracks.length - 1) void load(i + 1, true, true);
          else setSay(i < tracks.length - 1 ? `${tracks[i]?.title ?? "Track"} finished.` : "End of the list.");
        }}
      />
      <p className="sr-only" aria-live="polite">
        {say}
      </p>
    </section>
  );
}
