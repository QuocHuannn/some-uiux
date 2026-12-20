"use client";
/** @registry name="icon-picker" type="ui" title="Icon Picker" description="Choose an icon for a project, a label or a shortcut: a field that opens a searchable grid (by name and by meaning: money finds coins and wallet) in groups, with recently used icons on top, a preview row naming the icon under focus, full arrow-key movement across groups, and Clear. Ships a curated set of about 200 icons; pass your own set the same way." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/icon-picker.tsx and registry/default/lib/icon-picker-utils.ts @e12e427: search with synonyms, grouped grid, recent icons, roving arrow-key focus across sections. Rebuilt on the kit Popover and field look, with a curated statically imported set (no dynamic import of the whole library), a preview row and Clear. */

/**
 * IconPicker: the value is an icon's `name` ("calendar-clock"), or null. The grid is a listbox of eight columns with
 * one cell in the Tab order: the arrow keys move by cell and by row, carrying across group headers, Home and End go to
 * the ends of the row (with Ctrl, of the grid), PageUp and PageDown jump four rows, Enter or Space picks, and typing a
 * letter goes back to the search. Recently picked icons are kept for the session, or in localStorage under `persist`.
 */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SURFACE } from "../field-class";
import { Input } from "../input";
import { Popover } from "../popover";
import { DEFAULT_ICONS, iconLabel, type IconEntry } from "./icon-set";

export { DEFAULT_ICONS, iconLabel, kebabName, type IconEntry } from "./icon-set";

const COLUMNS = 8;
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Icons matching the query by name, label, group or tag; names that start with it come first. */
export function searchIcons(icons: readonly IconEntry[], query: string): IconEntry[] {
  const q = fold(query.trim()).replace(/\s+/g, "-");
  if (!q) return [...icons];
  const words = q.split("-").filter(Boolean);
  const scored: [IconEntry, number][] = [];
  for (const icon of icons) {
    const name = icon.name;
    const hay = fold(`${name} ${icon.label ?? ""} ${icon.group ?? ""} ${(icon.tags ?? []).join(" ")}`);
    let score = -1;
    if (name === q) score = 0;
    else if (name.startsWith(q)) score = 1;
    else if (name.includes(q)) score = 2;
    else if (words.every((w) => hay.includes(w))) score = 3;
    if (score >= 0) scored.push([icon, score]);
  }
  return scored.sort((a, b) => a[1] - b[1]).map(([i]) => i);
}

/** Recent names, newest first, without repeats, capped. */
export function pushRecent(recent: readonly string[], name: string, limit = 16): string[] {
  return [name, ...recent.filter((n) => n !== name)].slice(0, limit);
}

interface Section {
  id: string;
  label: string;
  icons: IconEntry[];
}

export interface IconPickerPanelProps {
  icons?: IconEntry[];
  value?: string | null;
  onSelect: (name: string) => void;
  /** Called with null by Clear. Without it there is no Clear. */
  onClear?: () => void;
  /** localStorage key for recently picked icons. Default: kept for the session only. */
  persist?: string;
  recentLimit?: number;
  /** Grid height in px. Default 264. */
  height?: number;
  autoFocus?: boolean;
  className?: string;
}

const memoryRecent = new Map<string, string[]>();
function readRecent(key: string | undefined): string[] {
  if (!key) return memoryRecent.get("") ?? [];
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function writeRecent(key: string | undefined, list: string[]) {
  if (!key) return void memoryRecent.set("", list);
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Storage full or blocked: the list still works for this session.
  }
}

const SearchGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <circle cx="7" cy="7" r="4.25" />
    <path d="m13 13-2.75-2.75" />
  </svg>
);

