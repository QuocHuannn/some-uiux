"use client";
/** @registry name="autocomplete" type="ui" title="Autocomplete" description="A free-text field that suggests as you type: the text is the value, suggestions only help. Matches in bold, groups, a result limit with a count, inline completion of the rest of the word, and loading, error and empty rows for remote search." */

/**
 * Adapted from cosscom/coss (MIT, © 2025 coss.com and Origin UI) apps/ui/registry/default/ui/autocomplete.tsx @30e2d2b,
 * rebuilt without @base-ui on the kit's Input, floating position and list highlight.
 *
 * Autocomplete: unlike Combobox, whatever is typed is the value; the list only offers ways to finish it. The field is
 * a combobox (aria-activedescendant), so focus never leaves it. With `mode="both"` the first suggestion that starts
 * with the typed text fills in the rest, selected, so typing on replaces it and Tab or Enter keeps it; the arrow keys
 * put the highlighted suggestion in the field and Escape puts the typed text back. Pass `filter={false}` when the
 * options already come filtered (a server search) and drive `loading` and `error`.
 */

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Input } from "../input";
import { GlideHighlight, useGlide } from "../menu";
import { Spinner } from "../spinner";
import { FLOAT_FADE, FLOAT_SURFACE, useFloating } from "../use-floating";

/* ── Pure helpers (exported for tests) ── */

export interface AutocompleteOption {
  /** The text put in the field when picked. */
  value: string;
  /** Shown instead of `value` in the list. */
  label?: string;
  /** Muted second line. */
  description?: string;
  /** Options with the same group are listed under a small header. */
  group?: string;
  /** 16px leading glyph. */
  icon?: ReactNode;
  /** Extra words that match but are not shown. */
  keywords?: string;
  disabled?: boolean;
}

export type AutocompleteFilter = "contains" | "startsWith" | ((option: AutocompleteOption, query: string) => boolean);

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/đ/g, "d");
const textOf = (o: AutocompleteOption) => o.label ?? o.value;

/** Options matching `query`: "contains" looks in the label, value and keywords; "startsWith" at the start of any word. Case- and accent-insensitive. */
export function filterSuggestions(options: AutocompleteOption[], query: string, filter: AutocompleteFilter = "contains"): AutocompleteOption[] {
  const q = fold(query.trim());
  if (!q) return options;
  if (typeof filter === "function") return options.filter((o) => filter(o, query));
  return options.filter((o) => {
    const hay = fold(`${textOf(o)} ${o.value} ${o.keywords ?? ""}`);
    return filter === "contains" ? hay.includes(q) : hay.split(/[\s/._-]+/).some((w) => w.startsWith(q)) || hay.startsWith(q);
  });
}

/** The label's [start, end) span that matches `query`, for bolding; null when it does not appear as typed. */
export function matchSpan(label: string, query: string): [number, number] | null {
  const q = fold(query.trim());
  if (!q) return null;
  // fold() keeps one character per character for Latin text, so indices line up; give up when they would not.
  const f = fold(label);
  if (f.length !== label.length) return null;
  const at = f.indexOf(q);
  return at < 0 ? null : [at, at + q.length];
}

/** The first enabled option whose text starts with `typed` and is longer: what inline completion fills in. */
export function completionFor(options: AutocompleteOption[], typed: string): AutocompleteOption | null {
  const q = typed.toLowerCase();
  if (!q) return null;
  return options.find((o) => !o.disabled && textOf(o).toLowerCase().startsWith(q) && textOf(o).length > q.length) ?? null;
}

const AUTO = -2;

function nextEnabled(items: AutocompleteOption[], from: number, dir: 1 | -1): number {
  for (let i = from + dir; i >= 0 && i < items.length; i += dir) if (!items[i]?.disabled) return i;
  return -1;
}

const ClearGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden className="size-3.5">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);

/* ── Autocomplete ── */

