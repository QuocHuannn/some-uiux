"use client";
/* The sound of an episode: one audio element, made after mount and never rendered. Nothing is fetched until the first
   Play, a seek before that is kept as the starting point, and starting one episode pauses any other on the page. */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/** A URL, or a function that returns one (a signed link, a file made in the browser). It runs on the first Play. */
export type EpisodeSource = string | (() => string | Promise<string>);

export type EpisodeStatus = "idle" | "loading" | "playing" | "paused" | "ended" | "error";

export interface EpisodeOptions {
  src: EpisodeSource;
  /** Length in seconds, shown until the file says otherwise. */
  duration?: number;
  /** Where to start, in seconds: the place the listener left off. */
  defaultTime?: number;
  /** The position, about once a second while playing and after every seek. Save it to resume later. */
  onTimeChange?: (seconds: number) => void;
  onPlayingChange?: (playing: boolean) => void;
  onEnded?: () => void;
}

export interface Episode {
  /** Seconds. */
  time: number;
  duration: number;
  status: EpisodeStatus;
  /** The listener wants sound: true while it plays and while it loads. */
  playing: boolean;
  rate: number;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  /** Moves without starting or stopping. */
  seek: (seconds: number) => void;
  setRate: (rate: number) => void;
}

/** Pauses the episode that has the sound now, or is still fetching it, so a second one on the page never talks over it. */
let onAir: (() => void) | null = null;

