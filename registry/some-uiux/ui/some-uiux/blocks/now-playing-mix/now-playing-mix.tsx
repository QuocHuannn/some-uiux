"use client";

import type { ReactNode } from "react";
import { NowPlaying, NowPlayingCover, coverFallback, coverGradient, formatTime, type NowPlayingMixps, type NowPlayingTrack } from "@/components/ui/some-uiux/now-playing/now-playing";
import { Switch } from "@/components/ui/some-uiux/switch";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { useAudioLevels } from "./use-audio-levels";
import { mixGains, type Crossfade, type QueueItem } from "./now-playing-mix-utils";

export { useAudioLevels } from "./use-audio-levels";
export { useCrossfade, type UseCrossfadeOptions } from "./use-crossfade";
export { mixGains, mixStart, IDLE_MIX, type Crossfade, type CrossfadeCurve, type QueueItem } from "./now-playing-mix-utils";

export interface NowPlayingMixProps extends Omit<NowPlayingMixps, "size" | "children"> {
  /** The element whose level drives the bars (useAudioPlayer().audio). Without it the bars stay calm and static. */
  audio?: HTMLAudioElement | null;
  /** The up-next list inside the open card. */
  queue?: QueueItem[];
  /** The id of the queue row that is playing; it is left out of the list. */
  currentId?: string;
  onSelect?: (item: QueueItem) => void;
  /** The Smooth transitions switch. No `onSmoothChange`, no switch. */
  smooth?: boolean;
  onSmoothChange?: (smooth: boolean) => void;
  /** What useCrossfade reports. While it is active the card shows both covers and a "Mixing into" line. */
  mix?: Crossfade;
  /** The track being mixed in. */
  nextTrack?: NowPlayingTrack | null;
  /** Number of level bars. */
  bars?: number;
  /** The words of the extras. */
  proLabels?: Partial<typeof PRO_LABELS>;
}

const PRO_LABELS = {
  smooth: "Smooth transitions",
  upNext: "Up next",
  fadingOut: "Fading out",
  mixingInto: "Mixing into",
  mixingIn: "Mixing in",
  of: (a: string, b: string) => `${a} of ${b}`,
  curve: (c: string) => `${c} mix`,
};

/** The cover as a fill, so two of them can sit on top of each other and cross. */
function CoverFill({ track }: { track: NowPlayingTrack }) {
  const c = track.cover;
  // eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral; a Next app can pass an optimized URL
  if (typeof c === "string") return <img src={c} alt="" className="absolute inset-0 size-full object-cover" />;
  if (c) return <span className="absolute inset-0 grid place-items-center">{c}</span>;
  const seed = `${track.title}${track.artist}`;
  return <span className="absolute inset-0" style={{ backgroundColor: coverFallback(seed, track.hue), backgroundImage: coverGradient(seed, track.hue) }} />;
}

/** Both covers, the old one fading out as the new one fades in. */
function MixCover({ from, to, progress }: { from: NowPlayingTrack; to: NowPlayingTrack; progress: number }) {
  return (
    <span className="relative block size-full" aria-hidden="true">
      <span className="absolute inset-0" style={{ opacity: 1 - progress }}>
        <CoverFill track={from} />
      </span>
      <span className="absolute inset-0" style={{ opacity: progress }}>
        <CoverFill track={to} />
      </span>
    </span>
  );
}

/**
 * Now Playing with what a real player needs: level bars that follow the audio, an up-next queue, and Smooth transitions
 * (a crossfade into the next track) with its mix zone on the scrubber. Everything of Now Playing still applies (capsule only).
 */
export function NowPlayingMix({ audio, queue, currentId, onSelect, smooth, onSmoothChange, mix, nextTrack, bars = 5, proLabels, track, playing, markFrom, artwork = 150, levels: levelsProp, ...rest }: NowPlayingMixProps) {
  const L = { ...PRO_LABELS, ...proLabels };
  const measured = useAudioLevels(audio, !!track && playing, bars);
  const levels = levelsProp ?? measured;
  const mixing = !!mix?.active && !!track && !!nextTrack;
  const shownTrack = mixing && track && nextTrack ? { ...track, cover: <MixCover from={track} to={nextTrack} progress={mix.progress} /> } : track;
  const zoneFrom = markFrom ?? (smooth && mix?.start != null ? mix.start : undefined);
  const upNext = (queue ?? []).filter((q) => q.id !== currentId);
  const nextId = nextTrack ? upNext.find((q) => q.title === nextTrack.title && q.artist === nextTrack.artist)?.id : undefined;

  const extras: ReactNode[] = [];
  if (onSmoothChange) extras.push(<Switch key="smooth" checked={!!smooth} onCheckedChange={onSmoothChange} label={L.smooth} />);
  if (mixing && mix && track && nextTrack) {
    const g = mixGains(mix.progress, mix.curve);
    extras.push(
      <div key="mix" className="grid gap-1.5 rounded-xl border bg-muted/40 px-3 py-2.5 text-[12.5px]" aria-live="polite">
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">{L.fadingOut}</span>
          <span className="min-w-0 truncate font-medium">{track.title}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">{L.mixingInto}</span>
          <span className="min-w-0 truncate font-medium">{nextTrack.title}</span>
        </div>
        <div className="relative h-1 overflow-hidden rounded-full bg-[rgba(127,127,127,.28)]" aria-hidden="true">
          <span className="absolute inset-y-0 left-0 rounded-full bg-foreground" style={{ width: `${mix.progress * 100}%` }} />
        </div>
        <div className="flex justify-between text-[12px] text-muted-foreground tabular-nums">
          <span>{L.of(formatTime(mix.elapsed), formatTime(mix.duration))}</span>
          <span title={`out ${g.out.toFixed(2)}, in ${g.in.toFixed(2)}`}>{L.curve(mix.curve)}</span>
        </div>
      </div>,
    );
  }
  if (upNext.length > 0)
    extras.push(
      <div key="queue" className="grid gap-0.5">
        <div className="px-1 pb-1 text-[12.5px] text-muted-foreground">{L.upNext}</div>
        {upNext.map((q) => {
          const isMixing = mixing && q.id === nextId;
          return (
            <button
              key={q.id}
              type="button"
              disabled={!onSelect}
              aria-label={`${q.title}, ${q.artist}${q.duration ? `, ${formatTime(q.duration)}` : ""}${isMixing ? `, ${L.mixingIn.toLowerCase()}` : ""}`}
              onClick={() => onSelect?.(q)}
              className={cn("flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-1 py-[5px] text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) enabled:hover:bg-muted/60 disabled:cursor-default", focusRing)}
            >
              <NowPlayingCover track={q} size={28} className="rounded-md" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] leading-tight font-medium">{q.title}</span>
                <span className="block truncate text-[12px] leading-tight text-muted-foreground">{q.artist}</span>
              </span>
              <span className={cn("flex-none text-[13px] tabular-nums", isMixing ? "text-foreground" : "text-muted-foreground")}>{isMixing ? L.mixingIn : q.duration ? formatTime(q.duration) : ""}</span>
            </button>
          );
        })}
      </div>,
    );

  return (
    <NowPlaying {...rest} track={shownTrack} playing={playing} levels={levels} markFrom={zoneFrom} artwork={artwork}>
      {extras.length > 0 ? extras : undefined}
    </NowPlaying>
  );
}

export default NowPlayingMix;
