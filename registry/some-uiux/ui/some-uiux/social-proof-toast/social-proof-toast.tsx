"use client";

/**
 * SocialProofToast: a calm feed of recent sign-ups, upgrades and orders for a landing, pricing or checkout page. A new
 * note rises in front every few seconds while the older ones step back into a short stack. A pointer resting on it, or
 * keyboard focus inside the list, holds the feed and spreads the notes apart to be read. A Pause button stops the
 * feed for good, every note can be dismissed, and the feed rests off screen and in a hidden tab; reduced motion only
 * removes the travel. Feed it real events from your own backend: the component draws them, it never makes any up.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { SPRING, springEasing } from "@/lib/some-uiux/motion-utils";
import { cn, focusRing } from "@/lib/some-uiux/utils";

/** One thing that happened. */
export interface SocialProofEvent {
  /** Stable id for keys and callbacks. */
  id: string;
  /** Who: a first name, a company, or an anonymous phrase such as "A team in Porto". Medium weight. */
  name: string;
  /** The verb phrase that follows the name: "moved to the yearly plan". */
  action: string;
  /** Short context on the second line: a city, a seat count. */
  detail?: string;
  /** When, already phrased ("3 min ago"), so server and client render the same. */
  time?: string;
  /** A portrait URL; initials show when neither image nor icon is set. */
  image?: string;
  /** A mark or glyph for the round slot, in currentColor. */
  icon?: ReactNode;
  /** A check with a word: true reads "Confirmed", a string replaces it ("Paid order"). */
  confirmed?: boolean | string;
}

/** In the page flow, or pinned to a viewport corner (start and end follow the reading direction). */
export type SocialProofPosition = "inline" | "bottom-start" | "bottom-end" | "top-start" | "top-end";

export interface SocialProofToastProps {
  /** The feed, oldest first. It plays in order. */
  events: SocialProofEvent[];
  /** Time between notes in ms. Hover and focus pauses keep what is left of it. Default 5000. */
  interval?: number;
  /** Delay before the first note, in ms. Default 1200. */
  firstDelay?: number;
  /** How many notes stay stacked; past that, the oldest leaves from the back. Default 3. */
  maxVisible?: number;
  /** How many notes are already in place at first render, with no entrance. Default 0. */
  prefill?: number;
  /** Default "inline", in the page flow. A corner value pins the stack to the viewport; on phones it fills the width minus 16px on each side. */
  position?: SocialProofPosition;
  /** Start over after the last event. Default true. */
  loop?: boolean;
  /** Stop after this many notes in one visit. */
  limit?: number;
  /** Hold the feed from your code, say during an open dialog. */
  paused?: boolean;
  /** Spread the notes apart on hover and on keyboard focus inside the list. Default true. */
  spread?: boolean;
  /** Shows the Pause / Resume control above the stack. Default true; turn it off only with `limit` set. */
  pauseControl?: boolean;
  /** Visible name of the feed and of its region. Default "Happening now". */
  label?: string;
  /** A small tag next to the label, such as "Demo feed". */
  tag?: string;
  onShow?: (event: SocialProofEvent) => void;
  onDismiss?: (event: SocialProofEvent) => void;
  /** Turns each note into a button that calls this, such as opening a case study. */
  onSelect?: (event: SocialProofEvent) => void;
  className?: string;
}

const H = 64; // fixed note height
const GAP = 8; // gap between fanned notes
const STEP = 10; // how far each covered note peeks out
const SHRINK = 0.05; // how much smaller each covered note is
const MOVE = springEasing(SPRING.glide);

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const CHECK = (
  <svg {...svg}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M5.75 8.25l1.5 1.5 3-3.25" />
  </svg>
);
const CLOSE = (
  <svg {...svg}>
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);
const PAUSE = (
  <svg {...svg}>
    <path d="M6 4.25v7.5M10 4.25v7.5" />
  </svg>
);
const PLAY = (
  <svg {...svg}>
    <path d="M5.5 4.1v7.8a.4.4 0 0 0 .6.35l6.2-3.9a.4.4 0 0 0 0-.7L6.1 3.75a.4.4 0 0 0-.6.35z" />
  </svg>
);

