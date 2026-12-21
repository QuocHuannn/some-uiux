"use client";
/** @registry name="download-fold" type="ui" title="Download Fold" description="A download link drawn as a small folded document. Pressed, it fetches the file itself so it can show real progress: the page tilts, a ring fills on its corner badge and a percentage counts up, with Cancel underneath. When the file is saved the card turns into a short receipt (name, type and size), and a failure offers Try again. Falls back to the plain link for other origins and modified clicks." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/download-fold/index.tsx @dae24ee. */

import { useEffect, useId, useRef, useState, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MOTION } from "@/lib/some-uiux/motion";

export type DownloadFoldStatus = "idle" | "loading" | "saved" | "failed";

export interface DownloadFoldProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "download" | "href"> {
  /** The file's URL. Same-origin URLs are fetched with progress; others open as a normal download link. */
  href: string;
  /** The saved file name, also shown on the card. */
  filename: string;
  /** Second line while idle, such as "PDF · 2.4 MB". Defaults to the file type. */
  detail?: string;
  /** Fetch the file to show progress. Turn off for very large files, which the browser should stream to disk itself. */
  trackProgress?: boolean;
  /** Demo only: play a transfer of this many ms without fetching anything. */
  simulate?: number;
  /** Called with the file once it has been fetched (not with `simulate`). */
  onSaved?: (file: Blob) => void;
  /** How long the receipt stays before the card is ready again, ms. */
  receiptMs?: number;
}

const kind = (name: string) => (name.includes(".") ? name.split(".").pop()!.toUpperCase() : "FILE");

function bytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

async function fetchWithProgress(url: string, signal: AbortSignal, progress: (pct: number) => void): Promise<Blob> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const total = Number(res.headers.get("Content-Length")) || 0;
  if (!res.body || !total) return res.blob();
  const reader = res.body.getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.byteLength;
    progress(Math.min(99, Math.floor((got / total) * 100)));
  }
  return new Blob(chunks, { type: res.headers.get("Content-Type") ?? "application/octet-stream" });
}

