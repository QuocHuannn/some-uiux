"use client";
/** @registry name="message-queue" type="ui" title="Message Queue" description="Follow-ups you send while the agent is still working wait here: reorder them by dragging or with arrow keys, edit, remove, send one now, or pause the queue." */
/*
 * Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/message-queue.tsx @37792a4
 * and kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/ai-message-queue.tsx @e143ddf. Rewritten without motion:
 * rows slide with the kit's motion list and reorder with a FLIP on the Web Animations API.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, RowShell, prefersReducedMotion, useMotionList } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { dropIndex, move, queueSummary } from "./message-queue-utils";

export { move, queueSummary } from "./message-queue-utils";

export interface QueuedMessage {
  id: string;
  text: string;
}

export interface MessageQueueProps {
  /** The waiting messages, next first. */
  items: QueuedMessage[];
  /** The new list after a reorder, edit or remove. */
  onItemsChange: (items: QueuedMessage[]) => void;
  /** Send this one now (usually: stop the current reply and send it). Shows a Send now button per row. */
  onSendNow?: (item: QueuedMessage) => void;
  /** What the agent is doing now, shown above the queue with a spinner. */
  running?: ReactNode;
  /** Hold the queue so nothing sends on its own. With onPausedChange a Pause / Resume button shows. */
  paused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  className?: string;
}

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I = {
  grip: (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      {[4.5, 8, 11.5].flatMap((y) => [6, 10].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" />))}
    </svg>
  ),
  edit: (
    <svg {...svg}>
      <path d="M10.5 3.5l2 2M3 13l.6-2.6L10.9 3.1a1.4 1.4 0 0 1 2 2L5.6 12.4z" />
    </svg>
  ),
  send: (
    <svg {...svg}>
      <path d="M8 13V3.5M4 7.5l4-4 4 4" />
    </svg>
  ),
  remove: (
    <svg {...svg}>
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
    </svg>
  ),
  queue: (
    <svg {...svg}>
      <path d="M3 4.5h10M3 8h10M3 11.5h6" />
    </svg>
  ),
  pause: (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="4.5" y="3.5" width="2.25" height="9" rx=".8" />
      <rect x="9.25" y="3.5" width="2.25" height="9" rx=".8" />
    </svg>
  ),
  play: (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M5 3.6v8.8a.6.6 0 0 0 .9.5l7-4.4a.6.6 0 0 0 0-1l-7-4.4a.6.6 0 0 0-.9.5z" />
    </svg>
  ),
};

/**
 * The messages waiting while the agent works. Drag a row by its handle (or focus the handle and press Up and Down)
 * to reorder, edit a row in place, remove it, or send it now. Rows slide in and collapse out; reorders glide.
 */
export function MessageQueue({ items, onItemsChange, onSendNow, running, paused = false, onPausedChange, className }: MessageQueueProps) {
  const rows = useMotionList(items, (m) => m.id);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [dragging, setDragging] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const rowEls = useRef(new Map<string, HTMLElement>());
  const grips = useRef(new Map<string, HTMLButtonElement>());
  const tops = useRef(new Map<string, number>());
  const drag = useRef<{ id: string; startY: number; originTop: number; visualTop: number; el: HTMLElement } | null>(null);
  const editField = useRef<HTMLTextAreaElement>(null);
  const hintId = useId();
  const focusAfter = useRef<string | null>(null);
  const latest = useRef(items);
  useEffect(() => {
    latest.current = items;
  });

  // Reorders glide: each row that moved slides from where it was (FLIP), except the one under the pointer.
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    rowEls.current.forEach((el, id) => next.set(id, el.offsetTop));
    if (!prefersReducedMotion()) {
      next.forEach((top, id) => {
        const prev = tops.current.get(id);
        const el = rowEls.current.get(id);
        if (prev === undefined || prev === top || !el || id === drag.current?.id) return;
        el.animate([{ transform: `translateY(${prev - top}px)` }, { transform: "none" }], { duration: 200, easing: EASE });
      });
    }
    tops.current = next;
    // The dragged row stays under the pointer when a reorder moves its slot.
    const d = drag.current;
    if (d) d.el.style.transform = `translateY(${d.visualTop - d.el.offsetTop}px)`;
    if (focusAfter.current) {
      grips.current.get(focusAfter.current)?.focus({ preventScroll: true });
      focusAfter.current = null;
    }
  });

  useEffect(() => {
    const el = editField.current;
    if (!editing || !el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [editing]);

  const say = (msg: string) => {
    setStatus("");
    requestAnimationFrame(() => setStatus(msg));
  };

  const moveBy = (id: string, by: number) => {
    const list = latest.current;
    const from = list.findIndex((m) => m.id === id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= list.length) return;
    onItemsChange(move(list, from, to));
    say(`Moved to position ${to + 1} of ${list.length}`);
  };

  const remove = (id: string) => {
    const list = latest.current;
    const i = list.findIndex((m) => m.id === id);
    const rest = list.filter((m) => m.id !== id);
    focusAfter.current = (rest[i] ?? rest[i - 1])?.id ?? null;
    onItemsChange(rest);
    say("Removed from the queue");
  };

  const startEdit = (m: QueuedMessage) => {
    setEditing(m.id);
    setDraft(m.text);
  };
  const saveEdit = () => {
    const text = draft.trim();
    if (editing && text) onItemsChange(latest.current.map((m) => (m.id === editing ? { ...m, text } : m)));
    focusAfter.current = editing;
    setEditing(null);
  };
  const cancelEdit = () => {
    focusAfter.current = editing;
    setEditing(null);
  };

  /* ── Pointer drag on the handle ── */
  const onGripDown = (e: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0 || editing) return;
    const el = rowEls.current.get(id);
    if (!el) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id, startY: e.clientY, originTop: el.offsetTop, visualTop: el.offsetTop, el };
    // The row's collapse wrapper clips overflow; let the lifted shadow show while dragging.
    (el.firstElementChild as HTMLElement | null)?.style.setProperty("overflow", "visible");
    setDragging(id);
  };
  const onGripMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const visualTop = d.originTop + (e.clientY - d.startY);
    d.visualTop = visualTop;
    const list = latest.current;
    const from = list.findIndex((m) => m.id === d.id);
    const others = list.filter((m) => m.id !== d.id).map((m) => {
      const o = rowEls.current.get(m.id);
      return o ? o.offsetTop + o.offsetHeight / 2 : 0;
    });
    const to = dropIndex(visualTop + d.el.offsetHeight / 2, others);
    if (from >= 0 && to !== from) onItemsChange(move(list, from, to));
    d.el.style.transform = `translateY(${visualTop - d.el.offsetTop}px)`;
  };
  const onGripUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragging(null);
    const offset = d.el.style.transform;
    d.el.style.transform = "";
    (d.el.firstElementChild as HTMLElement | null)?.style.removeProperty("overflow");
    if (offset && !prefersReducedMotion()) d.el.animate([{ transform: offset }, { transform: "none" }], { duration: 160, easing: EASE });
    const list = latest.current;
    const at = list.findIndex((m) => m.id === d.id);
    if (at >= 0) say(`Moved to position ${at + 1} of ${list.length}`);
  };
  const onGripKey = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      moveBy(id, e.key === "ArrowUp" ? -1 : 1);
    }
  };

  if (!items.length && !rows.length && !running) return null;
  const { title, detail } = queueSummary(items.length, paused);
  const live = rows.filter((r) => !r.exiting);

  return (
    <section aria-label="Queued messages" data-slot="message-queue" className={cn("rounded-2xl border border-border bg-card text-foreground", className)}>
      <MotionStyle />
      {running && (
        <div className="flex items-center gap-2.5 border-b border-border px-3.5 py-2.5">
          <Spinner className="size-3.5 text-muted-foreground" label="" />
          <span className="min-w-0 flex-1 truncate text-[13px] text-foreground/90">{running}</span>
          <span className="flex-none text-[11.5px] text-muted-foreground">Working</span>
        </div>
      )}
      {(items.length > 0 || rows.length > 0) && (
        <>
          <div className="flex min-h-11 items-center gap-2 py-1.5 pr-2 pl-3.5">
            <span className="size-4 flex-none text-muted-foreground [&>svg]:size-full">{I.queue}</span>
            <p className="min-w-0 flex-1 text-[12.5px] leading-tight">
              <span className="font-medium text-foreground">{title}</span>
              <span className="text-muted-foreground"> · {detail}</span>
            </p>
            {onPausedChange && (
              <Button size="xs" variant="ghost" icon={paused ? I.play : I.pause} aria-pressed={paused} onClick={() => onPausedChange(!paused)} className="flex-none [&_svg]:size-3">
                {paused ? "Resume" : "Pause"}
              </Button>
            )}
          </div>
          <ol className="flex flex-col px-1.5 pb-1.5">
            {rows.map((r) => {
              const m = r.item;
              const index = live.findIndex((x) => x.key === r.key);
              const isEditing = editing === m.id;
              return (
                <RowShell
                  key={r.key}
                  row={r}
                  ref={(el: HTMLElement | null) => {
                    if (el && !r.exiting) rowEls.current.set(m.id, el);
                    else rowEls.current.delete(m.id);
                  }}
                  className={cn("relative", dragging === m.id && "z-10")}
                  innerClassName={cn(
                    "group/row relative flex items-start gap-1.5 rounded-[10px] py-1.5 pr-1.5 pl-1 transition-[background-color,box-shadow] duration-(--su-dur-fast)",
                    dragging === m.id ? "bg-card shadow-[0_8px_24px_-10px_rgb(0_0_0/0.3),0_0_0_1px_var(--border)]" : "hover:bg-muted/50 focus-within:bg-muted/50",
                  )}
                >
                  <button
                    ref={(el) => {
                      if (el) grips.current.set(m.id, el);
                      else grips.current.delete(m.id);
                    }}
                    type="button"
                    aria-label={`Move “${m.text}”, position ${index + 1} of ${live.length}`}
                    aria-describedby={hintId}
                    disabled={isEditing}
                    onPointerDown={(e) => onGripDown(e, m.id)}
                    onPointerMove={onGripMove}
                    onPointerUp={onGripUp}
                    onPointerCancel={onGripUp}
                    onKeyDown={(e) => onGripKey(e, m.id)}
                    className={cn(
                      "grid size-7 flex-none cursor-grab touch-none place-items-center rounded-[8px] text-muted-foreground/70 hover:text-foreground active:cursor-grabbing disabled:cursor-default disabled:opacity-40 pointer-coarse:size-9 [&>svg]:size-4",
                      focusRing,
                    )}
                  >
                    {I.grip}
                  </button>
                  <span aria-hidden="true" className="mt-[5px] w-4 flex-none text-right font-mono text-[11.5px] leading-[18px] text-muted-foreground tabular-nums">
                    {index >= 0 ? index + 1 : ""}
                  </span>
                  {isEditing ? (
                    <div className="min-w-0 flex-1">
                      <Textarea
                        ref={editField}
                        autosize
                        minRows={1}
                        maxRows={6}
                        aria-label="Edit queued message"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            e.preventDefault();
                            e.stopPropagation();
                            cancelEdit();
                          } else if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            saveEdit();
                          }
                        }}
                        className="text-[13.5px]"
                      />
                      <div className="mt-1.5 mb-0.5 flex justify-end gap-1.5">
                        <Button size="xs" variant="ghost" onClick={cancelEdit}>
                          Cancel
                        </Button>
                        <Button size="xs" onClick={saveEdit} disabled={!draft.trim()}>
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-[3px] line-clamp-3 min-w-0 flex-1 text-[13.5px] leading-[22px] break-words text-foreground/85">{m.text}</p>
                  )}
                  {!isEditing && (
                    <div
                      className={cn(
                        // With a mouse the actions float over the end of the row on hover or focus, so the text keeps the full width; on touch they sit in the row, always shown.
                        "absolute top-1.5 right-1.5 flex items-center rounded-[8px] bg-[color-mix(in_srgb,var(--muted)_50%,var(--card))] opacity-0 shadow-[-14px_0_10px_-6px_color-mix(in_srgb,var(--muted)_50%,var(--card))] transition-opacity duration-(--su-dur-fast)",
                        "group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:static pointer-coarse:flex-none pointer-coarse:bg-transparent pointer-coarse:opacity-100 pointer-coarse:shadow-none",
                      )}
                    >
                      <Tooltip content="Edit">
                        <Button size="sm" variant="ghost" aria-label={`Edit “${m.text}”`} icon={I.edit} onClick={() => startEdit(m)} />
                      </Tooltip>
                      {onSendNow && (
                        <Tooltip content="Send now">
                          <Button size="sm" variant="ghost" aria-label={`Send “${m.text}” now`} icon={I.send} onClick={() => onSendNow(m)} />
                        </Tooltip>
                      )}
                      <Tooltip content="Remove">
                        <Button size="sm" variant="ghost" aria-label={`Remove “${m.text}” from the queue`} icon={I.remove} onClick={() => remove(m.id)} />
                      </Tooltip>
                    </div>
                  )}
                </RowShell>
              );
            })}
          </ol>
        </>
      )}
      <span id={hintId} className="sr-only">
        Press Up or Down Arrow to move it in the queue.
      </span>
      <span className="sr-only" aria-live="polite">
        {status}
      </span>
    </section>
  );
}

export default MessageQueue;
