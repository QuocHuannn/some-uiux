"use client";
/* eslint-disable @next/next/no-img-element -- must work outside Next.js */
/** @registry name="attachment-fill" type="ui" title="Attachment Fill" description="Photo attachments whose upload progress is the photo itself: each thumbnail starts as a pale grey print and fills with colour from the bottom as the file goes up. A failed one says so and retries in place, any can be removed, and an add tile opens the picker." */
/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/attachment-fill at dae24ee. */

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, useFlip, useMotionList } from "@/lib/some-uiux/motion";

export type FillStatus = "uploading" | "done" | "failed";

export interface FillAttachment {
  id: string;
  name: string;
  /** A picture of the file: an object URL right after picking, then the stored one. Left out, the tile shows the file's extension. */
  src?: string;
  /** 0 to 1. */
  progress: number;
  /** Default: "done" once progress reaches 1, "uploading" before. */
  status?: FillStatus;
  /** Why it failed, in a few words. */
  error?: string;
}

export interface AttachmentFillProps {
  attachments: readonly FillAttachment[];
  /** Names the list for screen readers. Default "Attachments". */
  label?: string;
  onRemove?: (id: string) => void;
  /** Makes a failed tile a retry button. */
  onRetry?: (id: string) => void;
  /** Shows the add tile; receives what was picked. */
  onAdd?: (files: File[]) => void;
  /** The add tile's words. Default "Add photo". */
  addLabel?: string;
  /** Same syntax as <input accept>. Default "image/*". */
  accept?: string;
  /** The add tile goes away at this many. */
  max?: number;
  /** Side of a tile in px, 56 or more. Default 76. */
  size?: number;
  /** The line under the tiles: how many are up, and what failed. Default true. */
  summary?: boolean;
  disabled?: boolean;
  className?: string;
}

const share = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);
const statusOf = (a: FillAttachment): FillStatus => a.status ?? (share(a.progress) >= 1 ? "done" : "uploading");
const extension = (name: string) => /\.([a-z0-9]{1,4})$/i.exec(name)?.[1]?.toUpperCase() ?? "FILE";

const G = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** One picture of the file, filling the tile: the photo, or its extension on a plain sheet. */
function Face({ item, className }: { item: FillAttachment; className?: string }) {
  return item.src ? (
    <img src={item.src} alt="" draggable={false} className={cn("absolute inset-0 size-full object-cover", className)} />
  ) : (
    <span className={cn("absolute inset-0 grid place-items-center bg-muted text-[12px] font-semibold tracking-wide text-muted-foreground", className)}>{extension(item.name)}</span>
  );
}

/**
 * AttachmentFill: a wrapping row of square thumbnails. Two copies of the picture lie on each other, a pale grey one and
 * the real one cut to the share that has been sent, so a glance at the row says how far everything is.
 */
