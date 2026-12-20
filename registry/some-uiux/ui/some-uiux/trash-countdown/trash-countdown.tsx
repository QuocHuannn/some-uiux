"use client";
/** @registry name="trash-countdown" type="ui" title="Trash Countdown" description="A soft-delete trash that makes \"forever\" visible: each item says how long it has before it is deleted for good, with a draining line, soonest first, and items close to the end are called out. Restore is one press and says where the item went. Empty trash asks for the item count to be typed, names anything deleted in the last day, and clears what was typed if new items arrive meanwhile, so the number confirmed is the number deleted." */
/* Adapted from Tusharkhadde/Bollard-UI (MIT, © 2026 Tushar Khadde) registry/default/trash-countdown/trash-countdown.tsx @51b9077. */

/**
 * TrashCountdown: a card with the trash list and its Empty button. Times are read after mount (no clock in render) and
 * refreshed every minute. A restored row collapses once your `onRestore` settles and the parent drops it, and focus moves
 * to the next row's Restore (or the previous one, or the heading). Emptying opens a confirmation in place; Delete forever
 * stays focusable while locked and pressing it moves focus to the count field.
 *
 * Changes from the source: the kit card, buttons, field, Fold and motion list; the row collapses after the restore succeeds
 * (the source collapsed first and had to undo the collapse on failure); focus never drops when a row, the confirmation or
 * the last item goes; Escape anywhere in the confirmation cancels; a failed restore or empty says so; ages are clamped so
 * a clock behind the deletion time never shows more than the full period; one polite live region (opt out with `announce`).
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { fieldClass } from "../field-class";

const DAY = 86_400_000;

export interface TrashItem {
  id: string;
  name: string;
  /** When it went to the trash: a Date, epoch ms or an ISO string. */
  deletedAt: Date | number | string;
  /** Where Restore puts it back ("Finance / 2026"). */
  location?: string;
  icon?: ReactNode;
}

/** Time left before a trashed item is purged, and the 0–1 share of the retention period left. Unreadable dates count as due now. */
export function purgeIn(deletedAt: TrashItem["deletedAt"], now: number, retentionDays: number): { left: number; fraction: number } {
  const at = new Date(deletedAt).getTime();
  const period = Math.max(0, retentionDays) * DAY;
  if (!Number.isFinite(at) || period === 0) return { left: 0, fraction: 0 };
  // A clock behind the deletion time never shows more than the full period.
  const left = Math.min(period, at + period - now);
  return { left, fraction: Math.max(0, Math.min(1, left / period)) };
}

/** Every visible and spoken string. `{count}`, `{days}`, `{hours}`, `{minutes}`, `{name}`, `{location}`, `{list}` are filled in. */
export const TRASH_MESSAGES = {
  title: "Trash",
  empty: "Empty trash",
  restore: "Restore",
  restoreName: "Restore {name}",
  nothing: "Trash is empty.",
  inDays: "Deleted for good in {days}",
  inHours: "Deleted for good in {hours}",
  inMinutes: "Deleted for good in {minutes}",
  now: "Deleting for good now",
  day: "day",
  days: "days",
  hour: "hour",
  hours: "hours",
  minute: "min",
  minutes: "min",
  item: "item",
  items: "items",
  soon: "{count} deleted for good in less than {days}.",
  confirm: "This deletes {count} for good. It can't be undone.",
  typeLabel: "Type {count} to confirm",
  recent: "Deleted in the last day: {list}. Restore anything you meant to keep.",
  grew: "{count} more arrived while you were confirming. Type the new number to include them.",
  cancel: "Cancel",
  deleteForever: "Delete forever",
  deleting: "Deleting…",
  locked: "Type the number of items first.",
  restored: "Restored {name}{location}.",
  restoredTo: " to {location}",
  restoreFailed: "Couldn't restore {name}. It is still in the trash.",
  emptied: "{count} deleted for good.",
  emptyFailed: "Couldn't empty the trash. Nothing was deleted.",
};
export type TrashMessages = typeof TRASH_MESSAGES;

