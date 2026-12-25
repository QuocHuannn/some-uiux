"use client";
/** @registry name="reading-comfort" type="ui" title="Reading Comfort" description="Lets a reader set the text of an article to suit them: size, line spacing, column width and paper colour, remembered on the device. It changes one region and nothing around it, never the page's zoom, and keeps the line being read in place while the text reflows." */

/**
 * Adapted from knowns-dev/knowns-ui (MIT, Copyright (c) 2026 Knowns Lab)
 * registry/knowns/ui/knowns/blocks/account/reading-comfort/reading-comfort.tsx at 2c20881.
 *
 * Kept from the source: a hydration-safe hook over localStorage that follows other tabs, a panel, and one Reset. Changed:
 * the page zoom and the light/dark switch are gone (browsers and the site's own theme have those); line spacing, column
 * width and paper colour are new; the settings belong to a region that styles its own text; the reader's place is kept;
 * a browser that refuses storage still applies the choice until the page is left.
 */

import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "../button";
import { Popover } from "../popover";
import { SegmentedControl } from "../segmented-control";
import { DEFAULT_READING, READING_PALETTE, READING_PAPERS, READING_SIZES, parseReading, readingStyle, sameReading, stepSize, type ReadingPaper, type ReadingSettings, type ReadingSpacing, type ReadingWidth } from "./reading-comfort-utils";

export * from "./reading-comfort-utils";

/* ── Remembered on the device ── */

const listeners = new Map<string, Set<() => void>>();
/** Choices the browser would not store. They last as long as the page. */
const memory = new Map<string, string | null>();

function read(key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  listeners.get(key)?.forEach((l) => l());
}

export interface UseReadingComfortOptions {
  /** Where the choice is kept. Use one key for every page that shares it. Default "su:reading". */
  storageKey?: string;
  /** What Reset goes back to. */
  defaults?: Partial<ReadingSettings>;
}

export interface ReadingComfort {
  settings: ReadingSettings;
  set: (patch: Partial<ReadingSettings>) => void;
  reset: () => void;
  isDefault: boolean;
}

/** The reader's settings, shared by every component and tab with the same key. The server renders the defaults. */
export function useReadingComfort({ storageKey = "su:reading", defaults }: UseReadingComfortOptions = {}): ReadingComfort {
  const { size, spacing, width, paper } = { ...DEFAULT_READING, ...defaults };
  const base = useMemo<ReadingSettings>(() => ({ size, spacing, width, paper }), [size, spacing, width, paper]);
  const subscribe = useCallback(
    (l: () => void) => {
      const set = listeners.get(storageKey) ?? new Set();
      listeners.set(storageKey, set.add(l));
      const other = (e: StorageEvent) => (e.key === storageKey || e.key === null) && l();
      window.addEventListener("storage", other);
      return () => {
        set.delete(l);
        window.removeEventListener("storage", other);
      };
    },
    [storageKey],
  );
  const stored = useSyncExternalStore(
    subscribe,
    () => read(storageKey),
    () => null,
  );
  const settings = useMemo(() => parseReading(stored, base), [stored, base]);
  return {
    settings,
    set: (patch) => write(storageKey, JSON.stringify({ ...parseReading(read(storageKey), base), ...patch })),
    reset: () => write(storageKey, null),
    isDefault: sameReading(settings, base),
  };
}

/* ── The region ── */

/** What scrolls the region: the nearest scrolling ancestor, or the page. */
function scrollerOf(el: HTMLElement): Element {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight && p !== document.body) return p;
  }
  return document.scrollingElement ?? document.documentElement;
}

export interface ReadingRegionProps extends HTMLAttributes<HTMLDivElement> {
  settings: ReadingSettings;
  children: ReactNode;
}

/**
 * The text the settings apply to. Plain `p`, `h2`, `ul`, `blockquote` and friends inside get a reading layout in `em`, so
 * they grow together; anything you style yourself should use `em` too. Set the starting size with a text class on it.
 */
