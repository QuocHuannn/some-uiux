"use client";
/* Adapted from uploadcn/uploadcn (MIT, © 2026 UploadCN contributors) apps/docs/registry/default/blocks/animated-upload-queue.tsx @4861d76. */

import { useCallback, useEffect, useRef, useState } from "react";

export type UploadStatus = "queued" | "uploading" | "done" | "failed" | "canceled";

/** Anything with a name and a size; a real File in an app, a plain object in a demo. */
export interface UploadFileLike {
  name: string;
  size: number;
  type?: string;
}

export interface UploadItem<F extends UploadFileLike = File, R = unknown> {
  id: string;
  file: F;
  status: UploadStatus;
  /** 0 to 1. */
  progress: number;
  /** Bytes per second, smoothed. 0 until there is enough to tell. */
  speed: number;
  error?: string;
  /** What `upload` resolved with. */
  result?: R;
}

/**
 * Sends one file. Call `onProgress` with 0 to 1 as bytes go out, honour `signal` (abort the request when it
 * fires), resolve when the server has the file and throw (or reject) with a readable message when it fails.
 */
export type UploadFn<F extends UploadFileLike = File, R = unknown> = (file: F, onProgress: (fraction: number) => void, signal: AbortSignal) => Promise<R>;

export interface UseUploadQueueOptions<F extends UploadFileLike, R> {
  upload: UploadFn<F, R>;
  /** Files sent at once. Default 3. */
  concurrency?: number;
  /** Called once per file that finishes. */
  onDone?: (item: UploadItem<F, R>) => void;
  onError?: (item: UploadItem<F, R>) => void;
}

export interface UploadQueue<F extends UploadFileLike = File, R = unknown> {
  items: UploadItem<F, R>[];
  add: (files: Iterable<F> | ArrayLike<F>) => void;
  cancel: (id: string) => void;
  retry: (id: string) => void;
  remove: (id: string) => void;
  cancelAll: () => void;
  retryFailed: () => void;
  /** Drop finished, failed and canceled rows. */
  clear: () => void;
}

let seq = 0;

