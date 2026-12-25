"use client";
/* Adapted from elevenlabs/ui (MIT, © 2025 Eleven Labs Inc.) apps/www/registry/elevenlabs-ui/hooks/use-transcript-viewer.ts @1909af6.
   A clock for a transcript: an audio file when you give a src, or a silent clock over the transcript's own length (a
   preview, a test, audio you play elsewhere). The position moves every frame while playing and is computed from the
   wall clock, so a hidden tab never makes it drift. */

import { useCallback, useEffect, useRef, useState } from "react";

export interface TranscriptPlayer {
  /** Seconds. */
  currentTime: number;
  duration: number;
  playing: boolean;
  /** Playback speed, 1 is normal. */
  rate: number;
  /** The audio could not be loaded or played (a blocked autoplay, a missing file). */
  error: string | null;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (seconds: number) => void;
  setRate: (rate: number) => void;
}

export interface TranscriptPlayerOptions {
  /** An audio URL. Without it the player is a silent clock. */
  src?: string;
  /** Length in seconds for the silent clock, and the guess shown before the audio's metadata arrives. */
  duration?: number;
  onEnded?: () => void;
}

export function useTranscriptPlayer({ src, duration: guess = 0, onEnded }: TranscriptPlayerOptions = {}): TranscriptPlayer {
  const [currentTime, setTime] = useState(0);
  // The audio's own length, once its metadata has arrived.
  const [audioLength, setAudioLength] = useState<number | null>(null);
  const duration = src ? (audioLength ?? guess) : guess;
  const [playing, setPlaying] = useState(false);
  const [rate, setRateState] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [prevSrc, setPrevSrc] = useState(src);
  if (src !== prevSrc) {
    setPrevSrc(src);
    if (src) setError(null);
    else setAudioLength(null);
  }
  const audio = useRef<HTMLAudioElement | null>(null);
  // The silent clock: position at `at` (performance.now), moving at `rate` while playing.
  const clock = useRef({ pos: 0, at: 0, rate: 1, playing: false });
  const raf = useRef(0);
  const ended = useRef(onEnded);
  const durRef = useRef(guess);
  useEffect(() => {
    ended.current = onEnded;
    durRef.current = duration;
  });

  const stopLoop = () => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
  };

  const clockNow = () => {
    const c = clock.current;
    return c.playing ? c.pos + ((performance.now() - c.at) / 1000) * c.rate : c.pos;
  };

  const loop = useCallback(function step() {
    const el = audio.current;
    if (el) {
      setTime(el.currentTime);
    } else {
      const t = clockNow();
      const end = durRef.current;
      if (end > 0 && t >= end) {
        clock.current = { ...clock.current, pos: end, playing: false };
        setTime(end);
        setPlaying(false);
        raf.current = 0;
        ended.current?.();
        return;
      }
      setTime(t);
    }
    raf.current = requestAnimationFrame(step);
  }, []);

  // The audio element, when there is a src.
  useEffect(() => {
    if (!src) {
      audio.current = null;
      return;
    }
    const el = new Audio();
    el.preload = "metadata";
    el.src = src;
    el.playbackRate = clock.current.rate;
    audio.current = el;
    const meta = () => Number.isFinite(el.duration) && el.duration > 0 && setAudioLength(el.duration);
    const onPlay = () => {
      setPlaying(true);
      if (!raf.current) raf.current = requestAnimationFrame(loop);
    };
    const onPause = () => {
      setPlaying(false);
      stopLoop();
      setTime(el.currentTime);
    };
    const onEnd = () => {
      onPause();
      ended.current?.();
    };
    const onErr = () => setError("The audio could not be loaded.");
    el.addEventListener("loadedmetadata", meta);
    el.addEventListener("durationchange", meta);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("ended", onEnd);
    el.addEventListener("error", onErr);
    el.addEventListener("seeked", () => setTime(el.currentTime));
    return () => {
      stopLoop();
      el.pause();
      el.removeAttribute("src");
      el.load();
      audio.current = null;
      setPlaying(false);
      setTime(0);
    };
  }, [src, loop]);

  useEffect(() => () => stopLoop(), []);

  const play = useCallback(() => {
    const el = audio.current;
    if (el) {
      void el.play().catch((e: unknown) => {
        // A pause or a new file cut it off before it began: nothing was blocked.
        if (!(e instanceof DOMException && e.name === "AbortError")) setError("Playback was blocked. Press play again.");
      });
      return;
    }
    const end = durRef.current;
    const from = end > 0 && clock.current.pos >= end - 0.01 ? 0 : clock.current.pos;
    clock.current = { pos: from, at: performance.now(), rate: clock.current.rate, playing: true };
    setTime(from);
    setPlaying(true);
    if (!raf.current) raf.current = requestAnimationFrame(loop);
  }, [loop]);

  const pause = useCallback(() => {
    const el = audio.current;
    if (el) {
      el.pause();
      return;
    }
    clock.current = { ...clock.current, pos: clockNow(), playing: false };
    setPlaying(false);
    setTime(clock.current.pos);
    stopLoop();
  }, []);

  const seek = useCallback((seconds: number) => {
    const end = durRef.current;
    const t = Math.max(0, end > 0 ? Math.min(end, seconds) : seconds);
    setTime(t);
    const el = audio.current;
    if (el) el.currentTime = t;
    else clock.current = { ...clock.current, pos: t, at: performance.now() };
  }, []);

  const setRate = useCallback((r: number) => {
    const next = r > 0 ? r : 1;
    if (audio.current) audio.current.playbackRate = next;
    clock.current = { pos: clockNow(), at: performance.now(), rate: next, playing: clock.current.playing };
    setRateState(next);
  }, []);

  const toggle = useCallback(() => (playing ? pause() : play()), [playing, pause, play]);

  return { currentTime, duration, playing, rate, error, play, pause, toggle, seek, setRate };
}
