"use client";
/** @registry name="multi-select" type="ui" title="Multi Select" description="Pick several values from a list while the field stays one line: the first picks show as chips that open their slot on a spring, the rest roll into a +N count, with select all, clear, an optional limit, search for long lists, groups, and hidden inputs for forms. Works inside Form Field." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/multi-select/multi-select.tsx via https://uiarc.dev/r/multi-select.json (fetched 2026-12-15).

/**
 * MultiSelect: a one-line field that opens a checklist under it. The field shows the first `maxVisible` picks as
 * chips; each chip sits in a slot whose width opens and closes on the glide curve, so its neighbours travel with it,
 * and the rest roll into a "+N" count (lib Odometer). Focus stays on the field (or on the search field in the panel)
 * and the active option is announced through aria-activedescendant, the listbox model for several values: arrows,
 * Home, End, PageUp, PageDown and type-ahead move, Enter or Space toggles, Ctrl or Cmd+A picks all, Escape closes,
 * Backspace on the closed field removes the last pick. Inside a Form Field it takes the field's id, label,
 * description, invalid and disabled state from useFormField.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/some-uiux/utils";
import { MOTION, MotionStyle, Odometer, useMotionList } from "@/lib/some-uiux/motion";
import { SURFACE } from "../field-class";
import { useFormField } from "../form-field/form-field";
import { FLOAT_FADE, FLOAT_SPRING, FLOAT_SURFACE, openedBy, useFloating } from "../use-floating";

export interface MultiSelectOption {
  value: string;
  label: string;
  /** A second, muted line under the label. */
  description?: string;
  /** Options with the same group are listed together under a small header. */
  group?: string;
  /** Extra words that match the search without being shown. */
  keywords?: string;
  disabled?: boolean;
}

export interface MultiSelectProps {
  /** Visible label. Leave it out inside a Form Field, which brings its own. */
  label?: string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  options: MultiSelectOption[];
  value?: string[];
  defaultValue?: string[];
  /** The picks, always in the options' order. */
  onValueChange?: (value: string[]) => void;
  /** Muted field text while nothing is picked. Default "Select options". */
  placeholder?: string;
  /** A muted line under the field (outside a Form Field). */
  description?: ReactNode;
  /** Picks shown as chips before the rest roll into +N. Default 2. */
  maxVisible?: number;
  /** Most that can be picked; further picks are refused and announced, and Select all is hidden. */
  max?: number;
  /** A Select all row at the top of the list. A string sets its text. Default true. */
  selectAll?: boolean | string;
  /** A search field at the top of the panel. "auto" (default) turns it on above ten options. */
  searchable?: boolean | "auto";
  /** Shown when the search matches nothing. Default: No matches for "query". */
  emptyText?: ReactNode;
  /** 28, 32 or 36px tall (36, 40, 44 on touch), like Input. Default "md". */
  size?: "sm" | "md" | "lg";
  /** Submits each pick with a form, one hidden input per value. */
  name?: string;
  disabled?: boolean;
  invalid?: boolean;
  /** Id of the field, so a <label htmlFor> or Form Field can point at it. */
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
  className?: string;
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const ALL = "\u0000all";
const PAGE = 8;

/** Options whose label, description or keywords contain `query`, ignoring case and accents. */
export function searchOptions(options: MultiSelectOption[], query: string) {
  const q = fold(query.trim());
  return q ? options.filter((o) => fold(`${o.label} ${o.description ?? ""} ${o.keywords ?? ""}`).includes(q)) : options;
}

/** The value after toggling `v`, kept in the options' order. */
export function togglePick(options: MultiSelectOption[], value: string[], v: string): string[] {
  const on = value.includes(v);
  return options.filter((o) => (o.value === v ? !on : value.includes(o.value))).map((o) => o.value);
}

const SIZE = {
  sm: { field: "min-h-7 rounded-[8px] py-[3px] pl-1 text-[12.5px] pointer-coarse:min-h-9", chip: "h-5 text-[11.5px]", pad: "pl-1.5" },
  md: { field: "min-h-8 rounded-[9px] py-[5px] pl-1.5 text-[13.5px] pointer-coarse:min-h-10", chip: "h-[22px] text-[12px]", pad: "pl-1.5" },
  lg: { field: "min-h-9 rounded-[10px] py-[6px] pl-2 text-sm pointer-coarse:min-h-11", chip: "h-6 text-[12.5px]", pad: "pl-1.5" },
};

const Chevron = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
    <path d="M4.5 6.5 8 10l3.5-3.5" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden className="size-3">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);
const SearchGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden className="size-3.5 flex-none text-muted-foreground">
    <circle cx="7.25" cy="7.25" r="4.25" />
    <path d="m10.5 10.5 3 3" />
  </svg>
);

/** The checkbox drawn on each row: the check writes itself when picked; Select all shows a dash while some are picked. */
function Box({ state, draw = true }: { state: "on" | "off" | "mixed"; draw?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-4 flex-none place-items-center rounded-[5px] transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)",
        state === "off"
          ? "bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_24%,transparent),0_1px_1px_rgb(0_0_0/0.05)]"
          : "bg-[color:var(--su-accent,var(--primary))] text-[color:var(--su-accent-foreground,var(--primary-foreground))] shadow-[0_0_0_1px_var(--su-accent,var(--primary))]",
      )}
    >
      {state === "on" && (
        <svg key="on" data-su-m={draw ? "draw" : undefined} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-3">
          <path className="su-m-stroke" pathLength={1} d="M2.5 6.25 5 8.5l4.5-5" />
        </svg>
      )}
      {state === "mixed" && (
        <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-3">
          <path d="M3 6h6" />
        </svg>
      )}
    </span>
  );
}

type Slot = { key: string; label: string; more?: number };

/**
 * Several values from a list in a one-line field. Controlled (`value`) or not (`defaultValue`).
 */
