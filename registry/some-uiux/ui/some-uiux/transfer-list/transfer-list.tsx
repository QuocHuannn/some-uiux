"use client";
/** @registry name="transfer-list" type="ui" title="Transfer List" description="Two lists side by side to move items between, with search in each, select-all, Shift ranges, double-click or Enter to move, an optional limit on the chosen side with the reason when it is reached, and focus that stays put as rows leave. Moves glide and are announced; stacks on phones." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/transfer-list.tsx and registry/default/lib/transfer-list-utils.ts @e12e427: partition, filter, move, Shift range selection, keyboard list and announcements. Rebuilt: focus kept when rows leave, Enter and Ctrl+A, a limit, row motion, kit fields, FormField and form wiring. */

/**
 * TransferList: the value is the list of chosen ids, in the order of `items`. Each side is a listbox with
 * multi-select: one row is in the Tab order (roving), the arrow keys move, Space checks, Shift+arrows or Shift+click
 * check a range, Ctrl/Cmd+A checks every visible row, Enter (or a double-click) moves the checked rows (or the focused
 * one) across. When rows leave a list, focus goes to the row now in their place, or to the moved rows when the list
 * empties, so the keyboard never falls back to the page.
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { Button } from "../button";
import { Checkbox } from "../checkbox";
import { Input } from "../input";

export interface TransferItem {
  id: string;
  label: string;
  /** Second, muted line. Also searched. */
  description?: string;
  /** Extra words that match the search but are not shown. */
  keywords?: string;
  disabled?: boolean;
}

/* ── Pure helpers ── */

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Items whose label, description or keywords contain the query (case- and accent-insensitive). */
export function filterTransferItems<T extends TransferItem>(items: readonly T[], query: string): T[] {
  const q = fold(query.trim());
  if (!q) return [...items];
  return items.filter((i) => fold(i.label).includes(q) || (i.description && fold(i.description).includes(q)) || (i.keywords && fold(i.keywords).includes(q)));
}

/** Chosen ids after moving `ids` across, kept in the order of `items`; capped at `max` (extra ids stay behind). */
export function moveIds(items: readonly TransferItem[], chosen: readonly string[], ids: readonly string[], to: "chosen" | "available", max = Infinity): { next: string[]; moved: string[]; left: string[] } {
  const set = new Set(chosen);
  const moved: string[] = [];
  const left: string[] = [];
  for (const id of ids) {
    if (to === "available") {
      if (set.delete(id)) moved.push(id);
    } else if (!set.has(id)) {
      if (set.size < max) {
        set.add(id);
        moved.push(id);
      } else left.push(id);
    }
  }
  return { next: items.filter((i) => set.has(i.id)).map((i) => i.id), moved, left };
}

/** The ids between `from` and `to` (inclusive) in `order`. */
export function rangeIds(order: readonly string[], from: string, to: string): string[] {
  const a = order.indexOf(from);
  const b = order.indexOf(to);
  if (b === -1) return [];
  const lo = Math.min(a === -1 ? b : a, b);
  return order.slice(lo, Math.max(a === -1 ? b : a, b) + 1);
}

