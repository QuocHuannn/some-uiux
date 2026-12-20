"use client";
/* Adapted from ncdai/chanhdai.com (MIT, © 2026 Chánh Đại) src/registry/components/apple-accordion/apple-accordion.tsx @a9d52ba. */

/**
 * PillAccordion: a column of frosted pills, each a short label with a plus. Open one and it grows into a card with its
 * story in place, pushing the pills below it down, while the label steps aside and the text settles in; a pair of
 * paddles appears beside the column to step to the previous or next card, with a close button above them that folds
 * it back into a pill. One card is open at a time.
 *
 * Opening moves focus into the card (a labelled group); closing, by the close button or Escape anywhere inside, moves
 * it back to the pill that opened it. The paddles keep focus as they step, and at either end they turn aria-disabled
 * rather than disabled, so focus never drops. A pill hides from the Tab order while its card covers it, and a closed
 * card's text is inert.
 *
 * Changes from the source: no Base UI and no icon library (the glyphs are drawn here), one data-driven component with
 * built-in paddles and close, named paddle labels, an `onValueChange` for every step, and theme tokens for the glass.
 */

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/some-uiux/utils";

export interface PillAccordionItem {
  id: string;
  /** The pill's label and the card's name. Keep it to a few words. */
  label: string;
  /** Card content. Text and inline links; it sizes the card (up to 400px wide). */
  content: ReactNode;
  /** A small glyph instead of the plus. Decorative. */
  icon?: ReactNode;
}

export interface PillAccordionProps {
  items: PillAccordionItem[];
  /** Id of the open card, controlled; null when every item is a pill. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string | null) => void;
  /** Accessible name of the list, e.g. "Stops on the route". */
  label: string;
  /** Names of the paddles and the close button. */
  previousLabel?: string;
  nextLabel?: string;
  closeLabel?: string;
  className?: string;
  style?: CSSProperties;
}

type Size = { width: number; height: number };

const GLASS = "bg-background/70 shadow-md ring-1 ring-foreground/10 backdrop-blur-lg dark:bg-muted/60";