export function ReadingRegion({ settings, className, style, children, ...rest }: ReadingRegionProps) {
  const ref = useRef<HTMLDivElement>(null);
  // React writes the first style only. Later ones go on by hand, so the reader's line can be measured before and after.
  const [first] = useState(settings);
  const applied = useRef(first);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || applied.current === settings) return;
    const same = sameReading(applied.current, settings);
    const before = readingStyle(applied.current);
    applied.current = settings;
    if (same) return;
    const scroller = scrollerOf(el);
    const top = scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top;
    // Only for someone who is past the start: at the top the text should simply grow downwards.
    const line = el.getBoundingClientRect().top < top ? [...el.querySelectorAll("p, li, h1, h2, h3, h4, blockquote, figure, pre, table")].find((n) => n.getBoundingClientRect().bottom > top + 8) : undefined;
    // How far into that paragraph the top of the view is, as a share: it reflows, so pixels would miss.
    const box = line?.getBoundingClientRect();
    const into = box ? Math.max(0, (top - box.top) / (box.height || 1)) : 0;
    const lead = box ? Math.max(0, box.top - top) : 0;
    const next = readingStyle(settings) as Record<string, string | number>;
    for (const k of Object.keys(before)) if (!(k in next)) el.style.removeProperty(k === "colorScheme" ? "color-scheme" : k);
    for (const [k, v] of Object.entries(next)) el.style.setProperty(k === "colorScheme" ? "color-scheme" : k, String(v));
    el.dataset.paper = settings.paper;
    if (line) {
      const now = line.getBoundingClientRect();
      scroller.scrollTop += now.top + into * now.height - top - lead;
    }
  }, [settings]);

  return (
    <div
      ref={ref}
      data-slot="reading-region"
      data-paper={first.paper}
      className={cn(
        "text-[17px] text-foreground transition-colors duration-(--su-dur) data-[paper=cream]:bg-background data-[paper=night]:bg-background data-[paper=white]:bg-background motion-reduce:transition-none",
        className,
      )}
      style={{ ...readingStyle(first), ...style }}
      {...rest}
    >
      <style href="su-reading" precedence="default">
        {CSS}
      </style>
      <div data-su-read="">{children}</div>
    </div>
  );
}

/* :where() keeps these at no weight, so a class of your own wins. */
const CSS = `
[data-su-read] { font-size: calc(1em * var(--su-read-scale, 1)); line-height: var(--su-read-leading, 1.65); max-inline-size: var(--su-read-measure, 64ch); margin-inline: auto; overflow-wrap: break-word; }
:where([data-su-read]) :where(p, ul, ol, blockquote, figure, pre, table) { margin-block: 0 1.1em; }
:where([data-su-read]) :where(h1, h2, h3, h4) { font-weight: 600; letter-spacing: -0.015em; line-height: 1.25; text-wrap: balance; margin-block: 1.6em 0.5em; }
:where([data-su-read]) :where(h1) { font-size: 1.75em; }
:where([data-su-read]) :where(h2) { font-size: 1.3em; }
:where([data-su-read]) :where(h3, h4) { font-size: 1.1em; }
:where([data-su-read]) > :where(:first-child, :first-child > :first-child) { margin-block-start: 0; }
:where([data-su-read]) > :where(:last-child, :last-child > :last-child) { margin-block-end: 0; }
:where([data-su-read]) :where(ul, ol) { padding-inline-start: 1.4em; }
:where([data-su-read]) :where(ul) { list-style: disc; }
:where([data-su-read]) :where(ol) { list-style: decimal; }
:where([data-su-read]) :where(li) { margin-block: 0 0.4em; }
:where([data-su-read]) :where(li)::marker { color: var(--muted-foreground); }
:where([data-su-read]) :where(blockquote) { border-inline-start: 2px solid var(--border); padding-inline-start: 1.1em; color: var(--muted-foreground); }
:where([data-su-read]) :where(a) { text-decoration: underline; text-underline-offset: 0.18em; text-decoration-thickness: 1px; }
:where([data-su-read]) :where(img) { max-inline-size: 100%; block-size: auto; border-radius: min(10px, calc(var(--radius, 1rem) * 99)); }
:where([data-su-read]) :where(figcaption) { font-size: 0.82em; line-height: 1.45; color: var(--muted-foreground); margin-block-start: 0.6em; }
`;

