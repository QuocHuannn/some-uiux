"use client";
/* Adapted from Tinkerers-Labs/mischief-ui (MIT, © 2026 Tinkerers Labs) registry/default/video-player/video-player.tsx @7156b86. */

import { useEffect, useId, useRef, useState, useSyncExternalStore, type HTMLAttributes, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { bufferedEnd, clamp, formatTime, nextRate, spokenTime } from "./video-player-utils";

export { formatTime, spokenTime, bufferedEnd, nextRate } from "./video-player-utils";

export interface VideoTrack {
  src: string;
  /** BCP 47 language tag, such as "en". */
  srcLang: string;
  label: string;
  kind?: "subtitles" | "captions";
  default?: boolean;
}

export interface VideoSource {
  src: string;
  /** MIME type with codecs, e.g. "video/webm; codecs=vp9", so the browser skips what it cannot play. */
  type?: string;
}

export interface VideoPlayerProps extends Omit<HTMLAttributes<HTMLDivElement>, "onError" | "children" | "onEnded"> {
  /** One URL, or several encodings in order of preference (WebM first, MP4 after); the browser plays the first it supports. */
  src: string | readonly VideoSource[];
  /** Names the video for screen readers and in every control label. */
  label: string;
  poster?: string;
  /** Caption or subtitle files (WebVTT). The captions button shows only when there is one. */
  tracks?: readonly VideoTrack[];
  /** Speeds the speed button cycles through. One entry hides the button. */
  rates?: readonly number[];
  /** CSS aspect ratio of the frame before metadata loads, e.g. "16 / 9". Default "16 / 9". */
  aspectRatio?: string;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  /** Seconds the arrow keys move. Default 5; J and L move twice that. */
  seekStep?: number;
  onEnded?: () => void;
  /** The browser could not load or decode the video. */
  onError?: () => void;
}

/* ── Glyphs (16px grid, 1.5 stroke like the rest of the kit) ── */

const G = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, className: "size-4" } as const;
const PlayGlyph = ({ className }: { className?: string }) => (
  <svg {...G} className={className ?? G.className}>
    <path d="M4.75 3.2v9.6a.6.6 0 0 0 .9.52l7.8-4.8a.6.6 0 0 0 0-1.04l-7.8-4.8a.6.6 0 0 0-.9.52z" fill="currentColor" />
  </svg>
);
const PauseGlyph = () => (
  <svg {...G}>
    <rect x="4" y="3" width="2.75" height="10" rx=".75" fill="currentColor" stroke="none" />
    <rect x="9.25" y="3" width="2.75" height="10" rx=".75" fill="currentColor" stroke="none" />
  </svg>
);
const ReplayGlyph = () => (
  <svg {...G}>
    <path d="M3 8a5 5 0 1 0 1.6-3.65" />
    <path d="M3 2.75v2.5h2.5" />
  </svg>
);
const VolumeGlyph = ({ level }: { level: 0 | 1 | 2 }) => (
  <svg {...G}>
    <path d="M2.75 6.25h2l3-2.5v8.5l-3-2.5h-2z" />
    {level === 0 ? <path d="m10.5 6.25 3 3.5m0-3.5-3 3.5" /> : <path d="M10.25 6.25a2.4 2.4 0 0 1 0 3.5" />}
    {level === 2 && <path d="M12 4.5a4.9 4.9 0 0 1 0 7" />}
  </svg>
);
const CaptionsGlyph = ({ on }: { on: boolean }) => (
  <svg {...G}>
    <rect x="1.75" y="3.25" width="12.5" height="9.5" rx="2" fill={on ? "currentColor" : "none"} />
    <path d="M7 6.6a1.6 1.6 0 1 0 0 2.8M11.25 6.6a1.6 1.6 0 1 0 0 2.8" stroke={on ? "var(--background)" : "currentColor"} />
  </svg>
);
const PipGlyph = () => (
  <svg {...G}>
    <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="1.75" />
    <rect x="8" y="8" width="4.25" height="3.25" rx=".6" fill="currentColor" stroke="none" />
  </svg>
);
const FullGlyph = ({ on }: { on: boolean }) => (
  <svg {...G}>
    {on ? <path d="M6 2.75V6H2.75M10 2.75V6h3.25M6 13.25V10H2.75M10 13.25V10h3.25" /> : <path d="M2.75 6V2.75H6M13.25 6V2.75H10M2.75 10v3.25H6M13.25 10v3.25H10" />}
  </svg>
);

const noop = () => () => {};

