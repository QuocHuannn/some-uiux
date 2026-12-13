"use client";

import { memo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AgentPlan, type PlanStep } from "@/components/ui/some-uiux/agent-plan/agent-plan";
import { AiAnswer, type AnswerSource } from "@/components/ui/some-uiux/ai-answer/ai-answer";
import { countWords, wordPrefix } from "@/components/ui/some-uiux/ai-answer/ai-answer-utils";
import { ChatComposer } from "@/components/ui/some-uiux/chat-composer/chat-composer";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ThinkingState, type ThinkingStep } from "@/components/ui/some-uiux/thinking-state/thinking-state";
import { ToolCallGroup } from "@/components/ui/some-uiux/tool-call-card/tool-call-card";
import type { Actor, Span } from "@/lib/some-uiux/types";
import { cn } from "@/lib/some-uiux/utils";
import { GLYPH, ReplayGlyph } from "../icons";
import { FOCUS } from "../section";
import { useHeroMotion } from "./hero-motion";

/*
 * The hero's product scene, made of real kit components and played by a script: a question is typed and sent, the
 * agent thinks, three tool calls stream in while its plan ticks off, then the answer streams with citations. One
 * virtual clock `t` (ms into the loop) drives everything, so a frame is a pure function of `t`: the server renders the
 * finished frame (t = END), reduced motion keeps it, and the loop pauses offscreen, in a hidden tab or on Pause.
 * Replay plays the whole story; the loop starts over at the plan being proposed, so no turn of it is an empty pane.
 * The scene is a picture, but its composer invites typing: pressing it takes the visitor to the playground's real
 * chat (TRY_CHAT_EVENT), question filled in. All names are invented.
 */

const T0 = Date.UTC(2026, 11, 8, 10, 30);
const at = (ms: number) => T0 + ms;

const PROMPT = "Why did checkout conversion drop on Tuesday? Find the cause and draft a fix.";
const TYPE_START = 300;
const TYPE_MS = 1300;
const SEND = TYPE_START + TYPE_MS + 250;
const THINK = [SEND + 350, SEND + 1250, SEND + 2100] as const;
/** The plan is proposed (every step still to do) as the thinking ends; the loop starts over here. */
const PLAN_AT = THINK[2] - 150;

interface Call {
  id: string;
  to: string;
  start: number;
  end: number;
  summary: string;
}
const CALLS: Call[] = [
  { id: "c1", to: "metrics", start: THINK[2] + 200, end: THINK[2] + 1700, summary: "Conversion by funnel step, last 7 days" },
  { id: "c2", to: "logs", start: THINK[2] + 1800, end: THINK[2] + 3100, summary: "payment-api errors, Tue 10:00–11:00: 1,204" },
  { id: "c3", to: "deploys", start: THINK[2] + 3200, end: THINK[2] + 3900, summary: "web@4f2a1c shipped Tue 10:12" },
];
const ANSWER_START = CALLS[2].end + 300;

const ANSWER = `Conversion fell at the **payment step**, not earlier in the funnel [1]. Card form requests started timing out at 10:14 on Tuesday, two minutes after \`web@4f2a1c\` shipped [2, 3].

- Cause: the deploy cut the payment client timeout from 10s to 2s [3].
- Fix: restore the 10s timeout and alert on payment timeouts [2].

The revert is drafted as a pull request for review [3].`;
const WORDS = countWords(ANSWER);
const WPS = 30;
const ANSWER_END = ANSWER_START + Math.ceil((WORDS / WPS) * 1000);
/** The finished frame: what the server renders and reduced motion keeps. */
const END = ANSWER_END + 200;
/** The finished frame holds, then the scene fades and starts over. */
const LOOP = END + 3600;
const FADE = 320;

const PLAN: { id: string; title: string; detail: string; start: number; end: number }[] = [
  { id: "funnel", title: "Pull conversion by funnel step", detail: "The drop is at payment: −18%", start: CALLS[0].start, end: CALLS[0].end },
  { id: "logs", title: "Search the payment logs", detail: "Timeouts from the card form", start: CALLS[1].start, end: CALLS[1].end },
  { id: "deploys", title: "Match against Tuesday’s deploys", detail: "web@4f2a1c, 10:12", start: CALLS[2].start, end: CALLS[2].end },
  { id: "write", title: "Write up the cause and a fix", detail: "Revert drafted for review", start: ANSWER_START, end: ANSWER_END },
];

