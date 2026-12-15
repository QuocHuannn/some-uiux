"use client";
/** @registry name="choice-cards" type="ui" title="Choice cards" description="Options as a grid of cards you pick one or several of: an icon, a title with a badge, supporting text and a price or note, with a radio or check in the corner. Native radios and checkboxes inside, so forms, arrow keys and screen readers work as usual; a most-and-least count for several." */

/**
 * Adapted from radix-ui/themes (MIT, © 2023 WorkOS) packages/radix-ui-themes/src/components/{radio-cards,checkbox-cards}.tsx @1faff10.
 * The gliding selection ring and footer price layout are adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli)
 * registry/components/radio-cards via https://uiarc.dev/r/radio-cards.json (fetched 2026-12-15).
 *
 * ChoiceCards: each card is a <label> around a visually hidden native radio (one choice) or checkbox (several), so
 * the whole card is the hit area, a form submits it, the arrow keys move between radios and Space toggles a
 * checkbox, as the platform does. The grid fills as many columns as fit (`columns="auto"`) or a fixed count that
 * drops to one column on phones. With several choices `max` stops at that many: the boxes of the rest fade, a further pick is
 * refused and announced, and a count shows beside the legend; `min` keeps the last ones from being unticked.
 */

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface ChoiceCardOption {
  value: string;
  label: ReactNode;
  /** Muted text under the title. */
  description?: ReactNode;
  /** A glyph in a small tinted square. */
  icon?: ReactNode;
  /** A short tag after the title, e.g. "Recommended". */
  badge?: ReactNode;
  /** A note on the right of the title row, e.g. a price; under the text with `metaPosition="footer"`. */
  meta?: ReactNode;
  disabled?: boolean;
  /** Shown in place of the description while the option is disabled, e.g. "Back in stock October 14". */
  disabledReason?: ReactNode;
}

interface Common {
  options: ChoiceCardOption[];
  /** Visible title of the group. Without it, pass aria-label. */
  legend?: ReactNode;
  "aria-label"?: string;
  /** Muted line under the legend. */
  description?: ReactNode;
  /** "auto" (default): as many columns of at least 13rem (tiles 10rem) as fit. A number: that many from 640px, one on phones (two for tiles and for 4). */
  columns?: "auto" | 1 | 2 | 3 | 4;
  /** "row" (default): icon beside the text. "tile": icon on top, for onboarding-style choices. */
  layout?: "row" | "tile";
  /** The radio or check in the corner. Default true. */
  indicator?: boolean;
  /** "inline" (default): meta on the right of the title row. "footer": meta large under the text, on one line across a row of cards (prices). */
  metaPosition?: "inline" | "footer";
  /** One choice only: a single selection ring glides from card to card on the glide spring instead of each card lighting its own. */
  glide?: boolean;
  size?: "sm" | "md";
  /** Form field name. Default: generated, so radios still group. */
  name?: string;
  disabled?: boolean;
  required?: boolean;
  /** A message under the cards, read with the group. */
  error?: ReactNode;
  className?: string;
}
export interface ChoiceCardsSingleProps extends Common {
  type?: "single";
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}
export interface ChoiceCardsMultipleProps extends Common {
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Fewest that must stay ticked. */
  min?: number;
  /** Most that can be ticked. */
  max?: number;
}
export type ChoiceCardsProps = ChoiceCardsSingleProps | ChoiceCardsMultipleProps;

const COLUMNS = {
  auto: "grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))]",
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-4",
};
// Tiles are narrow enough to keep two columns on phones.
const TILE_COLUMNS = { ...COLUMNS, auto: "grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))]", 2: "grid-cols-2", 3: "grid-cols-2 sm:grid-cols-3" };

const SIZE = {
  sm: { card: "gap-2.5 rounded-[9px] px-3 py-2.5", title: "text-[13px]", desc: "text-[12px]", icon: "size-7 rounded-[7px] [&>svg]:size-3.5", tileIcon: "size-8 rounded-[8px] [&>svg]:size-4", box: "size-3.5", gap: "gap-2" },
  md: { card: "gap-3 rounded-[10px] px-3.5 py-3", title: "text-[13.5px]", desc: "text-[12.5px]", icon: "size-8 rounded-[8px] [&>svg]:size-4", tileIcon: "size-9 rounded-[9px] [&>svg]:size-[18px]", box: "size-4", gap: "gap-3" },
};