const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (m, k: string) => String(values[k] ?? m));

const FileIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" className="size-4">
    <path d="M4 1.75h5l3 3v9.5H4z" />
    <path d="M9 1.75v3h3" />
  </svg>
);
const TrashIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 flex-none text-muted-foreground">
    <path d="M2.75 4.25h10.5M6.25 4.25V2.75h3.5v1.5M4.25 4.25l.6 9h6.3l.6-9" />
  </svg>
);
const RestoreIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 8a5 5 0 1 0 1.5-3.55M3 2.75v2.5h2.5" />
  </svg>
);

export interface TrashCountdownProps {
  items: TrashItem[];
  /** Days an item stays before it is deleted for good. Default 30. */
  retentionDays?: number;
  /** Items with fewer days than this left are called out. Default 3. */
  soonDays?: number;
  /** Items deleted within this many ms are named before emptying. Default one day. */
  recentFor?: number;
  /** Puts an item back. A promise shows progress; a rejection keeps the row and says so. */
  onRestore: (id: string) => unknown;
  /** Deletes these items for good. A rejection keeps the confirmation open and says so. */
  onEmpty: (ids: string[]) => unknown;
  /** Speak restores, deletes and failures. Default true. */
  announce?: boolean;
  messages?: Partial<TrashMessages>;
  className?: string;
}

