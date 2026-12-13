import { useEffect, useRef, useState } from "react";
import type { NowPlayingTrack } from "@/components/ui/some-uiux/now-playing/now-playing";

export const TRACK: NowPlayingTrack = { title: "Slow Harbor", artist: "The Lanterns", album: "Night Ferry", duration: 225, hue: 40 };
export const TRACK_SHORT: NowPlayingTrack = { title: "Slow Harbor", artist: "The Lanterns", duration: 225, hue: 40 };

/** A local player that only counts: position ticks while playing, volume and play state are plain state. */
export function useSim(start = 85, duration = 225) {
  const [position, setPosition] = useState(start);
  const [playing, setPlaying] = useState(true);
  const [volume, setVolume] = useState(70);
  const [muted, setMuted] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    if (!playing) return;
    last.current = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = (now - last.current) / 1000;
      last.current = now;
      setPosition((p) => Math.min(duration, p + dt));
    }, 250);
    return () => clearInterval(id);
  }, [playing, duration]);
  return {
    position,
    playing,
    volume,
    muted,
    onPlayPause: () => setPlaying((p) => !p),
    onSeek: setPosition,
    onVolume: (v: number) => {
      setVolume(v);
      setMuted(false);
    },
    onMute: () => setMuted((m) => !m),
    onNext: () => setPosition(0),
    onPrev: () => setPosition(0),
  };
}