const ACTORS: Actor[] = [
  { id: "agent", type: "agent", label: "Analyst" },
  {
    id: "metrics",
    type: "tool",
    label: "query_metrics",
    icon: (
      <svg {...GLYPH}>
        <path d="M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V6.5" />
      </svg>
    ),
  },
  {
    id: "logs",
    type: "tool",
    label: "search_logs",
    icon: (
      <svg {...GLYPH}>
        <circle cx="7" cy="7" r="4.25" />
        <path d="m10.25 10.25 3.25 3.25" />
      </svg>
    ),
  },
  {
    id: "deploys",
    type: "tool",
    label: "list_deploys",
    icon: (
      <svg {...GLYPH}>
        <circle cx="4.5" cy="3.75" r="1.5" />
        <circle cx="4.5" cy="12.25" r="1.5" />
        <circle cx="11.5" cy="8" r="1.5" />
        <path d="M4.5 5.25v5.5M10 8H7.5a3 3 0 0 1-3-3" />
      </svg>
    ),
  },
];

/** A letter tile drawn by CSS, so its letter is not read into the source pill's name. */
const Mono = ({ letter, bg }: { letter: string; bg: string }) => (
  <span aria-hidden="true" data-letter={letter} className="grid size-full place-items-center rounded-[3px] text-[9px] leading-none font-semibold text-white before:content-[attr(data-letter)]" style={{ background: bg }} />
);
const SOURCES: AnswerSource[] = [
  { title: "Checkout funnel, last 7 days", site: "metrics.internal", icon: <Mono letter="M" bg="#4f46e5" />, excerpt: "Payment step: 61% → 43% on Tuesday." },
  { title: "payment-api logs, Tue 10:00–11:00", site: "logs.internal", icon: <Mono letter="L" bg="#0f766e" />, excerpt: "1,204 × card_form timeout after 2000ms." },
  { title: "Deploy web@4f2a1c", site: "deploys.internal", icon: <Mono letter="D" bg="#334155" />, excerpt: "payments: lower client timeout to 2s." },
];

/* ── One frame of the script ── */

function thinkingAt(t: number): { status: "thinking" | "done"; steps: ThinkingStep[] } {
  const steps: ThinkingStep[] = [
    { id: "t1", kind: "think", title: "Reading the question", status: t >= THINK[1] ? "done" : "running", startedAt: at(THINK[0]), endedAt: t >= THINK[1] ? at(THINK[1]) : undefined },
    { id: "t2", kind: "search", title: "Finding the checkout dashboards", status: t >= THINK[2] ? "done" : "running", startedAt: at(THINK[1]), endedAt: t >= THINK[2] ? at(THINK[2]) : undefined },
  ];
  return { status: t >= THINK[2] ? "done" : "thinking", steps: steps.slice(0, t >= THINK[1] ? 2 : 1) };
}

function spansAt(t: number): Span[] {
  return CALLS.filter((c) => t >= c.start).map((c) => ({
    id: c.id,
    from: "agent",
    to: c.to,
    startedAt: at(c.start),
    ...(t >= c.end ? { endedAt: at(c.end), outcome: "success" as const, summary: c.summary } : {}),
  }));
}

function planAt(t: number): PlanStep[] {
  return PLAN.map((p) => ({
    id: p.id,
    title: p.title,
    detail: t >= p.end ? p.detail : undefined,
    status: t >= p.end ? "done" : t >= p.start ? "active" : "pending",
    startedAt: t >= p.start ? at(p.start) : undefined,
    endedAt: t >= p.end ? at(p.end) : undefined,
  }));
}

/** The virtual clock, in steps of TICK ms while it runs. */
const TICK = 80;

/**
 * The window event the hero sends to hand the visitor over to the playground's chat; `detail.text` is a question to
 * put in its composer. The playground listens for it.
 */
export const TRY_CHAT_EVENT = "su:try-chat";
export interface TryChatDetail {
  text: string;
}
/** A question the playground's scripted chat answers well, in the spirit of the run above it. */
const TRY_QUESTION = "Can it show my agent’s plan and tool calls?";

/** Hands over to the playground, which brings its chat into view and fills it in. */
function tryChat() {
  window.dispatchEvent(new CustomEvent<TryChatDetail>(TRY_CHAT_EVENT, { detail: { text: TRY_QUESTION } }));
}