function Indicator({ multiple, on, size }: { multiple: boolean; on: boolean; size: "sm" | "md" }) {
  const box = SIZE[size].box;
  return (
    <span
      aria-hidden
      className={cn(
        "grid flex-none place-items-center transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)",
        multiple ? (size === "sm" ? "rounded-[4px]" : "rounded-[5px]") : "rounded-full",
        on
          ? "bg-[color:var(--su-accent,var(--primary))] shadow-[0_0_0_1px_var(--su-accent,var(--primary))]"
          : "bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_24%,transparent),0_1px_1px_rgb(0_0_0/0.05)]",
        box,
      )}
    >
      {multiple ? (
        <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("size-[75%] text-primary-foreground transition-opacity duration-(--su-dur-fast)", on ? "opacity-100" : "opacity-0")}>
          <path d="M2.5 6.25 5 8.5l4.5-5" />
        </svg>
      ) : (
        <span className={cn("size-1.5 rounded-full bg-primary-foreground transition-[scale,opacity] duration-(--su-dur-fast) ease-(--su-ease-out)", on ? "scale-100 opacity-100" : "scale-75 opacity-0")} />
      )}
    </span>
  );
}

/**
 * A grid of cards for one choice (radios) or several (checkboxes). Controlled or not; disabled cards are skipped by
 * the keyboard; `max` and `min` limit a multiple choice with an announced refusal.
 */
