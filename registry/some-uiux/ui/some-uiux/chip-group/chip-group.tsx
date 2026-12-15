"use client";
/** @registry name="chip-group" type="ui" title="Chip Group" description="Filter chips you toggle often, such as topics, statuses or tags. A picked chip morphs: a check draws in, the label slides over and the edge follows while its neighbours glide to their new places, even across lines. Single or multiple, a +N more chip that keeps picked chips in view, roving arrow keys and hidden inputs for forms." */
// Adapted from kuratlielia/uiarc (MIT, © 2026 Elia Kuratli) registry/components/chip-group/chip-group.tsx via https://uiarc.dev/r/chip-group.json (fetched 2026-12-15).

/**
 * ChipGroup: each chip is a toggle button (aria-pressed) in a wrapping row. Picking one widens it by the check's slot
 * in one layout step, so the row re-flows once; what you see follows on the glide spring: the chip's surface trails
 * its new edge, the label slides over the room the check takes and the check draws itself, while every chip that moved
 * glides from where it was (lib useFlip), across lines too, and the row's height glides with them. Toggling again mid
 * flight turns from wherever the chip is drawn. Long sets fold behind a "+N more" chip; chips picked when the set
 * folds stay in view, so a choice is never hidden.
 */

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { EASE, MOTION, MotionStyle, prefersReducedMotion, stagger, useFlip, useMotionList } from "@/lib/some-uiux/motion";

export interface ChipOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface ChipGroupProps {
  options: ChipOption[];
  value?: string[];
  defaultValue?: string[];
  /** The picked values, always in the options' order. */
  onValueChange?: (value: string[]) => void;
  /** Accessible name of the group, such as "Topics". Required. */
  label: string;
  /** Several chips at once (default). In single mode the picked chip can still be cleared. */
  multiple?: boolean;
  /** Chips shown before the rest fold behind a "+N more" chip. Picked chips stay in view when it folds. */
  maxVisible?: number;
  /** 28 or 32px tall (36 / 40 on touch). Default "md". */
  size?: "sm" | "md";
  /** Submits each picked value with a form, one hidden input per value. */
  name?: string;
  disabled?: boolean;
  className?: string;
}

/** Roving-focus key of the overflow chip; the NUL keeps it from colliding with any option value. */
const MORE = "\u0000more";
/** The width the check takes from the label: a 14px glyph and the 4px after it. */
const SLOT = 18;

/** A chip's next value after toggling `next`: single mode swaps or clears, multiple keeps the options' order. */
export function toggleChip(options: ChipOption[], value: string[], next: string, multiple: boolean): string[] {
  const on = value.includes(next);
  if (!multiple) return on ? [] : [next];
  return options.filter((o) => (o.value === next ? !on : value.includes(o.value))).map((o) => o.value);
}

const SIZE = {
  sm: { body: "h-7 px-2.5 text-[12.5px] pointer-coarse:h-9", check: "left-2" },
  md: { body: "h-8 px-3 text-[13px] pointer-coarse:h-10", check: "left-2.5" },
};

/** The transform on an element right now (mid-animation included), as an x offset. */
const drawnX = (el: HTMLElement) => {
  const t = getComputedStyle(el).transform;
  return t === "none" ? 0 : new DOMMatrixReadOnly(t).m41;
};

interface ChipProps {
  option: ChipOption;
  selected: boolean;
  tabbable: boolean;
  disabled: boolean;
  entering: boolean;
  exiting: boolean;
  delay: number;
  size: "sm" | "md";
  onToggle: (value: string) => void;
  onFocusChip: (value: string) => void;
}

