"use client";
/** @registry name="ticket-router" type="ui" title="Ticket Router" description="A live triage card: incoming messages are read one at a time, labelled with what they want, the sender's mood and how sure the model is, then handed to a team and a person. Uncertain ones wait in a review shelf where one click sends them on." */

/*
 * Ticket Router. One message at a time goes through four beats: it arrives, the classifier reads it, its labels show,
 * and it lands in a team row (count rolls, the latest line swaps) or on the review shelf when the classifier is unsure.
 * One timer or one classify call runs at a time. The flow holds while the pointer or focus is inside the card, while it
 * is off screen or the tab is hidden, and when paused; holding aborts a classify call in flight, which reruns on resume.
 * Automatic routing is not announced; only what a person does (pause, resume, retry, send on) is.
 */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, Odometer, SwapText, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";

export type TicketChannel = "email" | "chat" | "sms" | "voicemail";
export type TicketMood = "calm" | "neutral" | "upset";

export interface RouterTicket {
  id: string;
  channel: TicketChannel;
  from: string;
  subject: string;
  preview: string;
  /** Preformatted, such as "09:14". */
  at?: string;
}

export interface RouterLane {
  id: string;
  label: string;
  /** Who takes tickets, in turn. */
  people?: string[];
  /** Tickets routed before the card mounted. */
  count?: number;
}

export interface TicketVerdict {
  /** What the sender wants, in a few words. */
  intent: string;
  mood: TicketMood;
  /** 0 to 1. */
  confidence: number;
  /** The lane it belongs to. An unknown id goes to review. */
  lane: string;
}

export interface RoutedTicket extends RouterTicket {
  verdict: TicketVerdict | null;
  /** Lane id, or null while it waits for review. */
  lane: string | null;
  assignee?: string;
}

export interface TicketRouterProps {
  tickets: RouterTicket[];
  lanes: RouterLane[];
  /** Your classifier. Throw an Error with a short reason to show Retry and Ask a person. */
  classify: (ticket: RouterTicket, context: { signal: AbortSignal }) => Promise<TicketVerdict>;
  /** Below this confidence a ticket waits for review. Default 0.75. */
  reviewBelow?: number;
  /** Start over when the queue runs out. Default false: the stage reads All caught up until more tickets are appended. */
  loop?: boolean;
  paused?: boolean;
  defaultPaused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  onRoute?: (ticket: RoutedTicket) => void;
  /** A person sent a waiting ticket on. */
  onReview?: (ticket: RoutedTicket, lane: string) => void;
  onError?: (ticket: RouterTicket, error: unknown) => void;
  /** Milliseconds a ticket spends on stage, at least. Default 2200. */
  pace?: number;
  title?: ReactNode;
  /** Named next to the title and while reading. */
  model?: string;
  /** Announcements end with "Simulated, nothing was sent". */
  simulated?: boolean;
  className?: string;
}

type Beat = "arrive" | "read" | "show" | "land" | "error";
interface Stage {
  ticket: RouterTicket;
  beat: Beat;
  verdict: TicketVerdict | null;
  error?: string;
  /** Attempt counter, so a retry reruns the read. */
  attempt: number;
}

const MOOD: Record<TicketMood, { label: string; cls: string }> = {
  calm: { label: "Calm", cls: "text-emerald-700 dark:text-emerald-400" },
  neutral: { label: "Neutral", cls: "text-muted-foreground" },
  upset: { label: "Upset", cls: "text-red-600 dark:text-red-400" },
};
const CHANNEL: Record<TicketChannel, string> = { email: "Email", chat: "Chat", sms: "Text message", voicemail: "Voicemail" };
const HISTORY = 80;

/** A routed ticket with its key for this pass through the queue (a looping queue repeats ids). */
type Routed = RoutedTicket & { rk: string };
function strip(t: Routed): RoutedTicket {
  const { rk, ...rest } = t;
  void rk;
  return rest;
}

