"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const FOCUS = "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * Roving focus inside a widget that is one Tab stop: arrows move to the previous / next item matching `selector`
 * (wrapping), Home / End to the first / last. Returns the item it focused, or null when the key is not one of those.
 */
export function roveFocus(e: KeyboardEvent<HTMLElement>, selector: string, axis: "both" | "vertical" = "both"): HTMLElement | null {
  const step: Record<string, number> = axis === "both" ? { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } : { ArrowDown: 1, ArrowUp: -1 };
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>(selector)];
  if (!items.length) return null;
  const at = items.indexOf(document.activeElement as HTMLElement);
  let next: number;
  if (e.key === "Home") next = 0;
  else if (e.key === "End") next = items.length - 1;
  else if (e.key in step) next = (Math.max(at, 0) + step[e.key] + items.length) % items.length;
  else return null;
  e.preventDefault();
  items[next].focus();
  return items[next];
}

export interface Choice<T extends string> {
  value: T;
  label: ReactNode;
  /** Shown after the label (results this choice would give). */
  count?: number;
}

/**
 * The chosen option's look. The default choice (the one that narrows nothing) is drawn as an outline even while
 * chosen, so at rest no chip looks like an active filter; a narrowing choice is filled.
 */
function choiceLook(look: "segmented" | "chips" | "list", on: boolean, narrowing: boolean) {
  if (look === "segmented")
    return cn(
      "h-7 rounded-full px-2.5 text-[12.5px] pointer-coarse:h-9",
      !on && "text-muted-foreground hover:text-foreground",
      on && !narrowing && "bg-background text-foreground shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.06)]",
      on && narrowing && "bg-foreground text-background",
    );
  if (look === "chips")
    return cn(
      "h-8 rounded-full border px-3 text-[13px] pointer-coarse:h-10",
      !on && "bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
      on && !narrowing && "border-foreground/50 bg-background text-foreground",
      on && narrowing && "border-foreground bg-foreground text-background",
    );
  return cn(
    "h-9 w-full justify-between rounded-lg px-3 text-left text-[13.5px] pointer-coarse:h-11",
    !on && "text-foreground hover:bg-muted",
    on && !narrowing && "bg-muted text-foreground",
    on && narrowing && "bg-foreground text-background",
  );
}

/**
 * A single choice as a radio group that is one Tab stop: arrows move and choose, as native radios do. `fallback` is
 * the choice that narrows nothing (drawn as an outline, see choiceLook). `heading` puts a label before an option.
 */
export function ChoiceGroup<T extends string>({
  label,
  choices,
  value,
  fallback,
  onChange,
  look = "segmented",
  heading,
  className,
}: {
  label: string;
  choices: Choice<T>[];
  value: T;
  fallback: T;
  onChange: (value: T) => void;
  look?: "segmented" | "chips" | "list";
  heading?: (value: T) => ReactNode;
  className?: string;
}) {
  const current = choices.some((c) => c.value === value) ? value : fallback;
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={(e) => {
        const to = roveFocus(e, '[role="radio"]');
        if (to) onChange(to.dataset.value as T);
      }}
      className={cn(
        look === "segmented" && "inline-flex flex-none items-center gap-0.5 rounded-full border bg-muted/50 p-0.5",
        look === "chips" && "flex flex-wrap gap-2",
        look === "list" && "flex flex-col gap-0.5",
        className,
      )}
    >
      {choices.map((c) => {
        const on = c.value === current;
        return (
          <div key={c.value} className="contents">
            {heading?.(c.value)}
            <button
              type="button"
              role="radio"
              aria-checked={on}
              data-value={c.value}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(c.value)}
              className={cn("inline-flex flex-none items-center gap-1.5 font-medium whitespace-nowrap transition-colors duration-(--su-dur-fast)", FOCUS, choiceLook(look, on, c.value !== fallback))}
            >
              <span className={cn(look === "list" && "truncate")}>{c.label}</span>
              {c.count !== undefined && <span className={cn("text-[11.5px] tabular-nums", on && c.value !== fallback ? "text-background/75" : "text-muted-foreground")}>{c.count}</span>}
            </button>
          </div>
        );
      })}
    </div>
  );
}

/** A pill button: outline at rest, filled when on. */
export const chipClass = (on: boolean) =>
  cn(
    "inline-flex h-8 flex-none items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors duration-(--su-dur-fast) pointer-coarse:h-10 [&_svg]:size-3.5",
    FOCUS,
    on ? "border-foreground bg-foreground text-background" : "bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
  );

/** An on/off filter chip (outline when off, filled when on). */
export function ToggleChip({ on, onChange, children, count, icon, className }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode; count?: number; icon?: ReactNode; className?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={() => onChange(!on)} className={cn(chipClass(on), className)}>
      {icon}
      {children}
      {count !== undefined && <span className={cn("tabular-nums", on ? "text-background/75" : "text-muted-foreground")}>{count}</span>}
    </button>
  );
}

/**
 * The gallery's search box: a search icon, a styled clear button in place of the browser's own, Escape clears, and
 * "/" anywhere on the page (outside a text field) focuses it.
 */