function Chip({ option, selected, tabbable, disabled, entering, exiting, delay, size, onToggle, onFocusChip }: ChipProps) {
  const surface = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const check = useRef<HTMLSpanElement>(null);
  const stroke = useRef<SVGPathElement>(null);
  const runs = useRef<Animation[]>([]);
  const was = useRef(selected);

  // The layout width changed by the check's slot in one step; the surface edge, the label and the check catch up.
  useLayoutEffect(() => {
    if (was.current === selected) return;
    was.current = selected;
    const [s, l, c, p] = [surface.current, label.current, check.current, stroke.current];
    if (!s || !l || !c || !p || prefersReducedMotion() || typeof s.animate !== "function") return;
    const delta = selected ? SLOT : -SLOT;
    // Mid-flight: start from where things are drawn now, so a quick second toggle turns without a jump.
    const right = (parseFloat(getComputedStyle(s).right) || 0) + delta;
    const x = drawnX(l) - delta;
    const grown = Number(getComputedStyle(c).opacity);
    runs.current.forEach((a) => a.cancel());
    const timing = { duration: MOTION.glide, easing: EASE.glide };
    runs.current = [
      s.animate([{ right: `${right}px` }, { right: "0px" }], timing),
      l.animate([{ transform: `translateX(${x}px)` }, { transform: "none" }], timing),
      c.animate([{ opacity: grown, scale: String(Math.max(0, grown)) }, { opacity: selected ? 1 : 0, scale: selected ? "1" : "0" }], { duration: selected ? MOTION.slow : MOTION.fast, easing: EASE.out }),
    ];
    // The check writes itself as the label makes room for it.
    if (selected) runs.current.push(p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: MOTION.slow, delay: 40, easing: EASE.out, fill: "backwards" }));
    runs.current.forEach((a) => a.finished?.catch(() => {}));
  }, [selected]);
  useEffect(() => () => runs.current.forEach((a) => a.cancel()), []);

  const off = disabled || !!option.disabled;
  return (
    <button
      type="button"
      data-su-flip={option.value}
      data-chip=""
      aria-pressed={selected}
      aria-hidden={exiting || undefined}
      disabled={off}
      tabIndex={!exiting && tabbable ? 0 : -1}
      onClick={() => onToggle(option.value)}
      onFocus={() => onFocusChip(option.value)}
      className={cn(
        "group/chip relative inline-flex max-w-full min-w-0 cursor-pointer rounded-full font-medium [-webkit-tap-highlight-color:transparent]",
        "transition-[color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
        selected ? "text-foreground" : "text-muted-foreground",
        !off && "hover:text-foreground",
        off && "cursor-not-allowed opacity-50",
        exiting && "pointer-events-none opacity-0",
        focusRing,
      )}
    >
      <span
        data-su-m={entering ? "arrive" : undefined}
        style={entering && delay ? { animationDelay: `${delay}ms` } : undefined}
        className={cn(
          "relative isolate inline-flex min-w-0 items-center transition-[scale] duration-(--su-dur-fast) ease-(--su-ease-out) group-active/chip:scale-[.97] motion-reduce:transition-none motion-reduce:group-active/chip:scale-100",
          exiting && "scale-90",
          SIZE[size].body,
        )}
      >
        <span
          ref={surface}
          aria-hidden
          className={cn(
            "absolute inset-y-0 right-0 left-0 -z-10 rounded-full transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out)",
            selected
              ? "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_10%,var(--card))] shadow-[0_0_0_1px_color-mix(in_srgb,var(--su-accent,var(--primary))_38%,transparent)]"
              : "bg-card shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_2px_rgb(0_0_0/0.04)] dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]",
            !off && !selected && "group-hover/chip:shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_26%,transparent),0_1px_2px_rgb(0_0_0/0.04)]",
            !off && selected && "group-hover/chip:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_15%,var(--card))]",
          )}
        />
        <span
          ref={check}
          aria-hidden
          className={cn("absolute top-1/2 -mt-[7px] grid size-3.5 origin-left place-items-center text-[color:var(--su-accent,var(--primary))]", SIZE[size].check, selected ? "scale-100 opacity-100" : "scale-0 opacity-0")}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="block size-3.5 overflow-visible">
            <path ref={stroke} className="su-m-stroke" pathLength={1} d="M4 12.5 9.5 18 20 6.5" />
          </svg>
        </span>
        <span aria-hidden className={cn("flex-none", selected ? "w-[18px]" : "w-0")} />
        <span ref={label} className="min-w-0 truncate leading-5">
          {option.label}
        </span>
      </span>
    </button>
  );
}

/**
 * A wrapping row of filter chips. Controlled (`value`) or not (`defaultValue`). Arrow keys move between chips (one tab
 * stop), Space or Enter toggles; Home and End jump to the ends.
 */