export function HeroScene() {
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, "0px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const { paused, setPaused } = useHeroMotion();
  const [t, setT] = useState(END);
  /** Where the current pass started: 0 after Replay, PLAN_AT after the loop came round. The scene fades in from it. */
  const [from, setFrom] = useState(0);
  const clock = useRef(END);
  const running = !reduced && !paused && inView && visible;

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(now - last, 200);
      last = now;
      let next = clock.current + dt;
      if (next >= LOOP) {
        next = PLAN_AT;
        setFrom(PLAN_AT);
      }
      clock.current = next;
      setT(next);
    }, TICK);
    return () => window.clearInterval(id);
  }, [running]);

  // Reduced motion shows the finished frame and nothing moves.
  const f = reduced ? END : t;
  const typed = f < TYPE_START ? "" : f < SEND ? PROMPT.slice(0, Math.round(((f - TYPE_START) / TYPE_MS) * PROMPT.length)) : "";
  const sent = f >= SEND;
  const answering = f >= ANSWER_START;
  const words = f >= ANSWER_END ? WORDS : Math.floor(((f - ANSWER_START) / (ANSWER_END - ANSWER_START)) * WORDS);
  const done = f >= ANSWER_END;
  // Out at the end of a loop, back in at the start of the next pass.
  const fading = f > LOOP - FADE || (f >= from && f < from + 60);
  const progress = Math.min(1, f / END);
  // The pieces below are memoised on coarse clocks, so a tick re-renders only what visibly changes.
  const thinkClock = f < THINK[1] ? THINK[0] : f < THINK[2] ? THINK[1] : THINK[2];
  const toolClock = f >= CALLS[2].end ? CALLS[2].end : f - (f % 250);
  const planClock = f >= END ? END : f - (f % 500);

  const restart = () => {
    clock.current = 0;
    setT(0);
    setFrom(0);
    setPaused(false);
  };

  // Newest at the bottom, but an answer taller than the pane keeps its first line of text in view: the thread follows the
  // end until the answer's top would leave the pane, then holds the answer's top. A scroll, so nothing shifts.
  const thread = useRef<HTMLDivElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const pane = thread.current;
    const content = pane?.firstElementChild;
    if (!pane || !content) return;
    // The answer's pieces (sources, markdown) settle their size after the commit: place it again whenever it does.
    const pin = () => {
      pane.scrollTop = 0;
      // The answer's text, under its source cards: its first line is what must stay in view.
      const a = answer.current?.querySelector("[aria-busy]") ?? answer.current;
      if (!a) return;
      const over = a.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12;
      if (over < 0) pane.scrollTop = over;
    };
    pin();
    const ro = new ResizeObserver(pin);
    ro.observe(content);
    return () => ro.disconnect();
  }, []);
  const fade = cn("transition-opacity duration-(--su-dur-slow) ease-(--su-ease-out)", fading && !reduced ? "opacity-0" : "opacity-100");

  return (
    <div ref={root} className="flex h-full min-h-0 flex-col bg-card text-left">
      {/* Window bar: the traffic lights, the run's name, and the controls for the scene. */}
      <div className="relative flex h-11 flex-none items-center gap-2 border-b px-4">
        <span aria-hidden="true" className="flex gap-2">
          <span className="size-2.5 rounded-full bg-[#ff5f57]/80" />
          <span className="size-2.5 rounded-full bg-[#febc2e]/80" />
          <span className="size-2.5 rounded-full bg-[#28c840]/80" />
        </span>
        <span aria-hidden="true" className="ml-3 truncate text-[12.5px] font-medium text-muted-foreground">
          Analyst · checkout investigation
        </span>
        {!reduced && (
          <div className="ml-auto flex flex-none items-center gap-1">
            <SceneButton label={paused ? "Play the animations" : "Pause the animations"} onClick={() => setPaused(!paused)}>
              {paused ? (
                <svg {...GLYPH}>
                  <path d="M5 3.5v9l7-4.5-7-4.5Z" fill="currentColor" stroke="none" />
                </svg>
              ) : (
                <svg {...GLYPH}>
                  <path d="M5.5 3.5v9M10.5 3.5v9" strokeWidth={2} />
                </svg>
              )}
            </SceneButton>
            <SceneButton label="Replay the run" onClick={restart}>
              <ReplayGlyph />
            </SceneButton>
          </div>
        )}
        {/* How far the run is: a hairline under the bar. */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px h-px origin-left bg-[linear-gradient(90deg,transparent,var(--su-accent,#7c6cff)_30%,var(--chart-3))] transition-opacity duration-(--su-dur-slow)"
          style={{ transform: `scaleX(${progress})`, opacity: done ? 0 : 0.9 }}
        />
      </div>

      {/* The scene itself is a picture to watch: inert, so it adds no tab stops; the caption says what it shows. */}
      <div inert className={cn("flex min-h-0 flex-1 flex-col select-none", fade)}>
        {/* The plan rides on top of the thread as one line that ticks off. Its box has a fixed height from the start,
            so the plan arriving moves nothing below it. */}
        <div className="h-[107px] flex-none overflow-hidden border-b bg-muted/30 px-2 py-1 [&>*]:border-0 [&>*]:bg-transparent [&>*]:shadow-none">
          {f >= PLAN_AT ? (
            <div className="motion-safe:animate-[su-hero-in_var(--su-dur-slow)_var(--su-ease-out)_both]">
              <ScenePlan f={planClock} />
            </div>
          ) : (
            <p className="px-4 pt-4 text-[13px] text-muted-foreground">No plan yet: ask for something.</p>
          )}
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/*
            Newest at the bottom. The thread is a reversed scroller, which starts (server HTML included) and stays at
            its end. The tall top padding keeps the content taller than the scroller from the first frame, so a new turn
            only scrolls the older ones up (a scroll, not a layout shift) instead of pushing them.
          */}
          <div ref={thread} className="flex min-h-0 flex-1 flex-col-reverse overflow-hidden [mask-image:linear-gradient(transparent,#000_28px,#000_calc(100%-16px),transparent)]">
            <div className="flex flex-none flex-col gap-4 px-4 pt-[600px] pb-3 sm:px-6 [&>*]:flex-none">
            {/* The turn before this one, so the thread is never empty. */}
            <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-[14px] leading-6">How did checkout do last week?</p>
            <p className="max-w-[92%] text-[14px] leading-6 text-pretty">
              Steady: 61% of carts reached payment and 58% paid, in line with the month. Nothing stood out in the funnel.
            </p>
            {sent && (
              <p className="max-w-[85%] self-end rounded-2xl bg-muted px-4 py-2.5 text-[14px] leading-6 text-pretty motion-safe:animate-[su-hero-in_var(--su-dur-slow)_var(--su-ease-out)_both]">
                {PROMPT}
              </p>
            )}
            {f >= THINK[0] && <SceneThinking f={thinkClock} />}
            {f >= CALLS[0].start && <SceneTools f={toolClock} />}
            {answering && (
              <div ref={answer}>
                <SceneAnswer words={words} />
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
      {/* The composer, drawn by the scene, is one big button: it takes the visitor to the real one in the playground. */}
      <div className="relative flex-none px-3 pb-3 sm:px-4 sm:pb-4">
        <div inert className={cn("select-none", fade)}>
          <SceneComposer typed={typed} busy={sent && !done} pressed={f >= SEND - 160 && f < SEND} />
        </div>
        <button
          type="button"
          onClick={tryChat}
          className={cn("group/try absolute inset-x-3 top-0 bottom-3 cursor-pointer rounded-[18px] sm:inset-x-4 sm:bottom-4", FOCUS)}
        >
          <span
            className="absolute -top-3.5 right-3 inline-flex h-7 items-center gap-1.5 rounded-full bg-foreground px-3 text-[12.5px] font-medium text-background shadow-[0_6px_18px_-6px_color-mix(in_oklab,var(--su-accent,#7c6cff)_70%,transparent)] transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/try:-translate-y-0.5 motion-reduce:transition-none"
          >
            Try it yourself
            <span className="sr-only">: the chat in the playground below</span>
            <span aria-hidden="true" className="transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/try:translate-y-0.5 motion-reduce:transition-none">
              ↓
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}

function Appear({ children }: { children: ReactNode }) {
  return <div className="motion-safe:animate-[su-hero-in_var(--su-dur-slow)_var(--su-ease-out)_both]">{children}</div>;
}

const ScenePlan = memo(function ScenePlan({ f }: { f: number }) {
  return <AgentPlan steps={planAt(f)} title="Checkout drop" now={() => at(f)} collapsed collapsible={false} announce={false} />;
});

const SceneThinking = memo(function SceneThinking({ f }: { f: number }) {
  const thinking = thinkingAt(f);
  return (
    <Appear>
      <ThinkingState steps={thinking.steps} status={thinking.status} elapsed={Math.round((THINK[2] - THINK[0]) / 1000)} variant="compact" defaultOpen />
    </Appear>
  );
});

const SceneTools = memo(function SceneTools({ f }: { f: number }) {
  return (
    <Appear>
      <ToolCallGroup spans={spansAt(f)} actors={ACTORS} defaultOpen now={at(f)} />
    </Appear>
  );
});

const SceneAnswer = memo(function SceneAnswer({ words }: { words: number }) {
  const done = words >= WORDS;
  return (
    <Appear>
      <AiAnswer text={done ? ANSWER : wordPrefix(ANSWER, words)} status={done ? "done" : "streaming"} sources={SOURCES} card={false} reveal={!done} wordsPerSecond={WPS * 2} />
    </Appear>
  );
});

const SceneComposer = memo(function SceneComposer({ typed, busy, pressed }: { typed: string; busy: boolean; pressed: boolean }) {
  return <ChatComposer value={typed} onSubmit={() => {}} placeholder="Ask the analyst…" busy={busy} sendPressed={pressed} footer={false} modeMenu={false} className="max-w-none" />;
});

function SceneButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground pointer-coarse:size-11 [&>svg]:size-3.5",
        FOCUS,
      )}
    >
      {children}
    </button>
  );
}