/* ── The controls ── */

export const READING_MESSAGES = {
  button: "Reading settings",
  title: "Reading",
  size: "Text size",
  smaller: "Smaller text",
  larger: "Larger text",
  spacing: "Line spacing",
  snug: "Snug",
  normal: "Normal",
  airy: "Airy",
  width: "Column",
  narrow: "Narrow",
  wide: "Wide",
  paper: "Paper",
  page: "Page",
  white: "White",
  cream: "Cream",
  night: "Night",
  reset: "Reset",
};
export type ReadingMessages = typeof READING_MESSAGES;

export interface ReadingControlsProps {
  /** What `useReadingComfort` returns, or your own settings with a setter. */
  reading: Pick<ReadingComfort, "settings" | "set" | "reset" | "isDefault">;
  /** Controls to leave out. */
  hide?: readonly ("size" | "spacing" | "width" | "paper")[];
  messages?: Partial<ReadingMessages>;
  className?: string;
}

const Lines = ({ gap }: { gap: number }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="flex-none">
    <path d={[-1, 0, 1].map((i) => `M3 ${8 + i * gap}h10`).join("")} />
  </svg>
);
const Column = ({ half }: { half: number }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className="flex-none">
    <path d={`${[4.5, 8].map((y) => `M${8 - half} ${y}h${half * 2}`).join("")}M${8 - half} 11.5h${half}`} />
  </svg>
);

/** The settings on their own, for a sidebar or a settings page. */
export function ReadingControls({ reading, hide = [], messages, className }: ReadingControlsProps) {
  const { settings, set, reset, isDefault } = reading;
  const t = { ...READING_MESSAGES, ...messages };
  const id = useId();
  const at = READING_SIZES.findIndex((s) => s === settings.size);
  const row = "grid gap-1.5";
  const name = "text-[12.5px] font-medium text-muted-foreground";
  return (
    <div className={cn("grid w-full gap-4 text-[13.5px]", className)}>
      {!hide.includes("size") && (
        <div role="group" aria-labelledby={`${id}-size`} className={row}>
          <span id={`${id}-size`} className={name}>
            {t.size}
          </span>
          <div className="flex items-center gap-2">
            {/* aria-disabled at the ends, so the focus stays where it is. */}
            <Button variant="secondary" aria-label={t.smaller} aria-disabled={at <= 0 || undefined} className={cn("w-10 px-0", at <= 0 && "opacity-45")} onClick={() => set({ size: stepSize(settings.size, -1) })}>
              <span className="text-[13px]">A</span>
            </Button>
            <span className="flex flex-1 flex-col items-center gap-1.5">
              <span role="status" className="leading-none tabular-nums">
                {settings.size}%
              </span>
              <span aria-hidden="true" className="flex gap-1">
                {READING_SIZES.map((s, i) => (
                  <span key={s} className={cn("size-1 rounded-full transition-colors", i <= at ? "bg-foreground" : "bg-[color-mix(in_srgb,var(--foreground)_20%,transparent)]")} />
                ))}
              </span>
            </span>
            <Button variant="secondary" aria-label={t.larger} aria-disabled={at >= READING_SIZES.length - 1 || undefined} className={cn("w-10 px-0", at >= READING_SIZES.length - 1 && "opacity-45")} onClick={() => set({ size: stepSize(settings.size, 1) })}>
              <span className="text-[18px]">A</span>
            </Button>
          </div>
        </div>
      )}
      {!hide.includes("spacing") && (
        <div className={row}>
          <span aria-hidden="true" className={name}>
            {t.spacing}
          </span>
          <SegmentedControl
            aria-label={t.spacing}
            className="w-full"
            value={settings.spacing}
            onValueChange={(v) => set({ spacing: v as ReadingSpacing })}
            options={[
              { value: "snug", label: t.snug, icon: <Lines gap={2.75} /> },
              { value: "normal", label: t.normal, icon: <Lines gap={3.75} /> },
              { value: "airy", label: t.airy, icon: <Lines gap={5} /> },
            ]}
          />
        </div>
      )}
      {/* A phone has no room to spare on either side of the text, so the column width would do nothing there. */}
      {!hide.includes("width") && (
        <div className={cn(row, "max-sm:hidden")}>
          <span aria-hidden="true" className={name}>
            {t.width}
          </span>
          <SegmentedControl
            aria-label={t.width}
            className="w-full"
            value={settings.width}
            onValueChange={(v) => set({ width: v as ReadingWidth })}
            options={[
              { value: "narrow", label: t.narrow, icon: <Column half={2.75} /> },
              { value: "normal", label: t.normal, icon: <Column half={4.5} /> },
              { value: "wide", label: t.wide, icon: <Column half={6.25} /> },
            ]}
          />
        </div>
      )}
      {!hide.includes("paper") && (
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className={cn(name, "mb-1.5 p-0")}>{t.paper}</legend>
          <div className="grid grid-cols-4 gap-2">
            {READING_PAPERS.map((p) => (
              <PaperChoice key={p} paper={p} label={t[p]} name={`${id}-paper`} checked={settings.paper === p} onPick={() => set({ paper: p })} />
            ))}
          </div>
        </fieldset>
      )}
      <Button variant="ghost" size="sm" aria-disabled={isDefault || undefined} className={cn("justify-self-start -ms-3", isDefault && "opacity-45")} onClick={() => !isDefault && reset()}>
        {t.reset}
      </Button>
    </div>
  );
}

