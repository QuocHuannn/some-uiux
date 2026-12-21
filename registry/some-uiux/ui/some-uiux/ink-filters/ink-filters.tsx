"use client";
/** @registry name="ink-filters" type="ui" title="Ink Filters" description="A results count and a row of filter chips where every chip you turn on slides up beside the count and flows into it like ink, so the count and the active filters read as one joined pill. The count rolls to its new value; turning a chip off lets it drop out of the ink and back to its place. Toggle buttons with a polite result count." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/ink-filters/index.tsx @dae24ee. */

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Odometer, useFlip } from "@/lib/some-uiux/motion";

export interface InkFilterOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface InkFiltersProps extends Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  options: readonly InkFilterOption[];
  /** How many results the current filters leave. */
  count: number;
  /** Active filter values, in the order they were turned on (controlled). */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (values: string[]) => void;
  /** Text after the count, such as "results" or "plots". */
  resultsLabel?: string;
  formatCount?: (count: number) => string;
  /** Read the new count politely after each change. Turn off when the page announces results itself. */
  announce?: boolean;
}

interface Piece {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Joined to the piece before it (same row, both inked). */
  join: boolean;
  inked: boolean;
}

const RESULTS = "su-ink-results";

function measure(root: HTMLElement): Piece[] {
  const out: Piece[] = [];
  for (const el of root.querySelectorAll<HTMLElement>("[data-su-ink]")) {
    if (!el.offsetWidth) continue;
    const id = el.dataset.suInk!;
    const inked = id === RESULTS || el.getAttribute("aria-pressed") === "true";
    const prev = out.at(-1);
    const y = el.offsetTop;
    out.push({ id, x: el.offsetLeft, y, w: el.offsetWidth, h: el.offsetHeight, inked, join: !!prev && prev.inked && inked && Math.abs(prev.y - y) < 1 });
  }
  return out;
}

const samePieces = (a: Piece[], b: Piece[]) => a.length === b.length && a.every((p, i) => { const q = b[i]!; return p.id === q.id && p.x === q.x && p.y === q.y && p.w === q.w && p.h === q.h && p.join === q.join && p.inked === q.inked; });

const pill = "relative inline-flex h-10 flex-none items-center justify-center whitespace-nowrap rounded-full px-3.5 text-[13.5px] sm:px-4";

