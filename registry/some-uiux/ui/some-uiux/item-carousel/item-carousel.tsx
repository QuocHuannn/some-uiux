"use client";
/** @registry name="item-carousel" type="ui" title="Item Carousel" description="Results an agent found, as a row of cards to swipe or step through: a picture, a name, a line and a price on each, and a Choose button that sends the pick. The receipt keeps only the chosen card." */
// Adapted from assistant-ui/tool-ui (MIT, © 2025 AgentbaseAI Inc.) apps/www/components/tool-ui/item-carousel/item-carousel.tsx and item-card.tsx @49a8702.

import { Children, useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { AnswerCardFooter, AnswerCardHeader, BackGlyph, ChevronGlyph, FooterNote, LiveNote, ReceiptNote, SubmitError, answerCardClass, useAnswerSubmit, useKeepFocus } from "@/lib/some-uiux/answer-card";

export interface CarouselItem {
  id: string;
  name: string;
  /** One line under the name: a place, a size, a rating. */
  subtitle?: string;
  /** Shown as written: "$129", "From €80 a night". */
  price?: string;
  image?: string;
  imageAlt?: string;
  /** A short tag on the picture: "Best match", "New". */
  badge?: string;
  /** Shown but not choosable; `unavailableLabel` replaces the button. */
  unavailable?: boolean;
}

export interface ItemCarouselProps {
  items: CarouselItem[];
  title?: ReactNode;
  description?: ReactNode;
  /** Cards in view on a narrow card. Default 1.2, so the next one peeks. */
  perView?: number;
  /** Cards in view from 512px of card width. Default 2.4. */
  perViewWide?: number;
  /** The chosen item id. With `submitted` it renders a past turn. */
  value?: string;
  defaultValue?: string;
  submitted?: boolean;
  defaultSubmitted?: boolean;
  /** Sends the pick. A promise keeps that button busy; a rejection keeps the card open with the reason. */
  onSubmit?: (id: string) => void | Promise<unknown>;
  /** Default "Choose". */
  chooseLabel?: string;
  /** Default "Unavailable". */
  unavailableLabel?: string;
  /** Receipt text before the name. Default "Chose". */
  submittedLabel?: string;
  disabled?: boolean;
  /** Default "No longer taking answers". */
  disabledNote?: ReactNode;
  className?: string;
}

const initials = (s: string) =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

function Picture({ item, className }: { item: CarouselItem; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (item.image && !broken)
    return (
      // A plain img: the source is data from the agent, any host, so next/image config cannot be assumed.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={item.image} alt={item.imageAlt ?? ""} loading="lazy" draggable={false} onError={() => setBroken(true)} className={cn("object-cover", className)} />
    );
  return (
    <span aria-hidden="true" className={cn("grid place-items-center bg-muted text-[15px] font-semibold text-muted-foreground", className)}>
      {initials(item.name)}
    </span>
  );
}

const GAP = 12;
// At an edge the arrow stays focusable (aria-disabled), so pressing it to the end never drops keyboard focus.
const ARROW = cn(
  "grid size-7 place-items-center rounded-full border bg-background text-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-accent aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-background",
  focusRing,
);

/**
 * A row of cards on native scroll-snap: swipe, trackpad and wheel need no script. The list keeps list semantics (a
 * card is a list item), takes a Tab stop for Left, Right, Home and End, and the arrow buttons step one card.
 * The number in view follows the card's own width: `perView` under 512px, `perViewWide` from there.
 */
function ItemRow({ label, perView, perViewWide, children }: { label: string; perView: number; perViewWide: number; children: ReactNode }) {
  const slides = Children.toArray(children);
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const sync = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const start = el.scrollLeft <= 2;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setEdge((e) => (e.start === start && e.end === end ? e : { start, end }));
  }, []);
  useEffect(() => {
    sync();
    const el = track.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
    // More items than before can overflow a track that keeps its size.
  }, [sync, slides.length]);
  const behavior = (): ScrollBehavior => (prefersReducedMotion() ? "auto" : "smooth");
  const step = (dir: 1 | -1) => {
    const el = track.current;
    const first = el?.firstElementChild;
    if (!el || !first) return;
    el.scrollBy({ left: dir * (first.getBoundingClientRect().width + GAP), behavior: behavior() });
  };
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.target !== e.currentTarget) return;
    const el = e.currentTarget;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") step(e.key === "ArrowRight" ? 1 : -1);
    else if (e.key === "Home" || e.key === "End") el.scrollTo({ left: e.key === "Home" ? 0 : el.scrollWidth, behavior: behavior() });
    else return;
    e.preventDefault();
  };
  const basis = "calc((100% - var(--sui-gap) * (var(--sui-pv) - 1)) / var(--sui-pv))";
  const scrolls = !(edge.start && edge.end);
  return (
    <div className="grid gap-2.5">
      <ul
        ref={track}
        tabIndex={0}
        aria-label={label}
        onScroll={sync}
        onKeyDown={onKeyDown}
        style={{ gap: GAP, "--sui-gap": `${GAP}px`, "--sui-pv-base": perView, "--sui-pv-wide": perViewWide } as CSSProperties}
        className={cn(
          "relative -mx-1 flex snap-x snap-mandatory scroll-px-1 overflow-x-auto overscroll-x-contain rounded-xl px-1 py-1 [scrollbar-width:none] [--sui-pv:var(--sui-pv-base)] @lg/answer:[--sui-pv:var(--sui-pv-wide)] [&::-webkit-scrollbar]:hidden",
          focusRing,
        )}
      >
        {slides.map((slide, i) => (
          <li key={i} style={{ flex: `0 0 ${basis}` }} className="min-w-0 snap-start">
            {slide}
          </li>
        ))}
      </ul>
      {scrolls ? (
        <div className="flex justify-end gap-2">
          <button type="button" aria-label="Previous" aria-disabled={edge.start || undefined} onClick={() => !edge.start && step(-1)} className={ARROW}>
            <BackGlyph className="size-4" />
          </button>
          <button type="button" aria-label="Next" aria-disabled={edge.end || undefined} onClick={() => !edge.end && step(1)} className={ARROW}>
            <ChevronGlyph className="size-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Results as a row of cards that swipe, scroll and step with arrow buttons or the arrow keys, with the next card
 * peeking so the row reads as more. Each card has a picture (or initials), a name, a line, a price and Choose. A
 * choice sends at once: that button is busy and the rest are off until it lands, then the row shrinks to the chosen
 * item.
 */
export function ItemCarousel({
  items,
  title,
  description,
  perView = 1.2,
  perViewWide = 2.4,
  value,
  defaultValue,
  submitted,
  defaultSubmitted,
  onSubmit,
  chooseLabel = "Choose",
  unavailableLabel = "Unavailable",
  submittedLabel = "Chose",
  disabled = false,
  disabledNote = "No longer taking answers",
  className,
}: ItemCarouselProps) {
  const uid = useId();
  const [own, setOwn] = useState<string | undefined>(defaultValue);
  const [trying, setTrying] = useState<string | null>(null);
  const chosenId = value ?? own;
  const { done, pending, error, submit } = useAnswerSubmit<[string]>({
    submitted,
    defaultSubmitted,
    onSubmit: (id) => {
      if (value === undefined) setOwn(id);
      return onSubmit?.(id);
    },
    disabled,
  });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const chosen = items.find((i) => i.id === chosenId);

  const choose = async (id: string) => {
    setTrying(id);
    const ok = await submit(id);
    if (!ok && value === undefined) setOwn(defaultValue);
    setTrying(null);
  };

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      data-slot="item-carousel"
      data-state={done ? "submitted" : pending ? "pending" : disabled ? "disabled" : "idle"}
      aria-labelledby={title ? `${uid}-t` : undefined}
      aria-label={title ? undefined : "Results"}
      aria-busy={pending || undefined}
      className={cn(answerCardClass, "max-w-2xl", className)}
    >
      <AnswerCardHeader id={`${uid}-t`} title={title} description={description} aside={!done ? <span className="text-[12.5px] text-muted-foreground tabular-nums">{items.length === 1 ? "1 result" : `${items.length} results`}</span> : undefined} />
      {done ? (
        chosen ? (
          <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-2">
            <Picture item={chosen} className="size-14 shrink-0 rounded-lg" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="leading-snug font-medium break-words">{chosen.name}</span>
              {chosen.subtitle ? <span className="text-[12.5px] leading-snug text-muted-foreground">{chosen.subtitle}</span> : null}
            </span>
            {chosen.price ? <span className="shrink-0 pr-1 font-medium tabular-nums">{chosen.price}</span> : null}
          </div>
        ) : null
      ) : (
        <ItemRow label={typeof title === "string" ? title : "Results"} perView={perView} perViewWide={perViewWide}>
          {items.map((item) => {
            const off = disabled || item.unavailable;
            return (
              <article key={item.id} aria-label={item.name} className="flex h-full flex-col overflow-hidden rounded-xl border bg-background">
                <div className="relative">
                  <Picture item={item} className="aspect-[4/3] w-full" />
                  {item.badge ? (
                    <span className="absolute top-2 left-2 inline-flex h-5 items-center rounded-[5px] bg-background/90 px-1.5 text-[11px] font-medium text-foreground shadow-xs backdrop-blur-sm">{item.badge}</span>
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col gap-0.5 p-3">
                  <h4 className="line-clamp-2 text-[13.5px] leading-snug font-medium break-words">{item.name}</h4>
                  {item.subtitle ? <p className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">{item.subtitle}</p> : null}
                  <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                    <span className="min-w-0 truncate text-[13.5px] font-semibold tabular-nums">{item.price}</span>
                    {!disabled ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        aria-label={item.unavailable ? `${item.name}, ${unavailableLabel}` : `${chooseLabel} ${item.name}`}
                        loading={pending && trying === item.id}
                        disabled={off || (pending && trying !== item.id)}
                        onClick={() => void choose(item.id)}
                      >
                        {item.unavailable ? unavailableLabel : chooseLabel}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </ItemRow>
      )}
      <SubmitError message={done || disabled ? null : error} />
      {done || disabled ? (
        <AnswerCardFooter>
          {done ? (
            <ReceiptNote>{chosen ? `${submittedLabel} ${chosen.name}` : submittedLabel}</ReceiptNote>
          ) : (
            <FooterNote>{disabledNote}</FooterNote>
          )}
        </AnswerCardFooter>
      ) : null}
      <LiveNote>{done && chosen ? `${submittedLabel} ${chosen.name}` : pending ? "Sending" : ""}</LiveNote>
    </section>
  );
}

export default ItemCarousel;