export function ChoiceCards(props: ChoiceCardsProps) {
  const { options, legend, description, columns = "auto", layout = "row", indicator = true, metaPosition = "inline", glide = false, size = "md", disabled = false, required = false, error, className } = props;
  const multiple = props.type === "multiple";
  const gliding = glide && !multiple;
  const max = multiple ? props.max : undefined;
  const min = multiple ? (props.min ?? 0) : 0;
  const toArr = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
  const [own, setOwn] = useState<string[]>(() => toArr(props.defaultValue));
  const selected = props.value !== undefined ? toArr(props.value) : own;
  const [note, setNote] = useState("");
  const base = useId();
  const fieldName = props.name ?? `${base}-choice`;
  const full = max !== undefined && selected.length >= max;
  const s = SIZE[size];
  const tile = layout === "tile";

  const commit = (next: string[]) => {
    if (props.value === undefined) setOwn(next);
    if (props.type === "multiple") props.onValueChange?.(next);
    else if (next[0] !== undefined) props.onValueChange?.(next[0]);
  };

  const toggle = (o: ChoiceCardOption, checked: boolean) => {
    if (!multiple) {
      setNote("");
      return commit([o.value]);
    }
    if (checked && full) return setNote(`Up to ${max}. Untick one to pick ${typeof o.label === "string" ? o.label : "another"}.`);
    if (!checked && selected.length <= min) return setNote(`Keep at least ${min}.`);
    setNote("");
    // Keep the options' order, not the order they were ticked in.
    const next = checked ? options.map((x) => x.value).filter((v) => v === o.value || selected.includes(v)) : selected.filter((v) => v !== o.value);
    commit(next);
  };

  const descId = `${base}-desc`;
  const errId = `${base}-err`;
  const noteId = `${base}-note`;
  const describedBy = [description ? descId : undefined, error ? errId : undefined, multiple && max !== undefined ? noteId : undefined].filter(Boolean).join(" ") || undefined;

  /* The gliding ring: one element over the checked card. A change glides it on the glide curve (retargeting mid-flight
     from where it is drawn); the first placement and a resize put it there at once. */
  const gridRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const checked = gliding ? (selected[0] ?? null) : null;
  useLayoutEffect(() => {
    const grid = gridRef.current;
    const ring = ringRef.current;
    if (!gliding || !grid || !ring) return;
    const place = (instant: boolean) => {
      const card = checked === null ? null : grid.querySelector<HTMLElement>(`[data-su-choice="${CSS.escape(checked)}"]`);
      if (!card) {
        ring.style.opacity = "0";
        return;
      }
      if (instant || ring.style.opacity !== "1") ring.style.transition = "none";
      // Fractional boxes, so a 1.5px ring sits evenly on a card whose width is not a whole pixel; divided by any scale on an ancestor.
      const g = grid.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      const k = g.width / grid.offsetWidth || 1;
      Object.assign(ring.style, { translate: `${(c.left - g.left) / k}px ${(c.top - g.top) / k}px`, width: `${c.width / k}px`, height: `${c.height / k}px`, opacity: "1" });
      if (ring.style.transition === "none") {
        ring.getBoundingClientRect();
        ring.style.transition = "";
      }
    };
    place(false);
    if (typeof ResizeObserver === "undefined") return;
    let box = `${grid.offsetWidth}x${grid.offsetHeight}`;
    const ro = new ResizeObserver(() => {
      const now = `${grid.offsetWidth}x${grid.offsetHeight}`;
      if (now === box) return;
      box = now;
      place(true);
    });
    ro.observe(grid);
    return () => ro.disconnect();
  }, [gliding, checked, options, columns, layout]);

  return (
    <fieldset
      aria-label={legend ? undefined : props["aria-label"]}
      aria-describedby={describedBy}
      disabled={disabled}
      className={cn("m-0 flex min-w-0 flex-col gap-2 border-0 p-0", className)}
    >
      {legend && <legend className="sr-only">{legend}</legend>}
      {(legend || (multiple && max !== undefined)) && (
        <div className="flex items-baseline justify-between gap-3">
          {legend && (
            <span aria-hidden className="text-[13px] font-medium">
              {legend}
            </span>
          )}
          {multiple && max !== undefined && (
            <span id={noteId} className={cn("ml-auto flex-none text-[12px] tabular-nums", full ? "text-foreground" : "text-muted-foreground")}>
              {selected.length} of {max} chosen
            </span>
          )}
        </div>
      )}
      {description && (
        <p id={descId} className="-mt-1 text-xs text-muted-foreground">
          {description}
        </p>
      )}
      <div ref={gridRef} className={cn("relative grid", s.gap, (tile ? TILE_COLUMNS : COLUMNS)[columns])}>
        {options.map((o, oi) => {
          const on = selected.includes(o.value);
          const off = disabled || !!o.disabled;
          const dim = !on && full && !off;
          const desc = off && o.disabledReason ? o.disabledReason : o.description;
          const optDesc = desc ? `${base}-d${oi}` : undefined;
          const footer = metaPosition === "footer" && !!o.meta;
          return (
            <label
              key={o.value}
              data-su-choice={o.value}
              data-state={on ? "checked" : "unchecked"}
              className={cn(
                "relative flex min-w-0 select-none transition-[background-color,box-shadow,opacity] duration-(--su-dur-fast) ease-(--su-ease-out)",
                s.card,
                tile ? "flex-col items-start" : "items-start",
                on && !gliding
                  ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_5%,var(--card))] shadow-[0_0_0_1.5px_var(--su-accent,var(--primary)),0_1px_2px_rgb(0_0_0/0.06)]"
                  : on
                    ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_5%,var(--card))] shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_1px_2px_rgb(0_0_0/0.06)]"
                    : "bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_1px_2px_rgb(0_0_0/0.04)]",
                off ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                !off && !on && "hover:bg-[color-mix(in_srgb,var(--muted)_45%,var(--card))]",
                dim && "cursor-not-allowed",
                "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring has-[input:focus-visible]:outline-solid",
              )}
            >
              <input
                type={multiple ? "checkbox" : "radio"}
                name={fieldName}
                value={o.value}
                checked={on}
                disabled={off}
                required={required && !multiple}
                aria-describedby={optDesc}
                onChange={(e) => toggle(o, e.target.checked)}
                className="peer sr-only"
              />
              {o.icon && (
                <span
                  aria-hidden
                  className={cn(
                    "grid flex-none place-items-center transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                    tile ? s.tileIcon : s.icon,
                    on ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_12%,transparent)] text-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {o.icon}
                </span>
              )}
              <span className={cn("flex min-w-0 flex-1 flex-col gap-0.5", tile && "w-full", indicator && tile && "pr-6", footer && "self-stretch")}>
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className={cn("min-w-0 font-medium leading-snug", s.title)}>{o.label}</span>
                  {o.badge && (
                    <span className="flex-none self-center rounded-full bg-muted px-1.5 text-[11px] leading-[18px] font-medium text-muted-foreground">{o.badge}</span>
                  )}
                  {o.meta && !footer && <span className={cn("ml-auto flex-none text-muted-foreground tabular-nums", s.desc)}>{o.meta}</span>}
                </span>
                {desc && (
                  <span id={optDesc} className={cn("text-muted-foreground", s.desc)}>
                    {desc}
                  </span>
                )}
                {footer && <span className={cn("mt-auto pt-2.5 leading-none font-medium tracking-tight tabular-nums", size === "sm" ? "text-[16px]" : "text-[18px]", off ? "text-muted-foreground" : "text-foreground")}>{o.meta}</span>}
              </span>
              {indicator && (
                <span className={cn("flex-none", tile ? "absolute top-3 right-3" : size === "sm" ? "pt-[3px]" : "pt-0.5")}>
                  <span className={cn("block transition-opacity duration-(--su-dur-fast)", dim && "opacity-40")}>
                    <Indicator multiple={multiple} on={on} size={size} />
                  </span>
                </span>
              )}
            </label>
          );
        })}
        {gliding && (
          <span
            ref={ringRef}
            aria-hidden
            style={{ opacity: 0 }}
            className={cn(
              "pointer-events-none absolute top-0 left-0 z-10 shadow-[0_0_0_1.5px_var(--su-accent,var(--primary))] will-change-[translate]",
              size === "sm" ? "rounded-[9px]" : "rounded-[10px]",
              "transition-[translate,width,height,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
            )}
          />
        )}
      </div>
      {error && (
        <p id={errId} className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <p aria-hidden className="text-xs text-muted-foreground empty:hidden">
        {note}
      </p>
      <span aria-live="polite" className="sr-only">
        {note}
      </span>
    </fieldset>
  );
}

export default ChoiceCards;
