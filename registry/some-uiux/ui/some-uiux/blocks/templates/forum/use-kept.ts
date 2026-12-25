"use client";
/** @registry part-of="template-forum" */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";

/** A value kept in this browser. `kept` turns false when the browser refuses, as in some private windows. */
export function useKept<T>(key: string | null, initial: T): { value: T; set: (next: T | ((old: T) => T)) => void; ready: boolean; kept: boolean } {
  const [state, setState] = useState({ value: initial, ready: false, kept: true });
  useEffect(() => {
    let value: T | undefined;
    let kept = true;
    try {
      const raw = key ? localStorage.getItem(key) : null;
      if (raw) value = JSON.parse(raw) as T;
    } catch (e) {
      // Broken JSON is only a lost note. A storage that throws will not keep the next one either.
      kept = e instanceof SyntaxError;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage can only be read after mount
    setState((s) => ({ value: value ?? s.value, ready: true, kept }));
  }, [key]);
  // Another tab of the same forum wrote something: take it over, or the next letter typed here would wipe it out.
  useEffect(() => {
    const hear = (e: StorageEvent) => {
      if (!key || e.key !== key || !e.newValue) return;
      try {
        const next = JSON.parse(e.newValue) as T;
        setState((s) => ({ ...s, value: next }));
      } catch {
        // Not ours.
      }
    };
    addEventListener("storage", hear);
    return () => removeEventListener("storage", hear);
  }, [key]);
  const { value, ready } = state;
  useEffect(() => {
    if (!ready || !key) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the only way to know is to try
      setState((s) => (s.kept ? { ...s, kept: false } : s));
    }
  }, [key, value, ready]);
  const set = useCallback((next: T | ((old: T) => T)) => setState((s) => ({ ...s, value: typeof next === "function" ? (next as (old: T) => T)(s.value) : next })), []);
  return { value, set, ready, kept: state.kept };
}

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

/** Goes to a page of the forum. Through pushState, which routers watch: one that only knows an older address would put it back. */
export function go(to: string) {
  if (location.hash.slice(1) !== to) history.pushState(null, "", to ? `#${to}` : location.pathname + location.search);
  dispatchEvent(new HashChangeEvent("hashchange"));
}

/** For the element around the pages: plain clicks on their links go through `go`, a new tab stays the browser's. */
export function followLinks(e: MouseEvent) {
  const a = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  go(a.getAttribute("href")!.slice(1));
}

/** The part after #, so Back, reload and a link to one post all work without a router. */
export const useHash = () => useSyncExternalStore(hear, () => decodeURIComponent(location.hash.slice(1)), () => "");