export interface TransferListProps<T extends TransferItem = TransferItem> {
  items: T[];
  /** Chosen ids. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (ids: string[]) => void;
  /** Titles of the two lists. Default ["Available", "Chosen"]. */
  titles?: [string, string];
  /** A search field in each list. Default true. */
  searchable?: boolean;
  /** The most items the chosen side holds. */
  max?: number;
  /** Row content instead of label and description. */
  renderItem?: (item: T) => ReactNode;
  /** Shown in an empty list: [available, chosen]. */
  emptyText?: [ReactNode, ReactNode];
  /** List height in px. Default 240. */
  height?: number;
  /** Announce moves politely. Default true. */
  announce?: boolean;
  disabled?: boolean;
  /** Id of the group, so FormField's label names it. */
  id?: string;
  /** Submits each chosen id as a hidden input with this name. */
  name?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

const I = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const One = ({ back }: { back?: boolean }) => (
  <svg {...I} className={cn("rotate-90 sm:rotate-0", back && "rotate-[270deg] sm:rotate-180")}>
    <path d="M6 3.5 10.5 8 6 12.5" />
  </svg>
);
const All = ({ back }: { back?: boolean }) => (
  <svg {...I} className={cn("rotate-90 sm:rotate-0", back && "rotate-[270deg] sm:rotate-180")}>
    <path d="M3.5 3.5 8 8l-4.5 4.5M8.5 3.5 13 8l-4.5 4.5" />
  </svg>
);
const SearchIcon = () => (
  <svg {...I} strokeWidth={1.5}>
    <circle cx="7" cy="7" r="4.25" />
    <path d="m13 13-2.75-2.75" />
  </svg>
);
const Mark = ({ on }: { on: boolean }) => (
  <span aria-hidden="true" className={cn("grid size-4 flex-none place-items-center rounded-[5px] transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)", on ? "bg-[color:var(--su-accent,var(--primary))] shadow-[0_0_0_1px_var(--su-accent,var(--primary))]" : "bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_24%,transparent)]")}>
    <svg viewBox="0 0 16 16" className={cn("size-3 text-[color:var(--su-accent-foreground,var(--primary-foreground))] transition-opacity duration-(--su-dur-fast)", on ? "opacity-100" : "opacity-0")}>
      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);

interface SideProps<T extends TransferItem> {
  side: 0 | 1;
  title: string;
  items: T[];
  checked: string[];
  setChecked: (ids: string[]) => void;
  query: string;
  setQuery: (q: string) => void;
  searchable: boolean;
  disabled: boolean;
  renderItem?: (item: T) => ReactNode;
  empty: ReactNode;
  height: number;
  extra?: ReactNode;
  onMove: (ids: string[]) => void;
  listRef: (el: HTMLDivElement | null) => void;
  /** Row that should take focus after a move, by id. */
  focusId: string | null;
  onFocused: () => void;
  baseId: string;
}

function Side<T extends TransferItem>({ side, title, items, checked, setChecked, query, setQuery, searchable, disabled, renderItem, empty, height, extra, onMove, listRef, focusId, onFocused, baseId }: SideProps<T>) {
  const visible = useMemo(() => filterTransferItems(items, query), [items, query]);
  const rows = useMotionList(visible, (i) => i.id);
  const enabled = visible.filter((i) => !i.disabled).map((i) => i.id);
  const visibleIds = visible.map((i) => i.id);
  const checkedHere = checked.filter((id) => enabled.includes(id));
  const all = enabled.length > 0 && checkedHere.length === enabled.length;
  const [active, setActive] = useState<string | null>(null);
  const anchor = useRef<string | null>(null);
  // Rows the current Shift run checked, so pulling the range back toward the anchor unchecks them again.
  const extended = useRef<string[]>([]);
  const list = useRef<HTMLDivElement | null>(null);
  // Roving tab stop: the active row while it is still listed, else the first row.
  const tabStop = active && visibleIds.includes(active) ? active : (visibleIds[0] ?? null);
  const optId = (id: string) => `${baseId}-${side}-${id}`;

  useEffect(() => {
    if (!focusId) return;
    const el = list.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(focusId)}"]`);
    if (el) {
      setActive(focusId);
      el.focus();
      onFocused();
    }
  }, [focusId, onFocused, visible]);

  /** Shift+click and Shift+arrows: the range from the anchor to `to` is checked, on top of what was checked before the run. */
  const extendTo = (to: string) => {
    const before = checked.filter((x) => !extended.current.includes(x));
    const span = rangeIds(visibleIds, anchor.current ?? to, to).filter((x) => enabled.includes(x));
    extended.current = span.filter((x) => !before.includes(x));
    setChecked([...before, ...extended.current]);
  };

  const toggle = (id: string, range: boolean) => {
    if (range && anchor.current) return extendTo(id);
    setChecked(checked.includes(id) ? checked.filter((x) => x !== id) : [...checked, id]);
    anchor.current = id;
    extended.current = [];
  };

