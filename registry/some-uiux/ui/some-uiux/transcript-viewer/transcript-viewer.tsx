"use client";
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/ui/transcript-viewer.tsx @1909af6.
   Rewritten for some-uiux: words or character timings from any provider, an audio file or a silent clock or your own player,
   a waveform scrubber, speakers, word-by-word keyboard seeking and a transcript that follows the voice. */

import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { WaveformScrubber, formatTime } from "@/components/ui/some-uiux/waveform/waveform";
import { composeFromAlignment, composeFromWords, speakerBlocks, wordIndexAt, type CharacterAlignment, type TranscriptSegment, type TranscriptWord } from "./transcript-utils";
import { useTranscriptPlayer } from "./use-transcript-player";

export * from "./transcript-utils";
export { useTranscriptPlayer, type TranscriptPlayer, type TranscriptPlayerOptions } from "./use-transcript-player";

export interface TranscriptViewerProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onPlay" | "onPause"> {
  /** Timed words. Give this or `alignment`. */
  words?: readonly TranscriptWord[];
  /** Per-character timings (map your provider's fields onto characters, starts, ends). */
  alignment?: CharacterAlignment;
  /** Drop inline "[…]" tags such as "[laughs]". Default true. */
  hideTags?: boolean;
  /** The audio. Without it (and without `currentTime`) a silent clock plays the transcript at its own pace. */
  src?: string;
  /** Length in seconds. Default the end of the last word, until the audio says otherwise. */
  duration?: number;
  /** Peaks for the scrubber (0..1). Without them it is a flat track. */
  peaks?: readonly number[];
  /** Your own player: pass its position (and `playing`), and handle onSeek and onPlayingChange. No audio is made here then. */
  currentTime?: number;
  playing?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  onSeek?: (seconds: number) => void;
  onEnded?: () => void;
  /** Speeds the speed button cycles through. Default [1, 1.25, 1.5, 2]; an empty list hides it. */
  rates?: number[];
  /** Height of the scrolling transcript. Default 224. */
  maxHeight?: number | string;
  /** Names the transcript region. Default "Transcript". */
  label?: string;
  /** Something above the transcript: a title, a date, who was on the call. */
  header?: ReactNode;
}

type Status = "spoken" | "current" | "unspoken";

const WordsView = memo(function WordsView({ blocks, current, done }: { blocks: { speaker?: string; segments: TranscriptSegment[] }[]; current: number; done: boolean }) {
  const status = (wordIndex: number): Status => (done || wordIndex < current ? "spoken" : wordIndex === current ? "current" : "unspoken");
  return (
    <div className="flex flex-col gap-3">
      {blocks.map((b, bi) => (
        <div key={bi}>
          {b.speaker && <p className="mb-0.5 text-[12px] font-medium text-muted-foreground">{b.speaker}</p>}
          <p className="text-pretty">
            {b.segments.map((seg) => {
              if (seg.kind === "gap") return <span key={seg.index}>{seg.text}</span>;
              const st = status(seg.wordIndex);
              return (
                <span
                  key={seg.index}
                  data-word={seg.wordIndex}
                  data-status={st}
                  className={cn(
                    "cursor-pointer rounded-[4px] [box-decoration-break:clone]",
                    st === "spoken" && "text-foreground",
                    st === "unspoken" && "text-muted-foreground hover:text-foreground",
                    st === "current" && "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_16%,transparent)] text-foreground shadow-[0_0_0_2px_color-mix(in_srgb,var(--su-accent,var(--primary))_16%,transparent)]",
                  )}
                >
                  {seg.text}
                </span>
              );
            })}
          </p>
        </div>
      ))}
    </div>
  );
});

const PlayGlyph = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M5 3.6v8.8a.6.6 0 0 0 .9.5l7-4.4a.6.6 0 0 0 0-1L5.9 3.1a.6.6 0 0 0-.9.5z" />
  </svg>
);
const PauseGlyph = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <rect x="4" y="3" width="3" height="10" rx="1" />
    <rect x="9" y="3" width="3" height="10" rx="1" />
  </svg>
);

