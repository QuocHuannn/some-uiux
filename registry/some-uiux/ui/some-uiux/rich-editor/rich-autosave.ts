"use client";
/**
 * Autosave for any value. Needs nothing from the editor: a textarea, a form or a title works too. Saves after `delay`
 * of quiet, or at most every `maxWait` while edits go on; a newer save aborts the one in flight. A conflict holds until
 * the person chooses Keep mine (saves again with force) or Keep theirs (calls onKeepTheirs).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { SaveChoice, SaveStatus } from "@/components/ui/some-uiux/save-state/save-state";

export type RichSaveResult = void | { conflict: string };
export type RichSaveFn<T> = (value: T, signal: AbortSignal, o: { force: boolean }) => RichSaveResult | Promise<RichSaveResult>;

export interface RichAutosaveOptions {
  /** Quiet time after the last change before a save. Default 1000. */
  delay?: number;
  /** Longest a run of edits waits while typing goes on. Default 10000. */
  maxWait?: number;
  /** Off pauses autosave; flush() still saves. Default true. */
  enabled?: boolean;
  /** Ask before leaving the page with unsaved edits. Default true. */
  warnOnLeave?: boolean;
  /** Turns on Keep mine and Keep theirs. Load their copy here and call reset(it). */
  onKeepTheirs?: () => void;
}

export interface RichAutosaveProps {
  state: SaveStatus;
  lastSavedAt?: number;
  error?: string;
  conflictBy?: string;
  onRetry: () => void;
  onResolve?: (choice: SaveChoice) => void;
}

export interface RichAutosave {
  /** Spread on Save State. */
  props: RichAutosaveProps;
  /** Edits not saved yet. */
  dirty: boolean;
  /** Save now. */
  flush: () => Promise<void>;
  /** Take this value as saved (after loading their copy). */
  reset: (value: unknown) => void;
}

export function useRichAutosave<T>(value: T, save: RichSaveFn<T>, options: RichAutosaveOptions = {}): RichAutosave {
  const { delay = 1000, maxWait = 10000, enabled = true, warnOnLeave = true, onKeepTheirs } = options;
  const [state, setState] = useState<SaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<number>();
  const [error, setError] = useState<string>();
  const [conflictBy, setConflictBy] = useState<string>();
  const [saved, setSaved] = useState<T>(() => value);
  const latest = useRef({ value, saved, save, onKeepTheirs });
  // Written in the commit: a flush() from a child's effect or the next event sends what is on screen.
  useLayoutEffect(() => {
    latest.current = { value, saved, save, onKeepTheirs };
  });
  const inflight = useRef<AbortController | null>(null);
  const firstChange = useRef<number | null>(null);
  const holding = useRef(false);
  const dirty = !Object.is(value, saved);

  const markSaved = useCallback((v: T) => {
    // Now, not only on the next render: a flush() right after this one must find nothing left to save.
    latest.current.saved = v;
    setSaved(() => v);
  }, []);

  const run = useCallback(async (force = false) => {
    const v = latest.current.value;
    if (!force && Object.is(v, latest.current.saved)) return;
    inflight.current?.abort();
    const ac = new AbortController();
    inflight.current = ac;
    firstChange.current = null;
    setState("saving");
    setError(undefined);
    try {
      const res = await latest.current.save(v, ac.signal, { force });
      if (ac.signal.aborted) return;
      if (res && "conflict" in res) {
        holding.current = true;
        setConflictBy(res.conflict);
        setState("conflict");
        return;
      }
      markSaved(v);
      holding.current = false;
      setLastSavedAt(Date.now());
      setState("saved");
    } catch (e) {
      if (ac.signal.aborted) return;
      setError(e instanceof Error ? e.message : String(e));
      setState("failed");
    }
  }, [markSaved]);

  useEffect(() => {
    if (!enabled || holding.current || Object.is(value, latest.current.saved)) return;
    const now = Date.now();
    firstChange.current ??= now;
    const wait = Math.max(0, Math.min(delay, firstChange.current + maxWait - now));
    const t = setTimeout(() => void run(), wait);
    return () => clearTimeout(t);
  }, [value, enabled, delay, maxWait, run]);

  useEffect(() => {
    if (!warnOnLeave || !dirty) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [warnOnLeave, dirty]);
  useEffect(() => () => inflight.current?.abort(), []);

  const reset = useCallback((v: unknown) => {
    markSaved(v as T);
    holding.current = false;
    setConflictBy(undefined);
    setLastSavedAt(Date.now());
    setState("saved");
  }, [markSaved]);

  return {
    props: {
      state,
      lastSavedAt,
      error,
      conflictBy,
      onRetry: () => void run(),
      onResolve: onKeepTheirs
        ? (choice) => {
            if (choice === "mine") void run(true);
            else latest.current.onKeepTheirs?.();
          }
        : undefined,
    },
    dirty,
    flush: () => run(),
    reset,
  };
}