export function ChipGroup({ options, value, defaultValue = [], onValueChange, label, multiple = true, maxVisible = Infinity, size = "md", name, disabled = false, className }: ChipGroupProps) {
  const [own, setOwn] = useState(defaultValue);
  const picked = value ?? own;
  const [expanded, setExpanded] = useState(false);
  // Chips picked when the set folds stay in view, so a choice is never hidden and unpicking never makes a chip vanish.
  const [pinned, setPinned] = useState<string[]>(picked);
  const [active, setActive] = useState<string | null>(null);
  const foldable = options.length > maxVisible;
  const visible = !foldable || expanded ? options : options.filter((o, i) => i < maxVisible || pinned.includes(o.value) || picked.includes(o.value));
  const hidden = options.length - visible.length;
  const showMore = foldable && (expanded || hidden > 0);
  const rows = useMotionList(visible, (o) => o.value);
  const live = rows.filter((r) => !r.exiting && !options.find((o) => o.value === r.key)?.disabled && !disabled).map((r) => r.key);
  const keys = [...live, ...(showMore ? [MORE] : [])];
  // One chip holds the tab stop: the last one focused, else the first picked, else the first.
  const tabStop = active !== null && keys.includes(active) ? active : (live.find((v) => picked.includes(v)) ?? keys[0]);
  // Chips the overflow reveals rise one after another, in reading order.
  const revealed = rows.filter((r) => r.entering && !r.exiting);
  const delays = stagger(revealed.length);

  const groupRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  useFlip(groupRef);

  // The row's height follows the chips on the glide spring after a change, and returns to auto when it lands.
  const lastHeight = useRef<number | null>(null);
  const heightRun = useRef<Animation | null>(null);
  const morphKey = `${expanded}|${picked.join(",")}|${rows.length}`;
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const group = groupRef.current;
    if (!frame || !group) return;
    const next = group.offsetHeight;
    const from = heightRun.current?.playState === "running" ? frame.getBoundingClientRect().height : lastHeight.current;
    lastHeight.current = next;
    if (from === null || Math.abs(from - next) < 0.5 || prefersReducedMotion() || typeof frame.animate !== "function") return;
    heightRun.current?.cancel();
    frame.style.overflow = "clip";
    const run = frame.animate([{ height: `${from}px` }, { height: `${next}px` }], { duration: MOTION.glide, easing: EASE.glide });
    heightRun.current = run;
    run.finished.then(
      () => {
        if (heightRun.current === run) frame.style.overflow = "";
      },
      () => {},
    );
  }, [morphKey]);
  useEffect(() => {
    const group = groupRef.current;
    if (!group || typeof ResizeObserver === "undefined") return;
    // Passive resizes (a narrower window, a late web font) only re-baseline the height.
    const ro = new ResizeObserver(() => {
      if (heightRun.current?.playState !== "running") lastHeight.current = group.offsetHeight;
    });
    ro.observe(group);
    return () => {
      ro.disconnect();
      heightRun.current?.cancel();
    };
  }, []);

  const toggle = (next: string) => {
    if (disabled) return;
    const v = toggleChip(options, picked, next, multiple);
    if (value === undefined) setOwn(v);
    onValueChange?.(v);
  };

  const toggleMore = () => {
    if (expanded) setPinned(picked);
    setExpanded(!expanded);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(":is(button[data-chip], button[data-more]):not([aria-hidden='true']):not(:disabled)"));
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    const last = buttons.length - 1;
    const moves: Record<string, number> = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowDown: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      ArrowUp: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    };
    const to = moves[event.key];
    if (to === undefined) return;
    event.preventDefault();
    buttons[to]?.focus();
  };

  return (
    <div ref={frameRef} className={cn("min-w-0", className)}>
      <MotionStyle />
      <div ref={groupRef} role="group" aria-label={label} aria-disabled={disabled || undefined} onKeyDown={onKeyDown} className="relative flex min-w-0 flex-wrap gap-2">
        {rows.map((r) => {
          const enterIndex = revealed.indexOf(r);
          return (
            <Chip
              key={r.key}
              option={r.item}
              selected={picked.includes(r.key)}
              tabbable={tabStop === r.key}
              disabled={disabled}
              entering={r.entering}
              exiting={r.exiting}
              delay={enterIndex >= 0 ? (delays[enterIndex] ?? 0) : 0}
              size={size}
              onToggle={toggle}
              onFocusChip={setActive}
            />
          );
        })}
        {showMore && (
          <button
            type="button"
            data-su-flip={MORE}
            data-more=""
            aria-expanded={expanded}
            disabled={disabled}
            tabIndex={tabStop === MORE ? 0 : -1}
            onClick={toggleMore}
            onFocus={() => setActive(MORE)}
            className={cn(
              "relative inline-flex flex-none cursor-pointer items-center rounded-full bg-muted font-medium text-muted-foreground tabular-nums transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50",
              SIZE[size].body,
              focusRing,
            )}
          >
            <span key={expanded ? "less" : hidden} className="su-m-text leading-5 whitespace-nowrap">
              {expanded ? "Show less" : `+${hidden} more`}
            </span>
          </button>
        )}
      </div>
      {name && picked.map((v) => <input key={v} type="hidden" name={name} value={v} disabled={disabled} />)}
    </div>
  );
}

export default ChipGroup;