export function AttachmentFill({ attachments, label = "Attachments", onRemove, onRetry, onAdd, addLabel = "Add photo", accept = "image/*", max, size = 76, summary = true, disabled = false, className }: AttachmentFillProps) {
  const list = useRef<HTMLUListElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  // A tile about to go (or null: files being added), and who takes focus then.
  const handOver = useRef<{ gone: string | null; to: string | undefined } | null>(null);
  const rows = useMotionList(attachments as FillAttachment[], (a) => a.id);
  useFlip(list);

  // Say each finish and failure once. Adjusted during render: `was` holds the statuses last seen.
  const [was, setWas] = useState(() => new Map(attachments.map((a) => [a.id, statusOf(a)])));
  const [said, setSaid] = useState("");
  if (attachments.length !== was.size || attachments.some((a) => was.get(a.id) !== statusOf(a))) {
    const news = attachments.flatMap((a) => {
      const now = statusOf(a);
      if (now === was.get(a.id) || now === "uploading") return [];
      return now === "done" ? `${a.name} uploaded` : `${a.name} failed${a.error ? `: ${a.error}` : ""}`;
    });
    setWas(new Map(attachments.map((a) => [a.id, statusOf(a)])));
    if (news.length) setSaid(news.join(". "));
    // A retry clears the line, so failing the same way again is said again.
    else if (attachments.some((a) => was.get(a.id) === "failed" && statusOf(a) === "uploading")) setSaid("");
  }

  // A tile that goes away hands focus to its neighbour, then to the add tile, then to the list. It waits until the tile
  // is really gone (the page may ask first), and leaves focus alone when it has moved elsewhere by then.
  useEffect(() => {
    const next = handOver.current;
    const root = list.current;
    if (!next || !root || (next.gone !== null && attachments.some((a) => a.id === next.gone))) return;
    handOver.current = null;
    const now = document.activeElement;
    if (now && now !== document.body && !now.closest("[inert]")) return;
    const to = (next.to && root.querySelector<HTMLElement>(`[data-su-remove="${CSS.escape(next.to)}"]`)) || root.querySelector<HTMLElement>("[data-su-add]") || root;
    to.focus({ preventScroll: true });
  }, [attachments]);

  const remove = (id: string) => {
    const i = attachments.findIndex((a) => a.id === id);
    handOver.current = { gone: id, to: (attachments[i + 1] ?? attachments[i - 1])?.id };
    onRemove?.(id);
  };

  const done = attachments.filter((a) => statusOf(a) === "done").length;
  const failed = attachments.filter((a) => statusOf(a) === "failed");
  const reasons = [...new Set(failed.flatMap((a) => a.error ?? []))].join(", ");
  const room = !!onAdd && (max === undefined || attachments.length < max);

  return (
    <div className={cn("grid gap-2.5", className)} style={{ "--su-tile": `${Math.max(56, size)}px` } as CSSProperties}>
      <MotionStyle />
      <ul ref={list} aria-label={label} tabIndex={-1} className="relative flex flex-wrap gap-2.5 outline-none">
        {rows.map(({ item, key, entering, exiting }) => {
          const status = statusOf(item);
          const sent = status === "done" ? 1 : share(item.progress);
          const pct = Math.round(sent * 100);
          return (
            <li key={key} data-su-flip={key} aria-hidden={exiting || undefined} inert={exiting || undefined} tabIndex={-1} data-status={status} className={cn("group/tile relative size-(--su-tile) rounded-lg", focusRing)}>
              <div data-su-m={entering && !exiting ? "pop" : undefined} className={cn("relative size-full transition-[opacity,scale] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", exiting && "scale-90 opacity-0")}>
                <div className={cn("absolute inset-0 overflow-hidden rounded-lg bg-muted", status === "failed" && "ring-2 ring-destructive")}>
                  <Face item={item} className={cn("grayscale", item.src && "opacity-45")} />
                  {status === "failed" ? (
                    <span aria-hidden="true" className="absolute inset-0 bg-background/45" />
                  ) : (
                    <>
                      <div className="absolute inset-0 transition-[clip-path] duration-200 ease-linear motion-reduce:transition-none" style={{ clipPath: `inset(${100 - pct}% 0 0 0)` }}>
                        <Face item={item} className={item.src ? undefined : "bg-[color-mix(in_srgb,var(--foreground)_16%,var(--card))] text-foreground"} />
                      </div>
                      {/* The waterline, on the edge of what has been sent. */}
                      <div aria-hidden="true" className={cn("absolute inset-0 transition-[translate,opacity] duration-200 ease-linear motion-reduce:transition-none", (status === "done" || pct === 0) && "opacity-0")} style={{ translate: `0 ${100 - pct}%` }}>
                        <div className="h-0.5 bg-background shadow-[0_0_0_1px_rgb(0_0_0/0.12)] dark:bg-foreground" />
                      </div>
                    </>
                  )}
                  <span aria-hidden="true" className="absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent)]" />
                </div>
                {status === "uploading" ? (
                  <span
                    role="progressbar"
                    aria-label={`Uploading ${item.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                    className="absolute start-1.5 bottom-1.5 rounded-md bg-background/90 px-1.5 text-[11px] leading-[18px] font-medium text-foreground tabular-nums"
                  >
                    {pct}%
                  </span>
                ) : status === "done" ? (
                  <span className="sr-only">{item.name}, uploaded</span>
                ) : onRetry && !disabled ? (
                  <button
                    type="button"
                    aria-label={`Try ${item.name} again${item.error ? `. ${item.error}` : ""}`}
                    onClick={(e) => {
                      // This button goes once the upload restarts: the tile keeps the focus.
                      e.currentTarget.closest("li")?.focus({ preventScroll: true });
                      onRetry(item.id);
                    }}
                    className={cn("absolute inset-0 grid place-items-center rounded-lg", focusRing)}
                  >
                    <span className="grid justify-items-center gap-1 rounded-md bg-background/90 px-2 py-1 text-[11px] leading-4 font-medium text-foreground">Retry</span>
                  </button>
                ) : (
                  <span className="absolute inset-x-1.5 bottom-1.5 truncate rounded-md bg-background/90 text-center text-[11px] leading-[18px] font-medium text-foreground">
                    <span className="sr-only">{item.name}: </span>Failed
                  </span>
                )}
                {onRemove ? (
                  <button
                    type="button"
                    data-su-remove={item.id}
                    disabled={disabled}
                    aria-label={`Remove ${item.name}`}
                    onClick={() => remove(item.id)}
                    className={cn(
                      "absolute -end-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-foreground text-background transition-opacity duration-(--su-dur-fast) disabled:hidden motion-reduce:transition-none",
                      // A finger gets a 44px target without a bigger button.
                      "before:absolute before:-inset-1 pointer-coarse:before:-inset-2.5",
                      "pointer-fine:opacity-0 pointer-fine:group-hover/tile:opacity-100 pointer-fine:group-focus-visible/tile:opacity-100 pointer-fine:group-has-focus-visible/tile:opacity-100",
                      focusRing,
                    )}
                  >
                    <svg {...G} strokeWidth={2} className="size-3">
                      <path d="m4 4 8 8m0-8-8 8" />
                    </svg>
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
        {room ? (
          <li data-su-flip="su-add" className="size-(--su-tile)">
            <button
              type="button"
              data-su-add=""
              disabled={disabled}
              onClick={() => picker.current?.click()}
              className={cn(
                "grid size-full content-center justify-items-center gap-1 rounded-lg border border-dashed border-foreground/25 px-1 text-center text-[11.5px] leading-4 text-muted-foreground transition-colors duration-(--su-dur) hover:border-foreground/45 hover:bg-muted/60 hover:text-foreground disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
                focusRing,
              )}
            >
              <svg {...G} className="size-4">
                <path d="M8 3.5v9M3.5 8h9" />
              </svg>
              {addLabel}
            </button>
            <input
              ref={picker}
              type="file"
              multiple
              hidden
              accept={accept}
              onChange={(e) => {
                const files = [...(e.target.files ?? [])];
                // The same file can be picked again after it was removed.
                e.target.value = "";
                // Reaching max takes the add tile away, and focus with it.
                handOver.current = { gone: null, to: attachments.at(-1)?.id };
                if (files.length) onAdd?.(max === undefined ? files : files.slice(0, max - attachments.length));
              }}
            />
          </li>
        ) : null}
      </ul>
      {summary && attachments.length ? (
        <p className="text-[13px] leading-5 text-muted-foreground tabular-nums">
          <bdi>
            {done} of {attachments.length} uploaded
          </bdi>
          {failed.length ? (
            <span className="text-destructive">
              {" · "}
              {failed.length === 1 && reasons ? reasons : <bdi>{`${failed.length} failed${reasons ? `: ${reasons}` : ""}`}</bdi>}
            </span>
          ) : null}
        </p>
      ) : null}
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

export default AttachmentFill;
