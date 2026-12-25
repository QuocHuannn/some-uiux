"use client";
/** @registry name="tear-off-tabs" type="ui" title="Tear-off Tabs" description="A notice with a row of paper tabs along its foot, one for each place. Pull a tab and it stretches, rips and is yours; gaps are the ones other people have. A button does the same, a refused place puts the tab back, and yours can be returned." */

import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { prefersReducedMotion, rubberBand } from "@/lib/some-uiux/motion";
import { Button } from "../button";

export interface TearOffTabsProps {
  title?: ReactNode;
  /** The notice itself. */
  children?: ReactNode;
  /** Written down each tab. Keep it under 16 letters. */
  tab?: string;
  /** How many tabs the paper has. Up to twelve stay wide enough for a finger on a phone. */
  places?: number;
  /** The tabs other people have, counted from 0. */
  taken?: readonly number[];
  /** The tab that is theirs. Leave it out and the component remembers it. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (tab: number | null) => void;
  /** Claims a place. Return the promise: when it rejects with an Error, the tab goes back and its message is shown. */
  onTake?: (tab: number) => void | Promise<unknown>;
  /** Gives it back. null means that a tab can't be returned. */
  onReturn?: ((tab: number) => void | Promise<unknown>) | null;
  /** What is on the tab they keep: a number, a time, a place. */
  mine?: ReactNode;
  takeLabel?: string;
  returnLabel?: string;
  /** Said when the last tab is gone. */
  full?: ReactNode;
  errorText?: string;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

/** Past this pull, in px, a tab comes off. */
const RIP = 40;

/** A torn edge that is the same for the server, the browser and every render: teeth from the tab's own number. */
const tooth = (i: number, k: number) => ((i * 37 + k * 61 + i * k * 13) % 11) / 10;
const TEETH = 5;
const stubEdge = (i: number) => `polygon(0 0,100% 0,${Array.from({ length: TEETH + 1 }, (_, k) => `${100 - (k / TEETH) * 100}% ${(4 + tooth(i, k) * 6).toFixed(1)}px`).join(",")})`;
const scrapEdge = (i: number) => `polygon(${Array.from({ length: 13 }, (_, k) => `${((k / 12) * 100).toFixed(1)}% ${(tooth(i, k) * 7).toFixed(1)}px`).join(",")},100% 100%,0 100%)`;

const PAPER = "bg-(--su-tab)";
/** Yours with --su-paper. In the dark it is a shade lighter than a card, so that a gap reads as a gap. */
const STOCK = "[--su-tab:var(--su-paper,var(--card))] dark:[--su-tab:var(--su-paper,color-mix(in_srgb,var(--foreground)_10%,var(--card)))]";
/** Follows the outline of a clipped shape, which a border or a box shadow cannot. */
const LIFT = "[filter:drop-shadow(0_0_0.7px_color-mix(in_srgb,var(--foreground)_60%,transparent))_drop-shadow(0_5px_8px_rgb(0_0_0/0.09))]";

function Tab({ index, text, last, first, falling, onTear, onLand }: { index: number; text: string; first: boolean; last: boolean; falling: boolean; onTear?: (index: number) => void; onLand: () => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const fall = useRef<Animation | null>(null);
  // Down, and still here: it was refused, so it hangs on the paper again.
  useEffect(() => {
    if (!falling) fall.current?.cancel();
  }, [falling]);
  const pull = useRef<{ x: number; y: number; off: boolean; far: number } | null>(null);
  const [held, setHeld] = useState(false);

  const away = (x: number, y: number) => {
    const el = ref.current;
    // The place is asked for as it leaves the hand, so nothing else can be taken while it falls.
    onTear?.(index);
    if (!el || prefersReducedMotion()) {
      if (el) el.style.transform = "";
      return onLand();
    }
    fall.current = el.animate(
      [
        { transform: `translate(${x}px,${y}px) rotate(${x / 6}deg)`, opacity: 1 },
        { transform: `translate(${x * 1.3 + 12}px,${y + 130}px) rotate(${x / 6 + 24}deg)`, opacity: 0 },
      ],
      { duration: 340, easing: "cubic-bezier(.5,0,.9,.5)", fill: "forwards" },
    );
    el.style.transform = "";
    fall.current.finished.then(onLand, () => {});
  };
  const move = (e: PointerEvent<HTMLSpanElement>) => {
    const p = pull.current;
    const el = ref.current;
    if (!p || !el) return;
    const dx = e.clientX - p.x;
    const dy = Math.max(0, e.clientY - p.y);
    const far = Math.hypot(dx, dy);
    p.far = Math.max(p.far, far);
    if (far > RIP) p.off = true;
    el.style.transform = p.off ? `translate(${dx}px,${dy}px) rotate(${dx / 6}deg)` : `rotate(${-rubberBand(dx, 160) / 4}deg) scaleY(${1 + rubberBand(dy, 90) / 260})`;
  };
  const up = (e: PointerEvent<HTMLSpanElement>) => {
    const p = pull.current;
    if (!p) return;
    pull.current = null;
    setHeld(false);
    // A plain tap tears it too. Not when another one was taken in the meantime, by a second finger or the button.
    if (onTear && e.type === "pointerup" && (p.off || p.far < 6)) return away(p.off ? e.clientX - p.x : 0, p.off ? Math.max(0, e.clientY - p.y) : 6);
    const el = ref.current;
    if (!el) return;
    const now = el.style.transform;
    el.style.transform = "";
    if (now && !prefersReducedMotion()) el.animate([{ transform: now }, { transform: "rotate(2deg)" }, { transform: "rotate(-1deg)" }, { transform: "none" }], { duration: 320, easing: "ease-out" });
  };

  return (
    <span
      ref={ref}
      data-tab={index}
      onPointerDown={(e) => {
        if (!onTear || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        pull.current = { x: e.clientX, y: e.clientY, off: false, far: 0 };
        setHeld(true);
      }}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      className={cn(
        "relative flex h-full min-w-0 flex-1 origin-top items-center justify-center overflow-hidden border-s border-dashed border-foreground/35 select-none",
        PAPER,
        first && "border-s-transparent",
        last && "border-e",
        // Sideways pulls are ours on a touch screen, up and down stays the page's.
        onTear && "cursor-grab touch-pan-y [@media(hover:hover)]:hover:bg-[color-mix(in_srgb,var(--foreground)_5%,var(--su-tab))]",
        held && "z-10 cursor-grabbing",
      )}
    >
      <span className="max-h-[calc(100%-12px)] overflow-hidden text-[12.5px] leading-none font-medium whitespace-nowrap [writing-mode:vertical-rl]">{text}</span>
    </span>
  );
}

const GONE: readonly number[] = [1, 4, 5];
const NONE: readonly number[] = [];

export function TearOffTabs(props: TearOffTabsProps) {
  const {
    title = "Guitar lessons, evenings",
    children = (
      <>
        <p>First song in the first hour. I come to you, or you to me, above the bike shop.</p>
        <p>Half an hour is $25. Beginners and people who gave up are both welcome.</p>
      </>
    ),
    tab = "Guitar, Marta",
    places = 9,
    // The sample notice comes with sample gaps; your own starts whole.
    taken = props.children ? NONE : GONE,
    value,
    defaultValue = null,
    onValueChange,
    onTake,
    onReturn,
    mine = (
      <>
        <p className="font-medium">Marta, guitar lessons</p>
        <p>555 0142, after five</p>
      </>
    ),
    takeLabel = "Take a tab",
    returnLabel = "Put it back",
    full = "They are all gone.",
    errorText = "That didn’t work, so the tab is back on the paper. Try again.",
    headingLevel = 3,
    className,
  } = props;
  const id = useId();
  const Heading = `h${headingLevel}` as "h2" | "h3" | "h4";
  const root = useRef<HTMLElement>(null);
  const [own, setOwn] = useState<number | null>(defaultValue);
  const have = value === undefined ? own : value;
  /** Torn off, and not yet said yes to. */
  const [asking, setAsking] = useState<number | null>(null);
  /** On its way down. It may be theirs, or refused, before it lands. */
  const [falling, setFalling] = useState<number | null>(null);
  const [returning, setReturning] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  // The button that was pressed gives way to the tab, or the tab's button to it. The focus goes along, but is never fetched from elsewhere.
  const inside = useRef(false);
  useEffect(() => {
    if (inside.current && document.activeElement === document.body) root.current?.querySelector<HTMLElement>("[data-mine], [data-take]")?.focus({ preventScroll: true });
  });

  const all = Array.from({ length: Math.max(1, places) }, (_, i) => i);
  const gone = (i: number) => i === have || i === asking || taken.includes(i);
  const free = all.filter((i) => !gone(i));
  const left = free.length;
  const busy = asking !== null || returning;

  const set = (next: number | null) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const why = (err: unknown) => (err instanceof Error && err.message ? err.message : errorText);
  const take = async (i: number) => {
    if (busy || have !== null) return;
    setRefusal(null);
    setAsking(i);
    try {
      await onTake?.(i);
      set(i);
    } catch (err) {
      setRefusal(why(err));
    }
    setAsking(null);
  };
  const tear = (i: number) => {
    setFalling(i);
    void take(i);
  };
  const giveBack = async () => {
    if (busy || have === null) return;
    setRefusal(null);
    setReturning(true);
    try {
      await onReturn?.(have);
      set(null);
    } catch (err) {
      setRefusal(err instanceof Error && err.message ? err.message : "That didn’t work. The tab is still yours.");
    }
    setReturning(false);
  };

  return (
    <section ref={root} data-slot="tear-off-tabs" aria-labelledby={`${id}-t`} onFocus={() => (inside.current = true)} onBlur={() => (inside.current = false)} className={cn("w-full max-w-sm text-card-foreground", STOCK, className)}>
      <div className={LIFT}>
        <div className={cn("rounded-t-[4px] px-5 pt-6 pb-5", PAPER)}>
          <Heading id={`${id}-t`} className="text-[22px] leading-[1.15] font-semibold tracking-[-0.02em] text-balance break-words">
            {title}
          </Heading>
          <div className="mt-2.5 grid gap-2 text-[14px] leading-relaxed text-pretty">{children}</div>
        </div>
        {/* The button below does what a pull does, so the tabs stay out of the accessibility tree. */}
        <div aria-hidden="true" className="-mt-px flex h-28 items-start border-t border-dashed border-foreground/35">
          {all.map((i) => (gone(i) && falling !== i ? <span key={i} data-gone={i} className={cn("h-2.5 min-w-0 flex-1", PAPER)} style={{ clipPath: stubEdge(i) }} /> : <Tab key={i} index={i} text={tab} first={i === 0} last={i < all.length - 1 && gone(i + 1)} falling={falling === i} onTear={busy || have !== null || falling !== null ? undefined : tear} onLand={() => setFalling(null)} />))}
        </div>
      </div>

      <div className="mt-4">
        {have !== null ? (
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className={cn("min-w-0 flex-1 basis-48", LIFT)}>
              <div data-mine="" tabIndex={-1} aria-label="Your tab" role="group" style={{ clipPath: scrapEdge(have) }} className={cn("px-4 pt-4 pb-3 text-[14px] leading-relaxed break-words outline-none", PAPER)}>
                {mine}
              </div>
            </div>
            {onReturn !== null && (
              <Button variant="ghost" size="lg" loading={returning} onClick={giveBack}>
                {returnLabel}
              </Button>
            )}
          </div>
        ) : !left && asking === null ? (
          <p tabIndex={-1} data-take="" className="text-[14px] leading-relaxed outline-none">
            {full}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Button data-take="" size="lg" loading={asking !== null} onClick={() => left && take(free[Math.floor(free.length / 2)]!)}>
              {takeLabel}
            </Button>
            <p className="text-[13px] text-muted-foreground tabular-nums">
              {left} of {all.length} left
            </p>
          </div>
        )}
        {refusal && (
          <p role="alert" className={cn("mt-2.5 text-[13px] leading-snug", STATE_TEXT.failed)}>
            {refusal}
          </p>
        )}
        <p role="status" className="sr-only">
          {asking !== null ? "Taking a tab" : have !== null ? "You have a tab" : ""}
        </p>
      </div>
    </section>
  );
}

export default TearOffTabs;