const POSITION: Record<SocialProofPosition, string> = {
  inline: "relative",
  "bottom-start": "fixed inset-x-4 bottom-4 z-50 sm:inset-x-auto sm:start-6 sm:bottom-6 sm:w-[360px]",
  "bottom-end": "fixed inset-x-4 bottom-4 z-50 sm:inset-x-auto sm:end-6 sm:bottom-6 sm:w-[360px]",
  "top-start": "fixed inset-x-4 top-4 z-50 sm:inset-x-auto sm:start-6 sm:top-6 sm:w-[360px]",
  "top-end": "fixed inset-x-4 top-4 z-50 sm:inset-x-auto sm:end-6 sm:top-6 sm:w-[360px]",
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "·";

/** The sentence a screen reader hears for one note. */
export function socialProofText(e: SocialProofEvent) {
  const confirmed = e.confirmed ? `, ${e.confirmed === true ? "Confirmed" : e.confirmed}` : "";
  return `${e.name} ${e.action}${e.detail ? `, ${e.detail}` : ""}${e.time ? `, ${e.time}` : ""}${confirmed}`;
}

interface Shown {
  key: number;
  event: SocialProofEvent;
  /** Placed at first render with no entrance (prefill). */
  still?: boolean;
  /** Fading out; removed after the exit. */
  leaving?: boolean;
  /** Where it sat in the stack when it started to leave. */
  at?: number;
}

export function SocialProofToast({
  events,
  interval = 5000,
  firstDelay = 1200,
  maxVisible = 3,
  prefill = 0,
  position = "inline",
  loop = true,
  limit,
  paused: pausedProp = false,
  spread = true,
  pauseControl = true,
  label = "Happening now",
  tag,
  onShow,
  onDismiss,
  onSelect,
  className,
}: SocialProofToastProps) {
  const uid = useId();
  const top = position.startsWith("top");
  const seed = Math.min(prefill, events.length, maxVisible);
  const prefilled = () =>
    events
      .slice(0, seed)
      .map((event, i): Shown => ({ key: i, event, still: true }))
      .reverse();
  const [shown, setShown] = useState(prefilled);
  // The first events can come after mount: they start with the same notes in place.
  const [begun, setBegun] = useState(events.length > 0);
  if (!begun && events.length) {
    setBegun(true);
    setShown(prefilled());
  }
  const [userPaused, setUserPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [focusIn, setFocusIn] = useState<"list" | "bar" | null>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [done, setDone] = useState(false);
  const [note, setNote] = useState("");
  const [tick, setTick] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const pauseRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  // The feed's clock: where it is in `events`, how many notes it showed, the time left until the next one.
  const clock = useRef({ next: seed, count: seed, left: seed > 0 ? interval : firstDelay, key: seed });
  useLayoutEffect(() => {
    if (begun && !clock.current.count) clock.current = { next: seed, count: seed, left: seed > 0 ? interval : firstDelay, key: seed };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, with the first events
  }, [begun]);
  const dismissed = useRef(new Set<string>());
  const latest = useRef({ events, loop, limit, onShow, interval, maxVisible });
  useEffect(() => {
    latest.current = { events, loop, limit, onShow, interval, maxVisible };
  });
  const exits = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const set = exits.current;
    return () => set.forEach(clearTimeout);
  }, []);

  const fanned = spread && (hover || focusIn === "list");
  const running = !pausedProp && !userPaused && !hover && !focusIn && onScreen && !tabHidden && !done && events.length > 0;

  // Off screen and in hidden tabs the feed rests.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(!!e?.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    const vis = () => setTabHidden(document.visibilityState === "hidden");
    vis();
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const removeLater = useCallback((key: number) => {
    const t = setTimeout(() => {
      exits.current.delete(t);
      setShown((s) => s.filter((x) => x.key !== key));
    }, 180);
    exits.current.add(t);
  }, []);

  // One timer for the feed; a pause keeps the time that was left.
  useEffect(() => {
    if (!running) return;
    const c = clock.current;
    const started = performance.now();
    let fired = false;
    const t = setTimeout(() => {
      fired = true;
      const { events: list, loop: again, limit: cap, onShow: show, interval: gap, maxVisible: max } = latest.current;
      // Skip what the visitor dismissed; stop at the end (or the limit) when not looping.
      let pick: SocialProofEvent | undefined;
      for (let tries = 0; tries < list.length; tries++) {
        if (c.next >= list.length) {
          if (!again) break;
          c.next = 0;
        }
        const e = list[c.next++]!;
        if (!dismissed.current.has(e.id)) {
          pick = e;
          break;
        }
      }
      if (!pick) {
        setDone(true);
        return;
      }
      const key = ++c.key;
      c.count += 1;
      c.left = gap;
      const event = pick;
      setShown((s) => {
        const live = s.filter((x) => !x.leaving);
        const next: Shown[] = [{ key, event }, ...s];
        // The oldest beyond the limit fades from the back.
        live.slice(max - 1).forEach((x, k) => {
          const i = next.findIndex((y) => y.key === x.key);
          if (i >= 0) next[i] = { ...x, leaving: true, at: max + k };
          removeLater(x.key);
        });
        return next;
      });
      show?.(event);
      if ((cap !== undefined && c.count >= cap) || (!again && c.next >= list.length)) setDone(true);
      else setTick((n) => n + 1);
    }, Math.max(0, c.left));
    return () => {
      clearTimeout(t);
      if (!fired) c.left = Math.max(0, c.left - (performance.now() - started));
    };
  }, [running, tick, removeLater]);

  const live = shown.filter((x) => !x.leaving);

  const dismiss = (key: number, viaKey: boolean) => {
    const at = live.findIndex((x) => x.key === key);
    const item = live[at];
    if (!item) return;
    dismissed.current.add(item.event.id);
    setShown((s) => s.map((x) => (x.key === key ? { ...x, leaving: true, at } : x)));
    removeLater(key);
    onDismiss?.(item.event);
    setNote(`Dismissed: ${item.event.name} ${item.event.action}`);
    // Focus moves to the next note's dismiss button (older, then newer), else to Pause, else the region.
    const target = live[at + 1] ?? live[at - 1];
    const root = rootRef.current;
    const wasInside = viaKey || (root?.contains(document.activeElement) ?? false);
    if (!wasInside) return;
    requestAnimationFrame(() => {
      const btn = target ? root?.querySelector<HTMLButtonElement>(`[data-su-proof-dismiss="${target.key}"]`) : null;
      (btn ?? pauseRef.current ?? root)?.focus();
    });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape" || live.length === 0) return;
    const holder = (e.target as HTMLElement).closest<HTMLElement>("[data-su-proof-key]");
    const key = holder ? Number(holder.dataset.suProofKey) : live[0]!.key;
    e.preventDefault();
    dismiss(key, true);
  };

  const togglePause = () => {
    setUserPaused((p) => !p);
    setNote(userPaused ? "Activity resumed" : "Activity paused");
  };

  // The stack keeps one height (the front note and the peeking edges); fanned notes spread past it over the page, so
  // nothing around it moves. The Pause row sits on the front note's side, where the fan never covers it.
  const height = H + (Math.max(1, maxVisible) - 1) * STEP;

  // The label and Pause sit on the front note's side (below a bottom stack), in reading order.
  const bar = (
    <div className={cn("flex items-center justify-between gap-2 px-1", top ? "mb-2" : "mt-2")}>
      <p className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
        <span className="truncate">{label}</span>
        {tag && <span className="flex-none rounded-full border px-1.5 py-px text-[11px] leading-4">{tag}</span>}
      </p>
      {pauseControl && (
        <button
          ref={pauseRef}
          type="button"
          aria-pressed={userPaused}
          onClick={togglePause}
          className={cn(
            "inline-flex h-6 flex-none items-center gap-1 rounded-full px-2 text-[12px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground pointer-coarse:h-8 [&_svg]:size-3",
            focusRing,
          )}
        >
          {userPaused ? PLAY : PAUSE}
          {userPaused ? "Resume" : "Pause"}
        </button>
      )}
    </div>
  );

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={(e) => setFocusIn(listRef.current?.contains(e.target) ? "list" : "bar")}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusIn(null);
      }}
      style={{ "--su-proof-rise": top ? "-16px" : "16px" } as CSSProperties}
      className={cn("flex w-full max-w-[360px] flex-col outline-none", POSITION[position], className)}
    >
      {top && bar}
      <ol ref={listRef} aria-label={`${label}, newest first`} className="relative" style={{ height }}>
        {shown.map((s) => {
          const i = live.findIndex((x) => x.key === s.key);
          const depth = s.leaving ? (s.at ?? 0) : i;
          const covered = !fanned && depth > 0;
          // Without spread a covered note never comes out from behind the front one: its hidden controls leave the Tab
          // order (the sentence stays readable), and they come back once it reaches the front.
          const tab = !spread && covered ? -1 : undefined;
          const y = fanned ? depth * (H + GAP) : depth * STEP;
          const scale = fanned ? 1 : 1 - depth * SHRINK;
          const text = socialProofText(s.event);
          const e = s.event;
          const body = (
            <>
              <span aria-hidden="true" className="grid size-9 flex-none place-items-center overflow-hidden rounded-full bg-muted text-[12px] font-medium text-muted-foreground [&_svg]:size-[18px]">
                {e.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- any portrait URL the caller passes
                  <img src={e.image} alt="" className="size-full object-cover" />
                ) : (
                  (e.icon ?? initials(e.name))
                )}
              </span>
              <span aria-hidden="true" className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
                <span className="truncate text-[13px] text-muted-foreground">
                  <span className="font-medium text-foreground">{e.name}</span> {e.action}
                </span>
                <span className="flex min-w-0 items-center gap-1 text-[12px] text-muted-foreground">
                  <span className="truncate">{[e.detail, e.time].filter(Boolean).join(" · ")}</span>
                  {e.confirmed && (
                    <span className="flex flex-none items-center gap-1 text-emerald-700 dark:text-emerald-400 [&_svg]:size-3.5">
                      {(e.detail || e.time) && <span className="text-muted-foreground">·</span>}
                      {CHECK}
                      {e.confirmed === true ? "Confirmed" : e.confirmed}
                    </span>
                  )}
                </span>
              </span>
              <span className="sr-only">{text}</span>
            </>
          );
          return (
            <li
              key={s.key}
              data-su-proof-key={s.key}
              data-entering={!s.still && i === 0 && !s.leaving ? "" : undefined}
              aria-hidden={s.leaving || undefined}
              inert={s.leaving || undefined}
              className={cn(
                "group/proof absolute inset-x-0 h-16 rounded-2xl border bg-card text-card-foreground shadow-[0_8px_24px_-12px_rgb(0_0_0/0.18)] transition-[transform,opacity] motion-reduce:transition-[opacity]",
                top ? "top-0 origin-bottom" : "bottom-0 origin-top",
                "data-[entering]:animate-[su-social-proof-in_var(--su-dur-slow,280ms)_var(--su-ease-out)_both] motion-reduce:data-[entering]:animate-[su-social-proof-fade_var(--su-dur,180ms)_ease-out_both]",
              )}
              style={{
                transform: s.leaving ? `translateY(${top ? y : -y}px) scale(${scale * 0.96})` : `translateY(${top ? y : -y}px) scale(${scale})`,
                opacity: s.leaving ? 0 : 1,
                zIndex: 20 - Math.max(0, depth),
                transitionDuration: s.leaving ? "160ms" : `${MOVE.ms}ms`,
                transitionTimingFunction: s.leaving ? "ease-out" : MOVE.css,
              }}
            >
              <div className={cn("flex h-full items-center gap-3 pr-2 pl-3 transition-opacity duration-150", covered && "opacity-0")}>
                {onSelect ? (
                  <button type="button" tabIndex={tab} onClick={() => onSelect(e)} className={cn("-my-1 flex min-w-0 flex-1 items-center gap-3 rounded-xl py-1", focusRing)}>
                    {body}
                  </button>
                ) : (
                  <div className="flex min-w-0 flex-1 items-center gap-3">{body}</div>
                )}
                <button
                  type="button"
                  data-su-proof-dismiss={s.key}
                  tabIndex={tab}
                  aria-label={`Dismiss: ${e.name} ${e.action}`}
                  onClick={(ev) => dismiss(s.key, ev.detail === 0)}
                  className={cn(
                    "grid size-7 flex-none place-items-center rounded-full text-muted-foreground transition-[opacity,background-color] duration-(--su-dur-fast) hover:bg-muted hover:text-foreground pointer-coarse:size-9 [&_svg]:size-3.5",
                    "pointer-fine:opacity-0 pointer-fine:group-hover/proof:opacity-100 pointer-fine:focus-visible:opacity-100",
                    focusRing,
                  )}
                >
                  {CLOSE}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      {!top && bar}
      <p id={`${uid}-status`} role="status" aria-live="polite" className="sr-only">
        {note}
      </p>
    </div>
  );
}

export default SocialProofToast;