export function TicketRouter({
  tickets,
  lanes,
  classify,
  reviewBelow = 0.75,
  loop = false,
  paused: pausedProp,
  defaultPaused = false,
  onPausedChange,
  onRoute,
  onReview,
  onError,
  pace = 2200,
  title = "Inbound triage",
  model = "Lumen Swift 2 mini",
  simulated = false,
  className,
}: TicketRouterProps) {
  const uid = useId();
  const [ownPaused, setOwnPaused] = useState(defaultPaused);
  const paused = pausedProp ?? ownPaused;
  // A person working the review shelf holds the flow, so nothing moves while they decide.
  const [held, setHeld] = useState({ pointer: false, focus: false });
  const [visible, setVisible] = useState(true);
  const [next, setNext] = useState(0);
  const [stage, setStage] = useState<Stage | null>(null);
  const [routed, setRouted] = useState<Routed[]>([]);
  const [cycle, setCycle] = useState(0);
  const [turns, setTurns] = useState<Record<string, number>>({});
  const [live, setLive] = useState("");
  const suffix = simulated ? " Simulated, nothing was sent." : "";
  const running = !paused && !held.pointer && !held.focus && visible;
  const done = !stage && next >= tickets.length && !loop;

  const latest = useRef({ classify, onRoute, onError, lanes, reviewBelow, tickets, loop, turns });
  const cycleRef = useRef(cycle);
  useEffect(() => {
    latest.current = { classify, onRoute, onError, lanes, reviewBelow, tickets, loop, turns };
    cycleRef.current = cycle;
  });

  // Off screen or in a hidden tab, the flow waits.
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let onScreen = true;
    const sync = () => setVisible(onScreen && document.visibilityState !== "hidden");
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([e]) => ((onScreen = e.isIntersecting), sync()));
    io?.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  // The engine: each beat schedules the next one, and only while running.
  const beat = stage?.beat;
  const ticketId = stage?.ticket.id;
  const attempt = stage?.attempt ?? 0;
  useEffect(() => {
    if (!running) return;
    const reduced = prefersReducedMotion();
    const { tickets: list, loop: again } = latest.current;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const after = (ms: number, fn: () => void) => timers.push(setTimeout(fn, reduced ? Math.min(ms, 400) : ms));
    const ctl = new AbortController();

    if (!stage) {
      // Pick the next ticket, or start over.
      if (next < list.length) after(320, () => setStage({ ticket: list[next], beat: "arrive", verdict: null, attempt: 0 }));
      else if (again && list.length)
        after(900, () => {
          setNext(0);
          setCycle((c) => c + 1);
        });
    } else if (beat === "arrive") {
      after(380, () => setStage((s) => (s && s.ticket.id === ticketId ? { ...s, beat: "read" } : s)));
    } else if (beat === "read") {
      const started = performance.now();
      const ticket = stage.ticket;
      latest.current
        .classify(ticket, { signal: ctl.signal })
        .then((verdict) => {
          if (ctl.signal.aborted) return;
          const wait = Math.max(0, pace * 0.35 - (performance.now() - started));
          after(wait, () => setStage((s) => (s && s.ticket.id === ticket.id ? { ...s, beat: "show", verdict } : s)));
        })
        .catch((err: unknown) => {
          if (ctl.signal.aborted) return;
          latest.current.onError?.(ticket, err);
          const message = err instanceof Error && err.message ? err.message : "The classifier did not answer.";
          setStage((s) => (s && s.ticket.id === ticket.id ? { ...s, beat: "error", error: message } : s));
        });
    } else if (beat === "show") {
      after(pace * 0.4, () => setStage((s) => (s && s.ticket.id === ticketId ? { ...s, beat: "land" } : s)));
    } else if (beat === "land" && stage.verdict) {
      after(260, () => {
        const { lanes: ls, reviewBelow: below, turns: t } = latest.current;
        const v = stage.verdict!;
        const lane = v.confidence >= below ? ls.find((l) => l.id === v.lane) : undefined;
        const people = lane?.people ?? [];
        const n = lane ? (t[lane.id] ?? 0) : 0;
        const item: Routed = { ...stage.ticket, rk: `${stage.ticket.id}:${cycleRef.current}`, verdict: v, lane: lane?.id ?? null, assignee: people.length ? people[n % people.length] : undefined };
        if (lane) setTurns((prev) => ({ ...prev, [lane.id]: n + 1 }));
        setRouted((prev) => [item, ...prev].slice(0, HISTORY));
        setStage(null);
        setNext((i) => i + 1);
        latest.current.onRoute?.(strip(item));
      });
    }
    return () => {
      ctl.abort();
      timers.forEach(clearTimeout);
    };
    // `stage` is read only for the beat that is current; the keys below change whenever it does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, beat, ticketId, attempt, next, pace, tickets.length]);

  const setPaused = (p: boolean) => {
    if (pausedProp === undefined) setOwnPaused(p);
    onPausedChange?.(p);
    setLive(p ? "Routing paused." : `Routing resumed.${suffix}`);
  };

  const retry = () => {
    setStage((s) => (s ? { ...s, beat: "read", error: undefined, attempt: s.attempt + 1 } : s));
    setLive(`Reading ${stage?.ticket.subject ?? "the ticket"} again.`);
    pauseButton.current?.focus();
  };
  const askPerson = () => {
    if (!stage) return;
    const item: Routed = { ...stage.ticket, rk: `${stage.ticket.id}:${cycle}`, verdict: null, lane: null };
    setRouted((prev) => [item, ...prev].slice(0, HISTORY));
    setStage(null);
    setNext((i) => i + 1);
    setLive(`${stage.ticket.subject} is waiting for a person.`);
    pauseButton.current?.focus();
  };

  const pauseButton = useRef<HTMLButtonElement>(null);
  // Oldest first, so a new arrival never pushes a button out from under the pointer.
  const shelf = routed.filter((r) => r.lane === null).reverse();

  const sendOn = (item: Routed, laneId: string) => {
    const lane = lanes.find((l) => l.id === laneId);
    if (!lane) return;
    const people = lane.people ?? [];
    const n = turns[lane.id] ?? 0;
    const assignee = people.length ? people[n % people.length] : undefined;
    const sent: Routed = { ...item, lane: lane.id, assignee };
    // Focus moves to the next waiting ticket's first button, else the previous one's, else the shelf heading.
    const index = shelf.findIndex((r) => r.rk === item.rk);
    const after = shelf[index + 1] ?? shelf[index - 1];
    setTurns((prev) => ({ ...prev, [lane.id]: n + 1 }));
    setRouted((prev) => [sent, ...prev.filter((r) => r.rk !== item.rk)].slice(0, HISTORY));
    setLive(`${item.subject} sent to ${lane.label}${assignee ? `, ${assignee} has it` : ""}.${suffix}`);
    onReview?.(strip(sent), lane.id);
    requestAnimationFrame(() => {
      const target = after ? document.querySelector<HTMLElement>(`[data-su-shelf="${uid}-${after.rk}"] button`) : document.getElementById(`${uid}-shelf`);
      target?.focus();
    });
  };

  const holdLabel = paused ? "Paused" : held.pointer || held.focus ? "Holding while you review" : !visible ? "Waiting off screen" : done ? "All caught up" : "Live";
  const v = stage?.verdict;
  const unsure = v ? v.confidence < reviewBelow : false;
  const target = v && !unsure ? lanes.find((l) => l.id === v.lane) : undefined;

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-title`}
      className={cn("@container w-full max-w-[720px] rounded-[16px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <header className="flex items-center gap-3 px-4 pt-4 @min-[480px]:px-5">
        <div className="min-w-0 flex-1">
          <h3 id={`${uid}-title`} className="truncate text-[15px] font-semibold leading-5">
            {title}
          </h3>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", holdLabel === "Live" ? "bg-emerald-500" : "bg-muted-foreground/60")} />
            <SwapText value={holdLabel} className="truncate">
              {holdLabel}
            </SwapText>
            <span className="truncate @max-[359px]:hidden">· {model}</span>
          </p>
        </div>
        <Button ref={pauseButton} variant="secondary" size="sm" onClick={() => setPaused(!paused)} icon={paused ? <PlayGlyph /> : <PauseGlyph />}>
          <Reserve values={["Pause", "Resume"]} current={paused ? "Resume" : "Pause"} />
        </Button>
      </header>

      {/* The stage: the ticket being read now. */}
      <div className="px-4 pt-3 @min-[480px]:px-5">
        <div aria-busy={stage?.beat === "read" || undefined} className="relative min-h-[132px] rounded-[12px] bg-muted/45 p-3 shadow-[inset_0_0_0_1px_var(--border)]">
          {stage ? (
            <div key={`${stage.ticket.id}-${stage.attempt === 0 ? 0 : "r"}`} className={cn(stage.beat === "land" ? "animate-[su-ticket-router-leave_260ms_var(--su-ease-out)_both]" : "animate-[su-ticket-router-in_220ms_var(--su-ease-out)_both]", "motion-reduce:animate-none")}>
              <div className="flex min-w-0 items-center gap-2 text-[12px] text-muted-foreground">
                <ChannelGlyph channel={stage.ticket.channel} />
                <span className="sr-only">{CHANNEL[stage.ticket.channel]} from</span>
                <span className="truncate font-medium text-foreground">{stage.ticket.from}</span>
                {stage.ticket.at && <span className="ms-auto shrink-0 tabular-nums">{stage.ticket.at}</span>}
              </div>
              <p className="mt-1.5 truncate text-[14px] font-medium">{stage.ticket.subject}</p>
              <p className="mt-0.5 line-clamp-2 text-[13px] leading-[1.45] text-muted-foreground">{stage.ticket.preview}</p>
              <div className="mt-2.5 flex min-h-7 flex-wrap items-center gap-1.5 text-[12px]">
                {stage.beat === "arrive" || stage.beat === "read" ? (
                  <ShimmerText text={`${model} is reading`} className="text-muted-foreground" />
                ) : stage.beat === "error" ? (
                  <div role="alert" className="flex w-full flex-wrap items-center gap-2">
                    <span className="inline-flex min-w-0 flex-1 items-center gap-1.5 text-red-600 dark:text-red-400">
                      <AlertGlyph />
                      <span className="truncate">{stage.error}</span>
                    </span>
                    <Button size="xs" variant="secondary" onClick={retry}>
                      Retry
                    </Button>
                    <Button size="xs" variant="ghost" onClick={askPerson}>
                      Ask a person
                    </Button>
                  </div>
                ) : v ? (
                  <>
                    <Chip delay={0}>{v.intent}</Chip>
                    <Chip delay={60} className={MOOD[v.mood].cls}>
                      <MoodGlyph mood={v.mood} />
                      {MOOD[v.mood].label}
                    </Chip>
                    <Chip delay={120} className={unsure ? "text-amber-700 dark:text-amber-400" : undefined}>
                      {Math.round(v.confidence * 100)}% sure
                    </Chip>
                    <span className="ms-auto inline-flex min-w-0 items-center gap-1 text-muted-foreground animate-[su-ticket-router-in_220ms_180ms_var(--su-ease-out)_both] motion-reduce:animate-none">
                      <ArrowGlyph />
                      <span className="truncate font-medium text-foreground">{target ? target.label : "Review"}</span>
                    </span>
                  </>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="grid min-h-[108px] place-items-center text-center text-[13px] text-muted-foreground">
              {done ? (
                <span className="inline-flex items-center gap-1.5">
                  <CheckGlyph className="text-emerald-700 dark:text-emerald-400" />
                  All caught up
                </span>
              ) : (
                "Waiting for the next message"
              )}
            </div>
          )}
        </div>
      </div>

      {/* Team rows. */}
      <ul className="mt-3 px-4 @min-[480px]:px-5">
        {lanes.map((l) => {
          const last = routed.find((r) => r.lane === l.id);
          const total = (l.count ?? 0) + (turns[l.id] ?? 0);
          return (
            <li key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-t border-border py-2.5 first:border-t-0 @min-[520px]:grid-cols-[150px_minmax(0,1fr)_auto]">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-[13px] font-medium">{l.label}</span>
                {!!l.people?.length && (
                  <span className="flex shrink-0 gap-0.5" aria-hidden="true">
                    {l.people.slice(0, 3).map((p) => (
                      <Avatar key={p} label={p} size="xs" shape="circle" decorative />
                    ))}
                  </span>
                )}
              </div>
              <div className="col-span-2 row-start-2 min-w-0 text-[12.5px] text-muted-foreground @min-[520px]:col-span-1 @min-[520px]:row-start-auto">
                {last ? (
                  <span key={last.rk} className="flex min-w-0 items-center gap-1.5 rounded-[6px] px-1 -mx-1 animate-[su-ticket-router-land_900ms_ease-out_both] motion-reduce:animate-none">
                    <span className="truncate text-foreground/85">{last.subject}</span>
                    {last.assignee && <span className="shrink-0">· {last.assignee}</span>}
                  </span>
                ) : (
                  <span>Nothing new yet</span>
                )}
              </div>
              <span className="col-start-2 row-start-1 text-end text-[13px] font-medium tabular-nums @min-[520px]:col-start-3" aria-label={`${total} tickets`}>
                <Odometer value={total} />
              </span>
            </li>
          );
        })}
      </ul>

      {/* Review shelf. */}
      <div
        className="mt-1 border-t border-border px-4 pb-4 pt-3 @min-[480px]:px-5"
        onPointerEnter={(e) => e.pointerType === "mouse" && shelf.length > 0 && setHeld((h) => ({ ...h, pointer: true }))}
        onPointerLeave={() => setHeld((h) => ({ ...h, pointer: false }))}
        onFocus={() => setHeld((h) => ({ ...h, focus: true }))}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setHeld((h) => ({ ...h, focus: false }))}
      >
        <h4 id={`${uid}-shelf`} tabIndex={-1} className="flex items-center gap-1.5 text-[13px] font-medium outline-none">
          Needs a person
          <span className="rounded-full bg-muted px-1.5 text-[11.5px] tabular-nums text-muted-foreground">{shelf.length}</span>
        </h4>
        {shelf.length === 0 ? (
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">Nothing waiting. Tickets the model is unsure about stop here.</p>
        ) : (
          <ul aria-labelledby={`${uid}-shelf`} className="mt-2 space-y-2">
            {shelf.map((r) => {
              const suggested = r.verdict ? lanes.find((l) => l.id === r.verdict!.lane) : undefined;
              const options = suggested ? [suggested] : lanes;
              return (
                <li key={r.rk} data-su-shelf={`${uid}-${r.rk}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[10px] bg-amber-500/[0.07] px-3 py-2 shadow-[inset_0_0_0_1px_rgb(217_119_6/0.25)] animate-[su-ticket-router-in_220ms_var(--su-ease-out)_both] motion-reduce:animate-none">
                  <div className="min-w-0 flex-1 basis-[200px]">
                    <p className="truncate text-[13px] font-medium">{r.subject}</p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {r.from}
                      {r.verdict ? ` · ${r.verdict.intent} · ${Math.round(r.verdict.confidence * 100)}% sure` : " · not read"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {options.map((l) => (
                      <Button key={l.id} size="xs" variant={suggested ? "primary" : "secondary"} onClick={() => sendOn(r, l.id)} aria-label={`Send ${r.subject} to ${l.label}`}>
                        {suggested ? `Send to ${l.label}` : l.label}
                      </Button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {live}
      </p>
    </section>
  );
}

function Chip({ children, delay, className }: { children: ReactNode; delay: number; className?: string }) {
  return (
    <span style={{ animationDelay: `${delay}ms` }} className={cn("inline-flex h-6 max-w-full items-center gap-1 truncate rounded-full bg-card px-2 shadow-[0_0_0_1px_var(--border)] animate-[su-ticket-router-in_220ms_var(--su-ease-out)_both] motion-reduce:animate-none", className)}>
      {children}
    </span>
  );
}

/** Reserves the width of the longest label so the button never moves under the pointer. */
function Reserve({ values, current }: { values: string[]; current: string }) {
  return (
    <span className="inline-grid text-start">
      {values.map((v) => (
        <span key={v} aria-hidden="true" className="invisible [grid-area:1/1]">
          {v}
        </span>
      ))}
      <span className="[grid-area:1/1]">{current}</span>
    </span>
  );
}

const stroke = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function ChannelGlyph({ channel }: { channel: TicketChannel }) {
  return (
    <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5">
      {channel === "email" ? (
        <svg {...stroke}>
          <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
          <path d="M2.5 4.5L8 8.5l5.5-4" />
        </svg>
      ) : channel === "chat" ? (
        <svg {...stroke}>
          <path d="M3 3.5h10v7H7l-3 2.5v-2.5H3z" />
        </svg>
      ) : channel === "sms" ? (
        <svg {...stroke}>
          <rect x="4.5" y="1.5" width="7" height="13" rx="1.5" />
          <path d="M7 12.5h2" />
        </svg>
      ) : (
        <svg {...stroke}>
          <circle cx="4.5" cy="9" r="2.5" />
          <circle cx="11.5" cy="9" r="2.5" />
          <path d="M4.5 11.5h7" />
        </svg>
      )}
    </span>
  );
}
function MoodGlyph({ mood }: { mood: TicketMood }) {
  return (
    <svg {...stroke} className="size-3.5">
      <circle cx="8" cy="8" r="6" />
      <path d="M6 6.6h.01M10 6.6h.01" />
      {mood === "calm" ? <path d="M5.8 9.6c1.2 1.2 3.2 1.2 4.4 0" /> : mood === "upset" ? <path d="M5.8 10.8c1.2-1.2 3.2-1.2 4.4 0" /> : <path d="M6 10.2h4" />}
    </svg>
  );
}
function ArrowGlyph() {
  return (
    <svg {...stroke} className="size-3.5 shrink-0">
      <path d="M3 8h10M9.5 4.5L13 8l-3.5 3.5" />
    </svg>
  );
}
function AlertGlyph() {
  return (
    <svg {...stroke} className="size-3.5 shrink-0">
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.8v3.6M8 11h.01" />
    </svg>
  );
}
function CheckGlyph({ className }: { className?: string }) {
  return (
    <svg {...stroke} className={cn("size-3.5", className)}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}
function PauseGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="4" y="3" width="2.75" height="10" rx="1" />
      <rect x="9.25" y="3" width="2.75" height="10" rx="1" />
    </svg>
  );
}
function PlayGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.4-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5z" />
    </svg>
  );
}

export default TicketRouter;
