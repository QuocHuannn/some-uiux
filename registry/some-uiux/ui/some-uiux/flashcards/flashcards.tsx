"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { createSpring, decideRelease, EASE, MOTION, prefersReducedMotion, releaseVelocity, type SpringHandle } from "@/lib/some-uiux/motion";
import { Button, buttonClass } from "@/components/ui/some-uiux/button";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import { DAY, RATINGS, isDue, rate, rateCurrent, startSession, syncSession, waitText, type CardProgress, type Rating, type StudySession, type StudySettings } from "./flashcards-utils";

export * from "./flashcards-utils";

/** One side of a card. A plain string is the same as { text }. */
export interface CardFace {
  text?: string;
  /** Smaller words under the text: an example, a reading, a hint. */
  note?: string;
  image?: { src: string; alt: string };
  /** A sound with its own play button. `label` says what it is without giving the answer away. */
  audio?: { src: string; label?: string };
  /** Language of the text, such as "pt", so a screen reader says it right. */
  lang?: string;
}
export interface StudyCard {
  id: string;
  front: string | CardFace;
  back: string | CardFace;
}

export interface FlashcardsProps {
  cards: readonly StudyCard[];
  /** Names the deck. */
  label: string;
  /** What is remembered from other days, by card id. Store what onRate gives you. A card that is not in it is new. */
  progress?: Readonly<Record<string, CardProgress>>;
  /** A card was rated. */
  onRate?: (card: StudyCard, rating: Rating, progress: CardProgress) => void;
  /** The last rating was taken back. `progress` is what it was before, null for a card that was new. */
  onUndo?: (card: StudyCard, progress: CardProgress | null) => void;
  /** Every card is done for now. */
  onDone?: (log: StudySession["log"]) => void;
  /** Minutes between first looks, days after the last of them, the longest wait. */
  settings?: Partial<StudySettings>;
  /** Words on the four buttons. */
  ratingLabels?: Readonly<Record<Rating, string>>;
  /** Buttons on the summary, such as a link back to the decks. */
  summaryActions?: ReactNode;
  /** Said when there are no cards at all. */
  empty?: ReactNode;
  /** Height of the card in px. Default 320. */
  height?: number;
  /** Your own clock, in ms. Default Date.now. */
  now?: () => number;
  className?: string;
}

const LABELS: Record<Rating, string> = { again: "Again", hard: "Hard", good: "Good", easy: "Easy" };
const DOT: Record<Rating, string> = { again: "bg-red-500", hard: "bg-amber-500", good: "bg-emerald-500", easy: "bg-sky-500" };
const STAMP = { again: "border-red-500/50 text-red-700 dark:text-red-300", good: "border-emerald-500/50 text-emerald-700 dark:text-emerald-300" };
const NONE: Record<string, CardProgress> = {};
const EMPTY: StudySession = { waiting: [], soon: [], current: null, progress: NONE, log: [] };
const clockNow = () => Date.now();
const faceOf = (f: string | CardFace): CardFace => (typeof f === "string" ? { text: f } : f);
const spoken = (f: CardFace) => [f.image?.alt, f.text, f.note].filter(Boolean).join(". ");
const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const SURFACE = "rounded-[min(20px,calc(var(--radius,1rem)*99))] border border-border bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-12px_rgb(0_0_0/0.18)]";

/* ── A side of the card ── */