export function TrashCountdown({ items, retentionDays = 30, soonDays = 3, recentFor = DAY, onRestore, onEmpty, announce = true, messages, className }: TrashCountdownProps) {
  const t = { ...TRASH_MESSAGES, ...messages };
  const [now, setNow] = useState<number>();
  const [busy, setBusy] = useState<string>();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [snapshot, setSnapshot] = useState<readonly string[]>([]);
  const [typed, setTyped] = useState("");
  const [grewBy, setGrewBy] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const emptyRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusAfter = useRef<{ index: number; id: string } | null>(null);
  const id = useId();
  const n = (count: number, one: string, many: string) => `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;

  // The clock is read after mount and every minute, and again whenever the list changes.
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [items]);

  const count = items.length;
  // New items while confirming (even when others left and the count is the same): what was typed described another set,
  // so it is cleared and the reason shown.
  const ids = items.map((i) => i.id);
  if (confirming && ids.join("\u0000") !== snapshot.join("\u0000")) {
    const arrived = ids.filter((itemId) => !snapshot.includes(itemId)).length;
    setSnapshot(ids);
    if (arrived) {
      setTyped("");
      setGrewBy(grewBy + arrived);
    }
  }

  const sorted = now === undefined ? items : [...items].sort((a, b) => purgeIn(a.deletedAt, now, retentionDays).left - purgeIn(b.deletedAt, now, retentionDays).left);
  const rows = useMotionList(sorted, (i) => i.id);
  const soon = now === undefined ? 0 : items.filter((i) => purgeIn(i.deletedAt, now, retentionDays).left < soonDays * DAY).length;
  const recent = now === undefined ? [] : items.filter((i) => now - new Date(i.deletedAt).getTime() < recentFor);
  const matches = typed.trim() === String(count);

  // After a row leaves, hand focus to the Restore button now at its place (or the one before, or the heading). The parent
  // may drop the row before or after `onRestore` settles, so this waits for the row to be gone rather than for the promise.
  useLayoutEffect(() => {
    if (focusAfter.current === null || items.some((i) => i.id === focusAfter.current?.id)) return;
    const at = focusAfter.current.index;
    focusAfter.current = null;
    const buttons = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("li:not([data-exiting]) button[data-restore]") ?? []);
    (buttons[Math.min(at, buttons.length - 1)] ?? headingRef.current)?.focus();
  }, [items]);

  useEffect(() => {
    if (confirming) inputRef.current?.focus();
  }, [confirming]);

  const left = (item: TrashItem) => {
    if (now === undefined) return "";
    const { left: ms } = purgeIn(item.deletedAt, now, retentionDays);
    if (ms <= 0) return t.now;
    if (ms >= DAY) return fill(t.inDays, { days: n(Math.floor(ms / DAY), t.day, t.days) });
    if (ms > 3_600_000) return fill(t.inHours, { hours: n(Math.ceil(ms / 3_600_000), t.hour, t.hours) });
    return fill(t.inMinutes, { minutes: n(Math.max(1, Math.ceil(ms / 60_000)), t.minute, t.minutes) });
  };

  const restore = async (item: TrashItem, index: number) => {
    if (busy) return;
    setBusy(item.id);
    setError("");
    if (listRef.current?.contains(document.activeElement)) focusAfter.current = { index, id: item.id };
    try {
      await onRestore(item.id);
      setStatus(fill(t.restored, { name: item.name, location: item.location ? fill(t.restoredTo, { location: item.location }) : "" }));
    } catch {
      if (focusAfter.current?.id === item.id) focusAfter.current = null;
      setError(fill(t.restoreFailed, { name: item.name }));
    } finally {
      setBusy(undefined);
    }
  };

  const close = () => {
    setConfirming(false);
    setTyped("");
    setGrewBy(0);
    setError("");
    emptyRef.current?.focus();
  };

  const empty = async () => {
    if (!matches) {
      setStatus(t.locked);
      inputRef.current?.focus();
      return;
    }
    if (busy) return;
    setBusy("*empty*");
    setError("");
    focusAfter.current = null;
    const total = count;
    try {
      await onEmpty(items.map((i) => i.id));
      setConfirming(false);
      setTyped("");
      setGrewBy(0);
      setStatus(fill(t.emptied, { count: n(total, t.item, t.items) }));
      // The confirmation and the rows are gone: the Empty button (focusable, now locked) keeps the focus.
      emptyRef.current?.focus();
    } catch {
      setError(t.emptyFailed);
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <section data-slot="trash-countdown" data-state={confirming ? "confirming" : count ? "items" : "empty"} aria-labelledby={`${id}-title`} className={cn("w-full max-w-md min-w-0 overflow-hidden rounded-xl border border-border bg-card text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <MotionStyle />
      <header className="flex items-center gap-2.5 border-b border-border px-4 py-2.5">
        <TrashIcon />
        <h3 ref={headingRef} id={`${id}-title`} tabIndex={-1} className="font-medium outline-none">
          {t.title}
        </h3>
        <span className={cn("rounded-[6px] px-1.5 py-0.5 text-[11.5px] font-medium tabular-nums", soon ? "bg-amber-500/10 text-amber-800 dark:bg-amber-400/12 dark:text-amber-200" : "bg-muted text-muted-foreground")}>{n(count, t.item, t.items)}</span>
        <Button
          ref={emptyRef}
          variant="destructive"
          size="sm"
          aria-disabled={!count || confirming || undefined}
          aria-expanded={confirming}
          aria-controls={`${id}-confirm`}
          onClick={() => {
            if (!count || confirming) return;
            setSnapshot(ids);
            setTyped("");
            setGrewBy(0);
            setError("");
            setConfirming(true);
          }}
          className={cn("ml-auto", (!count || confirming) && "opacity-55")}
        >
          {t.empty}
        </Button>
      </header>

      <Fold open={confirming}>
        <div
          id={`${id}-confirm`}
          onKeyDown={(e) => {
            if (e.key === "Escape" && !e.defaultPrevented) {
              e.preventDefault();
              close();
            }
          }}
          className="grid gap-2.5 border-b border-border bg-red-500/[0.05] px-4 py-3 dark:bg-red-400/[0.06]"
        >
          <p className="font-semibold text-red-700 dark:text-red-300">{fill(t.confirm, { count: n(count, t.item, t.items) })}</p>
          {recent.length > 0 && <p className="text-[12.5px] leading-snug text-amber-800 dark:text-amber-200">{fill(t.recent, { list: new Intl.ListFormat("en", { type: "conjunction" }).format(recent.slice(0, 4).map((i) => i.name).concat(recent.length > 4 ? [`${recent.length - 4} more`] : [])) })}</p>}
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid gap-1 text-[12.5px] font-medium">
              {fill(t.typeLabel, { count })}
              <input
                ref={inputRef}
                inputMode="numeric"
                autoComplete="off"
                value={typed}
                onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))}
                onKeyDown={(e) => e.key === "Enter" && void empty()}
                aria-describedby={`${id}-grew`}
                className={cn(fieldClass, "h-8 w-24 px-3 font-mono tabular-nums pointer-coarse:h-10")}
              />
            </label>
            <div className="ml-auto flex gap-2">
              <Button variant="secondary" onClick={close} disabled={busy === "*empty*"}>
                {t.cancel}
              </Button>
              <Button variant="destructive" loading={busy === "*empty*"} aria-disabled={!matches || undefined} onClick={() => void empty()} className={cn(!matches && "opacity-55")}>
                {busy === "*empty*" ? t.deleting : t.deleteForever}
              </Button>
            </div>
          </div>
          <p id={`${id}-grew`} className="text-[12.5px] leading-snug text-amber-800 empty:hidden dark:text-amber-200">
            {grewBy > 0 && !matches ? fill(t.grew, { count: grewBy }) : ""}
          </p>
        </div>
      </Fold>

      {soon > 0 && (
        <p className="border-b border-amber-500/25 bg-amber-500/[0.07] px-4 py-2 text-[12.5px] text-amber-800 dark:bg-amber-400/[0.07] dark:text-amber-200">
          {fill(t.soon, { count: n(soon, t.item, t.items), days: n(soonDays, t.day, t.days) })}
        </p>
      )}

      {count > 0 || rows.length > 0 ? (
        <ul ref={listRef} aria-labelledby={`${id}-title`} className="max-h-80 overflow-y-auto">
          {rows.map((row, index) => {
            const item = row.item;
            const p = now === undefined ? undefined : purgeIn(item.deletedAt, now, retentionDays);
            const urgent = !!p && p.left < soonDays * DAY;
            return (
              <RowShell key={row.key} row={row} className="border-b border-border last:border-b-0" innerClassName={cn("relative flex min-w-0 items-center gap-3 px-4 py-2.5", urgent && "bg-amber-500/[0.06] dark:bg-amber-400/[0.06]")}>
                <span aria-hidden="true" className="flex-none text-muted-foreground [&_svg]:size-4">
                  {item.icon ?? <FileIcon />}
                </span>
                <div className="@container min-w-0 flex-1">
                  <p className="truncate font-medium" title={item.name}>
                    {item.name}
                  </p>
                  {/* The time left never truncates; the location gives way first and is left out of a narrow row (the restore message still says where it went). */}
                  <p className="flex min-w-0 text-[12px] tabular-nums">
                    <span className={cn("flex-none", urgent ? "font-medium text-amber-800 dark:text-amber-200" : "text-muted-foreground")}>{left(item) || "\u00a0"}</span>
                    {item.location && <span className="min-w-0 truncate ps-1 text-muted-foreground @max-[15rem]:hidden">· {item.location}</span>}
                  </p>
                </div>
                <Button data-restore="" variant="secondary" size="sm" icon={<RestoreIcon />} loading={busy === item.id} aria-label={fill(t.restoreName, { name: item.name })} onClick={() => void restore(item, index)} disabled={row.exiting} className="flex-none">
                  <span className="max-[380px]:sr-only">{t.restore}</span>
                </Button>
                <span aria-hidden="true" className={cn("absolute bottom-0 left-0 h-0.5 w-full origin-left transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", urgent ? "bg-amber-500" : "bg-foreground/15")} style={{ transform: `scaleX(${p?.fraction ?? 1})` }} />
              </RowShell>
            );
          })}
        </ul>
      ) : (
        <p className="px-4 py-8 text-center text-muted-foreground">{t.nothing}</p>
      )}
      {error && (
        <p role="alert" className="border-t border-border px-4 py-2 text-[12.5px] text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      <span role="status" className="sr-only">
        {announce ? status : ""}
      </span>
    </section>
  );
}