export function useEpisode({ src, duration: guess = 0, defaultTime = 0, onTimeChange, onPlayingChange, onEnded }: EpisodeOptions): Episode {
  const [time, setTime] = useState(defaultTime);
  const [fileDuration, setFileDuration] = useState(0);
  const [status, setStatus] = useState<EpisodeStatus>("idle");
  const [rate, setRateState] = useState(1);
  const duration = fileDuration || guess;

  const el = useRef<HTMLAudioElement | null>(null);
  /** The position asked for before the file can take it. */
  const pending = useRef<number | null>(defaultTime);
  const wanted = useRef(false);
  /** Bumped by every load and by leaving, so a late answer is dropped. */
  const turn = useRef(0);
  const live = useRef({ src, duration, rate, onTimeChange, onPlayingChange, onEnded });
  useLayoutEffect(() => {
    live.current = { src, duration, rate, onTimeChange, onPlayingChange, onEnded };
  });

  // A new URL is a new episode. A function may be a new one on every render, so it does not count: use `key` there.
  const file = typeof src === "string" ? src : null;
  const [shownFile, setShownFile] = useState(file);
  if (shownFile !== file) {
    setShownFile(file);
    setTime(defaultTime);
    setFileDuration(0);
    setStatus("idle");
  }
  const startAt = useRef(defaultTime);
  useLayoutEffect(() => {
    startAt.current = defaultTime;
  });

  const pause = useCallback(() => {
    const a = el.current;
    if (!a || !wanted.current) return;
    wanted.current = false;
    turn.current++;
    live.current.onPlayingChange?.(false);
    if (a.paused) setStatus("paused");
    else a.pause();
  }, []);

  useEffect(() => {
    const a = new Audio();
    const turns = turn;
    a.preload = "none";
    el.current = a;
    pending.current = startAt.current;
    let raf = 0;
    let shown = -1;
    let told = -1;
    const here = () => pending.current ?? a.currentTime;
    const show = (force?: boolean) => {
      const t = here();
      const step = Math.min(0.25, (live.current.duration || 60) / 1200);
      if (force || Math.abs(t - shown) >= step) {
        shown = t;
        setTime(t);
      }
      if (force || Math.abs(t - told) >= 1) {
        told = t;
        live.current.onTimeChange?.(t);
      }
    };
    const loop = () => {
      show();
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const on: Partial<Record<keyof HTMLMediaElementEventMap, () => void>> = {
      loadedmetadata: () => {
        if (Number.isFinite(a.duration) && a.duration > 0) setFileDuration(a.duration);
        if (pending.current !== null) {
          // A place saved at the very end means the episode was heard: Play starts it from the top.
          a.currentTime = pending.current >= a.duration - 0.25 ? 0 : pending.current;
          pending.current = null;
        }
      },
      playing: () => {
        // The browser can also start again on its own, when a call ends.
        if (!wanted.current) {
          wanted.current = true;
          live.current.onPlayingChange?.(true);
        }
        setStatus("playing");
        if (!raf) raf = requestAnimationFrame(loop);
      },
      waiting: () => wanted.current && setStatus("loading"),
      // The browser can pause on its own (a call, headphones pulled out, another episode).
      pause: () => {
        // This event comes late: Play may have been pressed again since.
        if (!a.paused) return;
        stop();
        if (a.ended || !a.getAttribute("src")) return;
        if (wanted.current) {
          wanted.current = false;
          live.current.onPlayingChange?.(false);
        }
        setStatus("paused");
        show(true);
      },
      // Frames stop in a hidden tab; these events do not.
      timeupdate: () => pending.current === null && show(),
      seeked: () => show(true),
      ended: () => {
        stop();
        wanted.current = false;
        setStatus("ended");
        show(true);
        live.current.onPlayingChange?.(false);
        live.current.onEnded?.();
      },
      error: () => {
        if (!a.getAttribute("src")) return;
        stop();
        // Keep the place, so trying again carries on from here.
        pending.current = pending.current ?? a.currentTime;
        if (wanted.current) live.current.onPlayingChange?.(false);
        wanted.current = false;
        a.removeAttribute("src");
        setStatus("error");
      },
    };
    const names = Object.keys(on) as (keyof HTMLMediaElementEventMap)[];
    for (const n of names) a.addEventListener(n, on[n]!);
    return () => {
      turns.current++;
      if (wanted.current) live.current.onPlayingChange?.(false);
      wanted.current = false;
      stop();
      for (const n of names) a.removeEventListener(n, on[n]!);
      a.pause();
      a.removeAttribute("src");
      a.load();
      if (onAir === pause) onAir = null;
      el.current = null;
    };
  }, [file, pause]);

  const play = useCallback(() => {
    const a = el.current;
    if (!a || wanted.current) return;
    if (onAir !== pause) onAir?.();
    onAir = pause;
    wanted.current = true;
    live.current.onPlayingChange?.(true);
    setStatus("loading");
    const mine = ++turn.current;
    const fail = () => {
      if (mine !== turn.current) return;
      wanted.current = false;
      live.current.onPlayingChange?.(false);
      setStatus("error");
    };
    const start = () => {
      a.defaultPlaybackRate = a.playbackRate = live.current.rate;
      a.play().catch((e: unknown) => {
        if (mine !== turn.current || !wanted.current) return;
        // Blocked autoplay is not a broken file: go back to a Play button.
        if (e instanceof DOMException && e.name === "NotAllowedError") {
          wanted.current = false;
          live.current.onPlayingChange?.(false);
          setStatus("paused");
        } else if (!(e instanceof DOMException && e.name === "AbortError")) fail();
      });
    };
    if (a.getAttribute("src")) {
      if (a.ended) a.currentTime = 0;
      start();
      return;
    }
    const source = live.current.src;
    const use = (url: string) => {
      if (mine !== turn.current) return;
      a.src = url;
      start();
    };
    if (typeof source === "string") use(source);
    else Promise.resolve().then(source).then(use, fail);
  }, [pause]);

  const toggle = useCallback(() => (wanted.current ? pause() : play()), [pause, play]);

  const seek = useCallback((seconds: number) => {
    const a = el.current;
    const end = live.current.duration;
    const t = Math.max(0, end > 0 ? Math.min(end, seconds) : seconds);
    if (!Number.isFinite(t)) return;
    setTime(t);
    // After a failure the element still says it is ready, but its file is gone: keep the place for the next try.
    if (a && a.readyState > 0 && a.getAttribute("src")) a.currentTime = t;
    else {
      pending.current = t;
      live.current.onTimeChange?.(t);
    }
    // Seeking back from the end leaves a paused episode, not a finished one.
    setStatus((s) => (s === "ended" && t < end ? "paused" : s));
  }, []);

  const setRate = useCallback((r: number) => {
    const next = r > 0 ? r : 1;
    if (el.current) el.current.playbackRate = next;
    setRateState(next);
  }, []);

  return { time, duration, status, playing: status === "playing" || status === "loading", rate, play, pause, toggle, seek, setRate };
}
