"use client";
/* Adapted from uploadcn/uploadcn (MIT, © 2026 UploadCN contributors) apps/docs/registry/default/blocks/{animated-upload-queue,upload-dock}.tsx @4861d76. */

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { Progress, ProgressCircle } from "../progress";
import { fileKind, formatBytes, type FileKind } from "../file-drop-utils";
import { formatSecondsLeft, queueSummary, type UploadFileLike, type UploadItem, type UploadQueue as Queue } from "./use-upload-queue";

export { useUploadQueue, queueSummary, formatSecondsLeft } from "./use-upload-queue";
export type { UploadFn, UploadItem, UploadStatus, UploadFileLike, UseUploadQueueOptions, UploadQueue as UploadQueueState } from "./use-upload-queue";

export interface UploadQueueProps<F extends UploadFileLike, R> {
  /** From useUploadQueue. */
  queue: Queue<F, R>;
  /** Pinned to the bottom-right corner of the viewport. Default false (sits where you put it). */
  floating?: boolean;
  /** Start collapsed to the header. */
  defaultMinimized?: boolean;
  minimized?: boolean;
  onMinimizedChange?: (minimized: boolean) => void;
  /** Shows a close button once nothing is uploading. Without it, Clear empties the finished rows. */
  onClose?: () => void;
  /** Height the list scrolls at, px. Default 288. */
  maxListHeight?: number;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const KIND: Record<FileKind, ReactNode> = {
  image: (
    <svg {...S}>
      <rect x="2" y="2.75" width="12" height="10.5" rx="1.75" />
      <circle cx="5.75" cy="6.25" r="1.1" />
      <path d="m2.5 11.5 3.25-3 2.5 2.25 2-1.75 3.25 2.75" />
    </svg>
  ),
  video: (
    <svg {...S}>
      <rect x="1.75" y="3.5" width="9" height="9" rx="1.75" />
      <path d="m10.75 7 3.5-2v6l-3.5-2" />
    </svg>
  ),
  audio: (
    <svg {...S}>
      <path d="M6 12V3.5l7-1.5V10.5" />
      <circle cx="4.25" cy="12" r="1.75" />
      <circle cx="11.25" cy="10.5" r="1.75" />
    </svg>
  ),
  pdf: <Page d="M5.75 9.25h4.5M5.75 11.25h3" />,
  doc: <Page d="M5.75 7.75h4.5M5.75 9.75h4.5M5.75 11.75h2.5" />,
  sheet: <Page d="M5.5 8h5v4h-5zM5.5 10h5M8 8v4" />,
  code: <Page d="m6.75 8.25-1.5 1.5 1.5 1.5M9.25 8.25l1.5 1.5-1.5 1.5" />,
  archive: <Page d="M7.5 2v1.5M8.5 4v1.5M7.5 6v1.5M7.25 9.5h1.5v2h-1.5z" />,
  file: <Page />,
};
function Page({ d }: { d?: string }) {
  return (
    <svg {...S}>
      <path d="M9 1.75H4.5a1 1 0 0 0-1 1v10.5a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V5.25L9 1.75z" />
      <path d="M9 1.75v3.5h3.5" />
      {d && <path d={d} />}
    </svg>
  );
}
const X = (
  <svg {...S} strokeWidth={1.5}>
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);
const RETRY = (
  <svg {...S} strokeWidth={1.5}>
    <path d="M2.75 8a5.25 5.25 0 0 1 9.3-3.35M13.25 8a5.25 5.25 0 0 1-9.3 3.35" />
    <path d="M12.25 2.25v2.5h-2.5M3.75 13.75v-2.5h2.5" />
  </svg>
);
const CHECK = (
  <svg {...S} strokeWidth={1.8}>
    <path d="m4.25 8.25 2.5 2.5 5-5.5" />
  </svg>
);
const ALERT = (
  <svg {...S} strokeWidth={1.6}>
    <path d="M8 5v3.5M8 11h.01" />
    <circle cx="8" cy="8" r="6" />
  </svg>
);

function rowMeta(it: UploadItem<UploadFileLike, unknown>): string {
  const size = formatBytes(it.file.size);
  switch (it.status) {
    case "queued":
      return `${size} · Waiting`;
    case "uploading": {
      const left = it.speed > 0 ? formatSecondsLeft(((1 - it.progress) * it.file.size) / it.speed) : "";
      return [`${formatBytes(it.progress * it.file.size) || "0 B"} of ${size}`, left].filter(Boolean).join(" · ");
    }
    case "done":
      return size;
    case "canceled":
      return `${size} · Canceled`;
    default:
      return size;
  }
}

/**
 * A tray of uploads: overall progress in the header, a row per file with its own progress, time left, cancel
 * and retry, and a button that folds it down to the header so people can keep working while files go up.
 */
export function UploadQueue<F extends UploadFileLike, R>({
  queue,
  floating = false,
  defaultMinimized = false,
  minimized: minimizedProp,
  onMinimizedChange,
  onClose,
  maxListHeight = 288,
  className,
}: UploadQueueProps<F, R>) {
  const listId = useId();
  const [innerMin, setInnerMin] = useState(defaultMinimized);
  const minimized = minimizedProp ?? innerMin;
  const setMinimized = (m: boolean) => {
    if (minimizedProp === undefined) setInnerMin(m);
    onMinimizedChange?.(m);
  };
  const { items } = queue;
  const sum = queueSummary(items);
  if (!items.length) return null;

  const { count, active } = sum;
  const pct = Math.round(sum.progress * 100);
  const title = active
    ? `Uploading ${active} ${active === 1 ? "file" : "files"}`
    : count.failed
      ? `${count.failed} ${count.failed === 1 ? "upload" : "uploads"} failed`
      : count.done
        ? `${count.done} ${count.done === 1 ? "upload" : "uploads"} complete`
        : "Uploads canceled";
  const sub = active
    ? [`${pct}%`, `${formatBytes(sum.sent) || "0 B"} of ${formatBytes(sum.total)}`, formatSecondsLeft(sum.secondsLeft)].filter(Boolean).join(" · ")
    : [count.done && `${count.done} done`, count.failed && `${count.failed} failed`, count.canceled && `${count.canceled} canceled`].filter(Boolean).join(" · ");
  // Announce moments, not every percent.
  const announce = active ? `Uploading ${active} ${active === 1 ? "file" : "files"}` : title;

  return (
    <section
      aria-label="Uploads"
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-[0_12px_32px_-12px_rgb(0_0_0/0.25)]",
        floating && "fixed bottom-4 right-4 z-50 w-[min(380px,calc(100vw-2rem))]",
        className,
      )}
    >
      <header className="flex items-center gap-3 px-3 py-2.5">
        <span className="grid size-8 flex-none place-items-center">
          {active ? (
            <ProgressCircle size={28} value={pct} aria-label="Overall upload progress" />
          ) : (
            <span
              aria-hidden="true"
              className={cn(
                "grid size-7 place-items-center rounded-full [&_svg]:size-4",
                count.failed ? "bg-destructive/10 text-destructive" : count.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              {count.failed ? ALERT : count.done ? CHECK : X}
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[13.5px] font-semibold leading-5">{title}</h2>
          <p className="truncate text-[12px] leading-4 tabular-nums text-muted-foreground">{sub}</p>
        </div>
        <div className="-mr-1 flex flex-none items-center gap-0.5">
          <Button
            variant="ghost"
            size="sm"
            aria-label={minimized ? "Show uploads" : "Hide uploads"}
            aria-expanded={!minimized}
            aria-controls={listId}
            onClick={() => setMinimized(!minimized)}
            icon={
              <svg {...S} strokeWidth={1.5} className={cn("transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", minimized && "rotate-180")}>
                <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
              </svg>
            }
          />
          {!active && onClose && <Button variant="ghost" size="sm" aria-label="Close uploads" onClick={onClose} icon={X} />}
        </div>
      </header>

      <div id={listId} hidden={minimized} className="border-t">
        <ul className="overflow-y-auto overscroll-contain py-1" style={{ maxHeight: maxListHeight }}>
          {items.map((it) => {
            const failed = it.status === "failed";
            const live = it.status === "uploading" || it.status === "queued";
            return (
              <li key={it.id} className="flex min-w-0 items-center gap-3 px-3 py-2">
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-8 flex-none place-items-center rounded-lg [&_svg]:size-4",
                    failed ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground",
                    it.status === "canceled" && "opacity-60",
                  )}
                >
                  {KIND[fileKind(it.file.name)]}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className={cn("truncate text-[13px] font-medium leading-5", it.status === "canceled" && "text-muted-foreground")} title={it.file.name}>
                      {it.file.name}
                    </span>
                    {it.status === "done" && (
                      <span className="flex-none text-primary [&_svg]:size-3.5">
                        {CHECK}
                        <span className="sr-only">Uploaded</span>
                      </span>
                    )}
                  </div>
                  {failed ? (
                    <span className="truncate text-[12px] leading-4 text-destructive">{it.error ?? "Upload failed"}</span>
                  ) : (
                    <span className="truncate text-[12px] leading-4 tabular-nums text-muted-foreground">{rowMeta(it)}</span>
                  )}
                  {live && (
                    <Progress
                      aria-label={`Uploading ${it.file.name}`}
                      value={it.progress * 100}
                      size="sm"
                      valueLabel="none"
                      tone={it.status === "queued" ? "neutral" : "accent"}
                    />
                  )}
                </div>
                <div className="-mr-1 flex flex-none items-center">
                  {(failed || it.status === "canceled") && <Button variant="ghost" size="sm" aria-label={`Retry ${it.file.name}`} icon={RETRY} onClick={() => queue.retry(it.id)} />}
                  {live ? (
                    <Button variant="ghost" size="sm" aria-label={`Cancel ${it.file.name}`} icon={X} onClick={() => queue.cancel(it.id)} />
                  ) : (
                    <Button variant="ghost" size="sm" aria-label={`Remove ${it.file.name}`} icon={X} onClick={() => queue.remove(it.id)} />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <footer className="flex items-center gap-2 border-t bg-muted/30 px-3 py-2">
          {count.failed > 0 && (
            <Button size="xs" variant="secondary" onClick={queue.retryFailed}>
              Retry failed
            </Button>
          )}
          {active > 0 ? (
            <Button size="xs" variant="ghost" className="ml-auto" onClick={queue.cancelAll}>
              Cancel all
            </Button>
          ) : (
            <Button size="xs" variant="ghost" className="ml-auto" onClick={queue.clear}>
              Clear
            </Button>
          )}
        </footer>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
    </section>
  );
}

export default UploadQueue;