function Sound({ src, label = "Play the sound", active }: { src: string; label?: string; active: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<"idle" | "playing" | "failed">("idle");
  useEffect(() => {
    if (!active) audio.current?.pause();
  }, [active]);
  return (
    <span className="flex flex-col items-center gap-2">
      <audio ref={audio} src={src} preload="metadata" onPlay={() => setState("playing")} onPause={() => setState((s) => (s === "failed" ? s : "idle"))} onEnded={() => setState("idle")} onError={() => setState("failed")} />
      <Button
        variant="secondary"
        size="lg"
        data-sound=""
        disabled={state === "failed"}
        className="rounded-full"
        onClick={() => {
          const el = audio.current;
          if (!el) return;
          if (state === "playing") return el.pause();
          el.currentTime = 0;
          el.play().catch(() => setState((s) => (el.error ? "failed" : s)));
        }}
        icon={
          state === "playing" ? (
            <svg {...S} fill="currentColor" stroke="none">
              <rect x="4" y="4" width="8" height="8" rx="1.5" />
            </svg>
          ) : (
            <svg {...S} fill="currentColor" stroke="none">
              <path d="M5 3.4v9.2a.6.6 0 0 0 .92.5l7.1-4.6a.6.6 0 0 0 0-1L5.92 2.9A.6.6 0 0 0 5 3.4Z" />
            </svg>
          )
        }
      >
        {state === "playing" ? "Stop" : label}
      </Button>
      {state === "failed" && (
        <span role="status" className="text-[12.5px] text-red-700 dark:text-red-300">
          This sound could not be loaded.
        </span>
      )}
    </span>
  );
}

function Side({ face, above, active }: { face: CardFace; above?: CardFace; active: boolean }) {
  const long = (face.text?.length ?? 0) + (face.image ? 40 : 0);
  return (
    <div className="su-scroll flex size-full touch-pan-y flex-col overflow-y-auto overscroll-contain p-5 sm:p-6">
      {above?.text && (
        <p lang={above.lang} className="mb-4 line-clamp-2 flex-none text-center text-[13px] text-pretty text-muted-foreground">
          {above.text}
        </p>
      )}
      <div className="m-auto flex w-full min-w-0 flex-col items-center gap-4 text-center">
        {face.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={face.image.src} alt={face.image.alt} draggable={false} className="max-h-[170px] min-h-0 w-auto max-w-full rounded-lg object-contain select-none" />
        )}
        {face.text && (
          <p lang={face.lang} className={cn("max-w-prose font-semibold tracking-tight text-balance [overflow-wrap:anywhere] whitespace-pre-line", long < 32 ? "text-[30px] leading-tight" : long < 110 ? "text-[21px] leading-snug" : "text-[16px] leading-relaxed font-medium")}>
            {face.text}
          </p>
        )}
        {face.audio && <Sound src={face.audio.src} label={face.audio.label} active={active} />}
        {face.note && <p className="max-w-prose text-[14px] leading-relaxed text-pretty text-muted-foreground">{face.note}</p>}
      </div>
    </div>
  );
}

interface Leaving {
  key: number;
  card: StudyCard;
  dir: 1 | -1;
  x: number;
}

/** The rated card on its way off the table. */
function Gone({ leaving, onDone }: { leaving: Leaving; onDone: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    const { x, dir } = leaving;
    const a = node.animate(
      [
        { transform: `translateX(${x}px) rotate(${x / 40}deg)`, opacity: 1 },
        { transform: `translateX(${dir * (node.offsetWidth * 0.8 + 40)}px) rotate(${dir * 10}deg)`, opacity: 0 },
      ],
      { duration: MOTION.slow, easing: EASE.out, fill: "forwards" },
    );
    a.onfinish = () => done.current();
    return () => a.cancel();
  }, [leaving]);
  return (
    <div ref={el} inert className={cn("pointer-events-none absolute inset-0 z-10", SURFACE)}>
      <Side face={faceOf(leaving.card.back)} above={faceOf(leaving.card.front)} active={false} />
    </div>
  );
}

interface Table {
  session: StudySession;
  /** The sessions before each rating, for undo. */
  past: readonly { session: StudySession; id: string; before: CardProgress | null }[];
  known: ReadonlySet<string>;
  ready: boolean;
  /** Studying ahead: every card is up, also after the session starts anew. */
  all: boolean;
  at: number;
}