/** The grid on its own, for a sidebar or a dialog. */
export function IconPickerPanel({ icons = DEFAULT_ICONS, value, onSelect, onClear, persist, recentLimit = 16, height = 264, autoFocus, className }: IconPickerPanelProps) {
  const base = useId();
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    // Stored recents are only readable in the browser.
    const read = () => setRecent(readRecent(persist));
    read();
  }, [persist]);
  const byName = useMemo(() => new Map(icons.map((i) => [i.name, i])), [icons]);

  const sections = useMemo<Section[]>(() => {
    if (query.trim()) return [{ id: "results", label: "Results", icons: searchIcons(icons, query) }];
    const out: Section[] = [];
    const rec = recent.map((n) => byName.get(n)).filter((i): i is IconEntry => !!i);
    if (rec.length) out.push({ id: "recent", label: "Recent", icons: rec });
    const groups = new Map<string, IconEntry[]>();
    for (const i of icons) {
      const g = i.group ?? "Icons";
      groups.set(g, [...(groups.get(g) ?? []), i]);
    }
    for (const [g, list] of groups) out.push({ id: `g-${g}`, label: g, icons: list });
    return out;
  }, [query, icons, recent, byName]);

  /* Rows across sections, for vertical movement; keys are "section:name". */
  const rows = useMemo(() => sections.flatMap((s) => Array.from({ length: Math.ceil(s.icons.length / COLUMNS) }, (_, r) => s.icons.slice(r * COLUMNS, r * COLUMNS + COLUMNS).map((i) => `${s.id}:${i.name}`))), [sections]);
  const flat = useMemo(() => rows.flat(), [rows]);
  const [active, setActive] = useState<string | null>(null);
  const valueKey = value ? flat.find((k) => k.endsWith(`:${value}`) && !k.startsWith("recent:")) : undefined;
  const current = active && flat.includes(active) ? active : (valueKey ?? flat[0] ?? null);
  const shown = current ? byName.get(current.slice(current.indexOf(":") + 1)) : undefined;
  const grid = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);

  const focusKey = (key: string | undefined) => {
    if (!key) return;
    setActive(key);
    const el = grid.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`);
    el?.focus();
    el?.scrollIntoView({ block: "nearest" });
  };

  const pick = (name: string) => {
    const next = pushRecent(recent, name, recentLimit);
    setRecent(next);
    writeRecent(persist, next);
    onSelect(name);
  };

  const onGridKey = (e: KeyboardEvent<HTMLDivElement>, key: string) => {
    const r = rows.findIndex((row) => row.includes(key));
    const c = rows[r]!.indexOf(key);
    const k = e.key;
    let to: string | undefined;
    if (k === "ArrowRight") to = flat[Math.min(flat.indexOf(key) + 1, flat.length - 1)];
    else if (k === "ArrowLeft") to = flat[Math.max(flat.indexOf(key) - 1, 0)];
    else if (k === "ArrowDown" || k === "PageDown") {
      const row = rows[Math.min(r + (k === "PageDown" ? 4 : 1), rows.length - 1)]!;
      to = row[Math.min(c, row.length - 1)];
    } else if (k === "ArrowUp" || k === "PageUp") {
      if (k === "ArrowUp" && r === 0) {
        e.preventDefault();
        return search.current?.focus();
      }
      const row = rows[Math.max(r - (k === "PageUp" ? 4 : 1), 0)]!;
      to = row[Math.min(c, row.length - 1)];
    } else if (k === "Home") to = e.ctrlKey || e.metaKey ? flat[0] : rows[r]![0];
    else if (k === "End") to = e.ctrlKey || e.metaKey ? flat[flat.length - 1] : rows[r]![rows[r]!.length - 1];
    else if (k === "Enter" || k === " ") {
      e.preventDefault();
      return pick(key.slice(key.indexOf(":") + 1));
    } else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && /\S/.test(k)) {
      // Typing goes back to the search with the letter.
      e.preventDefault();
      setQuery((q) => q + k);
      search.current?.focus();
      return;
    }
    if (to !== undefined) {
      e.preventDefault();
      focusKey(to);
    }
  };

  const count = query.trim() ? sections[0]!.icons.length : null;
  return (
    <div className={cn("grid w-[min(20.5rem,calc(100vw-16px))] min-w-0 gap-0 text-[13px]", className)}>
      <div className="p-2 pb-1.5">
        <Input
          ref={search}
          size="sm"
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          icon={<SearchGlyph />}
          aria-label="Search icons"
          aria-controls={`${base}-grid`}
          placeholder="Search icons, e.g. money, deploy"
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              focusKey(current ?? flat[0]);
            } else if (e.key === "Enter") {
              e.preventDefault();
              const first = sections[0]?.icons[0];
              if (query.trim() && first) pick(first.name);
            }
          }}
        />
      </div>
      <p aria-live="polite" className="sr-only">
        {count === null ? "" : count === 0 ? "No icons match." : `${count} icon${count === 1 ? "" : "s"}.`}
      </p>
      <div ref={grid} id={`${base}-grid`} role="listbox" aria-label="Icons" style={{ height }} className="relative overflow-y-auto overscroll-contain px-2 pb-2">
        {flat.length === 0 && <p className="grid h-full place-items-center px-6 text-center text-[12.5px] text-muted-foreground">No icon matches “{query.trim()}”. Try a meaning, like money, alert or deploy.</p>}
        {sections.map((s) => (
          <div key={s.id} role="group" aria-labelledby={`${base}-${s.id}`}>
            <div id={`${base}-${s.id}`} className="sticky top-0 z-10 bg-popover/95 py-1.5 text-[11.5px] font-medium text-muted-foreground backdrop-blur-sm">
              {s.label}
            </div>
            <div className="grid grid-cols-8 gap-0.5">
              {s.icons.map((icon) => {
                const key = `${s.id}:${icon.name}`;
                const Icon = icon.icon;
                const selected = icon.name === value;
                const label = icon.label ?? iconLabel(icon.name);
                return (
                  <div
                    key={key}
                    data-key={key}
                    role="option"
                    aria-selected={selected}
                    aria-label={label}
                    title={label}
                    tabIndex={key === current ? 0 : -1}
                    onFocus={() => setActive(key)}
                    onMouseEnter={() => setActive(key)}
                    onClick={() => pick(icon.name)}
                    onKeyDown={(e) => onGridKey(e, key)}
                    className={cn(
                      "grid aspect-square cursor-pointer place-items-center rounded-[8px] text-foreground/85 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground",
                      selected && "bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary)_45%,transparent)]",
                      "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="flex min-h-11 min-w-0 items-center gap-2.5 border-t px-3 py-2">
        {shown ? (
          <>
            <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-[8px] bg-muted">
              <shown.icon className="size-4" strokeWidth={1.75} />
            </span>
            <span className="grid min-w-0 flex-1">
              <span className="truncate text-[12.5px] font-medium">{shown.label ?? iconLabel(shown.name)}</span>
              <span className="truncate font-mono text-[11px] text-muted-foreground">{shown.name}</span>
            </span>
          </>
        ) : (
          <span className="flex-1 text-[12px] text-muted-foreground">Nothing to preview.</span>
        )}
        {onClear && value && (
          <button type="button" onClick={onClear} className={cn("h-7 flex-none cursor-pointer rounded-[8px] px-2.5 text-[12.5px] text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground", focusRing)}>
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

export interface IconPickerProps extends Omit<IconPickerPanelProps, "onSelect" | "onClear" | "value" | "autoFocus" | "className"> {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (name: string | null) => void;
  /** Offer Clear in the panel. Default true. */
  clearable?: boolean;
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  invalid?: boolean;
  /** Id of the trigger, for a <label for> or FormField. */
  id?: string;
  /** Submits the icon name through a hidden input. */
  name?: string;
  className?: string;
  /** Content of the trigger instead of the icon and its name (an icon-only button, say). */
  trigger?: ReactNode;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
}

const SIZE = {
  sm: "h-7 gap-1.5 rounded-[8px] px-2 text-[12.5px] pointer-coarse:h-9",
  md: "h-8 gap-2 rounded-[9px] px-2.5 text-[13.5px] pointer-coarse:h-10",
  lg: "h-9 gap-2 rounded-[10px] px-3 text-sm pointer-coarse:h-11",
} as const;

/** A field that shows the chosen icon and opens the grid in a popover. */
export function IconPicker({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  clearable = true,
  placeholder = "Choose an icon",
  size = "md",
  disabled,
  invalid,
  id,
  name,
  className,
  trigger,
  icons = DEFAULT_ICONS,
  "aria-label": ariaLabel,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  ...panel
}: IconPickerProps) {
  const [own, setOwn] = useState<string | null>(defaultValue);
  const value = valueProp !== undefined ? valueProp : own;
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const chosen = value ? icons.find((i) => i.name === value) : undefined;
  const bad = invalid || ariaInvalid === true || ariaInvalid === "true";

  const set = (next: string | null) => {
    if (valueProp === undefined) setOwn(next);
    onValueChange?.(next);
    setOpen(false);
    requestAnimationFrame(() => button.current?.focus());
  };

  const chosenLabel = chosen ? (chosen.label ?? iconLabel(chosen.name)) : null;
  const valueId = useId();
  const custom = !!trigger;
  // A <label for> (FormField) would replace the button's text as its name: read both, so the chosen icon is heard.
  const [labelledBy, setLabelledBy] = useState<string | undefined>(undefined);
  useEffect(() => {
    const read = () => setLabelledBy(id && !ariaLabel && !custom && document.getElementById(`${id}-label`) ? `${id}-label ${valueId}` : undefined);
    read();
  }, [id, ariaLabel, valueId, custom]);
  return (
    <span className={cn("inline-grid min-w-0", className)}>
      <Popover
        open={open}
        onOpenChange={setOpen}
        align="start"
        aria-label="Choose an icon"
        className="p-0"
        trigger={
          <button
            ref={button}
            id={id}
            type="button"
            disabled={disabled}
            role="combobox"
            aria-haspopup="dialog"
            aria-expanded={open}
            // Popover replaces this with its panel id while open.
            aria-controls={undefined}
            // A combobox takes no name from its content: with no aria-label and no id for a <label for>, it still says what it holds.
            aria-label={ariaLabel ? `${ariaLabel}: ${chosenLabel ?? "none"}` : !id ? `Icon: ${chosenLabel ?? "none"}` : undefined}
            aria-labelledby={labelledBy}
            aria-describedby={describedBy}
            aria-invalid={bad || undefined}
            className={cn(
              "inline-flex w-full min-w-0 cursor-pointer items-center text-left outline-none disabled:cursor-not-allowed disabled:opacity-50",
              SURFACE,
              "focus-visible:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)]",
              "data-[invalid]:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)] aria-invalid:shadow-[0_0_0_1px_rgb(239_68_68/0.6),0_0_0_4px_rgb(239_68_68/0.12)]",
              SIZE[size],
            )}
          >
            {trigger ?? (
              <>
                <span aria-hidden="true" className={cn("grid size-5 flex-none place-items-center rounded-[6px]", chosen ? "bg-muted text-foreground" : "border border-dashed border-[color-mix(in_srgb,var(--foreground)_25%,transparent)]")}>
                  {chosen && <chosen.icon className="size-3.5" strokeWidth={1.9} />}
                </span>
                <span id={valueId} className={cn("min-w-0 flex-1 truncate", !chosen && "text-muted-foreground")}>{chosenLabel ?? placeholder}</span>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 flex-none text-muted-foreground">
                  <path d="m5 6.5 3-3 3 3M5 9.5l3 3 3-3" />
                </svg>
              </>
            )}
          </button>
        }
      >
        {open && <IconPickerPanel {...panel} icons={icons} value={value} onSelect={(n) => set(n)} onClear={clearable ? () => set(null) : undefined} />}
      </Popover>
      {name && <input type="hidden" name={name} value={value ?? ""} disabled={disabled} />}
    </span>
  );
}