const ICON_BTN = cn(
  "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
  "hover:bg-muted hover:text-foreground aria-pressed:text-foreground disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
  focusRing,
);

/** Slim range input over a drawn track: native keyboard and screen-reader support, kit look. */
function Track({
  value,
  max,
  buffered,
  step,
  label,
  valueText,
  disabled,
  onChange,
  className,
}: {
  value: number;
  max: number;
  buffered?: number;
  step: number;
  label: string;
  valueText: string;
  disabled?: boolean;
  onChange: (v: number) => void;
  className?: string;
}) {
  const pct = max > 0 ? clamp((value / max) * 100, 0, 100) : 0;
  const buf = max > 0 && buffered ? clamp((buffered / max) * 100, 0, 100) : 0;
  return (
    <div className={cn("group/track relative flex h-8 min-w-0 items-center", className)}>
      <div className="pointer-events-none absolute inset-x-0 h-1 overflow-hidden rounded-full bg-foreground/20 transition-[height] duration-(--su-dur-fast) group-hover/track:h-1.5 motion-reduce:transition-none">
        <div className="absolute inset-y-0 left-0 bg-foreground/35" style={{ width: `${buf}%` }} />
        <div className="absolute inset-y-0 left-0 bg-primary" style={{ width: `${pct}%` }} />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute size-3 -translate-x-1/2 rounded-full border-2 border-primary bg-background opacity-0 shadow-sm transition-opacity duration-(--su-dur-fast) group-hover/track:opacity-100 group-has-focus-visible/track:opacity-100 motion-reduce:transition-none"
        style={{ left: `${pct}%` }}
      />
      <input
        type="range"
        min={0}
        max={max || 0}
        step={step}
        value={Math.min(value, max || 0)}
        disabled={disabled}
        aria-label={label}
        aria-valuetext={valueText}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cn(
          "absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none rounded-full bg-transparent opacity-0 disabled:cursor-default",
          "focus-visible:opacity-100 [&::-moz-range-thumb]:opacity-0 [&::-webkit-slider-thumb]:opacity-0 [&::-webkit-slider-thumb]:appearance-none",
          focusRing,
        )}
      />
    </div>
  );
}

/**
 * A native <video> with controls of its own: play, a scrubber that shows what has buffered, time, volume,
 * captions, speed, picture-in-picture and full screen. Every control is a real button or range input, and
 * the usual shortcuts (Space or K, arrows, J and L, M, C, F) work while focus is inside the player.
 */
