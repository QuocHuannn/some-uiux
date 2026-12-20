"use client";
/** @registry name="illustration-story" type="ui" title="Illustration story" description="Shared plumbing for step-by-step animated explainers: one clock that maps time to a frame and a step scrubber with play and pause." deps="some-uiux-core,illustrations-core" */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { isLive, useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface StoryOptions {
  /** The illustration root: visibility is measured on it and `--su-story-p` (progress through the current step, 0–1) is written to it. */
  root: RefObject<HTMLElement | null>;
  /** Length of each step in ms at speed 1. */
  durations: readonly number[];
  /** Writes the frame for a position (ms from the start, 0 to the total) straight to the DOM. Called every frame and after each render. */
  draw: (at: number) => void;
  /** Pace multiplier. 0 holds the frame. Default 1. */
  speed?: number;
  /**
   * Holds the story where it is, easing to rest. Turning it on pauses and turning it off plays; in between the reader
   * can still press Play. On from the start, the story opens on its settled frame without autoplay.
   */
  paused?: boolean;
  /** Starts once half the root is on screen, unless the reader already used a control. Default true. */
  autoPlay?: boolean;
  /** Starts over after the last step. Default true. */
  loop?: boolean;
  /** Position of the settled frame of a step: shown when jumping while held and under reduced motion. Default the end of the step. */
  still?: (step: number) => number;
  /** Step whose settled frame shows before playback and under reduced motion. Default the last. */
  initialStep?: number;
  /** Under reduced motion, playing moves one settled step every this many ms (divided by speed). Default 2400. */
  reducedHold?: number;
}

export interface Story {
  /** Current step. React renders once per step change, never per frame. */
  step: number;
  /** The play state (the clock also stops offscreen, in a hidden tab and at speed 0). */
  playing: boolean;
  reduced: boolean;
  /** For `data-live`: false offscreen, in a hidden tab, while not playing or under reduced motion. */
  live: boolean;
  starts: number[];
  total: number;
  /** Current position in ms. */
  at: () => number;
  toggle: () => void;
  /** Jumps to a step: its start while playing, its settled frame while paused. */
  go: (step: number) => void;
}

/** Time constant of the pace easing, and the pace below which a pause counts as stopped (about 350ms in all). */
const EASE_MS = 100;
const REST_RATE = 0.03;

/** The settled frame sits this many ms before a step ends, so it still belongs to that step. */
const EPS = 1;

/** Index of the step that holds position `at`. */
export function stepAt(starts: readonly number[], at: number): number {
  let i = 0;
  while (i + 1 < starts.length && at >= starts[i + 1]!) i += 1;
  return i;
}

/** Draws the frame at `at` and writes the progress through its step; returns the step. */
function paintFrame(el: HTMLElement | null, L: { draw: (at: number) => void; starts: readonly number[]; total: number }, pos: number): number {
  const at = Math.min(Math.max(0, pos), L.total);
  const i = stepAt(L.starts, at);
  const s = L.starts[i] ?? 0;
  const e = (L.starts[i + 1] ?? L.total) - s;
  el?.style.setProperty("--su-story-p", e > 0 ? Math.min(1, (at - s) / e).toFixed(4) : "1");
  L.draw(at);
  return i;
}

/**
 * One clock for a step-by-step explainer. The frame is a pure function of a position in ms, so pausing, jumping and
 * looping always land on identical frames. The position lives in a ref that every jump writes; React renders when the
 * step changes. Pausing and speed changes ease the rate to rest in about a third of a second. The clock runs only while on screen
 * in a visible tab. Under reduced motion there is no travel: the story shows settled frames, and Play advances one
 * step at a time.
 */
export function useStory({ root, durations, draw, speed = 1, paused = false, autoPlay = true, loop = true, still, initialStep, reducedHold = 2400 }: StoryOptions): Story {
  const { starts, total } = useMemo(() => {
    const s: number[] = [];
    let t = 0;
    for (const d of durations) {
      s.push(t);
      t += Math.max(0, d);
    }
    return { starts: s, total: t };
  }, [durations]);
  const n = durations.length;
  const stillOf = useCallback((i: number) => {
    const k = Math.min(Math.max(0, i), n - 1);
    const v = still ? still(k) : (starts[k] ?? 0) + (durations[k] ?? 0) - EPS;
    return Math.min(Math.max(0, v), total);
  }, [still, starts, durations, n, total]);

  const inView = useInView(root);
  const visible = usePageVisible();
  const reduced = useReducedMotion();

  // Held from the start means no autoplay; later changes of `paused` pause or play.
  const [auto] = useState(autoPlay && !paused);
  const first = initialStep ?? n - 1;
  const initialAt = auto ? 0 : stillOf(first);
  const pos = useRef(initialAt);
  const [step, setStep] = useState(() => stepAt(starts, initialAt));
  const [playing, setPlaying] = useState(false);
  const live = isLive({ paused: !playing || speed <= 0, inView, visible, reduced });
  const touched = useRef(false);
  const rate = useRef(0);
  const heldBefore = useRef(paused);
  useEffect(() => {
    if (heldBefore.current === paused) return;
    heldBefore.current = paused;
    touched.current = true;
    setPlaying(!paused);
  }, [paused]);

  // The clock reads the latest draw and data through one ref, so a new render never restarts it.
  const latest = useRef({ draw, starts, total, loop });
  useLayoutEffect(() => {
    latest.current = { draw, starts, total, loop };
  });

  const moveTo = (at: number) => {
    pos.current = at;
    setStep(paintFrame(root.current, latest.current, at));
  };

  // New data: keep the position inside the story.
  useLayoutEffect(() => {
    if (pos.current > total) pos.current = total;
    setStep(stepAt(starts, pos.current));
  }, [starts, total]);

  // Redraw after every render (resizes, new props): the clock's DOM writes are not React's.
  useLayoutEffect(() => {
    paintFrame(root.current, latest.current, pos.current);
  });

  // Reduced motion (known only after hydration): show the settled frame unless the reader already took over.
  useEffect(() => {
    if (!reduced || touched.current || !auto) return;
    pos.current = stillOf(first);
    setStep(paintFrame(root.current, latest.current, pos.current));
  }, [reduced, auto, first, stillOf, root]);

  // Autoplay once half the root is visible.
  useEffect(() => {
    const el = root.current;
    if (!auto || reduced || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.intersectionRatio >= 0.5)) return;
      io.disconnect();
      if (!touched.current) setPlaying(true);
    }, { threshold: [0, 0.5] });
    io.observe(el);
    return () => io.disconnect();
  }, [root, auto, reduced]);

  const target = playing ? Math.max(0, speed) : 0;
  const onScreen = inView && visible && n > 0 && total > 0;

  // The clock (full motion): one rAF loop; the rate eases toward the target so pauses come to rest.
  useEffect(() => {
    if (reduced) rate.current = 0;
    if (reduced || !onScreen) return;
    if (target === 0 && rate.current < REST_RATE) {
      rate.current = 0;
      return;
    }
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - prev);
      prev = now;
      rate.current += (target - rate.current) * Math.min(1, dt / EASE_MS);
      if (target === 0 && rate.current < REST_RATE) rate.current = 0;
      const L = latest.current;
      let at = pos.current + dt * rate.current;
      let ended = false;
      if (at >= L.total) {
        if (L.loop) at -= L.total;
        else {
          at = L.total;
          ended = true;
        }
      }
      pos.current = at;
      setStep(paintFrame(root.current, L, at));
      if (ended) {
        rate.current = 0;
        setPlaying(false);
        return;
      }
      if (rate.current === 0) return;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, onScreen, target, root]);

  // The clock (reduced motion): settled frames, one step at a time.
  useEffect(() => {
    if (!reduced || !onScreen || target === 0) return;
    const id = window.setTimeout(() => {
      const i = stepAt(latest.current.starts, pos.current);
      if (i + 1 >= n && !latest.current.loop) {
        setPlaying(false);
        return;
      }
      pos.current = stillOf((i + 1) % n);
      setStep(paintFrame(root.current, latest.current, pos.current));
    }, reducedHold / target);
    return () => clearTimeout(id);
  }, [reduced, onScreen, target, step, n, reducedHold, stillOf, root]);

  const toggle = () => {
    touched.current = true;
    if (playing) {
      setPlaying(false);
      return;
    }
    // Play at the end (or on the last settled frame) of a story that does not loop starts it over.
    if (!loop && pos.current >= Math.min(total - EPS, stillOf(n - 1))) moveTo(reduced ? stillOf(0) : 0);
    setPlaying(true);
  };

  const go = (i: number) => {
    touched.current = true;
    const k = Math.min(Math.max(0, i), n - 1);
    // A jump while paused lands exactly: the pause's ease-out must not carry it past the settled frame.
    if (!playing) rate.current = 0;
    moveTo(playing && !reduced ? (starts[k] ?? 0) : stillOf(k));
  };

  const at = useCallback(() => pos.current, []);

  return { step, playing, reduced, live, starts, total, at, toggle, go };
}
