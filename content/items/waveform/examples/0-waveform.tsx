"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { WaveformScrubber, formatTime, peaksFromSamples } from "@/components/ui/some-uiux/waveform/waveform";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { makeDemoTrack } from "./demo-track";

export const title = "Waveform";
export const flush = true;

const BARS = {
  thin: { barWidth: 2, barGap: 1 },
  regular: { barWidth: 3, barGap: 2 },
  wide: { barWidth: 4, barGap: 3 },
} as const;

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

/** The demo track, made once per mount (deterministic, so the server and the browser draw the same peaks). */
function useDemoTrack(count: number) {
  return useMemo(() => {
    const t = makeDemoTrack();
    return { peaks: peaksFromSamples(t.samples, count), wav: t.wav, duration: t.duration };
  }, [count]);
}

/** One audio element with a position that moves every frame while it plays. */
function usePlayer(wav: Blob) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    const src = URL.createObjectURL(wav);
    const el = new Audio(src);
    el.preload = "metadata";
    ref.current = el;
    let raf = 0;
    const loop = () => {
      setTime(el.currentTime);
      raf = requestAnimationFrame(loop);
    };
    const meta = () => setDuration(Number.isFinite(el.duration) ? el.duration : 0);
    const play = () => {
      setPlaying(true);
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      setPlaying(false);
      cancelAnimationFrame(raf);
      setTime(el.currentTime);
    };
    el.addEventListener("loadedmetadata", meta);
    el.addEventListener("durationchange", meta);
    el.addEventListener("play", play);
    el.addEventListener("pause", stop);
    el.addEventListener("ended", stop);
    el.addEventListener("seeked", () => setTime(el.currentTime));
    return () => {
      cancelAnimationFrame(raf);
      el.pause();
      el.removeAttribute("src");
      URL.revokeObjectURL(src);
      ref.current = null;
    };
  }, [wav]);
  return {
    time,
    duration,
    playing,
    error,
    toggle: () => {
      const el = ref.current;
      if (!el) return;
      if (el.paused) void el.play().then(() => setError(false), () => setError(true));
      else el.pause();
    },
    seek: (t: number) => {
      setTime(t);
      if (ref.current) ref.current.currentTime = t;
    },
  };
}

export default function WaveformExample() {
  const [bars, setBars] = useState<keyof typeof BARS>("regular");
  const [align, setAlign] = useState<"center" | "bottom">("center");
  const track = useDemoTrack(240);
  const player = usePlayer(track.wav);
  const duration = player.duration || track.duration;

  return (
    <>
      <div className="grid place-items-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-lg rounded-2xl border bg-card p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="md" icon={player.playing ? <PauseGlyph /> : <PlayGlyph />} aria-label={player.playing ? "Pause" : "Play"} onClick={player.toggle} className="rounded-full" />
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-medium">Plucked melody</p>
              <p className="text-[12px] text-muted-foreground">{player.error ? "This browser could not play the track." : `Made in your browser · ${formatTime(duration)}`}</p>
            </div>
          </div>
          <WaveformScrubber
            className="mt-4"
            data={track.peaks}
            value={player.time}
            duration={duration}
            onValueChange={player.seek}
            label="Seek Plucked melody"
            height={56}
            align={align}
            {...BARS[bars]}
          />
          <div className="mt-2 flex justify-between text-[12px] tabular-nums text-muted-foreground">
            <span>{formatTime(player.time)}</span>
            <span>-{formatTime(Math.max(0, duration - player.time))}</span>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Bars">
            <SegmentedControl
              aria-label="Bars"
              size="sm"
              value={bars}
              onValueChange={(v) => setBars(v as keyof typeof BARS)}
              options={[
                { value: "thin", label: "Thin" },
                { value: "regular", label: "Regular" },
                { value: "wide", label: "Wide" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Align">
            <SegmentedControl
              aria-label="Align"
              size="sm"
              value={align}
              onValueChange={(v) => setAlign(v as "center" | "bottom")}
              options={[
                { value: "center", label: "Center" },
                { value: "bottom", label: "Bottom" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