export function MultiSelect({
  label,
  hideLabel = false,
  options,
  value,
  defaultValue = [],
  onValueChange,
  placeholder = "Select options",
  description,
  maxVisible = 2,
  max,
  selectAll = true,
  searchable = "auto",
  emptyText,
  size = "md",
  name,
  disabled: disabledProp = false,
  invalid: invalidProp = false,
  id: idProp,
  "aria-describedby": describedByProp,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  className,
}: MultiSelectProps) {
  const field = useFormField();
  const uid = useId();
  const triggerId = idProp ?? field?.id ?? `${uid}-field`;
  // Inside a Form Field the label is the field's; otherwise our own.
  const labelId = label ? `${uid}-label` : field ? `${triggerId}-label` : undefined;
  const valueId = `${uid}-value`;
  const descId = description && !field ? `${uid}-desc` : undefined;
  const listId = `${uid}-list`;
  const optionId = (v: string) => `${uid}-o-${v === ALL ? "all" : options.findIndex((o) => o.value === v)}`;
  const disabled = disabledProp || !!field?.disabled;
  const invalid = invalidProp || ariaInvalid === true || ariaInvalid === "true" || !!field?.["aria-invalid"];
  const required = ariaRequired === true || ariaRequired === "true" || !!field?.["aria-required"];
  const describedBy = [describedByProp ?? field?.["aria-describedby"], descId].filter(Boolean).join(" ") || undefined;

  const [own, setOwn] = useState(defaultValue);
  const picked = value ?? own;
  const pickedSet = useMemo(() => new Set(picked), [picked]);
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const full = max !== undefined && picked.length >= max;

  const [open, setOpen] = useState(false);
  const [via, setVia] = useState<"pointer" | "key">("key");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [note, setNote] = useState("");
  // Rows already picked when the panel opens show their check at once; only a pick made now draws it.
  const [still, setStill] = useState<ReadonlySet<string>>(() => new Set());
  const canSearch = searchable === "auto" ? options.length > 10 : searchable;
  const showAll = !!selectAll && max === undefined;

  const shown = useMemo(() => searchOptions(options, query), [options, query]);
  const groups = useMemo(() => {
    const loose: MultiSelectOption[] = [];
    const named = new Map<string, MultiSelectOption[]>();
    for (const o of shown) {
      if (o.group === undefined) loose.push(o);
      else named.set(o.group, [...(named.get(o.group) ?? []), o]);
    }
    return [...(loose.length ? [{ group: undefined as string | undefined, options: loose }] : []), ...[...named].map(([group, opts]) => ({ group: group as string | undefined, options: opts }))];
  }, [shown]);
  const ordered = useMemo(() => groups.flatMap((g) => g.options), [groups]);
  const enabledAll = options.filter((o) => !o.disabled);
  const allOn = enabledAll.length > 0 && enabledAll.every((o) => pickedSet.has(o.value));
  const someOn = enabledAll.some((o) => pickedSet.has(o.value));
  const nav = useMemo(() => [...(showAll && !query.trim() ? [ALL] : []), ...ordered.filter((o) => !o.disabled).map((o) => o.value)], [showAll, query, ordered]);
  const current = active !== null && nav.includes(active) ? active : (nav[0] ?? null);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const { floatingRef, style, portalHost, ready, closing, placement } = useFloating<HTMLButtonElement, HTMLDivElement>({ open, side: "bottom", align: "start", offset: 6, matchWidth: true, anchor: () => triggerRef.current });

  const commit = (next: string[]) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const toggle = (v: string) => {
    if (disabled) return;
    if (v === ALL) {
      // Select all picks every enabled option; when they are all picked it clears them (disabled picks stay).
      const enabled = new Set(enabledAll.map((o) => o.value));
      commit(allOn ? picked.filter((p) => !enabled.has(p)) : options.filter((o) => pickedSet.has(o.value) || enabled.has(o.value)).map((o) => o.value));
      if (allOn) setStill(new Set());
      setNote(allOn ? "Cleared all" : `All ${enabledAll.length} selected`);
      return;
    }
    const o = options.find((x) => x.value === v);
    if (!o || o.disabled) return;
    if (!pickedSet.has(v) && full) {
      setNote(`Up to ${max}. Remove one to add ${o.label}.`);
      return;
    }
    setNote("");
    if (pickedSet.has(v) && still.has(v)) setStill(new Set([...still].filter((x) => x !== v)));
    commit(togglePick(options, picked, v));
  };
  const clear = () => {
    commit(picked.filter((v) => options.find((o) => o.value === v)?.disabled));
    setNote("Selection cleared");
    triggerRef.current?.focus();
  };

  const openList = (how: "pointer" | "key", focus?: string | null) => {
    if (disabled || open) return;
    setVia(how);
    setQuery("");
    setActive(focus !== undefined ? focus : (picked.find((v) => !options.find((o) => o.value === v)?.disabled) ?? null));
    setNote("");
    setStill(new Set(picked));
    setOpen(true);
  };
  const close = (restore: boolean) => {
    setOpen(false);
    if (restore) triggerRef.current?.focus();
  };

  // Focus the search field once the panel is placed.
  useEffect(() => {
    if (open && ready && canSearch) inputRef.current?.focus({ preventScroll: true });
  }, [open, ready, canSearch]);

  // A press outside the field and the panel closes it.
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!rootRef.current?.contains(t) && !floatingRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open, floatingRef]);

  // Keep the active row in view.
  useLayoutEffect(() => {
    if (!open || !current) return;
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>(`[id="${CSS.escape(optionId(current))}"]`);
    if (!list || !row) return;
    if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop - 4;
    else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight + 4;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, open, ready]);

  const typeahead = useRef({ buffer: "", at: 0 });
  const typeTo = (char: string) => {
    const now = performance.now();
    const t = typeahead.current;
    t.buffer = now - t.at > 600 ? char : t.buffer + char;
    t.at = now;
    const text = fold(t.buffer);
    const repeated = [...text].every((c) => c === text[0]);
    const search = repeated ? text[0]! : text;
    const pool = nav.filter((v) => v !== ALL);
    const at = pool.indexOf(current ?? "");
    const offset = repeated || text.length === 1 ? 1 : 0;
    return [...pool.slice(at + offset), ...pool.slice(0, at + offset)].find((v) => fold(labelOf(v)).startsWith(search));
  };

  const onKey = (e: ReactKeyboardEvent<HTMLElement>, fromInput: boolean) => {
    const { key } = e;
    if (disabled) return;
    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp" || key === "Enter" || key === " ") {
        e.preventDefault();
        openList("key", key === "ArrowUp" ? (nav[nav.length - 1] ?? null) : undefined);
      } else if (key === "Backspace" && picked.length) {
        e.preventDefault();
        const last = [...picked].reverse().find((v) => !options.find((o) => o.value === v)?.disabled);
        if (last) {
          commit(picked.filter((v) => v !== last));
          setNote(`Removed ${labelOf(last)}`);
        }
      }
      return;
    }
    const at = current ? nav.indexOf(current) : -1;
    const move = (i: number) => {
      e.preventDefault();
      const v = nav[Math.max(0, Math.min(nav.length - 1, i))];
      if (v !== undefined) setActive(v);
    };
    const caret = fromInput && query.length > 0;
    if ((e.metaKey || e.ctrlKey) && key.toLowerCase() === "a" && showAll && !caret) {
      e.preventDefault();
      toggle(ALL);
      return;
    }
    switch (key) {
      case "ArrowDown":
        return move(at + 1);
      case "ArrowUp":
        return move(at - 1);
      case "PageDown":
        return move(at + PAGE);
      case "PageUp":
        return move(at - PAGE);
      case "Home":
        if (!caret) move(0);
        return;
      case "End":
        if (!caret) move(nav.length - 1);
        return;
      case "Enter":
        e.preventDefault();
        if (current) toggle(current);
        return;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        close(true);
        return;
      case "Tab":
        setOpen(false);
        if (fromInput) {
          // Leave from the field, as if the panel were never in the way.
          e.preventDefault();
          triggerRef.current?.focus();
        }
        return;
    }
    if (fromInput) return;
    if (key === " ") {
      e.preventDefault();
      if (current) toggle(current);
      return;
    }
    if (key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      const hit = typeTo(key);
      if (hit) setActive(hit);
    }
  };

  /* ── The field's chips ── */
  const chipSlots: Slot[] = picked.slice(0, maxVisible).map((v) => ({ key: v, label: labelOf(v) }));
  const more = Math.max(0, picked.length - chipSlots.length);
  const slots: Slot[] = more > 0 ? [...chipSlots, { key: "\u0000more", label: "", more }] : chipSlots;
  const rows = useMotionList(slots, (s) => s.key);
  const summary = picked.length ? picked.map(labelOf).join(", ") : placeholder;
  const countText = `${picked.length} selected`;

  return (
    <div ref={rootRef} className={cn("grid min-w-0 gap-1.5", className)}>
      <MotionStyle />
      {label && (
        <label id={labelId} htmlFor={triggerId} className={cn(hideLabel ? "sr-only" : "text-[13px] font-medium", disabled && "text-muted-foreground")}>
          {label}
          {required && (
            <span aria-hidden className="ml-0.5 text-red-600 dark:text-red-400">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative min-w-0">
        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-labelledby={[labelId, valueId].filter(Boolean).join(" ")}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          aria-required={required || undefined}
          aria-activedescendant={open && !canSearch && current ? optionId(current) : undefined}
          disabled={disabled}
          onClick={(e) => (open ? close(false) : openList(openedBy(e)))}
          onKeyDown={(e) => onKey(e, false)}
          className={cn(
            "flex w-full min-w-0 cursor-pointer items-center text-left outline-none",
            SURFACE,
            SIZE[size].field,
            picked.length ? "pr-[58px]" : "pr-8",
            "focus-visible:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
            "aria-invalid:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)] aria-invalid:focus-visible:shadow-[0_0_0_1.5px_rgb(239_68_68/0.95),0_0_0_4px_rgb(239_68_68/0.3)]",
            "not-disabled:hover:bg-[color-mix(in_srgb,var(--foreground)_3%,var(--card))] aria-expanded:bg-[color-mix(in_srgb,var(--foreground)_3%,var(--card))]",
            "disabled:cursor-not-allowed disabled:opacity-50",
          )}
        >
          <span id={valueId} className="sr-only">
            {picked.length ? `${summary}, ${countText}` : summary}
          </span>
          <span aria-hidden className="relative flex min-h-[22px] min-w-0 flex-1 items-center overflow-hidden">
            {rows.map((r) => (
              <span
                key={r.key}
                data-exiting={r.exiting || undefined}
                className={cn(
                  "inline-grid min-w-0 grid-cols-[1fr] transition-[grid-template-columns,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) data-exiting:grid-cols-[0fr] data-exiting:opacity-0 motion-reduce:transition-none",
                  r.item.more !== undefined ? "flex-none" : "shrink",
                  r.entering && !r.exiting && "animate-[su-multi-select-slot_var(--su-dur-glide)_var(--su-ease-glide)_backwards] motion-reduce:animate-none",
                )}
              >
                <span className="min-w-0 overflow-hidden">
                  <span
                    data-su-m={r.entering && !r.exiting ? "pop" : undefined}
                    className={cn(
                      "mr-1 inline-flex max-w-36 min-w-0 items-center rounded-full bg-muted px-2 text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_6%,transparent)]",
                      SIZE[size].chip,
                      r.item.more !== undefined && "text-muted-foreground tabular-nums",
                    )}
                  >
                    {r.item.more !== undefined ? (
                      <>
                        +<Odometer value={r.item.more} ms={MOTION.slow} />
                      </>
                    ) : (
                      <span className="truncate">{r.item.label}</span>
                    )}
                  </span>
                </span>
              </span>
            ))}
            {!picked.length && <span className={cn("absolute inset-y-0 left-0 flex items-center truncate text-muted-foreground", SIZE[size].pad)}>{placeholder}</span>}
          </span>
          <span aria-hidden className={cn("pointer-events-none absolute top-1/2 right-2.5 grid -translate-y-1/2 place-items-center text-muted-foreground transition-[rotate] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none", open && "rotate-180")}>
            <Chevron />
          </span>
        </button>
        {picked.length > 0 && !disabled && (
          <button
            type="button"
            aria-label={label ? `Clear ${label.toLowerCase()}` : "Clear selection"}
            onClick={clear}
            data-su-m="pop"
            className="absolute top-1/2 right-7 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring focus-visible:outline-solid pointer-coarse:size-7"
          >
            <Cross />
          </button>
        )}
      </div>
      {description && !field && (
        <p id={descId} className="m-0 text-[12px] text-muted-foreground">
          {description}
        </p>
      )}
      {name && picked.map((v) => <input key={v} type="hidden" name={name} value={v} disabled={disabled} />)}
      <span className="sr-only" role="status" aria-live="polite">
        {note}
      </span>

      {portalHost &&
        createPortal(
          <div
            ref={floatingRef}
            data-state={closing ? "closed" : "open"}
            data-side={placement}
            data-su-via={via}
            style={style}
            className={cn("z-[60] flex min-w-56 flex-col overflow-hidden", FLOAT_SURFACE, FLOAT_FADE, FLOAT_SPRING)}
          >
            {canSearch && (
              <div className="flex flex-none items-center gap-2 border-b border-[color-mix(in_srgb,var(--foreground)_9%,transparent)] px-3">
                <SearchGlyph />
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-label={`Search ${(label ?? "options").toLowerCase()}`}
                  aria-expanded={open}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={current ? optionId(current) : undefined}
                  value={query}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Search"
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(null);
                    const n = searchOptions(options, e.target.value).length;
                    setNote(e.target.value.trim() ? (n ? `${n} ${n === 1 ? "option" : "options"}` : "No matches") : "");
                  }}
                  onKeyDown={(e) => onKey(e, true)}
                  className="h-9 min-w-0 flex-1 border-0 bg-transparent p-0 text-[16px] outline-none placeholder:text-muted-foreground sm:text-[13px]"
                />
              </div>
            )}
            <div ref={listRef} id={listId} role="listbox" aria-multiselectable="true" aria-labelledby={labelId} aria-label={labelId ? undefined : "Options"} className="relative grid max-h-72 min-h-0 gap-px overflow-y-auto overscroll-contain p-1">
              {showAll && !query.trim() && (
                <div
                  id={optionId(ALL)}
                  role="option"
                  aria-selected={allOn}
                  aria-label={`${typeof selectAll === "string" ? selectAll : "Select all"}, ${countText}`}
                  data-active={current === ALL || undefined}
                  onPointerMove={(e) => e.pointerType === "mouse" && current !== ALL && setActive(ALL)}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => toggle(ALL)}
                  className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-[13px] font-medium select-none data-active:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] pointer-coarse:min-h-10"
                >
                  <Box state={allOn ? "on" : someOn ? "mixed" : "off"} draw={false} />
                  <span className="min-w-0 flex-1 truncate">{typeof selectAll === "string" ? selectAll : "Select all"}</span>
                  <span className="flex-none text-[12px] font-normal text-muted-foreground tabular-nums">
                    {picked.length}/{options.length}
                  </span>
                </div>
              )}
              {groups.map((g) => {
                const rowsOf = g.options.map((o) => {
                  const on = pickedSet.has(o.value);
                  const blocked = !!o.disabled || (full && !on);
                  return (
                    <div
                      key={o.value}
                      id={optionId(o.value)}
                      role="option"
                      aria-selected={on}
                      aria-disabled={blocked || undefined}
                      data-active={current === o.value || undefined}
                      onPointerMove={(e) => e.pointerType === "mouse" && !blocked && current !== o.value && setActive(o.value)}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => toggle(o.value)}
                      className={cn(
                        "flex min-h-8 cursor-pointer items-start gap-2.5 rounded-[8px] px-2 py-1.5 text-[13px] select-none data-active:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] pointer-coarse:min-h-10",
                        blocked && "cursor-not-allowed opacity-50",
                      )}
                    >
                      <span className="pt-0.5">
                        <Box state={on ? "on" : "off"} draw={!still.has(o.value)} />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="break-words">{o.label}</span>
                        {o.description && <span className="text-[12px] text-muted-foreground">{o.description}</span>}
                      </span>
                    </div>
                  );
                });
                return g.group ? (
                  <div key={g.group} role="group" aria-label={g.group} className="grid gap-px">
                    <div role="presentation" className="px-2 pt-2 pb-1 text-[11.5px] font-medium text-muted-foreground">
                      {g.group}
                    </div>
                    {rowsOf}
                  </div>
                ) : (
                  <div key="loose" role="presentation" className="grid gap-px">
                    {rowsOf}
                  </div>
                );
              })}
              {shown.length === 0 && <p className="m-0 px-2 py-2.5 text-[13px] break-words text-muted-foreground">{emptyText ?? `No matches for “${query.trim()}”`}</p>}
            </div>
            {max !== undefined && (
              <p className={cn("m-0 flex-none border-t border-[color-mix(in_srgb,var(--foreground)_9%,transparent)] px-3 py-2 text-[12px] tabular-nums", full ? "text-foreground" : "text-muted-foreground")}>
                {picked.length} of {max} chosen
              </p>
            )}
          </div>,
          portalHost,
        )}
    </div>
  );
}

export default MultiSelect;