export function Flashcards({ cards, label, progress = NONE, onRate, onUndo, onDone, settings, ratingLabels = LABELS, summaryActions, empty, height = 320, now = clockNow, className }: FlashcardsProps) {
  const root = useRef<HTMLElement>(null);
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  // The session starts after mount: which cards are up depends on the clock.
  const [table, setTable] = useState<Table>({ session: EMPTY, past: [], known: new Set(), ready: false, all: false, at: 0 });
  const { session, past, ready, at } = table;
  // The look a card is open for: another card on the table, for whatever reason, is always face down.
  const deals = `${session.current}-${session.log.length}`;
  const [open, setOpen] = useState<string | null>(null);
  const flipped = open === deals;
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  const [back, setBack] = useState<1 | -1 | 0>(0);

  const ids = cards.map((c) => c.id).join("\n");
  const tick = useRef(now);
  useEffect(() => {
    tick.current = now;
  });
  useEffect(() => {
    const list = ids ? ids.split("\n") : [];
    const t = tick.current();
    setTable((was) => {
      // Until the first rating anything that arrives late, cards or progress, starts the session anew. After it, only what changed.
      const known = new Set(list);
      const added = list.filter((id) => !was.known.has(id) && isDue(progress[id], t));
      const session = was.session.log.length ? syncSession(was.session, list, added, t) : startSession(list, progress, t, was.all);
      const past = was.past.filter((p) => known.has(p.id)).map((p) => ({ ...p, session: syncSession(p.session, list, added, t) }));
      return { ...was, session, past, known, ready: true, at: t };
    });
  }, [ids, progress]);

  const card = session.current === null ? undefined : byId.get(session.current);
  const was = session.current === null ? undefined : (session.progress[session.current] ?? progress[session.current]);
  const left = session.waiting.length + session.soon.length + (card ? 1 : 0);
  const learned = new Set(session.log.map((l) => l.id)).size - session.soon.length - (card && session.log.some((l) => l.id === session.current) ? 1 : 0);
  const waits = card && flipped ? (Object.fromEntries(RATINGS.map((r) => [r, waitText(rate(was, r, at, settings).due - at)])) as Record<Rating, string>) : null;

  /* ── Focus follows the card once somebody has used the deck. Safari does not focus a button that is clicked, so what had the focus does not tell. ── */
  const refocus = useRef(false);
  useLayoutEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    root.current?.querySelector<HTMLElement>("[data-next]")?.focus({ preventScroll: true });
  }, [flipped, session]);

  const flip = () => {
    if (!card) return;
    refocus.current = true;
    setTable((t) => ({ ...t, at: now() }));
    setBack(0);
    setOpen(flipped ? null : deals);
  };
  const answer = (rating: Rating, x = 0) => {
    if (!card || !flipped) return;
    refocus.current = true;
    const t = now();
    const next = rateCurrent(session, was, rating, at, settings);
    setTable({ ...table, session: next, past: [...past, { session, id: card.id, before: was ?? null }], at: t });
    setOpen(null);
    setBack(0);
    if (!prefersReducedMotion()) setLeaving({ key: next.log.length, card, dir: rating === "again" || rating === "hard" ? -1 : 1, x });
    onRate?.(card, rating, next.progress[card.id]!);
    if (next.current === null) onDone?.(next.log);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    refocus.current = true;
    const rating = session.log.at(-1)?.rating;
    setTable({ ...table, session: last.session, past: past.slice(0, -1), at: now() });
    setOpen(`${last.id}-${last.session.log.length}`);
    setLeaving(null);
    setBack(rating === "again" || rating === "hard" ? -1 : 1);
    const c = byId.get(last.id);
    if (c) onUndo?.(c, last.before);
  };
  const ahead = () => {
    refocus.current = true;
    const t = now();
    setOpen(null);
    setTable({ ...table, session: startSession([...byId.keys()], { ...progress, ...session.progress }, t, true), past: [], all: true, at: t });
  };

  // On an empty table a card that waits for minutes comes up by itself.
  const nextDue = card || !ready ? null : cards.reduce<number | null>((min, c) => {
    const p = session.progress[c.id] ?? progress[c.id];
    return p && (min === null || p.due < min) ? p.due : min;
  }, null);
  const resting = ready && !card && !session.log.length && cards.length > 0;
  useEffect(() => {
    if (!resting || nextDue === null) return;
    const t = setTimeout(() => {
      const time = tick.current();
      setTable((s) => ({ ...s, session: startSession([...s.known], progress, time), at: time }));
    }, Math.min(3_600_000, Math.max(1000, nextDue - tick.current() + 50)));
    return () => clearTimeout(t);
  }, [resting, nextDue, progress, at]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.repeat) return;
    if (e.key.toLowerCase() === "z" && !e.shiftKey) {
      if (past.length) {
        e.preventDefault();
        undo();
      }
      return;
    }
    if (e.metaKey || e.ctrlKey || !card) return;
    const on = (e.target as HTMLElement).closest("button, a, input, textarea");
    if ((e.key === " " || e.key === "Enter") && !on) {
      e.preventDefault();
      flip();
    } else if (flipped && RATINGS[Number(e.key) - 1]) {
      e.preventDefault();
      answer(RATINGS[Number(e.key) - 1]!);
    } else if (e.key.toLowerCase() === "r") root.current?.querySelector<HTMLElement>("[data-side]:not([inert]) [data-sound]")?.click();
  };

  /* ── Swiping, by touch or pen once the answer shows ── */
  const mover = useRef<HTMLDivElement>(null);
  const stampA = useRef<HTMLDivElement>(null);
  const stampG = useRef<HTMLDivElement>(null);
  const spring = useRef<SpringHandle | null>(null);
  const moveTo = (x: number) => {
    const el = mover.current;
    if (!el) return;
    el.style.transform = x ? `translateX(${x}px) rotate(${x / 40}deg)` : "";
    const share = Math.min(1, Math.abs(x) / (el.offsetWidth * 0.3 || 1));
    if (stampA.current) stampA.current.style.opacity = x < 0 ? String(share) : "0";
    if (stampG.current) stampG.current.style.opacity = x > 0 ? String(share) : "0";
  };
  useEffect(() => () => spring.current?.stop(), []);
  // Cards can come in during a swipe: it ends in the session of now.
  const latest = useRef(answer);
  useEffect(() => {
    latest.current = answer;
  });
  /** A swipe ends in a click on some browsers; it must not turn the card back. */
  const swiped = useRef(false);
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    swiped.current = false;
    if (!flipped || e.pointerType === "mouse" || !e.isPrimary || (e.target as Element).closest("button")) return;
    const el: HTMLDivElement = e.currentTarget;
    const id = e.pointerId;
    const from = { x: e.clientX, y: e.clientY };
    const base = spring.current?.running ? spring.current.value : 0;
    spring.current?.stop();
    let x = base;
    let on = false;
    const samples: { x: number; t: number }[] = [];
    const end = new AbortController();
    const { signal } = end;
    const move = (m: globalThis.PointerEvent) => {
      if (m.pointerId !== id) return;
      const dx = m.clientX - from.x;
      if (!on) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(m.clientY - from.y)) return;
        on = true;
        swiped.current = true;
        el.setPointerCapture?.(id);
      }
      x = base + dx;
      samples.push({ x: m.clientX, t: m.timeStamp });
      moveTo(x);
    };
    const settle = (m: globalThis.PointerEvent, cancelled: boolean) => {
      if (m.pointerId !== id) return;
      end.abort();
      const dir = cancelled || !on ? 0 : decideRelease({ offset: x, velocity: releaseVelocity(samples, m.timeStamp), size: el.offsetWidth });
      if (dir) return latest.current(dir > 0 ? "good" : "again", x);
      if (!x) return;
      spring.current = createSpring(x, { onUpdate: moveTo });
      spring.current.set(0);
    };
    el.addEventListener("pointermove", move, { signal });
    el.addEventListener("pointerup", (m) => settle(m, false), { signal });
    el.addEventListener("pointercancel", (m) => settle(m, true), { signal });
  };

  // A new card rises from the pile; one that was taken back returns from the side it left by.
  const dealt = useRef(deals);
  useLayoutEffect(() => {
    if (dealt.current === deals) return;
    dealt.current = deals;
    const el = mover.current;
    if (!el || prefersReducedMotion()) return;
    const a = el.animate(back ? [{ transform: `translateX(${back * 70}%) rotate(${back * 8}deg)`, opacity: 0 }, { transform: "none", opacity: 1 }] : [{ transform: "translateY(10px) scale(0.96)" }, { transform: "none" }], { duration: MOTION.glide, easing: EASE.glide });
    return () => a.cancel();
  }, [deals, back]);

  const undoButton = (
    <Button
      variant="ghost"
      size="sm"
      disabled={!past.length}
      onClick={undo}
      icon={
        <svg {...S}>
          <path d="M5.5 3 2.75 5.75 5.5 8.5M3 5.75h6.25a3.75 3.75 0 0 1 0 7.5H6.5" />
        </svg>
      }
    >
      Undo
    </Button>
  );

  const total = learned + left;
  return (
    <section ref={root} data-slot="flashcards" aria-label={label} onKeyDown={onKeyDown} className={cn("@container w-full min-w-0", className)}>
      <div className="mb-3 flex min-h-8 items-center gap-3">
        <div role="progressbar" aria-label="Cards done" aria-valuemin={0} aria-valuemax={Math.max(1, total)} aria-valuenow={learned} className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full origin-left rounded-full rtl:origin-right bg-[color:var(--su-accent,var(--primary))] transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ transform: `scaleX(${total ? learned / total : 0})` }} />
        </div>
        <span className="flex-none text-[13px] text-muted-foreground tabular-nums">{card ? `${left} left` : ready && session.log.length ? "Done" : "\u00a0"}</span>
        {undoButton}
      </div>

      {!ready ? (
        <div aria-hidden="true" className={cn("animate-pulse motion-reduce:animate-none", SURFACE)} style={{ height: height + 92 }} />
      ) : card ? (
        <>
          <div className="relative" style={{ height: height + 12 }}>
            {/* The rest of the pile. */}
            {left > 2 && <div aria-hidden="true" className={cn("absolute inset-x-5 top-6 bottom-0", SURFACE, "shadow-none")} />}
            {left > 1 && <div aria-hidden="true" className={cn("absolute inset-x-2.5 top-3 bottom-1.5", SURFACE, "shadow-none")} />}
            <div className="absolute inset-x-0 top-0 [perspective:1400px]" style={{ height }}>
              <div
                key={deals}
                ref={mover}
                onPointerDown={onPointerDown}
                onClick={(e) => {
                  // A press on the card turns it, unless it was for a button, a swipe or to select text.
                  if (swiped.current || (e.target as Element).closest("button") || document.getSelection()?.isCollapsed === false) return;
                  flip();
                }}
                className="relative size-full cursor-pointer touch-pan-y select-text [transform-style:preserve-3d]"
              >
                <div className="relative size-full transition-transform duration-(--su-dur-glide) ease-(--su-ease-glide) [transform-style:preserve-3d] motion-reduce:transition-none" style={{ transform: flipped ? "rotateY(180deg)" : "none" }}>
                  {([false, true] as const).map((isBack) => (
                    <div key={String(isBack)} data-side="" inert={isBack !== flipped} className={cn("absolute inset-0 [backface-visibility:hidden]", SURFACE, isBack && "[transform:rotateY(180deg)]")}>
                      <Side face={faceOf(isBack ? card.back : card.front)} above={isBack ? faceOf(card.front) : undefined} active={isBack === flipped} />
                    </div>
                  ))}
                </div>
                {waits && (
                  <>
                    <div ref={stampG} aria-hidden="true" className={cn("pointer-events-none absolute top-4 left-4 rounded-lg border-2 bg-card px-2.5 py-1 text-[14px] font-semibold opacity-0", STAMP.good)}>
                      {ratingLabels.good}, {waits.good}
                    </div>
                    <div ref={stampA} aria-hidden="true" className={cn("pointer-events-none absolute top-4 right-4 rounded-lg border-2 bg-card px-2.5 py-1 text-[14px] font-semibold opacity-0", STAMP.again)}>
                      {ratingLabels.again}, {waits.again}
                    </div>
                  </>
                )}
              </div>
              {leaving && <Gone key={leaving.key} leaving={leaving} onDone={() => setLeaving((l) => (l?.key === leaving.key ? null : l))} />}
            </div>
          </div>

          {/* Turning a card changes no text on the page, so the side that is up is said here. */}
          <p className="sr-only" aria-live="polite" lang={faceOf(flipped ? card.back : card.front).lang}>
            {spoken(faceOf(flipped ? card.back : card.front))}
          </p>
          <div className="mt-3 h-[68px]">
            {waits ? (
              <div role="group" aria-label="How well did you know it?" className="grid grid-cols-4 gap-2">
                {RATINGS.map((r, i) => (
                  <button key={r} type="button" data-next={r === "good" ? "" : undefined} aria-label={`${ratingLabels[r]}, comes back in ${waits[r]}`} aria-keyshortcuts={String(i + 1)} onClick={() => answer(r)} className={buttonClass("secondary", "md", false, "h-[60px] w-full min-w-0 flex-col gap-0.5 px-1 pointer-coarse:h-[60px]")}>
                    <span className="flex max-w-full items-center gap-1.5">
                      <span className={cn("size-1.5 flex-none rounded-full", DOT[r])} />
                      <span className="truncate">{ratingLabels[r]}</span>
                      <Kbd className="hidden @md:inline-flex pointer-coarse:hidden">{i + 1}</Kbd>
                    </span>
                    <span className="max-w-full truncate text-[12px] font-normal text-muted-foreground tabular-nums">{waits[r]}</span>
                  </button>
                ))}
              </div>
            ) : (
              <button type="button" data-next="" onClick={flip} className={buttonClass("primary", "lg", false, "h-[60px] w-full pointer-coarse:h-[60px]")}>
                Show the answer
                <Kbd className="hidden border-current/25 bg-transparent text-current @md:inline-flex pointer-coarse:hidden">Space</Kbd>
              </button>
            )}
          </div>
        </>
      ) : (
        <div className={cn("grid place-items-center", SURFACE, "shadow-xs")} style={{ minHeight: height + 92 }}>
          {!cards.length ? (
            (empty ?? <Empty title="No cards in this deck yet" description="They show here as soon as there are some." />)
          ) : session.log.length ? (
            <Summary session={session} at={at} labels={ratingLabels} actions={summaryActions} onAhead={ahead} />
          ) : (
            <Empty
              title="Nothing to go over right now"
              description={nextDue !== null ? `The next card comes back in ${waitText(nextDue - at)}.` : undefined}
              actions={
                <>
                  <Button variant="secondary" data-next="" onClick={ahead}>
                    Study ahead
                  </Button>
                  {summaryActions}
                </>
              }
            />
          )}
        </div>
      )}
    </section>
  );
}