export function DownloadFold({ href, filename, detail, trackProgress = true, simulate, onSaved, receiptMs = 4000, className, onClick, ...rest }: DownloadFoldProps) {
  const [status, setStatus] = useState<DownloadFoldStatus>("idle");
  const [pct, setPct] = useState<number | null>(null);
  const [size, setSize] = useState<number | null>(null);
  const [said, setSaid] = useState("");
  const [offline, setOffline] = useState(false);
  const link = useRef<HTMLAnchorElement>(null);
  const cancelBtn = useRef<HTMLButtonElement>(null);
  const job = useRef<AbortController | null>(null);
  const frame = useRef(0);
  const descId = useId();
  const type = kind(filename);

  useEffect(
    () => () => {
      job.current?.abort();
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  useEffect(() => {
    if (status !== "saved") return;
    const t = setTimeout(() => setStatus("idle"), receiptMs);
    return () => clearTimeout(t);
  }, [status, receiptMs]);

  // Cancel unmounts when a run ends: a focused Cancel hands focus back to the card.
  const keepFocus = () => {
    if (cancelBtn.current && cancelBtn.current === document.activeElement) link.current?.focus();
  };

  const finish = (file: Blob | null) => {
    keepFocus();
    job.current = null;
    setSize(file ? file.size : null);
    setPct(100);
    setStatus("saved");
    setSaid(`${filename} saved.`);
  };

  const start = async () => {
    const ctl = new AbortController();
    job.current = ctl;
    setStatus("loading");
    setPct(null);
    setSaid(`Downloading ${filename}.`);
    if (simulate) {
      let last = performance.now();
      let done = 0;
      const tick = (now: number) => {
        if (ctl.signal.aborted) return;
        // Capped step, so a hidden tab does not jump to the end.
        done += Math.max(0, Math.min(64, now - last));
        last = now;
        const p = Math.min(100, (done / simulate) * 100);
        // An uneven but never backward pace (the slope 1 - 0.25·cos stays positive) reads more like a network than a straight line.
        setPct(Math.floor(p - 4 * Math.sin((p * Math.PI) / 50)));
        if (p < 100) frame.current = requestAnimationFrame(tick);
        else finish(null);
      };
      frame.current = requestAnimationFrame(tick);
      return;
    }
    try {
      const file = await fetchWithProgress(href, ctl.signal, setPct);
      if (ctl.signal.aborted) return;
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      onSaved?.(file);
      finish(file);
    } catch {
      if (ctl.signal.aborted) return;
      keepFocus();
      job.current = null;
      setOffline(!navigator.onLine);
      setStatus("failed");
      setSaid(`Could not download ${filename}${navigator.onLine ? "" : ": you are offline"}.`);
    }
  };

  const cancel = () => {
    job.current?.abort();
    job.current = null;
    cancelAnimationFrame(frame.current);
    setStatus("idle");
    setPct(null);
    setSaid("Download cancelled.");
    // Cancel is about to unmount: focus goes back to the card.
    link.current?.focus();
  };

  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (status === "loading") return e.preventDefault();
    const sameOrigin = new URL(href, location.href).origin === location.origin;
    if (!simulate && (!trackProgress || !sameOrigin || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
    e.preventDefault();
    void start();
  };

  const busy = status === "loading";
  const tilted = busy || status === "saved";
  const r = 7;
  const circ = 2 * Math.PI * r;

  const title = status === "saved" ? filename : status === "failed" ? "Try again" : busy ? "Downloading" : filename;
  const sub =
    status === "saved"
      ? `${type}${size !== null ? ` · ${bytes(size)}` : ""} · Saved`
      : status === "failed"
        ? offline
          ? "You are offline"
          : "The file could not be fetched"
        : busy
          ? filename
          : (detail ?? `${type} file`);

  return (
    <span className="relative inline-flex w-full max-w-[20rem] flex-col items-center">
      <a
        {...rest}
        ref={link}
        href={href}
        download={filename}
        aria-disabled={busy || undefined}
        aria-describedby={descId}
        aria-label={rest["aria-label"] ?? (status === "failed" ? `Try downloading ${filename} again` : `Download ${filename}`)}
        onClick={click}
        onKeyDown={(e) => {
          rest.onKeyDown?.(e);
          if (e.key === "Escape" && busy) {
            e.preventDefault();
            cancel();
          }
        }}
        className={cn(
          "group/dl relative flex h-16 w-full items-center gap-3.5 rounded-2xl border border-border bg-card px-4 text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-colors duration-(--su-dur) ease-(--su-ease-out) hover:bg-muted/50",
          busy && "cursor-progress",
          focusRing,
          className,
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "relative h-10 w-8 flex-none transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
            tilted ? "rotate-[5deg]" : "-rotate-[4deg] group-hover/dl:-rotate-[1deg]",
          )}
        >
          <svg viewBox="0 0 32 40" className="size-full overflow-visible">
            <path d="M3 1.5h18l9 9V37a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 37V3A1.5 1.5 0 0 1 3 1.5Z" className="fill-card stroke-border" strokeWidth="1.2" />
            <path d="M21 1.5V9a1.5 1.5 0 0 0 1.5 1.5H30" className="fill-muted stroke-border" strokeWidth="1.2" strokeLinejoin="round" />
            <rect x="6" y="15" width="12" height="2" rx="1" className="fill-muted-foreground/60" />
            {[20, 24, 28].map((y, i) => (
              <rect key={y} x="6" y={y} width={i === 2 ? 11 : 19} height="2" rx="1" className="fill-muted-foreground/20" />
            ))}
          </svg>
          <span
            className={cn(
              "absolute -bottom-1.5 -end-2.5 grid size-5 place-items-center rounded-full ring-2 ring-card transition-colors duration-(--su-dur)",
              status === "saved" ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950" : status === "failed" ? "bg-destructive text-white" : busy ? "bg-card text-foreground" : "bg-primary text-primary-foreground",
            )}
          >
            {busy ? (
              <svg viewBox="0 0 20 20" className={cn("size-5 -rotate-90", pct === null && "animate-spin motion-reduce:animate-none")}>
                <circle cx="10" cy="10" r={r} fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2.4" />
                <circle
                  cx="10"
                  cy="10"
                  r={r}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={circ * (1 - (pct ?? 25) / 100)}
                  style={{ transition: `stroke-dashoffset ${MOTION.fast}ms linear` }}
                />
              </svg>
            ) : status === "saved" ? (
              <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m2.5 6.3 2.3 2.2 4.7-5" />
              </svg>
            ) : status === "failed" ? (
              <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 2.8v3.6M6 9h.01" />
              </svg>
            ) : (
              <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2.2v7M2.9 6.3 6 9.4l3.1-3.1" />
              </svg>
            )}
          </span>
        </span>
        <span className="ms-1 grid min-w-0 flex-1 leading-tight">
          <span key={`${status}-t`} className={cn("truncate text-[14px] font-medium", status !== "idle" && "motion-safe:animate-[su-dl-in_var(--su-dur)_var(--su-ease-out)_backwards]", status === "failed" && "text-red-600 dark:text-red-400")}>
            {title}
          </span>
          <span key={`${status}-s`} id={descId} className={cn("truncate text-[12px] text-muted-foreground", status !== "idle" && "motion-safe:animate-[su-dl-in_var(--su-dur)_var(--su-ease-out)_backwards]")}>
            {sub}
          </span>
        </span>
        {busy && pct !== null ? (
          <span aria-hidden="true" className="flex-none rounded-full bg-muted px-2 py-0.5 text-[12px] font-medium tabular-nums">
            {pct}%
          </span>
        ) : null}
      </a>
      {busy ? (
        <button
          ref={cancelBtn}
          type="button"
          onClick={cancel}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              cancel();
            }
          }}
          className={cn(
            "motion-safe:animate-[su-dl-in_var(--su-dur)_var(--su-ease-out)_backwards] absolute top-full mt-2 inline-flex h-8 items-center gap-1 rounded-full bg-muted px-3 text-[12px] font-medium text-foreground transition-colors duration-(--su-dur) hover:bg-muted/70",
            focusRing,
          )}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="m3 3 6 6M9 3 3 9" />
          </svg>
          Cancel
        </button>
      ) : null}
      <span role="status" className="sr-only">
        {said}
      </span>
    </span>
  );
}

export default DownloadFold;