  const focusRow = (id: string | undefined) => {
    if (!id) return;
    setActive(id);
    list.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>, item: T) => {
    const i = visibleIds.indexOf(item.id);
    const k = e.key;
    let to: string | undefined;
    if (k === "ArrowDown") to = visibleIds[Math.min(i + 1, visibleIds.length - 1)];
    else if (k === "ArrowUp") to = visibleIds[Math.max(i - 1, 0)];
    else if (k === "Home") to = visibleIds[0];
    else if (k === "End") to = visibleIds[visibleIds.length - 1];
    if (to !== undefined) {
      e.preventDefault();
      if (e.shiftKey && !disabled) {
        if (!anchor.current || !visibleIds.includes(anchor.current)) {
          anchor.current = item.id;
          extended.current = [];
        }
        extendTo(to);
      }
      return focusRow(to);
    }
    if (disabled) return;
    if (k === " ") {
      e.preventDefault();
      if (!item.disabled) toggle(item.id, e.shiftKey);
    } else if (k === "Enter") {
      e.preventDefault();
      const ids = checkedHere.length ? checkedHere : item.disabled ? [] : [item.id];
      if (ids.length) onMove(ids);
    } else if ((k === "a" || k === "A") && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      extended.current = [];
      setChecked(all ? checked.filter((x) => !enabled.includes(x)) : [...new Set([...checked, ...enabled])]);
    }
  };

  const headingId = `${baseId}-${side}-title`;
  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card dark:bg-[color-mix(in_srgb,var(--muted)_30%,var(--card))]">
      <div className="flex min-w-0 items-center gap-2.5 border-b px-3 py-2">
        <Checkbox size="sm" aria-label={`Check every ${title.toLowerCase()} row`} checked={all} indeterminate={checkedHere.length > 0 && !all} disabled={disabled || enabled.length === 0} onChange={() => setChecked(all ? checked.filter((x) => !enabled.includes(x)) : [...new Set([...checked, ...enabled])])} />
        <span id={headingId} className="min-w-0 flex-1 truncate text-[13px] font-medium">
          {title}
        </span>
        <span className="flex-none text-[12px] text-muted-foreground tabular-nums">
          {checkedHere.length > 0 ? `${checkedHere.length} of ${visible.length}` : visible.length}
          {extra}
        </span>
      </div>
      {searchable && (
        <div className="border-b p-2">
          <Input
            size="sm"
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            icon={<SearchIcon />}
            aria-label={`Search ${title.toLowerCase()}`}
            placeholder={`Search ${title.toLowerCase()}`}
            value={query}
            disabled={disabled}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && visibleIds[0]) {
                e.preventDefault();
                focusRow(tabStop ?? visibleIds[0]);
              } else if (e.key === "Escape" && query) {
                e.preventDefault();
                setQuery("");
              } else if (e.key === "Enter") e.preventDefault();
            }}
          />
        </div>
      )}
      <div
        ref={(el) => {
          list.current = el;
          listRef(el);
        }}
        role="listbox"
        aria-multiselectable="true"
        aria-labelledby={headingId}
        aria-disabled={disabled || undefined}
        tabIndex={visible.length === 0 ? 0 : -1}
        style={{ height }}
        className={cn("relative min-w-0 overflow-y-auto overscroll-contain p-1.5 outline-none", visible.length === 0 && focusRing)}
      >
        {visible.length === 0 && rows.length === 0 && <p className="grid h-full place-items-center px-4 text-center text-[12.5px] text-muted-foreground">{query ? `Nothing matches “${query}”.` : empty}</p>}
        {rows.map((row) => {
          const item = row.item;
          const on = checked.includes(item.id);
          const off = disabled || !!item.disabled;
          return (
            <RowShell key={row.key} row={row} as="div">
              <div
                id={optId(item.id)}
                data-id={item.id}
                role="option"
                aria-selected={on}
                aria-disabled={off || undefined}
                tabIndex={row.exiting ? -1 : item.id === tabStop ? 0 : -1}
                onFocus={() => setActive(item.id)}
                onClick={(e) => !off && !row.exiting && toggle(item.id, e.shiftKey)}
                onDoubleClick={() => !off && !row.exiting && onMove([item.id])}
                onKeyDown={(e) => !row.exiting && onKey(e, item)}
                className={cn(
                  "mb-px flex min-w-0 cursor-pointer items-start gap-2.5 rounded-[8px] px-2 py-1.5 text-[13px] select-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:py-2.5",
                  on ? "bg-[color-mix(in_srgb,var(--primary)_10%,transparent)]" : "hover:bg-muted",
                  off && "cursor-not-allowed opacity-50 hover:bg-transparent",
                  "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                )}
              >
                <span className="pt-0.5">
                  <Mark on={on} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  {renderItem ? (
                    renderItem(item)
                  ) : (
                    <>
                      <span className="truncate font-medium">{item.label}</span>
                      {/* On a checked row's tint the muted tone drops under 4.5:1, so it reads a step darker there. */}
                      {item.description && <span className={cn("truncate text-[12px]", on ? "text-foreground/70" : "text-muted-foreground")}>{item.description}</span>}
                    </>
                  )}
                </span>
              </div>
            </RowShell>
          );
        })}
      </div>
    </div>
  );
}

