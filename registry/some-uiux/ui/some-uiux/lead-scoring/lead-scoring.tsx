"use client";
/** @registry name="lead-scoring" type="block" title="Lead Scoring" description="A queue of inbound leads ranked by a model's fit score: each row has the company, the person, a ring whose score counts up, and the reason in a single line. Rows re-sort with a glide, open in place to signals, a weighted breakdown and a send-to-destination action with done and retry states, and the whole list can be rescored." */

/*
 * Lead Scoring. Rows are buttons in one list that re-sorts through useFlip, so a sort change glides every row to its
 * new place. A row opens in place with Fold; only one is open at a time. Each score ring counts from the value it
 * shows to the new one on its own short requestAnimationFrame run, writing the arc and the digits straight to the
 * DOM. Sends are tracked per lead and destination, each with its own AbortController. The sample plays a one-time
 * intro the first time the card is seen (scores land, the list sorts by fit, the top lead opens and is sent) and
 * stops as soon as the reader presses or types inside the card.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, CircleAlert, RefreshCw, RotateCcw } from "lucide-react";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, SwapText, useFlip } from "@/lib/some-uiux/motion";
import { countCurve } from "@/lib/some-uiux/motion-utils";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { useInView, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { BAND_LABEL, RESCORE_NUDGE, SAMPLE_DESTINATIONS, SAMPLE_LEADS, bandOf, scoreOf, sortLeads, type Lead, type LeadBand, type LeadDestination, type LeadSort } from "./lead-scoring-data";

export { bandOf, scoreOf, sortLeads } from "./lead-scoring-data";
export type { Lead, LeadBand, LeadDestination, LeadFactor, LeadSort } from "./lead-scoring-data";

export interface LeadScoringProps {
  /** Newest first. */
  leads?: Lead[];
  title?: string;
  /** Subtitle; by default it states how many leads there are and which model ranked them. */
  description?: ReactNode;
  sort?: LeadSort;
  /** Default "newest" while the intro plays, else "score". */
  defaultSort?: LeadSort;
  onSortChange?: (sort: LeadSort) => void;
  /** Where a lead can be sent. The first is preselected; a single entry hides the picker. */
  destinations?: LeadDestination[];
  /** Sends the lead on. Once it resolves the row says it was sent; if it throws, the message shows next to Retry. Unmount aborts it. Simulated when omitted. */
  onSend?: (lead: Lead, destinationId: string, signal: AbortSignal) => Promise<void>;
  /** Adds a rescore button. Set `pending` on the leads your job is working on. The sample data has its own rescore. */
  onRescore?: () => void;
  /** Plays a one-time intro when first seen. Default true for the sample leads; off with reduced motion. */
  autoPlay?: boolean;
  defaultExpandedId?: string | null;
  /** Credited in the default description. */
  model?: { name: string; mark?: ReactNode };
  className?: string;
}

type Send = { kind: "sending" } | { kind: "done" } | { kind: "error"; message: string };

const BAND_RING: Record<LeadBand, string> = { hot: "stroke-emerald-500", warm: "stroke-amber-500", cold: "stroke-sky-500" };
const BAND_TEXT: Record<LeadBand, string> = { hot: "text-emerald-700 dark:text-emerald-400", warm: "text-amber-700 dark:text-amber-400", cold: "text-sky-700 dark:text-sky-400" };
const DEFAULT_MODEL: NonNullable<LeadScoringProps["model"]> = { name: "Lumen 4 Pro" };
const RING = 34;
const R = 14;
const C = 2 * Math.PI * R;

/** A wait that rejects as soon as `signal` aborts. */
function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const timer = setTimeout(resolve, ms);
  signal.addEventListener(
    "abort",
    () => {
      clearTimeout(timer);
      reject(signal.reason);
    },
    { once: true },
  );
  return promise;
}

