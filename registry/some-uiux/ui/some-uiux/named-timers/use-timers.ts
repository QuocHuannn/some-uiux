"use client";
/** @registry part-of="named-timers" */
/*
 * Timers that outlive the page. A running timer is the moment it ends, not a count, so a closed tab or a sleeping phone
 * cannot make it late; a paused one is the time it has left.
 */
import { useCallback, useEffect, useRef, useState } from "react";

export interface NamedTimer {
  id: string;
  label: string;
  /** Ms it was set for, with what was added since. */
  total: number;
  /** Epoch ms at which it is done; null while paused. */
  ends: number | null;
  /** Ms left while paused. */
  left: number;
  /** It is done and somebody has turned the bell off. */
  quiet?: boolean;
}

export const leftOf = (t: NamedTimer, now: number) => (t.ends === null ? t.left : t.ends - now);
export const isDone = (t: NamedTimer, now: number) => t.ends !== null && t.ends <= now;
export const startTimer = (id: string, label: string, ms: number, now: number): NamedTimer => ({ id, label, total: ms, ends: now + ms, left: ms });
export const pauseTimer = (t: NamedTimer, now: number): NamedTimer => (t.ends === null || isDone(t, now) ? t : { ...t, ends: null, left: t.ends - now });
export const resumeTimer = (t: NamedTimer, now: number): NamedTimer => (t.ends === null ? { ...t, ends: now + t.left } : t);
export const restartTimer = (t: NamedTimer, now: number): NamedTimer => startTimer(t.id, t.label, t.total, now);
/** More time. One that is done starts again with just that much. */
export function addTime(t: NamedTimer, ms: number, now: number): NamedTimer {
  if (t.ends === null) return { ...t, left: t.left + ms, total: t.total + ms };
  return isDone(t, now) ? startTimer(t.id, t.label, ms, now) : { ...t, ends: t.ends + ms, total: t.total + ms };
}

const two = (n: number) => String(n).padStart(2, "0");
/** "4:05", "1:02:00". Counts down to 0:00 and reaches it at the end, not a second before. */
export function clockText(ms: number): string {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(s / 3600);
  return h ? `${h}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}
/** "45 sec", "12 min", "1 h 30 min". */
export function spanText(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} sec`;
  const m = Math.floor(s / 60);
  const [h, min, sec] = [Math.floor(m / 60), m % 60, s % 60];
  return [h && `${h} h`, min && `${min} min`, !h && sec && `${sec} sec`].filter(Boolean).join(" ");
}

const isTimer = (v: unknown): v is NamedTimer => {
  const t = v as NamedTimer | null;
  return typeof t === "object" && t !== null && typeof t.id === "string" && typeof t.label === "string" && Number.isFinite(t.total) && t.total > 0 && (t.ends === null || Number.isFinite(t.ends)) && Number.isFinite(t.left);
};
/** The list a storage value holds, or null when there is none to use. */
export function readTimers(raw: string | null): NamedTimer[] | null {
  try {
    const v: unknown = raw ? JSON.parse(raw) : null;
    return Array.isArray(v) && v.every(isTimer) ? v : null;
  } catch {
    return null;
  }
}

/** The list of timers, the same in every tab. `ready` is false until storage has been read; `kept` turns false when the browser refuses to remember. */
export function useTimers(key: string | null, first: (now: number) => NamedTimer[]) {
  const [state, setState] = useState<{ timers: NamedTimer[]; ready: boolean; kept: boolean }>({ timers: [], ready: false, kept: true });
  const now = useRef(state);
  const put = useCallback((next: typeof state) => {
    now.current = next;
    setState(next);
  }, []);
  const start = useRef(first);

  useEffect(() => {
    let raw: string | null = null;
    let kept = !!key;
    try {
      raw = key ? localStorage.getItem(key) : null;
    } catch {
      kept = false;
    }
    let timers = readTimers(raw);
    if (!timers) {
      timers = start.current(Date.now());
      // Written down at once, or a reload would start the first ones again.
      if (key && kept && timers.length)
        try {
          localStorage.setItem(key, JSON.stringify(timers));
        } catch {
          kept = false;
        }
    }
    put({ timers, ready: true, kept });
    if (!key) return;
    const take = (text: string | null) => put({ ...now.current, timers: readTimers(text) ?? [] });
    const other = (e: StorageEvent) => e.key === key && take(e.newValue);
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
  }, [key, put]);

  const update = useCallback(
    (fn: (timers: NamedTimer[], at: number) => NamedTimer[]) => {
      let kept = !!key;
      // What is kept comes first: another tab may have changed it a moment ago, and its news may still be on the way.
      let all = now.current.timers;
      if (key && now.current.kept)
        try {
          all = readTimers(localStorage.getItem(key)) ?? all;
        } catch {
          kept = false;
        }
      const timers = fn(all, Date.now());
      if (key)
        try {
          localStorage.setItem(key, JSON.stringify(timers));
        } catch {
          kept = false;
        }
      put({ timers, ready: true, kept });
    },
    [key, put],
  );
  return { ...state, update };
}

/** The time, four times a second while `on`; null before the page has mounted. `read` takes it at once, for whoever changes a timer. */
export function useNow(on: boolean): [now: number | null, read: () => void] {
  const [now, setNow] = useState<number | null>(null);
  const read = useCallback(() => setNow(Date.now()), []);
  useEffect(() => {
    const first = requestAnimationFrame(read);
    const every = on ? setInterval(read, 250) : undefined;
    // A phone that slept: the right time at once, not a tick later.
    document.addEventListener("visibilitychange", read);
    return () => {
      cancelAnimationFrame(first);
      clearInterval(every);
      document.removeEventListener("visibilitychange", read);
    };
  }, [on, read]);
  return [now, read];
}

/**
 * Two notes, again and again while `ringing` names something, for two minutes at most; another name starts them afresh.
 * A page may only make a sound after somebody has touched it: `blocked` is true when this one could not.
 */
export function useBell(ringing: string): { blocked: boolean; unlock: () => void } {
  const ctx = useRef<AudioContext | null>(null);
  const [blocked, setBlocked] = useState(false);
  const unlock = useCallback(() => {
    if (typeof AudioContext === "undefined") return;
    ctx.current ??= new AudioContext();
    ctx.current.resume().then(
      () => setBlocked(false),
      () => {},
    );
  }, []);
  useEffect(() => {
    if (!ringing || typeof AudioContext === "undefined") return;
    let times = 0;
    const ring = () => {
      // Made too early, before a first touch, it would only earn a warning from the browser.
      if (!ctx.current && navigator.userActivation?.hasBeenActive) ctx.current = new AudioContext();
      const c = ctx.current;
      if (c?.state !== "running") {
        // A call or another app can silence it; it comes back by itself once the page may ring again.
        c?.resume().catch(() => {});
        return setBlocked(true);
      }
      setBlocked(false);
      [784, 1174.7].forEach((hz, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        const at = c.currentTime + i * 0.2;
        o.type = "triangle";
        o.frequency.value = hz;
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.25, at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
        o.connect(g).connect(c.destination);
        o.start(at);
        o.stop(at + 0.52);
      });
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