export function TransferList<T extends TransferItem = TransferItem>({
  items,
  value: valueProp,
  defaultValue = [],
  onValueChange,
  titles = ["Available", "Chosen"],
  searchable = true,
  max,
  renderItem,
  emptyText = ["Everything is chosen.", "Nothing chosen yet. Pick rows on the left and move them here."],
  height = 240,
  announce = true,
  disabled = false,
  id,
  name,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledByProp,
  "aria-describedby": describedBy,
}: TransferListProps<T>) {
  const base = useId();
  const groupId = id ?? `${base}-group`;
  const [own, setOwn] = useState<string[]>(defaultValue);
  const chosen = valueProp ?? own;
  const chosenSet = useMemo(() => new Set(chosen), [chosen]);
  const left = useMemo(() => items.filter((i) => !chosenSet.has(i.id)), [items, chosenSet]);
  const right = useMemo(() => items.filter((i) => chosenSet.has(i.id)), [items, chosenSet]);
  const [checked, setChecked] = useState<[string[], string[]]>([[], []]);
  const [queries, setQueries] = useState<[string, string]>(["", ""]);
  const [spoken, setSpoken] = useState("");
  const [focusTarget, setFocusTarget] = useState<{ side: 0 | 1; id: string } | null>(null);
  // The two listboxes, as state (ref callbacks call these setters), so a move can tell where focus was.
  const [leftList, setLeftList] = useState<HTMLDivElement | null>(null);
  const [rightList, setRightList] = useState<HTMLDivElement | null>(null);
  const clearFocus = useCallback(() => setFocusTarget(null), []);
  const full = max !== undefined && chosen.length >= max;
  const room = max === undefined ? Infinity : Math.max(0, max - chosen.length);

  // Ids that no longer exist or changed sides drop out of the checked sets.
  const liveChecked: [string[], string[]] = [checked[0].filter((id) => left.some((i) => i.id === id && !i.disabled)), checked[1].filter((id) => right.some((i) => i.id === id && !i.disabled))];

  /* FormField names the group through its label's id, when that label exists. */
  const [labelledBy, setLabelledBy] = useState<string | undefined>(labelledByProp);
  useEffect(() => {
    const read = () => setLabelledBy(labelledByProp ?? (id && document.getElementById(`${id}-label`) ? `${id}-label` : undefined));
    read();
  }, [labelledByProp, id]);

  const move = (ids: string[], from: 0 | 1, opts: { viaButton?: boolean } = {}) => {
    if (disabled || !ids.length) return;
    const fromList = from === 0 ? left : right;
    const visibleFrom = filterTransferItems(fromList, queries[from]);
    const r = moveIds(items, chosen, ids, from === 0 ? "chosen" : "available", max);
    if (!r.moved.length) {
      if (r.left.length) setSpoken(`${titles[1]} holds up to ${max}; nothing moved.`);
      return;
    }
    if (valueProp === undefined) setOwn(r.next);
    onValueChange?.(r.next);
    setChecked((c) => {
      const next: [string[], string[]] = [[...c[0]], [...c[1]]];
      next[from] = c[from].filter((x) => !r.moved.includes(x));
      return next;
    });
    const label = (id: string) => items.find((i) => i.id === id)?.label ?? id;
    const subject = r.moved.length === 1 ? label(r.moved[0]!) : `${r.moved.length} items`;
    if (announce) setSpoken(`Moved ${subject} to ${titles[from === 0 ? 1 : 0]}.${r.left.length ? ` ${titles[1]} holds up to ${max}, so ${r.left.length} stayed in ${titles[0]}.` : ""}`);

    // Focus: in a list, the row now in the first moved row's place; when that list empties, or the move came from a
    // button (which turns off once nothing is checked), the first moved row on the other side.
    const inList = (from === 0 ? leftList : rightList)?.contains(document.activeElement) ?? false;
    const remaining = visibleFrom.filter((i) => !r.moved.includes(i.id));
    const firstAt = visibleFrom.findIndex((i) => r.moved.includes(i.id));
    if (inList && remaining.length) setFocusTarget({ side: from, id: remaining[Math.min(Math.max(0, firstAt), remaining.length - 1)]!.id });
    else if (inList || opts.viaButton) {
      const to: 0 | 1 = from === 0 ? 1 : 0;
      // The moved rows must be visible to take focus: clear the other side's search.
      setQueries((q) => (to === 0 ? ["", q[1]] : [q[0], ""]));
      setFocusTarget({ side: to, id: r.moved[0]! });
    }
  };

  const enabledVisible = (side: 0 | 1) => filterTransferItems(side === 0 ? left : right, queries[side]).filter((i) => !i.disabled).map((i) => i.id);

  const sideProps = (side: 0 | 1) => ({
    side,
    title: titles[side],
    items: side === 0 ? left : right,
    checked: liveChecked[side],
    setChecked: (ids: string[]) =>
      setChecked((c) => {
        const next: [string[], string[]] = [c[0], c[1]];
        next[side] = ids;
        return next;
      }),
    query: queries[side],
    setQuery: (q: string) =>
      setQueries((qs) => {
        const next: [string, string] = [qs[0], qs[1]];
        next[side] = q;
        return next;
      }),
    searchable,
    disabled,
    renderItem,
    empty: emptyText[side],
    height,
    onMove: (ids: string[]) => move(ids, side),
    listRef: side === 0 ? setLeftList : setRightList,
    focusId: focusTarget?.side === side ? focusTarget.id : null,
    onFocused: clearFocus,
    baseId: base,
  });

  const moveBtn = "size-8 pointer-coarse:size-10";
  const toRight = liveChecked[0].length ? liveChecked[0] : [];
  return (
    <div
      id={groupId}
      role="group"
      aria-label={labelledBy ? undefined : (ariaLabel ?? "Transfer list")}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      data-slot="transfer-list"
      className={cn("grid w-full min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center sm:gap-3", disabled && "opacity-60", className)}
    >
      <MotionStyle />
      <Side {...sideProps(0)} />
      <div role="group" aria-label="Move" className="flex justify-center gap-1.5 sm:flex-col">
        <Button variant="secondary" size="sm" className={moveBtn} icon={<One />} aria-label={`Move checked to ${titles[1]}`} disabled={disabled || !toRight.length || full} onClick={() => move(toRight, 0, { viaButton: true })} />
        <Button variant="secondary" size="sm" className={moveBtn} icon={<All />} aria-label={`Move all ${max !== undefined ? "that fit " : ""}to ${titles[1]}`} disabled={disabled || !enabledVisible(0).length || full} onClick={() => move(enabledVisible(0), 0, { viaButton: true })} />
        <Button variant="secondary" size="sm" className={moveBtn} icon={<One back />} aria-label={`Move checked to ${titles[0]}`} disabled={disabled || !liveChecked[1].length} onClick={() => move(liveChecked[1], 1, { viaButton: true })} />
        <Button variant="secondary" size="sm" className={moveBtn} icon={<All back />} aria-label={`Move all to ${titles[0]}`} disabled={disabled || !enabledVisible(1).length} onClick={() => move(enabledVisible(1), 1, { viaButton: true })} />
      </div>
      <Side {...sideProps(1)} extra={max !== undefined ? <span className={cn(full && "text-amber-700 dark:text-amber-400")}> / {max}</span> : undefined} />
      {max !== undefined && (
        <p className={cn("text-[12px] sm:col-span-3", full ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
          {full ? `${titles[1]} is full (${max}). Move one back to make room.` : `${room} more can be ${titles[1].toLowerCase()}.`}
        </p>
      )}
      {name && chosen.map((v) => <input key={v} type="hidden" name={name} value={v} disabled={disabled} />)}
      {announce && (
        <span role="status" aria-live="polite" className="sr-only">
          {spoken}
        </span>
      )}
    </div>
  );
}