export function LeadScoring(props: LeadScoringProps) {
  // The sample leads show when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { leads: SAMPLE_LEADS, destinations: SAMPLE_DESTINATIONS });
  return <LeadScoringView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function LeadScoringView({ data, sample }: { data: LeadScoringProps; sample: boolean }) {
  const {
    leads = NONE,
    title = "New leads",
    description,
    sort,
    defaultSort,
    onSortChange,
    destinations = NONE,
    onSend,
    onRescore,
    autoPlay = sample,
    defaultExpandedId = null,
    model = sample ? DEFAULT_MODEL : undefined,
    className,
  } = data;
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const inView = useInView(root, "0px");
  const reduced = useReducedMotion();
  const [touched, setTouched] = useState(false);
  const [announce, setAnnounce] = useState("");

  // Intro: 0 waiting for the first view, 1 rings counting, 2 done (or never played).
  const introOn = autoPlay && !reduced;
  // It waits for leads, which can come after mount.
  const filled = leads.length > 0;
  const [intro, setIntro] = useState<0 | 1 | 2>(introOn ? 0 : 2);
  const [ownSort, setOwnSort] = useState<LeadSort>(defaultSort ?? (autoPlay ? "newest" : "score"));
  // Reduced motion is only known after hydration: skip the intro and start on the order it would have ended on.
  if (!introOn && intro === 0) {
    setIntro(2);
    if (defaultSort === undefined) setOwnSort("score");
  }
  const currentSort = sort ?? ownSort;
  const changeSort = (next: LeadSort) => {
    if (sort === undefined) setOwnSort(next);
    onSortChange?.(next);
    setAnnounce(next === "score" ? "Best fits first." : "Latest arrivals first.");
  };

  // The sample's own rescore.
  const [rounds, setRounds] = useState(0);
  const [rescoring, setRescoring] = useState(false);
  const nudges: Record<string, number> = rounds % 2 ? RESCORE_NUDGE : {};
  const shown = leads.map((l) => (nudges[l.id] !== undefined ? { ...l, score: Math.min(100, Math.max(0, scoreOf(l) + nudges[l.id]!)) } : l));
  const ordered = sortLeads(shown, currentSort);

  const [expanded, setExpanded] = useState<string | null>(defaultExpandedId);
  const openId = expanded && leads.some((l) => l.id === expanded) ? expanded : null;
  const [dest, setDest] = useState<Record<string, string>>({});
  const [sends, setSends] = useState<Record<string, Send>>({});
  const ctls = useRef(new Map<string, AbortController>());
  useEffect(() => {
    const map = ctls.current;
    return () => map.forEach((c) => c.abort());
  }, []);

  useFlip(list, { selector: ":scope > [data-su-flip]" });

  // React moves reordered rows with insertBefore, which drops focus from a row being moved. Put it back after the
  // commit, unless the reader has since moved on (clicked outside or tabbed away).
  const focusKeep = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const el = focusKeep.current;
    if (el && el.isConnected && document.activeElement !== el && (document.activeElement === document.body || document.activeElement === null)) el.focus({ preventScroll: true });
  });
  useEffect(() => {
    const forget = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) focusKeep.current = null;
    };
    document.addEventListener("pointerdown", forget, true);
    document.addEventListener("focusin", forget, true);
    return () => {
      document.removeEventListener("pointerdown", forget, true);
      document.removeEventListener("focusin", forget, true);
    };
  }, []);

  const destOf = (leadId: string) => dest[leadId] ?? destinations[0]?.id ?? "";
  const destination = (id: string) => destinations.find((d) => d.id === id);

  const send = (lead: Lead, quiet = false) => {
    const say = (message: string) => {
      if (!quiet) setAnnounce(message);
    };
    const to = destOf(lead.id);
    const d = destination(to);
    if (!d) return;
    const key = `${lead.id}:${to}`;
    ctls.current.get(key)?.abort();
    const ctl = new AbortController();
    ctls.current.set(key, ctl);
    setSends((s) => ({ ...s, [key]: { kind: "sending" } }));
    say(`Sending ${lead.name} to ${d.label}.`);
    (onSend ? onSend(lead, to, ctl.signal) : wait(900, ctl.signal)).then(
      () => {
        if (ctl.signal.aborted) return;
        ctls.current.delete(key);
        setSends((s) => ({ ...s, [key]: { kind: "done" } }));
        say(`${d.doneLabel ?? `Sent to ${d.label}`}: ${lead.name}.${onSend ? "" : " Simulated, nothing was sent."}`);
      },
      (err: unknown) => {
        if (ctl.signal.aborted) return;
        ctls.current.delete(key);
        const message = err instanceof Error && err.message ? err.message : "It could not be sent.";
        setSends((s) => ({ ...s, [key]: { kind: "error", message } }));
        say(`Couldn't send ${lead.name}. ${message}`);
      },
    );
  };

  const rescore = () => {
    if (onRescore) {
      onRescore();
      setAnnounce("Rescoring leads.");
      return;
    }
    if (rescoring) return;
    setRescoring(true);
    setAnnounce(`Rescoring ${leads.length} leads.`);
  };
  useEffect(() => {
    if (!rescoring) return;
    const timer = setTimeout(() => {
      setRounds((r) => r + 1);
      setRescoring(false);
      setAnnounce("Scores updated.");
    }, 1300);
    return () => clearTimeout(timer);
  }, [rescoring]);

  /* ── Intro ── */

  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });
  const firstLead = sortLeads(shown, "score")[0];
  useEffect(() => {
    if (!introOn || touched || !filled) return;
    const timers: number[] = [];
    if (intro === 0 && inView) timers.push(window.setTimeout(() => setIntro(1), 300));
    if (intro === 1) {
      timers.push(window.setTimeout(() => setOwnSort("score"), 1500));
      timers.push(window.setTimeout(() => firstLead && setExpanded(firstLead.id), 2400));
      timers.push(window.setTimeout(() => sample && firstLead && sendRef.current(firstLead, true), 3600));
      timers.push(window.setTimeout(() => setIntro(2), 3700));
    }
    return () => timers.forEach(clearTimeout);
  }, [introOn, touched, filled, intro, inView, firstLead, sample]);
  const touch = () => {
    if (touched) return;
    setTouched(true);
    if (intro !== 2) setIntro(2);
  };

  /* ── Rows ── */

  const rows = useRef(new Map<string, HTMLButtonElement>());
  const onRowKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = ordered.length;
    const map: Record<string, number> = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: n - 1 };
    const target = map[e.key];
    if (target === undefined) return;
    e.preventDefault();
    rows.current.get(ordered[Math.min(n - 1, Math.max(0, target))]!.id)?.focus();
  };

  const toggle = (lead: Lead) => setExpanded((cur) => (cur === lead.id ? null : lead.id));

  const desc = description ?? (
    <span className="flex min-w-0 items-center gap-1.5">
      <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center text-primary [&_svg]:size-3.5">
        {model?.mark ?? <SparkGlyph />}
      </span>
      <span className="truncate">
        {model && `Ranked by ${model.name} · `}{leads.length} waiting
      </span>
    </span>
  );

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-title`}
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
      onFocusCapture={(e) => {
        touch();
        if (list.current?.contains(e.target)) focusKeep.current = e.target as HTMLElement;
      }}
      onKeyDown={(e) => {
        // Escape inside an open lead folds it and returns focus to its row.
        if (e.key !== "Escape" || !openId) return;
        const row = rows.current.get(openId);
        if (!row || row === e.target) return;
        e.preventDefault();
        setExpanded(null);
        row.focus();
      }}
      className={cn("@container w-full max-w-[640px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <header className="flex items-center gap-3 border-b border-border px-4 py-3.5 @min-[460px]:px-5">
        <div className="min-w-0 flex-1">
          <h3 id={`${uid}-title`} className="truncate text-[14.5px] font-semibold leading-5">
            {title}
          </h3>
          <div className="text-[12.5px] leading-5 text-muted-foreground">{desc}</div>
        </div>
        <SegmentedControl
          aria-label="Sort leads"
          size="sm"
          value={currentSort}
          onValueChange={(v) => changeSort(v as LeadSort)}
          options={[
            { value: "score", label: "Best fit" },
            { value: "newest", label: "Latest" },
          ]}
        />
        {(onRescore || sample) && (
          <Button variant="ghost" size="sm" aria-label="Rescore leads" aria-busy={rescoring || undefined} icon={<RefreshCw className={cn(rescoring && "animate-spin motion-reduce:animate-none")} />} onClick={rescore} />
        )}
      </header>

      {leads.length === 0 ? (
        <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">No new leads. New sign-ups and form fills land here as they are scored.</p>
      ) : (
        <ul ref={list} className="divide-y divide-border">
          {ordered.map((lead, i) => {
            const score = scoreOf(lead);
            const band = bandOf(score);
            const isScoring = lead.pending || rescoring;
            const open = openId === lead.id;
            const detailId = `${uid}-lead-${lead.id}`;
            const sentKeys = destinations.filter((d) => sends[`${lead.id}:${d.id}`]?.kind === "done" || lead.sentTo?.includes(d.id));
            const sent = sentKeys.length > 0;
            return (
              <li key={lead.id} data-su-flip={lead.id} className="relative bg-card last:overflow-hidden last:rounded-b-[14px]">
                <button
                  ref={(el) => {
                    if (el) rows.current.set(lead.id, el);
                    else rows.current.delete(lead.id);
                  }}
                  type="button"
                  aria-expanded={open}
                  aria-controls={detailId}
                  aria-label={`${lead.name}, ${lead.title} at ${lead.company}. ${isScoring ? "Scoring" : `Score ${score}, ${BAND_LABEL[band]}`}. ${lead.reason}.${sent ? ` Sent to ${sentKeys.map((d) => d.label).join(" and ")}.` : ""}`}
                  onClick={() => toggle(lead)}
                  onKeyDown={(e) => onRowKey(e, i)}
                  className={cn("flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-100 hover:bg-muted/50 @min-[460px]:px-5", focusRing, "focus-visible:-outline-offset-2")}
                >
                  <span aria-hidden="true" className="shrink-0">
                    {lead.mark ? <span className="flex size-6 items-center justify-center [&_svg]:size-5">{lead.mark}</span> : <Avatar label={lead.company} size="sm" decorative />}
                  </span>
                  <span aria-hidden="true" className="min-w-0 flex-1">
                    <span className="flex min-w-0 items-baseline gap-2">
                      <span className="truncate text-[13.5px] font-medium">{lead.name}</span>
                      <span className="min-w-0 truncate text-[12.5px] text-muted-foreground @max-[459px]:hidden">
                        {lead.title}, {lead.company}
                      </span>
                    </span>
                    <span className="block truncate text-[12.5px] leading-5 text-muted-foreground">{isScoring ? <ShimmerText text="Weighing the latest activity" variant="sweep" duration={1.2} /> : lead.reason}</span>
                  </span>
                  <span aria-hidden="true" className="w-16 shrink-0 text-right text-[12px] text-muted-foreground">
                    <SwapText value={sent}>
                      {sent ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <Check className="size-3" />
                          Sent
                        </span>
                      ) : (
                        <span className="tabular-nums">{lead.arrived}</span>
                      )}
                    </SwapText>
                  </span>
                  <ScoreRing value={intro === 0 ? 0 : score} band={band} scoring={!!isScoring} delay={intro === 1 ? i * 80 : 0} reduced={reduced} />
                  <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")} />
                </button>
                <Fold open={open}>
                  <div id={detailId} role="region" aria-label={`Details for ${lead.name}`} className="px-4 pb-4 @min-[460px]:pl-14 @min-[460px]:pr-5">
                    <LeadDetail
                      lead={lead}
                      score={score}
                      destinations={destinations}
                      destId={destOf(lead.id)}
                      onDest={(id) => setDest((d) => ({ ...d, [lead.id]: id }))}
                      send={sends[`${lead.id}:${destOf(lead.id)}`]}
                      already={!!lead.sentTo?.includes(destOf(lead.id))}
                      onSend={() => send(lead)}
                      simulated={!onSend}
                    />
                  </div>
                </Fold>
              </li>
            );
          })}
        </ul>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
    </section>
  );
}

function LeadDetail({
  lead,
  score,
  destinations,
  destId,
  onDest,
  send,
  already,
  onSend,
  simulated,
}: {
  lead: Lead;
  score: number;
  destinations: LeadDestination[];
  destId: string;
  onDest: (id: string) => void;
  send?: Send;
  already: boolean;
  onSend: () => void;
  simulated: boolean;
}) {
  const d = destinations.find((x) => x.id === destId);
  const done = already || send?.kind === "done";
  const parts = lead.breakdown ?? [];
  return (
    <div className="space-y-3.5">
      {lead.signals && lead.signals.length > 0 && (
        <ul aria-label="Signals" className="flex flex-wrap gap-1.5">
          {lead.signals.map((s) => (
            <li key={s.label} className="inline-flex h-6 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[12px] [&_svg]:size-3.5 [&_svg]:text-muted-foreground">
              {s.icon && <span aria-hidden="true" className="flex">{s.icon}</span>}
              {s.label}
            </li>
          ))}
        </ul>
      )}
      {parts.length > 0 && (
        <ul aria-label={`Score ${score} out of 100, from these factors`} className="space-y-1.5">
          {parts.map((f, i) => (
            <li key={f.id} className="grid grid-cols-[minmax(0,7.5rem)_1fr_2rem] items-center gap-3 text-[12.5px]">
              <span className="truncate text-muted-foreground">
                {f.label}
                <span className="sr-only">
                  , weight {Math.round(f.weight * 100)}%:
                </span>
              </span>
              <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-muted">
                <span className="block h-full origin-left rounded-full bg-foreground/80 animate-[su-lead-scoring-bar_420ms_var(--su-ease-out)_both] motion-reduce:animate-none" style={{ transform: `scaleX(${Math.min(100, Math.max(0, f.value)) / 100})`, animationDelay: `${i * 30}ms` }} />
              </span>
              <span className="text-right tabular-nums">{Math.round(f.value)}</span>
            </li>
          ))}
        </ul>
      )}
      {d && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <div className="min-w-0 flex-1 basis-48 text-[12.5px]">
            <SwapText value={`${send?.kind ?? "idle"}-${done}-${destId}`} className="min-w-0 max-w-full">
              {done ? (
                <span className="flex min-w-0 items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <Check aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="truncate">{d.doneLabel ?? `Sent to ${d.label}`}{simulated && !already ? " (simulated)" : ""}</span>
                </span>
              ) : send?.kind === "error" ? (
                <span className="flex min-w-0 items-center gap-1.5 text-red-700 dark:text-red-400">
                  <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
                  <span className="truncate">{send.message}</span>
                </span>
              ) : (
                <span className="block truncate text-muted-foreground">{send?.kind === "sending" ? `Sending to ${d.label}` : `Hand ${lead.name.split(" ")[0]} over to ${d.label}`}</span>
              )}
            </SwapText>
          </div>
          <div className="flex items-center gap-2 @max-[459px]:w-full">
            {destinations.length > 1 && <SegmentedControl aria-label="Destination" size="sm" value={destId} onValueChange={onDest} options={destinations.map((x) => ({ value: x.id, label: x.label }))} />}
            <Button
              size="sm"
              variant={done ? "secondary" : "primary"}
              loading={send?.kind === "sending"}
              aria-disabled={done || undefined}
              icon={done ? <Check /> : send?.kind === "error" ? <RotateCcw /> : undefined}
              onClick={() => {
                if (!done) onSend();
              }}
              className="@max-[459px]:flex-1"
            >
              {done ? "Sent" : send?.kind === "error" ? "Retry" : (d.action ?? `Send to ${d.label}`)}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** The score ring: arc and digits count from what they show to `value`, written straight to the DOM. */
function ScoreRing({ value, band, scoring, delay, reduced }: { value: number; band: LeadBand; scoring: boolean; delay: number; reduced: boolean }) {
  const arc = useRef<SVGCircleElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const [initial] = useState(value);
  const at = useRef(value);
  useLayoutEffect(() => {
    const write = (v: number) => {
      at.current = v;
      if (arc.current) arc.current.style.strokeDashoffset = String(C * (1 - v / 100));
      if (num.current) num.current.textContent = String(Math.round(v));
    };
    const from = at.current;
    if (reduced || from === value) {
      write(value);
      return;
    }
    let raf = 0;
    let start = -1;
    const tick = (now: number) => {
      if (start < 0) start = now + delay;
      const t = (now - start) / 640;
      if (t >= 0) write(from + (value - from) * countCurve(t));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, delay, reduced]);
  return (
    <span aria-hidden="true" className="relative flex size-[34px] shrink-0 items-center justify-center">
      <svg viewBox={`0 0 ${RING} ${RING}`} className={cn("absolute inset-0 -rotate-90", scoring && "animate-spin [animation-duration:1.4s] motion-reduce:animate-none")}>
        <circle cx={RING / 2} cy={RING / 2} r={R} fill="none" strokeWidth="2.5" className="stroke-border" />
        <circle
          ref={arc}
          cx={RING / 2}
          cy={RING / 2}
          r={R}
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={scoring ? `${C * 0.25} ${C}` : C}
          strokeDashoffset={C * (1 - initial / 100)}
          className={cn("transition-[stroke] duration-200", scoring ? "stroke-muted-foreground" : BAND_RING[band])}
        />
      </svg>
      <span ref={num} className={cn("text-[11.5px] font-semibold tabular-nums", scoring ? "text-muted-foreground" : BAND_TEXT[band])}>
        {initial}
      </span>
    </span>
  );
}

function SparkGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5c.3 2.9 1.6 4.2 4.5 4.5-2.9.3-4.2 1.6-4.5 4.5-.3-2.9-1.6-4.2-4.5-4.5 2.9-.3 4.2-1.6 4.5-4.5Z" />
      <path d="M12.5 10c.15 1.3.7 1.85 2 2-1.3.15-1.85.7-2 2-.15-1.3-.7-1.85-2-2 1.3-.15 1.85-.7 2-2Z" opacity=".6" />
    </svg>
  );
}
