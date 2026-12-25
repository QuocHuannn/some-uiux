"use client";
/* Human Handoff: a support chat where an AI assistant passes the conversation to a person. The handoff is a card in
   the thread with the brief the assistant hands over, the place in the queue and the usual wait; dividers mark who
   joined and when, and the header says who is on the other end. Controlled: your backend owns the stage, the
   messages and the queue, and the card renders them. */

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Fold, MotionStyle, SwapText } from "@/lib/some-uiux/motion";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";

export type HandoffStage = "ai" | "queued" | "joined" | "solved" | "unstaffed";

export interface HandoffMessage {
  id: string;
  author: "customer" | "ai" | "human";
  text: string;
  /** Display time, already formatted. */
  sentAt?: string;
}

/** Where the handoff card sits in the thread. */
export interface HandoffMarker {
  id: string;
  kind: "handoff";
}

export type HandoffEntry = HandoffMessage | HandoffMarker;

export interface HandoffBrief {
  /** One or two sentences on what the customer needs. */
  summary: string;
  facts?: { label: string; value: string }[];
}

export interface HumanHandoffProps {
  stage?: HandoffStage;
  /** The thread in order. Put a { kind: "handoff" } entry where the handoff card belongs. */
  entries?: HandoffEntry[];
  /** Someone is writing a reply: "ai" draws a soft Writing… line, "human" three bouncing dots. */
  typingBy?: "ai" | "human" | null;
  brief?: HandoffBrief;
  assistant?: { name: string; mark?: ReactNode };
  /** The person who takes over; shown once the stage is joined. */
  agent?: { name: string; team?: string; photo?: string; since?: string };
  /** Place in the queue while queued; 1 means next. */
  queuePosition?: number;
  /** Usual wait while queued, as text ("about 3 min"). */
  wait?: string;
  title?: string;
  subtitle?: string;
  /** Gets each message the customer writes, already trimmed. Without it there is no input row. */
  onSend?: (text: string) => void;
  /** Adds Reach a person below the newest AI reply during the ai stage. */
  onAskForPerson?: () => void;
  /** Adds Leave the queue to the card during the queued stage. */
  onLeaveQueue?: () => void;
  /** Adds Try again to the card during the unstaffed stage. */
  onQueueAgain?: () => void;
  placeholder?: string;
  /** Fixed height of the whole card; messages scroll within it, following the latest. */
  height?: number | string;
  /** Text spoken once by screen readers when it changes ("Code resent"). */
  announce?: string;
  className?: string;
}

export const HANDOFF_SAMPLE: HandoffEntry[] = [
  { id: "m1", author: "customer", text: "The code for locker B isn't working and I'm standing outside the building with my bags.", sentAt: "21:42" },
  { id: "m2", author: "ai", text: "That shouldn't happen. I sent a fresh code to the locker for booking HB-20931, but the locker still reports the old one, so the reset didn't reach it.", sentAt: "21:42" },
];