export function SearchField({ value, onChange, placeholder, inputRef, label = "Search the gallery", className }: { value: string; onChange: (value: string) => void; placeholder: string; /** Accessible name. */ label?: string; inputRef: RefObject<HTMLInputElement | null>; className?: string }) {
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true'], dialog[open]")) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inputRef]);
  return (
    <div className={cn("relative min-w-0", className)}>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            e.stopPropagation();
            onChange("");
          }
        }}
        placeholder={placeholder}
        aria-label={label}
        className={cn(
          "h-8 w-full rounded-lg border bg-background pr-9 pl-8 text-[13px] transition-[border-color,box-shadow] duration-(--su-dur-fast) outline-none placeholder:text-muted-foreground pointer-coarse:h-10 pointer-coarse:text-base",
          "focus-visible:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/25",
          "[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none",
        )}
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
          className={cn("absolute top-1/2 right-1 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground pointer-coarse:right-0 pointer-coarse:size-10", FOCUS)}
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      ) : (
        <kbd aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2 hidden h-5 -translate-y-1/2 place-items-center rounded border bg-muted/60 px-1.5 font-mono text-[11px] text-muted-foreground md:grid pointer-coarse:hidden">
          /
        </kbd>
      )}
    </div>
  );
}

export interface IndexEntry {
  id: string;
  label: string;
  section: string;
  count: number;
}

/**
 * The desktop category index: the categories on the page grouped by section, with counts. A link scrolls to its
 * section; the one in view is marked (aria-current) and kept visible in the index's own scroll. One Tab stop: the
 * arrows move between categories.
 */
export function CategoryIndex({
  entries,
  active,
  onJump,
  allLabel,
  className,
}: {
  entries: IndexEntry[];
  active: string | null;
  onJump: (id: string) => void;
  allLabel?: { label: string; onClick: () => void };
  /** Overrides the index's height limit (the screen's height less the bars above it) when something sits above it. */
  className?: string;
}) {
  const list = useRef<HTMLDivElement>(null);
  const focusable = entries.some((e) => e.id === active) ? active : entries[0]?.id;

  // Keep the marked category inside the index's visible part (scrolling only the index, never the page).
  useEffect(() => {
    const box = list.current;
    const el = box?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    if (!box || !el) return;
    const top = el.offsetTop - box.offsetTop;
    if (top < box.scrollTop + 24) box.scrollTop = top - 48;
    else if (top + el.offsetHeight > box.scrollTop + box.clientHeight - 32) box.scrollTop = top + el.offsetHeight - box.clientHeight + 64;
  }, [active]);

  const sections: { name: string; count: number; entries: IndexEntry[] }[] = [];
  for (const e of entries) {
    const last = sections.at(-1);
    if (last?.name === e.section) {
      last.entries.push(e);
      last.count += e.count;
    } else sections.push({ name: e.section, count: e.count, entries: [e] });
  }

  return (
    <nav aria-label="Gallery categories" className={cn("flex max-h-[calc(100dvh-6rem)] flex-col", className)}>
      <p className="flex-none px-2.5 pb-2 text-[12px] font-semibold text-foreground">Categories</p>
      {allLabel && (
        <button type="button" onClick={allLabel.onClick} className={cn("mb-1 flex h-7 flex-none items-center gap-1.5 rounded-md px-2.5 text-left text-[12.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground", FOCUS)}>
          <X aria-hidden="true" className="size-3.5" />
          {allLabel.label}
        </button>
      )}
      <div
        ref={list}
        onKeyDown={(e) => {
          roveFocus(e, "a[data-cat]", "vertical");
        }}
        className="-mr-2 min-h-0 overflow-y-auto overscroll-contain pr-2 pb-6 [scrollbar-width:thin] [mask-image:linear-gradient(to_bottom,black_calc(100%-28px),transparent)]"
      >
        {!sections.length && <p className="px-2.5 text-[12.5px] text-muted-foreground">None under these filters.</p>}
        {sections.map((s) => (
          <div key={s.name} className="mb-3">
            <p className="flex items-center justify-between px-2.5 pt-1 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {s.name}
              <span className="font-medium tabular-nums">{s.count}</span>
            </p>
            <ul className="flex flex-col gap-px">
              {s.entries.map((e) => {
                const on = e.id === active;
                return (
                  <li key={e.id}>
                    <a
                      href={`#gallery-${e.id}`}
                      data-cat={e.id}
                      tabIndex={e.id === focusable ? 0 : -1}
                      aria-current={on ? "location" : undefined}
                      onClick={(ev) => {
                        ev.preventDefault();
                        onJump(e.id);
                      }}
                      className={cn(
                        "relative flex h-7 items-center justify-between gap-2 rounded-md px-2.5 text-[13px] transition-colors duration-(--su-dur-fast)",
                        FOCUS,
                        "before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-foreground before:opacity-0 before:transition-opacity",
                        on ? "bg-muted font-medium text-foreground before:opacity-100" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                      )}
                    >
                      <span className="truncate">{e.label}</span>
                      <span className="text-[11.5px] text-muted-foreground tabular-nums">{e.count}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