export function InkFilters({ options, count, value, defaultValue = [], onValueChange, resultsLabel = "results", formatCount = String, announce = true, className, ...rest }: InkFiltersProps) {
  const [own, setOwn] = useState<readonly string[]>(defaultValue);
  const picked = (value ?? own).filter((v, i, all) => all.indexOf(v) === i && options.some((o) => o.value === v));
  const active = picked.map((v) => options.find((o) => o.value === v)!);
  const idle = options.filter((o) => !picked.includes(o.value));
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const refocus = useRef<string | null>(null);
  const goo = useId().replace(/:/g, "");

  useFlip(root, { selector: ":scope > [data-su-flip]" });

  const key = `${picked.join("\u0000")}|${formatCount(count)}|${options.map((o) => o.value + o.label).join("\u0000")}`;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const run = () => {
      const next = measure(el);
      setPieces((cur) => (samePieces(cur, next) ? cur : next));
    };
    run();
    const id = refocus.current;
    refocus.current = null;
    // A chip that changed group was moved in the DOM, which drops focus: hand it back.
    if (id) el.querySelector<HTMLElement>(`[data-su-ink="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    // Positions settle on the first frame; transitions start after it, so nothing slides in on mount.
    const raf = requestAnimationFrame(() => setReady(true));
    if (typeof ResizeObserver === "undefined") return () => cancelAnimationFrame(raf);
    const ro = new ResizeObserver(run);
    ro.observe(el);
    for (const c of el.querySelectorAll("[data-su-ink]")) ro.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [key]);

  const toggle = (opt: InkFilterOption, el: HTMLButtonElement) => {
    const on = picked.includes(opt.value);
    const next = on ? picked.filter((v) => v !== opt.value) : [...picked, opt.value];
    if (document.activeElement === el) refocus.current = opt.value;
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const lastActive = active.at(-1)?.value;
  const measured = pieces.length > 0;

  return (
    <div {...rest} ref={root} role="group" aria-label={rest["aria-label"] ?? "Filters"} className={cn("relative isolate flex w-fit max-w-full flex-wrap items-center gap-y-2", className)}>
      <svg aria-hidden="true" className="pointer-events-none absolute size-0">
        <defs>
          <filter id={goo} x="-20%" y="-100%" width="140%" height="300%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="soft" />
            <feColorMatrix in="soft" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" result="ink" />
            <feComposite in="SourceGraphic" in2="ink" operator="atop" />
          </filter>
        </defs>
      </svg>
      {/* The ink: one blob per piece, under the text, merged by the goo filter where they touch. */}
      <div aria-hidden="true" data-su-ink-layer="" className="pointer-events-none absolute inset-0 -z-10 forced-colors:hidden" style={{ filter: `url(#${goo})` } as CSSProperties}>
        {pieces.map((p, i) => (
          <span
            key={p.id}
            className={cn("absolute left-0 top-0", ready && "transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none")}
            style={{ width: p.w, height: p.h, transform: `translate(${p.x}px, ${p.y}px)` }}
          >
            <span
              className={cn(
                // Joined sides are square, so a run of inked pieces is one even bar with round outer ends (no pinch at the seams).
                "absolute inset-0 origin-left bg-foreground rtl:origin-right",
                p.inked && p.join ? "rounded-s-none" : "rounded-s-full",
                p.inked && pieces[i + 1]?.join ? "rounded-e-none" : "rounded-e-full",
                ready && "transition-[transform,opacity] motion-reduce:transition-none",
                p.inked ? "scale-100 opacity-100 duration-[360ms] ease-(--su-ease-out)" : "scale-x-[0.3] scale-y-50 opacity-0 delay-75 duration-(--su-dur) ease-(--su-ease-out)",
              )}
            />
          </span>
        ))}
      </div>
      <span
        data-su-ink={RESULTS}
        data-su-flip={RESULTS}
        aria-hidden="true"
        className={cn(pill, "font-medium text-background forced-colors:border forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]", !measured && "bg-foreground", active.length === 0 && "me-2")}
      >
        <Odometer value={count} format={formatCount} className="font-semibold" />
        <span className="ms-1.5 opacity-70">{resultsLabel}</span>
      </span>
      {[...active, ...idle].map((opt) => {
        const on = picked.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            data-su-ink={opt.value}
            data-su-flip={opt.value}
            aria-pressed={on}
            disabled={opt.disabled}
            onClick={(e) => toggle(opt, e.currentTarget)}
            className={cn(
              pill,
              "group/ink cursor-pointer font-medium transition-colors duration-(--su-dur) ease-(--su-ease-out) disabled:cursor-not-allowed disabled:opacity-50",
              focusRing,
              on
                ? cn("text-background forced-colors:border forced-colors:border-[Highlight]", !measured && "bg-foreground", lastActive === opt.value && "me-2")
                : "me-2 text-foreground before:pointer-events-none before:absolute before:inset-0 before:rounded-full before:border before:border-border before:transition-[border-color,transform] before:duration-(--su-dur) hover:before:border-foreground/40 motion-safe:hover:before:scale-x-[1.03]",
            )}
          >
            {on ? <span aria-hidden="true" className="absolute inset-y-3 start-0 w-px bg-background/25" /> : null}
            <span className="relative max-w-48 truncate">{opt.label}</span>
          </button>
        );
      })}
      {announce ? (
        <span role="status" className="sr-only">
          {`${formatCount(count)} ${resultsLabel}`}
        </span>
      ) : null}
    </div>
  );
}

export default InkFilters;