function Summary({ session, at, labels, actions, onAhead }: { session: StudySession; at: number; labels: Readonly<Record<Rating, string>>; actions?: ReactNode; onAhead: () => void }) {
  const first = session.log.filter((l) => l.first);
  const known = first.filter((l) => l.rating !== "again").length;
  const share = RATINGS.map((r) => ({ r, n: first.filter((l) => l.rating === r).length })).filter((x) => x.n);
  // When they come back, the soonest first. More than four dates are too many to read.
  const back = new Map<string, { n: number; days: number }>();
  for (const l of first) {
    const p = session.progress[l.id]!;
    const wait = Math.max(0, p.due - at);
    const key = p.days === 1 && wait > DAY / 2 ? "Tomorrow" : `In ${waitText(wait)}`;
    back.set(key, { n: (back.get(key)?.n ?? 0) + 1, days: wait });
  }
  const dates = [...back].sort((a, b) => a[1].days - b[1].days);
  const shown = dates.length > 4 ? dates.slice(0, 3) : dates;
  const rest = dates.slice(shown.length).reduce((n, [, d]) => n + d.n, 0);
  return (
    <div className="w-full max-w-md p-6">
      <h3 className="text-[19px] font-semibold tracking-tight">That’s all for now</h3>
      <p role="status" className="mt-1 text-[14px] text-muted-foreground tabular-nums">
        You knew {known} of {first.length} {first.length === 1 ? "card" : "cards"} at the first look.
      </p>
      <div aria-hidden="true" className="mt-5 flex h-2 gap-0.5 overflow-hidden rounded-full">
        {share.map(({ r, n }) => (
          <span key={r} className={DOT[r]} style={{ flex: n }} />
        ))}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
        {share.map(({ r, n }) => (
          <li key={r} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={cn("size-1.5 rounded-full", DOT[r])} />
            {labels[r]} <span className="text-muted-foreground tabular-nums">{n}</span>
          </li>
        ))}
      </ul>
      <h4 className="mt-6 text-[13px] font-medium">They come back</h4>
      <dl className="mt-1.5 divide-y divide-border text-[13.5px]">
        {[...shown, ...(rest ? [["Later", { n: rest, days: Infinity }] as const] : [])].map(([when, { n }]) => (
          <div key={when} className="flex justify-between gap-4 py-2">
            <dt>{when}</dt>
            <dd className="text-muted-foreground tabular-nums">
              {n} {n === 1 ? "card" : "cards"}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" data-next="" onClick={onAhead} className={buttonClass("secondary", "md", false, focusRing)}>
          Go through them again
        </button>
        {actions}
      </div>
    </div>
  );
}

export default Flashcards;