const rateText = (r: number) => `${Number.isInteger(r) ? r : r.toFixed(2).replace(/0$/, "")}×`;

/**
 * A transcript that follows the audio word by word: spoken words in full ink, the current one marked, the rest muted.
 * Click a word to jump there; in the transcript, Left and Right move a word and Space plays or pauses. A waveform scrubber,
 * the time, and a speed button sit under it. While playing, the transcript scrolls to keep the voice in view, and leaves
 * you alone for a few seconds after you scroll it yourself.
 */
export function TranscriptViewer({
  words: wordList,
  alignment,
  hideTags = true,
  src,
  duration: durationProp,
  peaks,
  currentTime: timeProp,
  playing: playingProp,
  onPlayingChange,
  onSeek,
  onEnded,
  rates = [1, 1.25, 1.5, 2],
  maxHeight = 224,
  label = "Transcript",
  header,
  className,
  ...rest
}: TranscriptViewerProps) {
  const composed = useMemo(
    () => (alignment ? composeFromAlignment(alignment, { hideTags }) : composeFromWords(wordList ?? [], { hideTags })),
    [alignment, wordList, hideTags],
  );
  const blocks = useMemo(() => speakerBlocks(composed.segments), [composed]);
  const controlled = timeProp !== undefined;
  const player = useTranscriptPlayer({ src: controlled ? undefined : src, duration: durationProp ?? composed.end, onEnded });
  const time = controlled ? timeProp : player.currentTime;
  const duration = (controlled ? durationProp : player.duration) || durationProp || composed.end;
  const playing = controlled ? !!playingProp : player.playing;
  const current = wordIndexAt(composed.words, time);
  const done = duration > 0 && time >= duration - 0.01;
  const reduced = useReducedMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const userScrolledAt = useRef(0);
  const hintId = useId();
  // Which ends of the transcript have more text past them: those ends fade, so a cut line reads as "scroll for more".
  const [edges, setEdges] = useState({ top: false, bottom: false });
  const measureEdges = useCallback(() => {
    const b = scroller.current;
    if (!b) return;
    const top = b.scrollTop > 2;
    const bottom = b.scrollTop + b.clientHeight < b.scrollHeight - 2;
    setEdges((e) => (e.top === top && e.bottom === bottom ? e : { top, bottom }));
  }, []);
  useEffect(() => {
    measureEdges();
    const b = scroller.current;
    if (!b || typeof ResizeObserver !== "function") return;
    const ro = new ResizeObserver(measureEdges);
    ro.observe(b);
    return () => ro.disconnect();
  }, [composed, measureEdges]);

  const seek = (t: number) => {
    const v = Math.max(0, Math.min(duration || t, t));
    if (controlled) onSeek?.(v);
    else {
      player.seek(v);
      onSeek?.(v);
    }
  };
  const toggle = () => {
    if (controlled) onPlayingChange?.(!playing);
    else player.toggle();
  };

  // Uncontrolled: report what the player really did (a blocked play() never starts), not what was asked.
  const reported = useRef(player.playing);
  const onPlayingChangeRef = useRef(onPlayingChange);
  useEffect(() => {
    onPlayingChangeRef.current = onPlayingChange;
  });
  useEffect(() => {
    if (controlled || reported.current === player.playing) return;
    reported.current = player.playing;
    onPlayingChangeRef.current?.(player.playing);
  }, [controlled, player.playing]);

  // Keep the voice in view while playing, unless the reader scrolled in the last three seconds.
  useEffect(() => {
    const box = scroller.current;
    if (!box || !playing || current < 0 || performance.now() - userScrolledAt.current < 3000) return;
    const el = box.querySelector<HTMLElement>(`[data-word="${current}"]`);
    if (!el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top >= box.scrollTop + 8 && bottom <= box.scrollTop + box.clientHeight - 8) return;
    box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3), behavior: reduced ? "auto" : "smooth" });
  }, [current, playing, reduced]);

  const onWordClick = (e: MouseEvent<HTMLDivElement>) => {
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-word]") : null;
    const w = el ? composed.words[Number(el.dataset.word)] : undefined;
    if (w) seek(w.start);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const words = composed.words;
    if (!words.length) return;
    const cur = words[current];
    let to: number | null = null;
    if (e.key === "ArrowRight") to = words[Math.min(words.length - 1, current + 1)]?.start ?? null;
    else if (e.key === "ArrowLeft") to = cur && time - cur.start > 0.35 ? cur.start : (words[Math.max(0, current - 1)]?.start ?? 0);
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = duration;
    else if (e.key === " " || e.key === "k") {
      e.preventDefault();
      toggle();
      return;
    }
    if (to === null) return;
    e.preventDefault();
    userScrolledAt.current = 0;
    seek(to);
  };
  const nextRate = () => {
    if (!rates.length) return;
    const i = rates.indexOf(player.rate);
    player.setRate(rates[(i + 1) % rates.length] ?? 1);
  };

  return (
    <div data-slot="transcript-viewer" className={cn("flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground shadow-xs", className)} {...rest}>
      {header}
      {/* The ring sits on this wrapper: the fade mask on the scroller would cut an outline drawn on the scroller itself. */}
      <div className="-mx-1 rounded-[8px] has-[>[tabindex]:focus-visible]:outline-solid has-[>[tabindex]:focus-visible]:outline-2 has-[>[tabindex]:focus-visible]:outline-offset-2 has-[>[tabindex]:focus-visible]:outline-ring">
        <div
          ref={scroller}
          tabIndex={0}
          role="group"
          aria-label={label}
          aria-describedby={hintId}
          onClick={onWordClick}
          onKeyDown={onKeyDown}
          onWheel={() => (userScrolledAt.current = performance.now())}
          onTouchMove={() => (userScrolledAt.current = performance.now())}
          onScroll={measureEdges}
          className="relative overflow-y-auto px-1 text-[15px] leading-7 outline-none"
          style={{
            maxHeight: typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight,
            maskImage: edges.top || edges.bottom ? `linear-gradient(to bottom, transparent 0, #000 ${edges.top ? 28 : 0}px, #000 calc(100% - ${edges.bottom ? 28 : 0}px), transparent 100%)` : undefined,
          }}
        >
          {composed.words.length ? <WordsView blocks={blocks} current={current} done={done} /> : <p className="py-6 text-center text-[13px] text-muted-foreground">No transcript yet.</p>}
        </div>
      </div>
      <span id={hintId} className="sr-only">
        Left and right arrows move one word. Space plays and pauses.
      </span>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
        <Button variant="secondary" size="md" className="rounded-full" icon={playing ? <PauseGlyph /> : <PlayGlyph />} aria-label={playing ? "Pause" : "Play"} onClick={toggle} disabled={!duration} />
        <WaveformScrubber data={peaks ?? []} value={time} duration={duration} onValueChange={seek} height={28} barWidth={2} barGap={1} label="Seek" />
        {!controlled && rates.length > 0 ? (
          <Button variant="ghost" size="sm" className="w-12 tabular-nums" aria-label={`Playback speed ${rateText(player.rate)}`} onClick={nextRate}>
            {rateText(player.rate)}
          </Button>
        ) : (
          <span />
        )}
        <div className="col-start-2 flex justify-between text-[12px] tabular-nums text-muted-foreground">
          <span>{formatTime(time)}</span>
          <span>-{formatTime(Math.max(0, duration - time))}</span>
        </div>
      </div>
      {!controlled && player.error && (
        <p role="alert" className="text-[12.5px] text-red-600 dark:text-red-400">
          {player.error}
        </p>
      )}
    </div>
  );
}

export default TranscriptViewer;
