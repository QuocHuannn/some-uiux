"use client";
/** @registry name="align-search" type="ui" title="Align Search" description="A search field with its results under it, where every result slides sideways until the letters you typed stand in one column, right under where you typed them. You read down the column instead of hunting for the match in each line. Arrow keys, Enter, accents, remote results and adding what is not there yet." */
/* Adapted from olioDuan/delulu-ui (MIT, Copyright (c) 2026 delulu-ui) components/align-find.tsx at 6b1967e.
   Rewritten for some-uiux: matches without accents and ranks by word, measures the drawn text, right to left, long names,
   remote results, a chosen value, adding a new one, and CSS transitions that turn midway in place of a motion library. */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, layoutScale } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { SURFACE } from "../field-class";
import { Spinner } from "../spinner";
import { search, type Found } from "./align-search-utils";

export interface AlignSearchOption {
  id: string;
  label: string;
  /** A few quiet words at the far end: a line, a price, a room. */
  detail?: ReactNode;
  disabled?: boolean;
}

export interface AlignSearchProps {
  options: readonly AlignSearchOption[];
  /** What is looked for. Its name for screen readers, and written in front of the typed letters. */
  label: string;
  placeholder?: string;
  /** Id of the chosen option. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string, option: AlignSearchOption) => void;
  /** The typed text. */
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** false: the options already come from a search, so show them all in their order. Default true. */
  filter?: boolean;
  /** Most rows to show. Default 6. */
  limit?: number;
  loading?: boolean;
  /** What went wrong with a remote search. */
  error?: ReactNode;
  /** Shown when nothing has the letters. Default "Nothing has these letters". */
  emptyText?: ReactNode;
  /** Offers to add the typed text when no option has exactly that name. */
  onCreate?: (label: string) => void;
  /** In front of the text to add. Default "Add". */
  createLabel?: string;
  /** Where the column stands, as a share of the width. Default 0.34. */
  column?: number;
  className?: string;
}

const ROW = 40;
const CREATE = "\u0000create";
type Row = Found<AlignSearchOption> & { create?: boolean };

const Glass = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-4 flex-none">
    <circle cx="7" cy="7" r="4.25" />
    <path d="m10.3 10.3 3 3" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4 flex-none">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

const TEXT = "text-[16px] leading-none font-medium tracking-[-0.005em]";
const SLIDE = "transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none";