export interface AutocompleteProps {
  /** Suggestions; plain strings are shorthand for `{ value }`. */
  options: (AutocompleteOption | string)[];
  /** The text in the field. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** A suggestion was picked (click, Enter). The field already holds its value. */
  onSelect?: (option: AutocompleteOption) => void;
  /** How options match the text. false: show them as given (they come filtered from a search). Default "contains". */
  filter?: AutocompleteFilter | false;
  /** "list" (default): suggestions only. "both": also fills in the rest of the first match, selected, and the arrow keys put the highlighted one in the field. */
  mode?: "list" | "both";
  /** Highlight the first suggestion as you type, so Enter takes it. Default false: Enter submits what you typed. */
  autoHighlight?: boolean;
  /** Open the list on focus, before typing. Default false. */
  openOnFocus?: boolean;
  /** Show at most this many, with "N of M" under them. */
  limit?: number;
  /** A remote search is running: a spinner in the field and a "Searching…" row. */
  loading?: boolean;
  /** A failed search: shown as a row in the list. */
  error?: ReactNode;
  /** Shown when nothing matches typed text. null keeps the list closed instead. Default "No suggestions". */
  emptyText?: ReactNode;
  /** Bold the matched part of each suggestion. Default true. */
  highlightMatch?: boolean;
  /** A clear button once there is text. */
  clearable?: boolean;
  /** Leading glyph inside the field. */
  icon?: ReactNode;
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  /** id of the input, for a <label for> (and Field). */
  id?: string;
  name?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
  ref?: Ref<HTMLInputElement>;
}

