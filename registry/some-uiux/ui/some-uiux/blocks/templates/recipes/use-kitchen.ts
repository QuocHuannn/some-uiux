"use client";
/** @registry part-of="template-recipes" */
/*
 * What the kitchen remembers: a value kept in localStorage, and the dinner that is being cooked with its timers. A timer
 * is the moment it ends, not a count, so closing the page or a sleeping phone cannot make it late.
 */
import { useCallback, useEffect, useRef, useState } from "react";

/** A value that outlives the page, and is the same in every tab. `kept` turns false when the browser refuses, as in some private windows. */
export function useStored<T>(key: string | null, initial: T, valid: (value: unknown) => value is T): { value: T; set: (next: T | ((old: T) => T)) => void; ready: boolean; kept: boolean } {
  const [state, setState] = useState({ value: initial, ready: false, kept: true });
  /** What storage holds, so a change that came from another tab is not written back over a newer one. */
  const held = useRef<string | null>(null);
  useEffect(() => {
    let value: T | undefined;
    let kept = true;
    try {
      const raw = key ? localStorage.getItem(key) : null;
      const read: unknown = raw ? JSON.parse(raw) : undefined;
      if (valid(read)) {
        value = read;
        held.current = raw;
      }
    } catch (e) {
      // Broken JSON is only a lost note. A storage that throws will not keep the next one either.
      kept = e instanceof SyntaxError;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- storage can only be read after mount
    setState((s) => ({ value: value === undefined ? s.value : value, ready: true, kept }));
    if (!key) return;
    const take = (raw: string | null) => {
      if (raw === null || raw === held.current) return;
      try {
        const read: unknown = JSON.parse(raw);
        if (!valid(read)) return;
        held.current = raw;
        setState((s) => ({ ...s, value: read }));
      } catch {
        // Not something this page wrote: keep what is here.
      }
    };
    const other = (e: StorageEvent) => {
      if (e.key === key) take(e.newValue);
    };
    // A page that comes back with the Back button slept through what other tabs did.
    const back = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      try {
        take(localStorage.getItem(key));
      } catch {
        // Refused, and `kept` says so already.
      }
    };
    window.addEventListener("storage", other);
    window.addEventListener("pageshow", back);
    return () => {
      window.removeEventListener("storage", other);
      window.removeEventListener("pageshow", back);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read once for each key
  }, [key]);
  const { value, ready } = state;
  useEffect(() => {
    if (!ready || !key) return;
    const text = JSON.stringify(value);
    if (text === held.current) return;
    try {
      localStorage.setItem(key, text);
      held.current = text;
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the only way to know is to try
      setState((s) => (s.kept ? { ...s, kept: false } : s));
    }
  }, [key, value, ready]);
  const set = useCallback((next: T | ((old: T) => T)) => setState((s) => ({ ...s, value: typeof next === "function" ? (next as (old: T) => T)(s.value) : next })), []);
  return { value, set, ready, kept: state.kept };
}

export interface KitchenTimer {
  /** The step's timer id. */
  id: string;
  label: string;
  /** The ring it is about. */
  place?: string;
  /** Epoch ms. */
  ends: number;
  /** Ms it was set for, with what was added since. */
  total: number;
  /** "2 of 3", for things done in batches. */
  batch?: [number, number];
}
export interface Cooking {
  recipe: string;
  people: number;
  step: number;
  timers: KitchenTimer[];
  /** How many times each timer has been started. */
  runs: Record<string, number>;
  /** Epoch ms. */
  started: number;
}

const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
export const isCooking = (v: unknown): v is Cooking | null =>
  v === null || (record(v) && typeof v.recipe === "string" && typeof v.people === "number" && v.people >= 1 && Number.isInteger(v.step) && typeof v.started === "number" && record(v.runs) && Array.isArray(v.timers) && v.timers.every((t) => record(t) && typeof t.id === "string" && typeof t.label === "string" && Number.isFinite(t.ends) && Number.isFinite(t.total)));

/** The time, four times a second while `on`; null before the page has mounted. */
export function useNow(on: boolean, fixed?: Date): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (fixed) return;
    const read = () => setNow(Date.now());
    const first = requestAnimationFrame(read);
    const every = setInterval(read, on ? 250 : 15000);
    // A phone that slept: say the right time at once, not a tick later.
    document.addEventListener("visibilitychange", read);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(every);
      document.removeEventListener("visibilitychange", read);
    };
  }, [on, fixed]);
  return fixed ? fixed.getTime() : now;
}

export interface Alarm {
  blocked: boolean;
  unlock: () => void;
}
/**
 * Two notes, again and again while `ringing` names something that is done, for two minutes at most; another name starts
 * them afresh. Browsers only let a page make a sound after somebody has touched it: `blocked` is true when this one could not.
 */
export function useAlarm(ringing: string): Alarm {
  const ctx = useRef<AudioContext | null>(null);
  const [blocked, setBlocked] = useState(false);
  const unlock = useCallback(() => {
    if (typeof AudioContext === "undefined") return;
    ctx.current ??= new AudioContext();
    ctx.current.resume().then(() => setBlocked(false), () => {});
  }, []);
  useEffect(() => {
    if (!ringing || typeof AudioContext === "undefined") return;
    ctx.current ??= new AudioContext();
    const c = ctx.current;
    let times = 0;
    const ring = () => {
      if (c.state !== "running") return setBlocked(true);
      setBlocked(false);
      [880, 1318.5].forEach((hz, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        const at = c.currentTime + i * 0.18;
        o.type = "triangle";
        o.frequency.value = hz;
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.28, at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
        o.connect(g).connect(c.destination);
        o.start(at);
        o.stop(at + 0.52);
      });
      // Not every browser has it, and it says so by returning false.
      navigator.vibrate?.([200, 120, 200]);
    };
    const first = setTimeout(ring, 60);
    const every = setInterval(() => (++times < 80 ? ring() : clearInterval(every)), 1500);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [ringing]);
  useEffect(
    () => () => {
      void ctx.current?.close();
      ctx.current = null;
    },
    [],
  );
  return { blocked: blocked && !!ringing, unlock };
}

/** Keeps the screen on while `on`. Says what really happened: some browsers cannot, and a flat battery refuses. */
export function useAwake(on: boolean): "on" | "off" | "asking" {
  const [state, setState] = useState<"on" | "off" | "asking">("asking");
  useEffect(() => {
    if (!on) return;
    let lock: WakeLockSentinel | null = null;
    let over = false;
    const ask = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (over) return void lock.release();
        setState("on");
        lock.addEventListener("release", () => !over && setState("off"));
      } catch {
        if (!over) setState("off");
      }
    };
    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", ask);
      void lock?.release();
    };
  }, [on]);
  return state;
}