export function PillAccordion({ items, value, defaultValue = null, onValueChange, label, previousLabel = "Previous", nextLabel = "Next", closeLabel = "Close", className, style }: PillAccordionProps) {
  const uid = useId();
  const [own, setOwn] = useState<string | null>(defaultValue);
  // A paddle keeps focus while the card changes behind it, so the new card is announced.
  const [announcement, setAnnouncement] = useState("");
  const requested = value !== undefined ? value : own;
  const index = items.findIndex((i) => i.id === requested);
  // An open id that is no longer in the list counts as closed.
  const open = index >= 0 ? requested : null;
  const triggerId = (i: number) => `${uid}-t${i}`;
  const contentId = (i: number) => `${uid}-c${i}`;

  // The trigger turns inert and the card stops being inert in the same commit, so the focus move cannot miss.
  const set = (next: string | null) => {
    flushSync(() => {
      if (value === undefined) setOwn(next);
      onValueChange?.(next);
    });
  };
  const openAt = (i: number) => {
    set(items[i].id);
    document.getElementById(contentId(i))?.focus();
  };
  const close = () => {
    if (open === null) return;
    const at = index;
    set(null);
    document.getElementById(triggerId(at))?.focus();
  };
  const step = (by: -1 | 1) => {
    const next = items[index + by];
    if (index < 0 || !next) return;
    set(next.id);
    setAnnouncement(`${next.label}, ${index + by + 1} of ${items.length}`);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape" || open === null) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };

  const isOpen = open !== null;
  const atStart = index <= 0;
  const atEnd = index < 0 || index >= items.length - 1;

  return (
    <div data-open={isOpen || undefined} onKeyDown={onKeyDown} className={cn("group/pa relative isolate w-full @container/pa", className)} style={style}>
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="flex shrink-0 flex-col gap-4">
          <RoundButton glyph="close" label={closeLabel} shown={isOpen} onClick={close} className="mb-4" />
          <RoundButton glyph="up" label={previousLabel} disabled={atStart} shown={isOpen} onClick={() => step(-1)} />
          <RoundButton glyph="down" label={nextLabel} disabled={atEnd} shown={isOpen} onClick={() => step(1)} />
        </div>
        <ul aria-label={label} className="flex min-w-0 flex-col items-start gap-3">
          {items.map((item, i) => (
            <Pill key={item.id} item={item} open={item.id === open} triggerId={triggerId(i)} contentId={contentId(i)} onOpen={() => openAt(i)} />
          ))}
        </ul>
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
    </div>
  );
}

function useBorderBox(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState<Size | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize?.[0];
      const next = box ? { width: box.inlineSize, height: box.blockSize } : { width: el.offsetWidth, height: el.offsetHeight };
      setSize((s) => (s && s.width === next.width && s.height === next.height ? s : next));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

function Pill({ item, open, triggerId, contentId, onOpen }: { item: PillAccordionItem; open: boolean; triggerId: string; contentId: string; onOpen: () => void }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const triggerSize = useBorderBox(trigger);
  const contentSize = useBorderBox(content);
  // Both layers stay laid out, so the pill can grow between their measured boxes. Until measured, the trigger in
  // flow sizes the pill by itself.
  const size = open ? contentSize : triggerSize;
  return (
    <li
      data-open={open || undefined}
      style={size ?? undefined}
      className={cn(
        "group/pill relative overflow-hidden rounded-[1.75rem]",
        GLASS,
        !open && "hover:bg-background/85 dark:hover:bg-muted/80",
        // The size morphs over 450ms on an ease-in-out; the hover colour is a quick, small change.
        "transition-[width,height,background-color] duration-[450ms,450ms,150ms] ease-[cubic-bezier(0.645,0.045,0.355,1),cubic-bezier(0.645,0.045,0.355,1),ease]",
        "motion-reduce:transition-[background-color] motion-reduce:duration-150",
      )}
    >
      <button
        ref={trigger}
        id={triggerId}
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        inert={open}
        onClick={onOpen}
        className={cn(
          "flex h-12 w-max max-w-[calc(100cqw-5rem)] origin-left items-center gap-2.5 rounded-[inherit] ps-3 pe-6 text-[15px] font-medium whitespace-nowrap text-foreground rtl:origin-right sm:h-14 sm:ps-3.5 sm:pe-8 sm:text-base",
          "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          // Out of the way at once, back only once the card has mostly shrunk, so the label never spills over it.
          "transition-[opacity,scale] delay-200 duration-300 ease-out",
          "group-data-open/pill:scale-90 group-data-open/pill:opacity-0 group-data-open/pill:delay-0 group-data-open/pill:duration-150",
          "motion-reduce:group-data-open/pill:scale-100 motion-reduce:transition-opacity",
        )}
      >
        <span aria-hidden className="grid size-7 shrink-0 place-items-center [&_svg]:size-full">
          {item.icon ?? <Glyph name="plus" />}
        </span>
        <span className="truncate">{item.label}</span>
      </button>
      <div
        ref={content}
        id={contentId}
        role="group"
        aria-labelledby={triggerId}
        tabIndex={-1}
        inert={!open}
        className={cn(
          // Sized by its own text, not by the pill it grows out of.
          "absolute start-0 top-0 flex w-max max-w-[min(25rem,calc(100cqw-5rem))] flex-col gap-3 rounded-[inherit] p-6 text-[15px] leading-6 text-pretty text-foreground sm:p-7 sm:text-base",
          "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          // Leaves fast, and arrives once the card has room for it.
          "translate-y-3 opacity-0 transition-[opacity,translate] duration-150 ease-out",
          "group-data-open/pill:translate-y-0 group-data-open/pill:opacity-100 group-data-open/pill:delay-150 group-data-open/pill:duration-[400ms]",
          "motion-reduce:translate-y-0 motion-reduce:group-data-open/pill:delay-0",
        )}
      >
        {item.content}
      </div>
    </li>
  );
}

function RoundButton({ glyph, label, disabled = false, shown, onClick, className }: { glyph: "up" | "down" | "close"; label: string; disabled?: boolean; shown: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={disabled || undefined}
      inert={!shown}
      onClick={() => !disabled && onClick()}
      className={cn(
        "relative grid size-9 shrink-0 place-items-center rounded-full text-foreground after:absolute after:-inset-1 [&_svg]:size-5",
        GLASS,
        "hover:bg-background/90 aria-disabled:hover:bg-background/70 dark:hover:bg-muted/80",
        "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "scale-90 opacity-0 transition-[opacity,scale,background-color] duration-150 ease-out",
        "group-data-open/pa:scale-100 group-data-open/pa:opacity-100 group-data-open/pa:duration-[250ms,150ms,150ms] group-data-open/pa:aria-disabled:opacity-40",
        "group-data-open/pa:not-aria-disabled:motion-safe:active:scale-95 motion-reduce:scale-100",
        className,
      )}
    >
      <Glyph name={glyph} />
    </button>
  );
}

function Glyph({ name }: { name: "plus" | "up" | "down" | "close" }) {
  const d = { plus: "M12 8v8M8 12h8", up: "M7 14l5-5 5 5", down: "M7 10l5 5 5-5", close: "M7.5 7.5l9 9M16.5 7.5l-9 9" }[name];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === "plus" ? 1.6 : 2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {name === "plus" && <circle cx="12" cy="12" r="9.25" />}
      <path d={d} />
    </svg>
  );
}