/** A queue that sends files a few at a time through `upload`, with cancel, retry and progress for each. */
export function useUploadQueue<F extends UploadFileLike = File, R = unknown>({ upload, concurrency = 3, onDone, onError }: UseUploadQueueOptions<F, R>): UploadQueue<F, R> {
  const [items, setItems] = useState<UploadItem<F, R>[]>([]);
  const controllers = useRef(new Map<string, AbortController>());
  // Latest callbacks for requests already in flight, without restarting them when the caller re-renders.
  const latest = useRef({ upload, onDone, onError });
  useEffect(() => {
    latest.current = { upload, onDone, onError };
  });

  const patch = useCallback((id: string, p: Partial<UploadItem<F, R>> | ((it: UploadItem<F, R>) => Partial<UploadItem<F, R>>)) => {
    setItems((list) => list.map((it) => (it.id === id ? { ...it, ...(typeof p === "function" ? p(it) : p) } : it)));
  }, []);

  const start = useCallback(
    (item: UploadItem<F, R>) => {
      if (controllers.current.has(item.id)) return;
      const ctrl = new AbortController();
      controllers.current.set(item.id, ctrl);
      const t0 = performance.now();
      let last = { t: t0, p: 0 };
      patch(item.id, { status: "uploading", progress: 0, speed: 0, error: undefined });
      const onProgress = (fraction: number) => {
        if (ctrl.signal.aborted) return;
        const p = Math.min(1, Math.max(0, fraction));
        const now = performance.now();
        const dt = (now - last.t) / 1000;
        // Smooth the rate over ~0.5s windows so the time left does not jitter.
        if (dt >= 0.5) {
          const rate = ((p - last.p) * item.file.size) / dt;
          last = { t: now, p };
          patch(item.id, (it) => ({ progress: p, speed: it.speed ? it.speed * 0.6 + rate * 0.4 : rate }));
        } else patch(item.id, { progress: p });
      };
      latest.current
        .upload(item.file, onProgress, ctrl.signal)
        .then((result) => {
          if (ctrl.signal.aborted) return;
          const done: UploadItem<F, R> = { ...item, status: "done", progress: 1, speed: 0, result };
          patch(item.id, done);
          latest.current.onDone?.(done);
        })
        .catch((err: unknown) => {
          if (ctrl.signal.aborted) return;
          const message = err instanceof Error && err.message ? err.message : "Upload failed";
          const failed: UploadItem<F, R> = { ...item, status: "failed", speed: 0, error: message };
          patch(item.id, { status: "failed", speed: 0, error: message });
          latest.current.onError?.(failed);
        })
        .finally(() => {
          if (controllers.current.get(item.id) === ctrl) controllers.current.delete(item.id);
        });
    },
    [patch],
  );

  // Fill free slots from the front of the queue. An "uploading" row with no request behind it (the component
  // remounted, e.g. Strict Mode or Fast Refresh) starts again first.
  useEffect(() => {
    const free = Math.max(0, concurrency - controllers.current.size);
    if (!free) return;
    const orphans = items.filter((it) => it.status === "uploading" && !controllers.current.has(it.id));
    const queued = items.filter((it) => it.status === "queued" && !controllers.current.has(it.id));
    [...orphans, ...queued].slice(0, free).forEach(start);
  }, [items, concurrency, start]);

  // Leaving the page cancels what is still in flight.
  useEffect(() => {
    const map = controllers.current;
    return () => {
      for (const c of map.values()) c.abort();
      map.clear();
    };
  }, []);

  const stop = (id: string) => {
    controllers.current.get(id)?.abort();
    controllers.current.delete(id);
  };

  return {
    items,
    add: (files) => {
      const next = Array.from(files as ArrayLike<F>).map((file): UploadItem<F, R> => ({ id: `u${++seq}`, file, status: "queued", progress: 0, speed: 0 }));
      if (next.length) setItems((list) => [...list, ...next]);
    },
    cancel: (id) => {
      stop(id);
      patch(id, (it) => (it.status === "queued" || it.status === "uploading" ? { status: "canceled", speed: 0 } : {}));
    },
    retry: (id) => {
      stop(id);
      patch(id, { status: "queued", progress: 0, speed: 0, error: undefined });
    },
    remove: (id) => {
      stop(id);
      setItems((list) => list.filter((it) => it.id !== id));
    },
    cancelAll: () => {
      for (const c of controllers.current.values()) c.abort();
      controllers.current.clear();
      setItems((list) => list.map((it) => (it.status === "queued" || it.status === "uploading" ? { ...it, status: "canceled", speed: 0 } : it)));
    },
    retryFailed: () => setItems((list) => list.map((it) => (it.status === "failed" ? { ...it, status: "queued", progress: 0, speed: 0, error: undefined } : it))),
    clear: () => setItems((list) => list.filter((it) => it.status === "queued" || it.status === "uploading")),
  };
}

/** Totals for a header: counts, bytes and overall progress (by bytes). */
export function queueSummary(items: readonly UploadItem<UploadFileLike, unknown>[]) {
  let total = 0;
  let sent = 0;
  let speed = 0;
  const count = { queued: 0, uploading: 0, done: 0, failed: 0, canceled: 0 };
  for (const it of items) {
    count[it.status]++;
    // Failed and canceled files will not be sent, so they leave the totals and the time left.
    if (it.status === "canceled" || it.status === "failed") continue;
    total += it.file.size;
    sent += it.file.size * (it.status === "done" ? 1 : it.progress);
    speed += it.status === "uploading" ? it.speed : 0;
  }
  const active = count.queued + count.uploading;
  return { count, active, total, sent, progress: total ? sent / total : 0, secondsLeft: speed > 0 ? (total - sent) / speed : undefined };
}

/** "8s left", "about 2 min left". */
export function formatSecondsLeft(s: number | undefined): string {
  if (s === undefined || !Number.isFinite(s)) return "";
  if (s < 60) return `${Math.max(1, Math.round(s))}s left`;
  if (s < 3600) return `about ${Math.round(s / 60)} min left`;
  return `about ${Math.round(s / 3600)} h left`;
}