const SparkMark = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 text-primary">
    <path fill="currentColor" d="M8 1.5c.4 2.9 1.6 4.1 4.5 4.5-2.9.4-4.1 1.6-4.5 4.5-.4-2.9-1.6-4.1-4.5-4.5 2.9-.4 4.1-1.6 4.5-4.5zM12.5 10c.2 1.4.8 2 2 2.2-1.2.2-1.8.8-2 2.2-.2-1.4-.8-2-2-2.2 1.2-.2 1.8-.8 2-2.2z" />
  </svg>
);
const Svg = ({ children, className }: { children: ReactNode; className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-4 shrink-0", className)}>
    {children}
  </svg>
);
const HeadsetMark = () => (
  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-muted text-muted-foreground">
    <Svg>
      <path d="M3 9V8a5 5 0 0 1 10 0v1M3 9h1.5a1 1 0 0 1 1 1v1.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM13 9h-1.5a1 1 0 0 0-1 1v1.5a1 1 0 0 0 1 1H12a1 1 0 0 0 1-1zM12.5 12.5c0 1-1 1.75-3 1.75" />
    </Svg>
  </span>
);

const CSS = `
.su-hh-in { animation: su-human-handoff-in 200ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
.su-hh-dot { animation: su-human-handoff-dot 1.2s ease-in-out infinite; }
.su-hh-scan { animation: su-human-handoff-scan 1.8s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
.su-hh-think { background: linear-gradient(90deg, var(--muted-foreground) 0%, var(--muted-foreground) 40%, var(--foreground) 50%, var(--muted-foreground) 60%, var(--muted-foreground) 100%); background-size: 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: su-human-handoff-shine 1.6s linear infinite; }
[data-hh-paused] .su-hh-dot, [data-hh-paused] .su-hh-scan, [data-hh-paused] .su-hh-think { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) { .su-hh-in, .su-hh-dot, .su-hh-scan, .su-hh-think { animation: none; } .su-hh-think { background: none; color: var(--muted-foreground); } .su-hh-scan { opacity: 0.6; transform: none; } }
`;

const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;

function Divider({ children }: { children: ReactNode }) {
  return (
    <li className="su-hh-in flex items-center gap-3 py-1 text-[12px] leading-4 text-muted-foreground">
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
      <span className="flex max-w-[80%] min-w-0 items-center gap-1.5 truncate">{children}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-border" />
    </li>
  );
}

export function HumanHandoff(props: HumanHandoffProps) {
  // The sample chat shows when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { entries: HANDOFF_SAMPLE, brief: undefined, agent: undefined });
  return <HumanHandoffView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function HumanHandoffView({ data, sample }: { data: HumanHandoffProps; sample: boolean }) {
  const {
    stage = "ai",
    entries = NONE,
    typingBy = null,
    brief,
    assistant = { name: sample ? "Lumen Swift 2" : "Assistant", mark: <SparkMark /> },
    agent,
    queuePosition,
    wait,
    title = "Support",
    subtitle,
    onSend,
    onAskForPerson,
    onLeaveQueue,
    onQueueAgain,
    placeholder,
    height = 560,
    announce,
    className,
  } = data;
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [briefOpen, setBriefOpen] = useState(true);
  const [paused, setPaused] = useState(false);

  // Loops (dots, the queue scan, the thinking shimmer) hold still while the card is off screen.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((e) => setPaused(!e.some((x) => x.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Stay with the newest message unless the reader scrolled up to read.
  const pinned = useRef(true);
  useLayoutEffect(() => {
    const el = thread.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [entries, typingBy, stage, briefOpen]);

  // A control that leaves under focus (Reach a person, Leave the queue, Try again) hands focus on, never to the page.
  const focusInCard = useRef(false);
  const prevStage = useRef(stage);
  // Runs after every commit: Reach a person also moves to a newer AI reply, and entries can drop under focus.
  useEffect(() => {
    const was = prevStage.current;
    prevStage.current = stage;
    if (!focusInCard.current) return;
    const active = document.activeElement;
    if (active && active !== document.body && root.current?.contains(active)) return;
    const card = root.current?.querySelector<HTMLElement>("[data-hh-action]");
    (was !== stage && stage === "queued" && card ? card : (input.current ?? thread.current))?.focus();
  });

  // One announcement per stage, plus the announce; streamed or typed words are left to the log.
  const [said, setSaid] = useState("");
  const [heard, setHeard] = useState({ stage, announce });
  if (heard.stage !== stage || heard.announce !== announce) {
    setHeard({ stage, announce });
    if (heard.announce !== announce && announce) setSaid(announce);
    else if (heard.stage !== stage)
      setSaid(
        stage === "queued"
          ? `Connecting you with a person.${queuePosition ? (queuePosition === 1 ? " You're next in line." : ` You're ${ordinal(queuePosition)} in line.`) : ""}${wait ? ` Usual wait ${wait}.` : ""}`
          : stage === "joined"
            ? `${agent?.name ?? "A person"} joined the chat.`
            : stage === "solved"
              ? "The conversation was marked solved."
              : stage === "unstaffed"
                ? "Nobody is free right now. Your brief is kept."
                : `Back with ${assistant.name}.`,
      );
  }

  const status =
    stage === "ai"
      ? { label: assistant.name, icon: <span className="grid size-4 place-items-center">{assistant.mark ?? <SparkMark />}</span> }
      : stage === "queued"
        ? { label: "In the queue", icon: <Svg className="size-3.5 motion-safe:animate-spin"><path d="M8 2.5a5.5 5.5 0 1 1-5.5 5.5" /></Svg> }
        : stage === "joined"
          ? { label: `${agent?.name.split(" ")[0] ?? "Support"} is here`, icon: <span className="size-2 rounded-full bg-emerald-500" /> }
          : stage === "solved"
            ? { label: "Solved", icon: <Svg className="size-3.5 text-emerald-600 dark:text-emerald-400"><path d="M3.5 8.5l3 3 6-7" /></Svg> }
            : { label: "Nobody free", icon: <Svg className="size-3.5 text-amber-600 dark:text-amber-400"><circle cx="8" cy="8" r="6" /><path d="M8 5v3.25M8 10.75h.01" /></Svg> };

  const lastAssistant = [...entries].reverse().find((e): e is HandoffMessage => "author" in e && e.author === "ai");
  const firstAgent = entries.find((e): e is HandoffMessage => "author" in e && e.author === "human");
  const showComposer = !!onSend && stage !== "solved";
  const ph = placeholder ?? (stage === "queued" ? "Anything to add while you wait?" : stage === "joined" ? `Reply to ${agent?.name.split(" ")[0] ?? "support"}` : stage === "unstaffed" ? "Leave a note for the team" : `Ask ${assistant.name}`);
  const send = () => {
    const t = text.trim();
    if (!t || !onSend) return;
    onSend(t);
    setText("");
    pinned.current = true;
  };

  const handoffCard = (key: string) => {
    if (stage === "ai") return null;
    const waiting = stage === "queued";
    const done = stage === "joined" || stage === "solved";
    return (
      <li key={key} className="su-hh-in">
        <section aria-labelledby={`${uid}-hand`} className="overflow-hidden rounded-[12px] bg-card shadow-[0_0_0_1px_var(--border)]">
          <div className="flex items-start gap-3 px-3.5 pt-3 pb-2.5">
            <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full", done ? "bg-emerald-600/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300" : stage === "unstaffed" ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-muted text-muted-foreground")}>
              {done ? (
                <Svg className="size-3.5">
                  <path d="M3.5 8.5l3 3 6-7" />
                </Svg>
              ) : stage === "unstaffed" ? (
                <Svg className="size-3.5">
                  <circle cx="8" cy="8" r="6" />
                  <path d="M8 5v3.25M8 10.75h.01" />
                </Svg>
              ) : (
                <Svg className="size-3.5">
                  <circle cx="8" cy="5.5" r="2.25" />
                  <path d="M3.75 13.25a4.25 4.25 0 0 1 8.5 0" />
                </Svg>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <h3 id={`${uid}-hand`} className="text-[14px] leading-5 font-medium">
                <SwapText value={stage}>{done ? `Handed to ${agent?.name ?? "the team"}` : stage === "unstaffed" ? "Nobody is free right now" : "Connecting you with a person"}</SwapText>
              </h3>
              <p className="text-[12px] leading-5 text-muted-foreground">
                {waiting ? (queuePosition ? `${queuePosition === 1 ? "Next" : ordinal(queuePosition)} in line${wait ? ` · usually ${wait}` : ""}` : wait ? `Usually ${wait}` : "Waiting for a person") : done ? "They have the brief below" : "Your brief is kept for when someone is back"}
              </p>
            </div>
            {waiting && onLeaveQueue ? (
              <button type="button" data-hh-action="" onClick={onLeaveQueue} className={cn("h-7 shrink-0 rounded-[8px] px-2.5 text-[12px] font-medium shadow-[0_0_0_1px_var(--border)] hover:bg-muted", focusRing)}>
                Leave the queue
              </button>
            ) : stage === "unstaffed" && onQueueAgain ? (
              <button type="button" data-hh-action="" onClick={onQueueAgain} className={cn("h-7 shrink-0 rounded-[8px] px-2.5 text-[12px] font-medium shadow-[0_0_0_1px_var(--border)] hover:bg-muted", focusRing)}>
                Try again
              </button>
            ) : null}
          </div>
          {waiting && (
            <div aria-hidden="true" className="mx-3.5 mb-2.5 h-0.5 overflow-hidden rounded-full bg-foreground/8">
              <span className="su-hh-scan block h-full w-1/3 rounded-full bg-primary/60" />
            </div>
          )}
          {brief && (
            <div className="border-t">
              <button type="button" aria-expanded={briefOpen} aria-controls={`${uid}-brief`} onClick={() => setBriefOpen((o) => !o)} className={cn("flex w-full items-center justify-between px-3.5 py-2 text-left text-[12px] font-medium text-muted-foreground hover:text-foreground", focusRing, "focus-visible:outline-offset-[-2px]")}>
                What {assistant.name} passed on
                <Svg className={cn("size-3.5 transition-transform motion-reduce:transition-none", briefOpen && "rotate-180")}>
                  <path d="m4 6 4 4 4-4" />
                </Svg>
              </button>
              <Fold open={briefOpen}>
                <div id={`${uid}-brief`} className="px-3.5 pb-3">
                  <p className="text-[13px] leading-5">{brief.summary}</p>
                  {brief.facts && brief.facts.length > 0 && (
                    <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[12px] leading-5">
                      {brief.facts.map((f) => (
                        <div key={f.label} className="contents">
                          <dt className="text-muted-foreground">{f.label}</dt>
                          <dd className="min-w-0 break-words">{f.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>
              </Fold>
            </div>
          )}
        </section>
      </li>
    );
  };

  return (
    <section
      ref={root}
      aria-labelledby={`${uid}-title`}
      data-hh-paused={paused || undefined}
      onFocus={() => (focusInCard.current = true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focusInCard.current = false;
      }}
      style={{ height }}
      className={cn("@container flex w-full max-w-[560px] flex-col overflow-hidden rounded-[16px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <style href="su-human-handoff" precedence="default">
        {CSS}
      </style>
      <header className="flex shrink-0 items-center gap-3 border-b px-3.5 py-3 @min-[420px]:px-4">
        {stage === "joined" || stage === "solved" ? agent ? <Avatar label={agent.name} src={agent.photo} size="md" shape="circle" /> : <HeadsetMark /> : <HeadsetMark />}
        <div className="min-w-0 flex-1">
          <h2 id={`${uid}-title`} className="truncate text-[14px] leading-5 font-semibold">
            {title}
          </h2>
          {(subtitle || ((stage === "joined" || stage === "solved") && agent?.team)) && <p className="truncate text-[12px] leading-4 text-muted-foreground">{(stage === "joined" || stage === "solved") && agent ? `${agent.name}${agent.team ? `, ${agent.team}` : ""}` : subtitle}</p>}
        </div>
        <span className="flex h-7 max-w-[45%] shrink-0 items-center gap-1.5 rounded-full bg-muted px-2.5 text-[12px] font-medium">
          {status.icon}
          <SwapText value={status.label} className="truncate">
            {status.label}
          </SwapText>
        </span>
      </header>

      <div
        ref={thread}
        role="log"
        aria-label="Conversation"
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
        className={cn("min-h-0 flex-1 overflow-y-auto px-3.5 py-4 outline-none @min-[420px]:px-4", "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring")}
      >
      <ol className="flex flex-col gap-3">
        <Divider>
          <span className="grid size-3.5 place-items-center">{assistant.mark ?? <SparkMark />}</span>
          {assistant.name} is answering
        </Divider>
        {entries.map((e) => {
          if (!("author" in e)) return handoffCard(e.id);
          const mine = e.author === "customer";
          const join = e === firstAgent && agent ? (
            <Divider key={`${e.id}-join`}>
              <Avatar label={agent.name} src={agent.photo} size="xs" shape="circle" decorative />
              {agent.name} joined{agent.since ? ` · ${agent.since}` : ""}
            </Divider>
          ) : null;
          return [
            join,
            <li key={e.id} className={cn("su-hh-in flex flex-col gap-1", mine ? "items-end" : "items-start")}>
              <p
                className={cn(
                  "max-w-[88%] rounded-[14px] px-3 py-2 text-[14px] leading-[21px] break-words whitespace-pre-wrap @min-[420px]:max-w-[80%]",
                  mine ? "rounded-br-[4px] bg-primary text-primary-foreground" : e.author === "human" ? "rounded-bl-[4px] bg-muted shadow-[inset_2px_0_0_var(--primary)]" : "rounded-bl-[4px] bg-muted",
                )}
              >
                <span className="sr-only">{mine ? "You" : e.author === "human" ? (agent?.name ?? "Support") : assistant.name}: </span>
                {e.text}
              </p>
              {e.sentAt && <span className="px-1 text-[11px] leading-4 text-muted-foreground">{e.sentAt}</span>}
              {stage === "ai" && onAskForPerson && e === lastAssistant && !typingBy && (
                <button type="button" onClick={onAskForPerson} className={cn("mt-1 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium shadow-[0_0_0_1px_var(--border)] hover:bg-muted", focusRing)}>
                  <Svg className="size-3.5">
                    <circle cx="8" cy="5.5" r="2.25" />
                    <path d="M3.75 13.25a4.25 4.25 0 0 1 8.5 0" />
                  </Svg>
                  Reach a person
                </button>
              )}
            </li>,
          ];
        })}
        {typingBy === "ai" && (
          <li className="su-hh-in">
            <span className="su-hh-think text-[13px] font-medium">Writing…</span>
          </li>
        )}
        {typingBy === "human" && (
          <li className="su-hh-in flex items-center gap-2" aria-label={`${agent?.name ?? "Support"} is typing`}>
            <span className="flex h-8 items-center gap-1 rounded-[14px] rounded-bl-[4px] bg-muted px-3" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} className="su-hh-dot size-1.5 rounded-full bg-muted-foreground" style={{ animationDelay: `${i * 160}ms` }} />
              ))}
            </span>
          </li>
        )}
        {stage === "solved" && (
          <Divider>
            <Svg className="size-3.5 text-emerald-600 dark:text-emerald-400">
              <path d="M3.5 8.5l3 3 6-7" />
            </Svg>
            Marked solved{agent ? ` by ${agent.name.split(" ")[0]}` : ""}
          </Divider>
        )}
      </ol>
      </div>

      {showComposer && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex shrink-0 items-center gap-2 border-t px-3 py-2.5"
        >
          <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder={ph} aria-label={ph} className="h-9 min-w-0 flex-1 rounded-full bg-muted px-3.5 text-[14px] outline-none placeholder:text-muted-foreground focus-visible:shadow-[0_0_0_2px_var(--ring)]" />
          <button type="submit" aria-label="Send" aria-disabled={!text.trim() || undefined} className={cn("grid size-9 shrink-0 place-items-center rounded-full transition-colors", text.trim() ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground", focusRing)}>
            <Svg>
              <path d="M8 13V3.5M4 7.25 8 3.25l4 4" />
            </Svg>
          </button>
        </form>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {said}
      </p>
    </section>
  );
}

export default HumanHandoff;