export function Autocomplete({
  options: rawOptions,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSelect,
  filter = "contains",
  mode = "list",
  autoHighlight = false,
  openOnFocus = false,
  limit,
  loading = false,
  error,
  emptyText = "No suggestions",
  highlightMatch = true,
  clearable = false,
  icon,
  placeholder,
  size = "md",
  disabled = false,
  readOnly = false,
  invalid,
  id,
  name,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
  ref,
}: AutocompleteProps) {
  const options = useMemo(() => rawOptions.map((o) => (typeof o === "string" ? { value: o } : o)), [rawOptions]);
  const [own, setOwn] = useState(defaultValue);
  const text = valueProp ?? own;
  /** What the person typed (the field can also hold a completion or a highlighted suggestion). */
  const [query, setQuery] = useState(text);
  const [seen, setSeen] = useState(text);
  const [open, setOpen] = useState(false);
  /** Highlighted row; AUTO follows the first enabled match (autoHighlight), also when results arrive later. */
  const [activeRaw, setActive] = useState(-1);
  /** Select from here to the end after the next render (the filled-in part of an inline completion). */
  const selectFrom = useRef<number | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const listEl = useRef<HTMLDivElement>(null);
  const base = useId();
  const inputId = id ?? `${base}-input`;
  const listId = `${base}-list`;
  const optId = (i: number) => `${base}-opt-${i}`;
  const { triggerRef, floatingRef, style, portalHost, ready, closing } = useFloating<HTMLDivElement, HTMLDivElement>({ open, side: "auto", align: "start", offset: 6, matchWidth: true });

  // A value set from outside becomes the query too.
  if (seen !== text) {
    setSeen(text);
    if (!open) setQuery(text);
  }

  const matched = useMemo(() => (filter === false ? options : filterSuggestions(options, query, filter)), [options, query, filter]);
  const shown = limit !== undefined ? matched.slice(0, limit) : matched;
  const groups = useMemo(() => {
    const out: { group?: string; items: AutocompleteOption[] }[] = [];
    for (const o of shown) {
      const g = out.find((x) => x.group === o.group);
      if (g) g.items.push(o);
      else out.push({ group: o.group, items: [o] });
    }
    return out;
  }, [shown]);
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const status = loading ? "loading" : error ? "error" : flat.length === 0 && query.trim() && emptyText !== null ? "empty" : null;
  const showList = open && !disabled && !readOnly && (flat.length > 0 || status !== null);
  const active = activeRaw === AUTO ? nextEnabled(flat, -1, 1) : activeRaw;
  const visibleActive = showList && active < flat.length ? active : -1;

  useLayoutEffect(() => {
    const el = input.current;
    const from = selectFrom.current;
    if (!el || from === null || document.activeElement !== el) return;
    selectFrom.current = null;
    el.setSelectionRange(from, el.value.length);
  });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (floatingRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, floatingRef, triggerRef]);

  const hi = useGlide(listEl, ready && visibleActive >= 0 ? optId(visibleActive) : null, flat);

  const setText = (next: string) => {
    if (valueProp === undefined) setOwn(next);
    setSeen(next);
    if (next !== text) onValueChange?.(next);
  };

  /** True between compositionstart and compositionend (an IME is building a character: CJK, Vietnamese Telex). */
  const composing = useRef(false);

  /** New typed text. `complete` fills in the rest of the first match (never while an IME is composing). */
  const applyTyped = (typed: string, complete: boolean, caretAtEnd: boolean) => {
    setQuery(typed);
    setOpen(true);
    setActive(autoHighlight && typed.trim() ? AUTO : -1);
    const next = filter === false ? options : filterSuggestions(options, typed, filter);
    const fill = mode === "both" && complete && caretAtEnd ? completionFor(next, typed) : null;
    if (fill) {
      selectFrom.current = typed.length;
      setText(typed + textOf(fill).slice(typed.length));
    } else setText(typed);
  };

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const native = e.nativeEvent as InputEvent;
    const deleting = (native.inputType ?? "").startsWith("delete");
    const typed = e.target.value;
    applyTyped(typed, !deleting && !composing.current && !native.isComposing, (e.target.selectionStart ?? 0) === typed.length);
  };

  const pick = (i: number) => {
    const o = flat[i];
    if (!o || o.disabled) return;
    setText(o.value);
    setQuery(o.value);
    setOpen(false);
    setActive(-1);
    onSelect?.(o);
    input.current?.focus();
  };

  /** Move the highlight; in "both" mode the highlighted suggestion fills the field (Escape restores the typed text). */
  const move = (to: number) => {
    setActive(to);
    if (mode !== "both") return;
    const o = flat[to];
    setText(o ? o.value : query);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // Keys that confirm or cancel an IME composition belong to the IME.
    if (disabled || readOnly || composing.current || e.nativeEvent.isComposing || e.keyCode === 229) return;
    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp": {
        e.preventDefault();
        const dir = e.key === "ArrowDown" ? 1 : -1;
        if (!showList) {
          setOpen(true);
          if (!e.altKey) {
            const first = dir === 1 ? nextEnabled(flat, -1, 1) : nextEnabled(flat, flat.length, -1);
            if (first >= 0) move(first);
          }
          return;
        }
        const from = visibleActive < 0 ? (dir === 1 ? -1 : flat.length) : visibleActive;
        const to = nextEnabled(flat, from, dir);
        // Past either end the highlight leaves the list and the typed text comes back.
        return move(to);
      }
      case "Enter":
        if (showList && visibleActive >= 0) {
          e.preventDefault();
          return pick(visibleActive);
        }
        if (mode === "both" && text !== query && input.current && input.current.selectionEnd !== input.current.selectionStart) {
          // Keep a pending inline completion: caret to the end, no submit. Anything else submits the form as usual.
          e.preventDefault();
          input.current.setSelectionRange(text.length, text.length);
          setQuery(text);
          setOpen(false);
        }
        return;
      case "Escape":
        if (showList) {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
          setActive(-1);
          if (mode === "both" && text !== query) setText(query);
        } else if (text) {
          e.preventDefault();
          setText("");
          setQuery("");
        }
        return;
      case "Tab":
        if (text !== query) setQuery(text);
        setOpen(false);
        return;
    }
  };

  const bad = invalid || ariaInvalid === true || ariaInvalid === "true";
  const countText = loading
    ? "Searching…"
    : status === "error"
      ? typeof error === "string"
        ? error
        : "Search failed"
      : !showList || !query.trim()
        ? ""
        : matched.length === 0
          ? "No suggestions"
          : limit !== undefined && matched.length > shown.length
            ? `Showing ${shown.length} of ${matched.length} suggestions`
            : `${matched.length} ${matched.length === 1 ? "suggestion" : "suggestions"}`;

  let index = 0;
  const label = (o: AutocompleteOption) => {
    const t = textOf(o);
    const span = highlightMatch ? matchSpan(t, query) : null;
    if (!span) return t;
    return (
      <>
        {t.slice(0, span[0])}
        <mark className="bg-transparent font-semibold text-foreground">{t.slice(span[0], span[1])}</mark>
        {t.slice(span[1])}
      </>
    );
  };

  const trailing =
    loading || (clearable && text && !disabled && !readOnly) ? (
      <span className="flex items-center gap-0.5">
        {loading && <Spinner label="" className="size-3.5 text-muted-foreground" />}
        {clearable && text && !disabled && !readOnly && (
          <button
            type="button"
            aria-label="Clear"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setText("");
              setQuery("");
              setActive(-1);
              input.current?.focus();
            }}
            className={cn("grid size-6 cursor-pointer place-items-center rounded-[7px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground", focusRing)}
          >
            <ClearGlyph />
          </button>
        )}
      </span>
    ) : undefined;

  return (
    <div ref={triggerRef} data-slot="autocomplete" className={cn("w-full min-w-0", className)}>
      <Input
        ref={(el) => {
          input.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) (ref as { current: HTMLInputElement | null }).current = el;
        }}
        id={inputId}
        name={name}
        size={size}
        icon={icon}
        trailing={trailing}
        role="combobox"
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-required={ariaRequired === true || ariaRequired === "true" || undefined}
        invalid={bad || undefined}
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-autocomplete={mode === "both" ? "both" : "list"}
        aria-activedescendant={ready && visibleActive >= 0 ? optId(visibleActive) : undefined}
        aria-busy={loading || undefined}
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        readOnly={readOnly}
        placeholder={placeholder}
        value={text}
        onChange={onChange}
        onKeyDown={onKeyDown}
        onCompositionStart={() => (composing.current = true)}
        onCompositionEnd={(e) => {
          composing.current = false;
          // The composed text is final now: run the inline completion the composition held back.
          const el = e.currentTarget;
          if (mode === "both") applyTyped(el.value, true, (el.selectionStart ?? 0) === el.value.length);
        }}
        onFocus={() => openOnFocus && setOpen(true)}
        onClick={() => openOnFocus && !open && setOpen(true)}
        onBlur={() => {
          setQuery(text);
          setOpen(false);
          setActive(-1);
        }}
      />
      <span aria-live="polite" className="sr-only">
        {countText}
      </span>
      {portalHost &&
        showList !== false &&
        createPortal(
          <div
            ref={floatingRef}
            data-state={closing ? "closed" : "open"}
            style={style}
            className={cn("z-[60] flex min-w-[180px] flex-col overflow-hidden", FLOAT_SURFACE, FLOAT_FADE)}
          >
            <div
              ref={listEl}
              id={listId}
              role="listbox"
              aria-label={ariaLabel ? `${ariaLabel} suggestions` : "Suggestions"}
              aria-busy={loading || undefined}
              onPointerLeave={() => setActive(-1)}
              className="relative max-h-72 min-h-0 flex-1 overflow-y-auto overscroll-contain p-1"
            >
              <GlideHighlight hi={hi} />
              {status === "loading" && (
                <div className="flex items-center gap-2 px-2.5 py-2 text-[12.5px] text-muted-foreground">
                  <Spinner label="" className="size-3.5" />
                  Searching…
                </div>
              )}
              {status === "error" && <div className="px-2.5 py-2 text-[12.5px] text-red-600 dark:text-red-400">{error}</div>}
              {status === "empty" && <div className="px-2.5 py-5 text-center text-[12.5px] text-muted-foreground">{emptyText}</div>}
              {groups.map((g, gi) => {
                const headId = g.group ? `${base}-g-${gi}` : undefined;
                return (
                  <div key={g.group ?? `_${gi}`} role={g.group ? "group" : undefined} aria-labelledby={headId}>
                    {gi > 0 && <div aria-hidden className="mx-1.5 my-1 h-px bg-border" />}
                    {g.group && (
                      <div id={headId} className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-muted-foreground">
                        {g.group}
                      </div>
                    )}
                    {g.items.map((o) => {
                      const i = index++;
                      return (
                        <div
                          key={`${o.group ?? ""}:${o.value}`}
                          id={optId(i)}
                          role="option"
                          aria-selected={i === visibleActive}
                          aria-disabled={o.disabled || undefined}
                          onPointerMove={() => !o.disabled && active !== i && setActive(i)}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => pick(i)}
                          className={cn(
                            "relative flex min-h-8 items-start gap-2.5 rounded-[8px] px-2.5 py-1.5 leading-5 select-none",
                            o.disabled ? "cursor-default opacity-45" : "cursor-pointer",
                          )}
                        >
                          {o.icon && <span className="mt-0.5 grid size-4 flex-none place-items-center text-muted-foreground [&>svg]:size-full">{o.icon}</span>}
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate">{label(o)}</span>
                            {o.description && <span className="truncate text-[12px] leading-[1.35] text-muted-foreground">{o.description}</span>}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            {limit !== undefined && matched.length > shown.length && (
              <div className="flex-none border-t px-3 py-1.5 text-[12px] text-muted-foreground tabular-nums">
                {shown.length} of {matched.length} · keep typing to narrow
              </div>
            )}
          </div>,
          portalHost,
        )}
    </div>
  );
}

export default Autocomplete;