export function VideoPlayer({
  src,
  label,
  poster,
  tracks = [],
  rates = [1, 1.25, 1.5, 2],
  aspectRatio = "16 / 9",
  autoPlay,
  muted: mutedProp = false,
  loop,
  seekStep = 5,
  onEnded,
  onError,
  className,
  onKeyDown,
  ...rest
}: VideoPlayerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  // The element the state was last pushed into; the ref callback runs on every render, this only changes with src.
  const attached = useRef<HTMLVideoElement | null>(null);
  const statusId = useId();
  const srcKey = typeof src === "string" ? src : src.map((s) => s.src).join("|");

  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [muted, setMuted] = useState(mutedProp);
  const [volume, setVolume] = useState(1);
  const [rate, setRate] = useState(rates[0] ?? 1);
  const defaultCaptions = tracks.some((t) => t.default);
  const [captions, setCaptions] = useState(defaultCaptions);
  const touchedCaptions = useRef(false);
  const [full, setFull] = useState(false);
  // Feature checks read false on the server, so server and client render the same buttons first.
  const canFull = useSyncExternalStore(noop, () => Boolean(document.fullscreenEnabled), () => false);
  const canPip = useSyncExternalStore(noop, () => Boolean(document.pictureInPictureEnabled), () => false);
  const [pip, setPip] = useState(false);

  // React has no props for the picture-in-picture events.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const on = () => setPip(true);
    const off = () => setPip(false);
    v.addEventListener("enterpictureinpicture", on);
    v.addEventListener("leavepictureinpicture", off);
    return () => {
      v.removeEventListener("enterpictureinpicture", on);
      v.removeEventListener("leavepictureinpicture", off);
    };
  }, [srcKey]);

  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  // Tracks often arrive after the player; follow the default until someone uses the toggle.
  useEffect(() => {
    if (!touchedCaptions.current) setCaptions(defaultCaptions);
  }, [defaultCaptions]);

  // The browser's caption menu is gone with our own controls, so set the track mode by hand.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    for (const t of Array.from(v.textTracks)) {
      if (t.kind === "subtitles" || t.kind === "captions") t.mode = captions ? "showing" : "hidden";
    }
  }, [captions, tracks]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = rate;
  }, [rate]);

  // A new source starts over.
  const [prevSrc, setPrevSrc] = useState(srcKey);
  if (prevSrc !== srcKey) {
    setPrevSrc(srcKey);
    setPlaying(false);
    setWaiting(false);
    setFailed(false);
    setStarted(false);
    setEnded(false);
    setTime(0);
    setDuration(0);
    setBuffered(0);
  }

  const fail = () => {
    setFailed(true);
    setPlaying(false);
    onError?.();
  };
  const toggle = () => {
    const v = videoRef.current;
    if (!v || failed) return;
    if (v.paused || v.ended) void v.play().catch(() => {});
    else v.pause();
  };
  const seek = (to: number) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const t = clamp(to, 0, duration);
    v.currentTime = t;
    setTime(t);
    if (t < duration) setEnded(false);
  };
  const setMute = (m: boolean) => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = m;
    // Unmuting at zero volume would stay silent.
    if (!m && v.volume === 0) v.volume = 0.5;
  };
  const changeVolume = (n: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = n;
    v.muted = n === 0;
  };
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void rootRef.current?.requestFullscreen().catch(() => {});
  };
  const togglePip = () => {
    const v = videoRef.current;
    if (!v) return;
    if (document.pictureInPictureElement) void document.exitPictureInPicture().catch(() => {});
    else void v.requestPictureInPicture().catch(() => {});
  };
  const toggleCaptions = () => {
    touchedCaptions.current = true;
    setCaptions((c) => !c);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const el = e.target as HTMLElement;
    const onRange = el instanceof HTMLInputElement && el.type === "range";
    const onButton = el.tagName === "BUTTON";
    const k = e.key.toLowerCase();
    const run = (fn: () => void) => {
      e.preventDefault();
      fn();
    };
    if (k === "k" || (k === " " && !onButton)) run(toggle);
    else if (k === "j") run(() => seek(time - seekStep * 2));
    else if (k === "l") run(() => seek(time + seekStep * 2));
    else if (!onRange && k === "arrowleft") run(() => seek(time - seekStep));
    else if (!onRange && k === "arrowright") run(() => seek(time + seekStep));
    else if (k === "m") run(() => setMute(!muted));
    else if (k === "c" && tracks.length) run(toggleCaptions);
    else if (k === "f" && canFull) run(toggleFull);
  };

  const level: 0 | 1 | 2 = muted || volume === 0 ? 0 : volume < 0.5 ? 1 : 2;
  const ready = duration > 0 && !failed;
  const status = failed ? "This video could not be played." : waiting && playing ? "Loading" : "";

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={label}
      aria-describedby={statusId}
      data-slot="video-player"
      data-playing={playing || undefined}
      onKeyDown={onKey}
      className={cn(
        "group/player relative flex w-full flex-col overflow-hidden rounded-xl border bg-card text-card-foreground",
        "[&:fullscreen]:rounded-none [&:fullscreen]:border-0 [&:fullscreen]:bg-black",
        className,
      )}
      {...rest}
    >
      <div className="relative min-h-0 flex-1 bg-black" style={full ? undefined : { aspectRatio }}>
        <video
          key={srcKey}
          ref={(el) => {
            // A new element (new src): carry over the speed, mute and volume the controls show.
            if (el && el !== attached.current) {
              attached.current = el;
              el.playbackRate = rate;
              el.muted = muted;
              el.volume = volume;
            }
            videoRef.current = el;
            // Metadata can load before hydration attaches the handlers; read it once on attach.
            if (el && el.readyState >= 1 && Number.isFinite(el.duration)) setDuration(el.duration);
            if (el?.error && !failed) fail();
          }}
          src={typeof src === "string" ? src : undefined}
          poster={poster}
          preload="metadata"
          playsInline
          autoPlay={autoPlay}
          muted={mutedProp}
          loop={loop}
          aria-label={label}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onDurationChange={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
          onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
          onProgress={(e) => setBuffered(bufferedEnd(e.currentTarget.buffered, e.currentTarget.currentTime))}
          onPlay={() => {
            setPlaying(true);
            setStarted(true);
            setEnded(false);
          }}
          onPause={() => setPlaying(false)}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => setWaiting(false)}
          onCanPlay={() => setWaiting(false)}
          onEnded={() => {
            setPlaying(false);
            setEnded(true);
            onEnded?.();
          }}
          onVolumeChange={(e) => {
            setMuted(e.currentTarget.muted);
            setVolume(e.currentTarget.volume);
          }}
          onRateChange={(e) => setRate(e.currentTarget.playbackRate)}
          onError={fail}
          onClick={toggle}
          className="absolute inset-0 size-full cursor-pointer object-contain"
        >
          {typeof src !== "string" &&
            src.map((s, n) => (
              // With <source> children the video fires no error; the last source does once every one has failed.
              <source key={s.src} src={s.src} type={s.type} onError={n === src.length - 1 ? fail : undefined} />
            ))}
          {tracks.map((t) => (
            <track key={t.src} src={t.src} kind={t.kind ?? "captions"} srcLang={t.srcLang} label={t.label} default={t.default} />
          ))}
        </video>

        {/* Big play target before the first play and after the end; the bar's button carries the name. */}
        {!playing && !failed && (!started || ended) && (
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={toggle}
            className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-background/90 text-foreground shadow-lg backdrop-blur-sm transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) hover:scale-105 motion-reduce:transition-none"
          >
            {ended ? <ReplayGlyph /> : <PlayGlyph className="ml-0.5 size-5" />}
          </button>
        )}

        {waiting && playing && !failed && (
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 animate-spin rounded-full border-[3px] border-white/25 border-t-white motion-reduce:animate-none"
          />
        )}

        {failed && (
          <div className="absolute inset-0 grid place-items-center bg-muted p-6 text-center">
            <div className="flex max-w-64 flex-col items-center gap-1">
              <span className="text-[13.5px] font-medium text-foreground">Video unavailable</span>
              <span className="text-[12.5px] text-muted-foreground">The file could not be loaded. Check the link or try again later.</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-none items-center gap-1 border-t bg-card px-2 py-1">
        <button type="button" aria-label={ended ? `Replay ${label}` : playing ? `Pause ${label}` : `Play ${label}`} disabled={failed} onClick={toggle} className={cn(ICON_BTN, "text-foreground")}>
          {ended ? <ReplayGlyph /> : playing ? <PauseGlyph /> : <PlayGlyph />}
        </button>

        <Track
          className="mx-1.5 flex-1"
          value={time}
          max={duration}
          buffered={buffered}
          step={0.1}
          disabled={!ready}
          label={`Seek ${label}`}
          valueText={`${spokenTime(time)} of ${spokenTime(duration)}`}
          onChange={seek}
        />

        <span className="shrink-0 px-1 text-[12px] tabular-nums text-muted-foreground">
          <span className="text-foreground">{formatTime(time)}</span>
          <span className="max-[359px]:hidden"> / {formatTime(duration)}</span>
        </span>

        <div className="group/vol flex shrink-0 items-center">
          <button type="button" aria-label={muted ? `Unmute ${label}` : `Mute ${label}`} aria-pressed={muted} onClick={() => setMute(!muted)} className={ICON_BTN}>
            <VolumeGlyph level={level} />
          </button>
          <Track
            className="hidden w-16 sm:flex"
            value={muted ? 0 : volume}
            max={1}
            step={0.05}
            label="Volume"
            valueText={`${Math.round((muted ? 0 : volume) * 100)}%`}
            onChange={changeVolume}
          />
        </div>

        {tracks.length > 0 && (
          <button type="button" aria-label="Captions" aria-pressed={captions} onClick={toggleCaptions} className={ICON_BTN}>
            <CaptionsGlyph on={captions} />
          </button>
        )}

        {rates.length > 1 && (
          <button
            type="button"
            aria-label={`Playback speed ${rate}×, change to ${nextRate(rates, rate)}×`}
            onClick={() => setRate(nextRate(rates, rate))}
            className={cn(ICON_BTN, "w-auto min-w-8 px-1.5 text-[12px] font-medium tabular-nums")}
          >
            {rate}×
          </button>
        )}

        {canPip && (
          <button type="button" aria-label="Picture in picture" aria-pressed={pip} disabled={!ready} onClick={togglePip} className={cn(ICON_BTN, "max-sm:hidden")}>
            <PipGlyph />
          </button>
        )}

        {canFull && (
          <button type="button" aria-label={full ? "Exit full screen" : "Full screen"} aria-pressed={full} onClick={toggleFull} className={ICON_BTN}>
            <FullGlyph on={full} />
          </button>
        )}
      </div>

      <p id={statusId} role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}

export default VideoPlayer;