function PaperChoice({ paper, label, name, checked, onPick }: { paper: ReadingPaper; label: string; name: string; checked: boolean; onPick: () => void }) {
  const colors = paper === "page" ? { background: "var(--background)", color: "var(--foreground)" } : { background: READING_PALETTE[paper]["--background"], color: READING_PALETTE[paper]["--foreground"] };
  return (
    <label className="grid cursor-pointer justify-items-center gap-1 text-[12px]">
      <input type="radio" name={name} value={paper} checked={checked} onChange={onPick} className="peer sr-only" />
      <span
        aria-hidden="true"
        style={colors}
        className="grid h-9 w-full place-items-center rounded-[min(9px,calc(var(--radius,1rem)*99))] text-[15px] font-medium shadow-[inset_0_0_0_1px_color-mix(in_srgb,currentColor_18%,transparent)] transition-shadow peer-checked:shadow-[0_0_0_1.5px_var(--popover),0_0_0_3.5px_var(--foreground)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring peer-focus-visible:outline-solid"
      >
        Aa
      </span>
      <span className={cn("transition-colors", checked ? "font-medium text-foreground" : "text-muted-foreground")}>{label}</span>
    </label>
  );
}

/** The usual place for them: an Aa button that opens the controls. */
export function ReadingButton({ align = "end", className, messages, ...controls }: ReadingControlsProps & { align?: "start" | "center" | "end" }) {
  const t = { ...READING_MESSAGES, ...messages };
  return (
    <Popover
      align={align}
      aria-label={t.title}
      className="w-80 p-4"
      trigger={
        <Button variant="secondary" aria-label={t.button} className={className}>
          <span aria-hidden="true" className="flex items-baseline gap-px font-medium">
            <span className="text-[12px]">A</span>
            <span className="text-[17px] leading-none">A</span>
          </span>
        </Button>
      }
    >
      <ReadingControls {...controls} messages={messages} />
    </Popover>
  );
}
