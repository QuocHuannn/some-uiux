"use client";
/** @registry part-of="template-podcast" */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { letterAt, noiseUrl, spell } from "./noise";

/** Moves focus once the state set in the same turn is on the page, so it finds what has just been put there. */
export function useFocusAfter(): (get: () => HTMLElement | null | undefined, scroll?: ScrollLogicalPosition) => void {
  const want = useRef<{ get: () => HTMLElement | null | undefined; scroll?: ScrollLogicalPosition } | null>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const el = want.current?.get();
    el?.focus({ preventScroll: true });
    if (want.current?.scroll) el?.scrollIntoView({ block: want.current.scroll, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
    want.current = null;
  }, [turn]);
  return useCallback((get, scroll) => {
    want.current = { get, scroll };
    setTurn((n) => n + 1);
  }, []);
}

const hear = (fn: () => void) => {
  addEventListener("hashchange", fn);
  addEventListener("popstate", fn);
  return () => {
    removeEventListener("hashchange", fn);
    removeEventListener("popstate", fn);
  };
};
/** The part after #: an episode, or an episode and a second. */
export const useHash = () => useSyncExternalStore(hear, () => decodeURIComponent(location.hash.slice(1)), () => "");

/** Through pushState, which routers watch: one that only knows an older address would put it back. */
export function go(to: string) {
  if (location.hash.slice(1) !== to) history.pushState(null, "", to ? `#${to}` : location.pathname + location.search);
  dispatchEvent(new HashChangeEvent("hashchange"));
}
/** Plain clicks on links inside the page go through `go`; a new tab stays the browser's. */
export function followLinks(e: MouseEvent) {
  const a = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const el = document.getElementById(a.getAttribute("href")!.slice(1));
  if (!el) return;
  e.preventDefault();
  el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  el.focus({ preventScroll: true });
}

/** Where each episode was left, in seconds, kept in this browser. Without a key it is only kept until the page is closed. */
export function usePlaces(key: string | null, first: Record<string, number>) {
  const [state, setState] = useState({ places: first, ready: false });
  useEffect(() => {
    let read: Record<string, number> | undefined;
    try {
      const raw = key ? localStorage.getItem(key) : null;
      if (raw) read = JSON.parse(raw) as Record<string, number>;
    } catch {
      // Nothing kept, or nothing allowed: the episodes start at the beginning.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage can only be read after mount
    setState((s) => ({ places: { ...s.places, ...read }, ready: true }));
  }, [key]);
  const set = useCallback(
    (id: string, seconds: number) =>
      setState((s) => {
        const places = { ...s.places, [id]: seconds };
        try {
          // On top of what is there: another tab may have been listening to another episode.
          if (key) localStorage.setItem(key, JSON.stringify({ ...places, ...(JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, number>), [id]: seconds }));
        } catch {
          // A browser that refuses still has the place until the page is closed.
        }
        return { ...s, places };
      }),
    [key],
  );
  return { ...state, set };
}

export interface NoisePlayer {
  /** What is playing: an episode's id, or whatever name it was started with. */
  id: string | null;
  /** The letter that sounds now, or -1. */
  letter: number;
  /** Letters up to here have been heard. */
  past: number;
  play: (id: string, text: string) => void;
  stop: () => void;
}
/** Plays one spelled noise at a time and says which letter is sounding. */
export function useNoise(): NoisePlayer {
  const [now, setNow] = useState<{ id: string | null; letter: number; past: number }>({ id: null, letter: -1, past: -1 });
  const el = useRef<HTMLAudioElement | null>(null);
  const url = useRef<string | null>(null);
  const raf = useRef(0);
  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    el.current?.pause();
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = null;
    setNow({ id: null, letter: -1, past: -1 });
  }, []);
  useEffect(() => stop, [stop]);
  const play = useCallback(
    (id: string, text: string) => {
      stop();
      const { letters } = spell(text);
      const a = (el.current ??= new Audio());
      url.current = noiseUrl(text);
      a.src = url.current;
      a.onended = stop;
      const loop = () => {
        const t = a.currentTime;
        const k = letterAt(letters, t);
        const past = letters.findLastIndex((l) => l.at <= t);
        setNow((s) => (s.id === id && s.letter === (k < 0 ? -1 : letters[k]!.i) && s.past === past ? s : { id, letter: k < 0 ? -1 : letters[k]!.i, past }));
        raf.current = requestAnimationFrame(loop);
      };
      setNow({ id, letter: -1, past: -1 });
      a.play().then(
        () => {
          raf.current = requestAnimationFrame(loop);
        },
        (e: unknown) => {
          // Started again, or stopped, before it began: the newer one is in charge.
          if (!(e instanceof DOMException && e.name === "AbortError")) stop();
        },
      );
    },
    [stop],
  );
  return { ...now, play, stop };
}

/** Makes text as big as its box allows, up to `max`. Too long for one line at `least`, it is set at `min` and breaks.
    `within` is for a box of a fixed height: the descenders have to fit in it too. */
export function useFit<T extends HTMLElement>(text: string, min: number, max: number, { least = min, within = false } = {}) {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const fit = () => {
      const probe = el.cloneNode(true) as HTMLElement;
      Object.assign(probe.style, { position: "absolute", visibility: "hidden", whiteSpace: "pre", width: "max-content", maxWidth: "none", fontSize: "100px" });
      probe.setAttribute("aria-hidden", "true");
      box.append(probe);
      const wide = probe.getBoundingClientRect().width;
      probe.remove();
      const fits = Math.floor((box.clientWidth / wide) * 99);
      if (wide) setSize(fits < least ? min : Math.min(max, fits, within ? Math.floor(box.clientHeight * 0.82) : max));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [text, min, max, least, within]);
  return { ref, size };
}