/** Find one thing in a list by reading down a column. */
export function AlignSearch({
  options,
  label,
  placeholder,
  value,
  defaultValue = null,
  onValueChange,
  query: queryProp,
  defaultQuery = "",
  onQueryChange,
  filter = true,
  limit = 6,
  loading = false,
  error,
  emptyText = "Nothing has these letters",
  onCreate,
  createLabel = "Add",
  column = 0.34,
  className,
}: AlignSearchProps) {
  const id = useId();
  const [ownQuery, setOwnQuery] = useState(defaultQuery);
  const query = queryProp ?? ownQuery;
  const [ownValue, setOwnValue] = useState(defaultValue);
  const chosen = value === undefined ? ownValue : value;
  /** The row the keyboard is on, by id, so it stays on the same thing while the list changes around it. */
  const [activeId, setActiveId] = useState<string | null>(null);
  const text = query.trim();

  const found = useMemo(() => search(options, query, !filter), [options, query, filter]);
  const same = text !== "" && options.some((o) => o.label.trim().toLowerCase() === text.toLowerCase());
  const adding = !!onCreate && text !== "" && !same && !loading && !error;
  const rows: Row[] = error ? [] : found.slice(0, limit);
  if (adding) rows.push({ option: { id: CREATE, label: text }, match: [0, text.length], create: true });
  const usable = rows.filter((r) => !r.option.disabled);
  const active = usable.find((r) => r.option.id === activeId) ?? (text ? usable[0] : undefined);
  const more = found.length - Math.min(found.length, limit);

  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const band = useRef<HTMLSpanElement>(null);
  const typedAs = useRef<HTMLSpanElement>(null);
  const matches = useRef(new Map<string, HTMLSpanElement>());

  // Slide every name by the distance from its near edge to its match. Read all, then write all.
  const align = () => {
    const el = root.current;
    if (!el) return;
    const s = layoutScale(el).x;
    const rtl = getComputedStyle(el).direction === "rtl";
    const jobs = [...matches.current.values()].map((m) => {
      const line = m.parentElement!;
      const [a, b] = [line.getBoundingClientRect(), m.getBoundingClientRect()];
      return { line, by: (rtl ? a.right - b.right : a.left - b.left) / s };
    });
    const typed = (typedAs.current?.getBoundingClientRect().width ?? 0) / s;
    for (const { line, by } of jobs) {
      line.style.transform = Math.abs(by) > 0.01 ? `translateX(${by.toFixed(2)}px)` : "";
      // Fresh rows are put in place; from then on they glide.
      if (!line.dataset.placed) requestAnimationFrame(() => (line.dataset.placed = "1"));
    }
    if (band.current) {
      band.current.style.transform = `scaleX(${typed ? (typed + 8) / 100 : 0})`;
      band.current.style.opacity = typed ? "1" : "0";
    }
  };
  useLayoutEffect(align);
  useEffect(() => {
    let live = true;
    void document.fonts?.ready.then(() => live && align());
    // A page that turns its reading direction round does not draw this again.
    const turned = typeof MutationObserver === "undefined" ? null : new MutationObserver(align);
    turned?.observe(document.documentElement, { attributes: true, attributeFilter: ["dir"] });
    return () => {
      live = false;
      turned?.disconnect();
    };
  }, []);

  const type = (next: string) => {
    if (queryProp === undefined) setOwnQuery(next);
    setActiveId(null);
    onQueryChange?.(next);
  };
  const pick = (row: Row) => {
    if (row.option.disabled) return;
    if (row.create) return onCreate?.(text);
    if (value === undefined) setOwnValue(row.option.id);
    setActiveId(row.option.id);
    onValueChange?.(row.option.id, row.option);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Keys of an input method that is building a letter are its own.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    const at = active ? usable.indexOf(active) : -1;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!usable.length) return;
      e.preventDefault();
      const to = e.key === "ArrowDown" ? (at + 1) % usable.length : at <= 0 ? usable.length - 1 : at - 1;
      setActiveId(usable[to]!.option.id);
    } else if (e.key === "Enter" && active) {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape" && query) {
      e.preventDefault();
      e.stopPropagation();
      type("");
    }
  };

  const status = loading ? "Searching" : error ? "" : text === "" ? "" : found.length === 0 ? (typeof emptyText === "string" ? emptyText : "Nothing found") : `${found.length} found`;
  const optionId = (row: Row) => `${id}-${row.create ? "new" : `o-${row.option.id.replace(/\s/g, "_")}`}`;
  const lead = { width: `${column * 100}%` };
  const slots = Math.max(1, rows.length);

  return (
    <div ref={root} data-slot="align-search" className={cn("relative w-full max-w-lg rounded-2xl border bg-card p-2 text-card-foreground shadow-xs", className)}>
      <div
        className={cn("relative flex h-11 items-center overflow-hidden rounded-xl", SURFACE, "has-[input:focus-visible]:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]")}
        onMouseDown={(e) => {
          if ((e.target as HTMLElement).closest("input, button")) return;
          e.preventDefault();
          field.current?.focus();
        }}
      >
        <span aria-hidden="true" style={lead} className="flex flex-none items-center gap-2 overflow-hidden ps-3 pe-3 text-[13px] text-muted-foreground">
          {loading ? <Spinner label="" className="size-4 flex-none" /> : <Glass />}
          <span className="truncate">{label}</span>
        </span>
        <input
          ref={field}
          role="combobox"
          aria-label={label}
          aria-expanded={rows.length > 0}
          aria-controls={`${id}-list`}
          aria-activedescendant={active ? optionId(active) : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
          value={query}
          placeholder={placeholder}
          onChange={(e) => type(e.target.value)}
          onKeyDown={onKeyDown}
          className={cn(TEXT, "h-full min-w-0 flex-1 bg-transparent pe-10 outline-none placeholder:font-normal placeholder:text-muted-foreground")}
        />
        {/* The typed letters once more, to know how wide they are. */}
        <span ref={typedAs} aria-hidden="true" className={cn(TEXT, "pointer-events-none invisible absolute start-0 top-0 whitespace-pre")}>
          {text}
        </span>
        {query && (
          <button
            type="button"
            aria-label="Clear"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              type("");
              field.current?.focus();
            }}
            className="absolute end-2 grid size-7 cursor-pointer place-items-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className="size-3.5">
              <path d="m4.5 4.5 7 7m0-7-7 7" />
            </svg>
          </button>
        )}
      </div>

      <div className="@container relative mt-2 transition-[height] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ height: slots * ROW }}>
        {/* The column: as wide as what was typed, from the field down to the last row. */}
        {rows.length > 0 && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 end-0 z-0 overflow-hidden" style={{ insetInlineStart: `calc(${column * 100}% - 4px)` }}>
            <span
              ref={band}
              className="block h-full w-[100px] origin-left bg-[color-mix(in_srgb,var(--su-accent,var(--chart-1))_14%,transparent)] opacity-0 forced-color-adjust-none transition-[transform,opacity] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none rtl:origin-right"
            />
          </span>
        )}
        <ul id={`${id}-list`} role="listbox" aria-label={label} aria-busy={loading || undefined} className="absolute inset-0">
          {rows.map((row, i) => {
            const { option, match, create } = row;
            const [from, to] = match;
            const on = row === active;
            const picked = !create && option.id === chosen;
            return (
              <li
                key={option.id}
                id={optionId(row)}
                role="option"
                aria-selected={picked}
                aria-disabled={option.disabled || undefined}
                data-active={on || undefined}
                onMouseDown={(e) => e.preventDefault()}
                onPointerMove={(e) => e.pointerType === "mouse" && !option.disabled && !on && setActiveId(option.id)}
                onClick={() => pick(row)}
                style={{ height: ROW, transform: `translateY(${i * ROW}px)` }}
                className={cn("absolute inset-x-0 top-0 flex items-center rounded-lg", SLIDE, "animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)_70ms_backwards] motion-reduce:animate-none", option.disabled ? "cursor-default opacity-50" : "cursor-pointer")}
              >
                <span aria-hidden="true" className={cn("absolute inset-0 rounded-lg transition-[background-color] duration-(--su-dur-fast)", on && "bg-foreground/[0.06] forced-colors:outline-1 forced-colors:-outline-offset-1 forced-colors:outline-[Highlight] forced-colors:outline-solid")} />
                {/* The name can run past either end; it fades there instead of being cut. */}
                <span className="relative h-full min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_20px,black_calc(100%-20px),transparent)]">
                  <span className={cn("absolute inset-y-0 flex items-center whitespace-pre", TEXT)} style={{ insetInlineStart: `calc(${column} * 100cqw)` }}>
                    <span dir="auto" className={cn("inline-block", "data-[placed]:transition-transform data-[placed]:duration-(--su-dur-glide) data-[placed]:ease-(--su-ease-glide) motion-reduce:transition-none!")} style={{ transitionDelay: `${i * 18}ms` }}>
                      <span className={cn(create && "text-[13px] font-normal", "text-muted-foreground")}>{create ? `${createLabel}  ` : option.label.slice(0, from)}</span>
                      <span
                        ref={(el) => {
                          if (el) matches.current.set(option.id, el);
                          else matches.current.delete(option.id);
                        }}
                        className="text-foreground forced-colors:underline"
                      >
                        {option.label.slice(from, to)}
                      </span>
                      <span className={text ? "text-muted-foreground" : "text-foreground"}>{option.label.slice(to)}</span>
                    </span>
                  </span>
                </span>
                {(option.detail !== undefined || picked) && (
                  <span className="relative flex max-w-[34%] flex-none items-center gap-1.5 pe-3 ps-2 text-[12.5px] text-muted-foreground">
                    <span className="truncate">{option.detail}</span>
                    {picked && (
                      <span className="text-foreground">
                        <Check />
                      </span>
                    )}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {rows.length === 0 && (
          <p className={cn("flex h-full items-center px-3 text-[13px]", error ? STATE_TEXT.failed : "text-muted-foreground")} role={error ? "alert" : undefined}>
            {error ?? (loading ? "Searching…" : emptyText)}
          </p>
        )}
      </div>
      {more > 0 && !error && <p className="px-3 pt-1.5 pb-1 text-[12px] text-muted-foreground tabular-nums">{more} more. Keep typing to narrow it down.</p>}
      <span role="status" className="sr-only">
        {status}
      </span>
    </div>
  );
}

export default AlignSearch;
