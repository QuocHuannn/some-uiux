import { useEffect, useRef, useState } from "react";

/** Position that counts up while playing and wraps to `loopTo` at the end; plus fake bar levels that move. */
export function useSim({ start, duration, loopTo }: { start: number; duration: number; loopTo: number }) {
  const [position, setPosition] = useState(start);
  const [playing, setPlaying] = useState(true);
  const [volume, setVolume] = useState(70);
  const [levels, setLevels] = useState<number[]>([0.4, 0.7, 0.5, 0.9, 0.6]);
  const last = useRef(0);
  useEffect(() => {
    if (!playing) return;
    last.current = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = (now - last.current) / 1000;
      last.current = now;
      setPosition((p) => (p + dt >= duration ? loopTo : p + dt));
      setLevels((l) => l.map((_, i) => 0.25 + 0.7 * Math.abs(Math.sin(now / (240 + i * 70) + i))));
    }, 120);
    return () => clearInterval(id);
  }, [playing, duration, loopTo]);
  return { position, playing, volume, levels, onPlayPause: () => setPlaying((p) => !p), onSeek: setPosition, onVolume: setVolume, onNext: () => {}, onPrev: () => {} };
}
