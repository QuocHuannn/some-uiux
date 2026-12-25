"use client";
/**
 * Research Run: a thread of research turns. Each question is split into searches that run side by side, the sources
 * they find are read with a progress ring each, and the process shrinks to a summary line once writing begins. The answer
 * streams in with numbered citation chips; pointing at a chip lights the sentence it backs and its source, and
 * pressing it brings the source into view. Stop, rerun, copy and follow-up questions work on every turn.
 */

import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, Copy, CornerDownRight, ExternalLink, Plus, RotateCcw, Square, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { Spinner } from "@/components/ui/some-uiux/spinner";
import { MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { cn, focusRing, NONE, orSample, writeClipboard } from "@/lib/some-uiux/utils";
import { SAMPLE_QUESTION, SAMPLE_SUGGESTIONS, scriptedResearch, type ResearchEvent, type ResearchSource, type ResearchTurn } from "./research-run-data";
import { countWords, parseAnswer, plainAnswer, type Inline } from "./research-run-markdown";

export { scriptedResearch } from "./research-run-data";
export type { ResearchEvent, ResearchQuery, ResearchSource, ResearchTurn } from "./research-run-data";

export interface ResearchRunProps {
  /** The first question; asked on mount when autoStart is on. */
  question?: string;
  autoStart?: boolean;
  /** Runs one turn and yields events as they happen. Abort when the signal fires. Without it only the sample question has a scripted answer. */
  onAsk?: (question: string, earlier: ResearchTurn[], signal: AbortSignal) => AsyncIterable<ResearchEvent>;
  /** Questions offered in the empty state. */
  suggestions?: string[];
  /** Reveal speed in characters per second until the stream's own speed has been measured. */
  pace?: number;
  onComplete?: (turn: ResearchTurn) => void;
  /** Header title. Default: the first question. */
  title?: string;
  className?: string;
  style?: CSSProperties;
}

interface Turn extends ResearchTurn {
  /** Characters of `answer` on screen. */
  shown: number;
  /** Offsets where each reveal step ended; every step renders as its own span. */
  commits: number[];
  startedAt: number;
  endedAt?: number;
  /** The event stream has finished (the reveal may still be draining). */
  ended: boolean;
}

/** Each reveal step develops in once: opacity with a slight blur that clears. */
const CHUNK = "animate-[su-research-run-develop_320ms_ease-out_backwards] motion-reduce:animate-none";
const nowMs = () => performance.now();
const seconds = (ms: number) => `${Math.max(1, Math.round(ms / 1000))}s`;
const markLetter = (domain: string) => domain.replace(/^www\./, "").charAt(0).toUpperCase();

/** Whole-word reveal target: the end of the word that `want` falls in, never past `limit`. */
function wordEnd(text: string, want: number, limit: number) {
  if (want >= limit) return limit;
  const m = /\s/.exec(text.slice(want, limit));
  return m ? want + m.index + 1 : limit;
}

export function ResearchRun(props: ResearchRunProps) {
  // The sample question is researched by a script when no question, suggestions or onAsk is given. Yours need onAsk.
  const data = orSample(props, { question: SAMPLE_QUESTION, suggestions: SAMPLE_SUGGESTIONS, onAsk: undefined });
  return <ResearchRunView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function ResearchRunView({ data, sample }: { data: ResearchRunProps; sample: boolean }) {
  const canAsk = sample || !!data.onAsk;
  const { question, autoStart = true, onAsk, suggestions = NONE, pace = 70, onComplete, title, className, style } = data;
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("");
  const [now, setNow] = useState(0);
  const [stepsOpen, setStepsOpen] = useState<Record<string, boolean>>({});
  const [sourcesOpen, setSourcesOpen] = useState<Record<string, boolean>>({});
  const [openSource, setOpenSource] = useState<string | null>(null);
  const [pinned, setPinned] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);
  const raf = useRef(0);
  const seq = useRef(0);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const live = useRef({ turn: "", shown: 0, length: 0, rate: 0, lastAt: 0, ended: false, text: "" });
  const turnsRef = useRef<Turn[]>([]);
  const latest = useRef({ onAsk, onComplete, pace });
  useLayoutEffect(() => {
    latest.current = { onAsk, onComplete, pace };
    turnsRef.current = turns;
  });

  const patch = useCallback((turnId: string, fn: (t: Turn) => Turn) => setTurns((ts) => ts.map((t) => (t.id === turnId ? fn(t) : t))), []);

  // The finished turn is built from records kept beside the events, not from state that may not have rendered yet.
  const records = useRef(new Map<string, Turn>());
  const finish = useCallback(
    (turnId: string) => {
      patch(turnId, (x) => ({ ...x, status: "done", endedAt: x.endedAt ?? nowMs() }));
      const r = records.current.get(turnId);
      if (!r) return;
      const done: ResearchTurn = { id: r.id, question: r.question, queries: r.queries, sources: r.sources, answer: live.current.text, followUps: r.followUps, status: "done" };
      setStatus(`Answer ready, citing ${done.sources.length} ${done.sources.length === 1 ? "source" : "sources"}.`);
      latest.current.onComplete?.(done);
    },
    [patch],
  );

  // The reveal clock: drains buffered text at the arrival rate, a little faster when the buffer fills, in whole words.
  const ticking = useRef(false);
  const halt = useCallback(() => {
    cancelAnimationFrame(raf.current);
    ticking.current = false;
  }, []);
  const tick = useCallback(() => {
    // A running clock keeps its pace and carry; new text only extends what it drains.
    if (ticking.current) return;
    ticking.current = true;
    let last = 0;
    let carry = 0;
    const frame = (t: number) => {
      const l = live.current;
      const dt = last ? Math.min(64, t - last) : 16;
      last = t;
      const buffer = l.length - l.shown;
      if (buffer <= 0) {
        ticking.current = false;
        if (l.ended && l.turn) {
          const done = l.turn;
          l.turn = "";
          finish(done);
        }
        return;
      }
      const rate = (l.rate || latest.current.pace) * (1 + buffer / 160);
      carry += (rate * dt) / 1000;
      if (carry >= 1) {
        const target = wordEnd(l.text, l.shown + Math.floor(carry), l.length);
        carry -= target - l.shown;
        carry = Math.max(0, carry);
        if (target > l.shown) {
          l.shown = target;
          const at = target;
          patch(l.turn, (x) => ({ ...x, shown: at, commits: [...x.commits, at] }));
        }
      }
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }, [finish, patch]);

  const apply = useCallback(
    (turnId: string, ev: ResearchEvent) => {
      // Each change goes to the record (read by finish) and to state (read by render) through the same function.
      const both = (fn: (t: Turn) => Turn) => {
        const r = records.current.get(turnId);
        if (r) records.current.set(turnId, fn(r));
        patch(turnId, fn);
      };
      switch (ev.type) {
        case "plan":
          return both((t) => ({ ...t, queries: ev.queries.map((text) => ({ text })) }));
        case "searched":
          return both((t) => ({ ...t, queries: t.queries.map((q, k) => (k === ev.query ? { ...q, results: ev.results } : q)) }));
        case "source":
          return both((t) => (t.sources.some((s) => s.id === ev.source.id) ? t : { ...t, sources: [...t.sources, { ...ev.source, query: ev.query, progress: 0 }] }));
        case "read":
          return both((t) => ({ ...t, sources: t.sources.map((s) => (s.id === ev.id ? { ...s, progress: Math.max(s.progress, Math.min(1, ev.progress)) } : s)) }));
        case "followUps":
          return both((t) => ({ ...t, followUps: ev.questions }));
        case "text": {
          const l = live.current;
          const at = nowMs();
          if (l.lastAt) {
            const inst = (ev.delta.length * 1000) / Math.max(16, at - l.lastAt);
            l.rate = l.rate ? l.rate * 0.7 + inst * 0.3 : inst;
          }
          l.lastAt = at;
          l.text += ev.delta;
          l.length = l.text.length;
          const text = l.text;
          if (prefersReducedMotion()) {
            // Whole words at once, no clock.
            const end = text.lastIndexOf(" ") + 1 || l.shown;
            l.shown = Math.max(l.shown, end);
            const shown = l.shown;
            return patch(turnId, (t) => ({ ...t, answer: text, shown, commits: [shown] }));
          }
          patch(turnId, (t) => ({ ...t, answer: text }));
          if (l.shown < l.length) tick();
          return;
        }
        case "done":
          return;
      }
    },
    [patch, tick],
  );

  const ask = useCallback(
    async (q: string, replaceLast = false) => {
      const text = q.trim();
      if (!text) return;
      abort.current?.abort();
      halt();
      const ctrl = new AbortController();
      abort.current = ctrl;
      const turnId = `${id}-t${++seq.current}`;
      const turn: Turn = { id: turnId, question: text, queries: [], sources: [], answer: "", followUps: [], status: "running", shown: 0, commits: [], startedAt: nowMs(), ended: false };
      const history = (replaceLast ? turnsRef.current.slice(0, -1) : turnsRef.current).filter((t) => t.status === "done");
      live.current = { turn: turnId, shown: 0, length: 0, rate: 0, lastAt: 0, ended: false, text: "" };
      records.current.set(turnId, turn);
      // Suggestions and follow-ups go away when asked: keep focus in the message box.
      requestAnimationFrame(() => {
        if (document.activeElement !== composer.current) composer.current?.focus({ preventScroll: true });
      });
      setTurns((ts) => (replaceLast ? [...ts.slice(0, -1), turn] : [...ts, turn]));
      setPinned(true);
      setStatus(`Researching: ${text}`);
      setNow(nowMs());
      try {
        const run = latest.current.onAsk ?? scriptedResearch;
        for await (const ev of run(text, history, ctrl.signal)) {
          if (ctrl.signal.aborted) return;
          apply(turnId, ev);
          if (ev.type === "done") break;
        }
        if (ctrl.signal.aborted) return;
        const l = live.current;
        l.ended = true;
        patch(turnId, (t) => ({ ...t, ended: true }));
        if (l.shown >= l.length) {
          // Nothing left to drain (or reduced motion revealed it all): finish now, with the full text on screen.
          const full = l.text;
          patch(turnId, (t) => ({ ...t, answer: full, shown: full.length, commits: [...t.commits, full.length] }));
          l.turn = "";
          finish(turnId);
        } else tick();
      } catch (e) {
        if (ctrl.signal.aborted) return;
        halt();
        live.current.turn = "";
        patch(turnId, (t) => ({ ...t, status: "error", error: e instanceof Error && e.message ? e.message : "The research could not finish.", endedAt: nowMs() }));
        setStatus("");
      }
    },
    [apply, finish, halt, id, patch, tick],
  );

  const stop = useCallback(() => {
    const t = turnsRef.current.find((x) => x.status === "running");
    abort.current?.abort();
    halt();
    live.current.turn = "";
    if (!t) return;
    // Keep exactly what is on screen and drop the buffered rest.
    patch(t.id, (x) => ({ ...x, status: "stopped", answer: x.answer.slice(0, x.shown), endedAt: nowMs() }));
    const words = countWords(t.answer.slice(0, t.shown));
    setStatus(words ? `Stopped. Kept ${words} words.` : "Stopped before the answer started.");
    // Both Stop buttons go away: the message box takes focus.
    requestAnimationFrame(() => composer.current?.focus({ preventScroll: true }));
  }, [halt, patch]);

  useEffect(
    () => () => {
      abort.current?.abort();
      halt();
      clearTimeout(copyTimer.current);
    },
    [halt],
  );

  // First question on mount. Deferred a tick, so a remount in development (Strict Mode) cancels it cleanly instead of aborting a live run.
  const started = useRef(false);
  useEffect(() => {
    if (!autoStart || !question || !canAsk || started.current) return;
    const t = setTimeout(() => {
      started.current = true;
      void ask(question);
    }, 0);
    return () => clearTimeout(t);
  }, [autoStart, ask, question, canAsk]);

  const running = turns.some((t) => t.status === "running");
  // Elapsed time ticks while a turn runs.
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(nowMs()), 500);
    return () => clearInterval(t);
  }, [running]);

  // Keep the newest line in view while pinned; scrolling up unpins.
  useEffect(() => {
    const el = content.current;
    const sc = thread.current;
    if (!el || !sc) return;
    const ro = new ResizeObserver(() => {
      if (pinnedRef.current) sc.scrollTop = sc.scrollHeight;
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const pinnedRef = useRef(true);
  useLayoutEffect(() => {
    pinnedRef.current = pinned;
  });
  const onScroll = () => {
    const sc = thread.current;
    if (!sc) return;
    const atBottom = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 48;
    if (atBottom !== pinnedRef.current) setPinned(atBottom);
  };
  const jump = () => {
    const sc = thread.current;
    if (!sc) return;
    sc.scrollTo({ top: sc.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    setPinned(true);
  };

  // Hover and focus on a chip light its sentence and source, written to the DOM without a render.
  const light = (sentence: string | null, source: string | null) => {
    const r = root.current;
    if (!r) return;
    r.querySelectorAll("[data-su-lit]").forEach((n) => n.removeAttribute("data-su-lit"));
    if (sentence) r.querySelectorAll(`[data-su-sentence="${CSS.escape(sentence)}"]`).forEach((n) => n.setAttribute("data-su-lit", ""));
    if (source) r.querySelectorAll(`[data-su-source-row="${CSS.escape(source)}"]`).forEach((n) => n.setAttribute("data-su-lit", ""));
  };
  const reveal = (turnId: string, sourceId: string) => {
    const r = root.current;
    if (!r) return;
    const find = () => [...r.querySelectorAll<HTMLElement>(`[data-su-source-row="${CSS.escape(sourceId)}"]`)].find((n) => n.offsetParent !== null);
    const go = () => {
      const el = find();
      if (!el) return;
      el.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
      el.classList.remove("su-m-flash");
      void el.offsetWidth;
      el.classList.add("su-m-flash");
    };
    if (find()) return go();
    setSourcesOpen((s) => ({ ...s, [turnId]: true }));
    requestAnimationFrame(() => requestAnimationFrame(go));
  };

  const copy = async (t: Turn) => {
    const list = t.sources.map((s, k) => `[${k + 1}] ${s.title}${s.url ? ` ${s.url}` : ""}`).join("\n");
    await writeClipboard(`${t.question}\n\n${plainAnswer(t.answer)}${list ? `\n\nSources\n${list}` : ""}`);
    setCopied(t.id);
    setStatus("Answer and sources copied.");
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied((c) => (c === t.id ? null : c)), 1600);
  };

  const reset = () => {
    abort.current?.abort();
    halt();
    live.current.turn = "";
    setTurns([]);
    setStatus("New thread.");
    requestAnimationFrame(() => composer.current?.focus());
  };

  const send = () => {
    if (running || !draft.trim()) return;
    void ask(draft);
    setDraft("");
  };
  const onComposerKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    } else if (e.key === "Escape" && running) {
      e.preventDefault();
      stop();
    }
  };

  const last = turns[turns.length - 1];
  const heading = title ?? turns[0]?.question ?? "Research";

  return (
    <div
      ref={root}
      role="region"
      aria-label={`Research: ${heading}`}
      style={style}
      className={cn("@container flex h-(--su-research-height,640px) w-full flex-col overflow-hidden rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <header className="flex items-center gap-3 border-b border-border px-4 py-2.5 @min-[520px]:px-5">
        <p className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{heading}</p>
        <Button size="sm" variant="ghost" icon={<Plus />} onClick={reset} disabled={!turns.length}>
          New thread
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="relative flex min-w-0 flex-1 flex-col">
          <div ref={thread} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div ref={content} className="mx-auto w-full max-w-[680px] px-4 pb-6 pt-5 @min-[520px]:px-6">
              {turns.length === 0 && (
                <div className="flex flex-col items-start gap-3 py-10">
                  <h3 className="text-[18px] font-semibold tracking-[-0.01em]">{canAsk ? "What should I dig into?" : question ?? "No research yet"}</h3>
                  <p className="text-[13.5px] text-muted-foreground">It plans a few searches, reads what they find and writes an answer with every claim linked to its source.</p>
                  <ul className="mt-1 flex flex-col gap-1.5">
                    {canAsk && suggestions.map((s) => (
                      <li key={s}>
                        <button type="button" onClick={() => void ask(s)} className={cn("inline-flex items-start gap-2 rounded-[8px] px-2 py-1 text-start text-[13.5px] text-foreground/85 hover:bg-muted", focusRing)}>
                          <CornerDownRight aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                          {s}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {turns.map((t, k) => (
                <TurnView
                  key={t.id}
                  turn={t}
                  now={now}
                  isLast={k === turns.length - 1}
                  first={k === 0}
                  stepsOpen={stepsOpen[t.id] ?? t.shown === 0}
                  onSteps={(v) => setStepsOpen((s) => ({ ...s, [t.id]: v }))}
                  sourcesOpen={!!sourcesOpen[t.id]}
                  onSources={(v) => setSourcesOpen((s) => ({ ...s, [t.id]: v }))}
                  openSource={openSource}
                  onOpenSource={setOpenSource}
                  onLight={light}
                  onReveal={(src) => reveal(t.id, src)}
                  onStop={stop}
                  onRerun={() => void ask(t.question, true)}
                  onCopy={() => void copy(t)}
                  copied={copied === t.id}
                  onFollowUp={(q) => void ask(q)}
                  busy={running}
                />
              ))}
            </div>
          </div>
          {!pinned && turns.length > 0 && (
            <button
              type="button"
              onClick={jump}
              className={cn(
                "absolute bottom-[76px] left-1/2 z-10 inline-flex h-8 -translate-x-1/2 items-center gap-1.5 rounded-full bg-popover px-3 text-[12.5px] font-medium shadow-[0_0_0_1px_var(--border),0_4px_14px_-4px_rgb(0_0_0/0.25)] animate-[su-research-run-pill_240ms_var(--su-ease-glide,ease-out)] motion-reduce:animate-none",
                focusRing,
              )}
            >
              <ArrowDown aria-hidden="true" className="size-3.5" />
              Jump to latest
            </button>
          )}
          {canAsk && <form
            className="px-3 pb-3 pt-1 @min-[520px]:px-5"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <div className="mx-auto flex max-w-[680px] items-end gap-2 rounded-[14px] bg-background p-1.5 pl-3.5 shadow-[0_0_0_1px_var(--border)] focus-within:shadow-[0_0_0_1px_var(--ring),0_0_0_3px_color-mix(in_srgb,var(--ring)_25%,transparent)]">
              <textarea
                ref={composer}
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onComposerKey}
                aria-label={turns.length ? "Ask a follow-up question" : "Ask a research question"}
                placeholder={turns.length ? "Ask something that builds on this" : "Ask a research question"}
                className="field-sizing-content max-h-32 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-[14px] leading-5 outline-none placeholder:text-muted-foreground"
              />
              {running ? (
                <Button type="button" size="sm" variant="secondary" icon={<Square className="fill-current" />} aria-label="Stop researching" onClick={stop} className="rounded-full" />
              ) : (
                <Button type="submit" size="sm" icon={<ArrowUp />} aria-label="Send question" disabled={!draft.trim()} className="rounded-full" />
              )}
            </div>
          </form>}
        </div>
        {last && last.sources.length > 0 && (
          <aside aria-label="Sources" className="hidden w-[272px] shrink-0 flex-col border-l border-border @min-[820px]:flex">
            <p className="flex items-baseline justify-between px-4 pb-2 pt-4 text-[12.5px] font-medium">
              Sources
              <span className="font-normal text-muted-foreground tabular-nums">{last.sources.length}</span>
            </p>
            <ol className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
              {last.sources.map((s, k) => (
                <SourceRow key={s.id} n={k + 1} source={s} open={openSource === `rail-${s.id}`} onToggle={() => setOpenSource((o) => (o === `rail-${s.id}` ? null : `rail-${s.id}`))} />
              ))}
            </ol>
          </aside>
        )}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}

function TurnView({
  turn: t,
  now,
  isLast,
  first,
  stepsOpen,
  onSteps,
  sourcesOpen,
  onSources,
  openSource,
  onOpenSource,
  onLight,
  onReveal,
  onStop,
  onRerun,
  onCopy,
  copied,
  onFollowUp,
  busy,
}: {
  turn: Turn;
  now: number;
  isLast: boolean;
  first: boolean;
  stepsOpen: boolean;
  onSteps: (v: boolean) => void;
  sourcesOpen: boolean;
  onSources: (v: boolean) => void;
  openSource: string | null;
  onOpenSource: (v: string | null) => void;
  onLight: (sentence: string | null, source: string | null) => void;
  onReveal: (sourceId: string) => void;
  onStop: () => void;
  onRerun: () => void;
  onCopy: () => void;
  copied: boolean;
  onFollowUp: (q: string) => void;
  busy: boolean;
}) {
  const uid = useId();
  const read = t.sources.filter((s) => s.progress >= 1).length;
  const elapsed = (t.endedAt ?? Math.max(now, t.startedAt)) - t.startedAt;
  const writing = t.shown > 0;
  const running = t.status === "running";
  const stepLabel = running && !writing ? (t.queries.length ? `Searching \u00b7 ${seconds(elapsed)} \u00b7 ${read}/${t.sources.length} checked` : "Planning searches") : `Researched for ${seconds((t.endedAt ?? now) - t.startedAt)} \u00b7 ${t.sources.length} ${t.sources.length === 1 ? "source" : "sources"}`;
  const blocks = useMemo(() => parseAnswer(t.answer.slice(0, t.shown)), [t.answer, t.shown]);
  const words = countWords(t.answer.slice(0, t.shown));
  const tokens = Math.round((t.answer.length + t.sources.length * 900) / 4);

  // Split a text part at commit boundaries: each step is its own span, so earlier text never re-renders or replays.
  const pieces = (p: Extract<Inline, { kind: "text" }>) => {
    const end = p.start + p.text.length;
    const cuts = t.commits.filter((c) => c > p.start && c < end);
    const out: ReactNode[] = [];
    let at = p.start;
    for (const c of [...cuts, end]) {
      out.push(
        <span key={at} className={CHUNK}>
          {p.text.slice(at - p.start, c - p.start)}
        </span>,
      );
      at = c;
    }
    return out;
  };

  return (
    <article aria-labelledby={`${uid}-q`} className={cn(!first && "mt-8 border-t border-border pt-7")}>
      <h3 id={`${uid}-q`} className="text-[19px] font-semibold leading-7 tracking-[-0.015em] text-balance @max-[519px]:text-[17px] @max-[519px]:leading-6">
        {t.question}
      </h3>

      {(t.queries.length > 0 || running) && (
        <div className="mt-3">
          <button type="button" aria-expanded={stepsOpen} aria-controls={`${uid}-steps`} onClick={() => onSteps(!stepsOpen)} className={cn("-mx-1.5 inline-flex items-center gap-1.5 rounded-[8px] px-1.5 py-1 text-[13px] text-muted-foreground hover:text-foreground", focusRing)}>
            {running && !writing && <Spinner label="" className="size-3.5" />}
            <span className="tabular-nums">{stepLabel}</span>
            <ChevronDown aria-hidden="true" className={cn("size-3.5 transition-transform duration-200 motion-reduce:transition-none", stepsOpen && "rotate-180")} />
          </button>
          <div id={`${uid}-steps`} className="su-m-fold" data-open={stepsOpen || undefined} inert={!stepsOpen || undefined}>
            <div>
              <ul className="ml-1.5 mt-1.5 border-l border-border pl-3">
                {t.queries.map((q, k) => {
                  const found = t.sources.filter((s) => s.query === k);
                  const done = q.results !== undefined;
                  return (
                    <li key={k} className="flex items-center gap-2.5 py-1 text-[13px] animate-[su-research-run-in_200ms_ease-out_backwards] motion-reduce:animate-none" style={{ animationDelay: `${k * 60}ms` }}>
                      <span className="inline-flex size-3.5 shrink-0 items-center justify-center text-muted-foreground">
                        {done ? <Check aria-hidden="true" strokeWidth={2.5} className="size-3.5 text-emerald-700 dark:text-emerald-400" data-su-m="pop" /> : running ? <Spinner label="" className="size-3.5" /> : <span className="size-1.5 rounded-full bg-muted-foreground/50" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{q.text}</span>
                      <span className="sr-only">{done ? `, ${q.results} found` : running ? ", searching" : ""}</span>
                      <span aria-hidden="true" className="flex shrink-0 items-center gap-1 @max-[519px]:hidden">
                        {found.slice(0, 4).map((s) => (
                          <Letter key={s.id} domain={s.domain} className="size-4 text-[9px]" pop />
                        ))}
                      </span>
                      {done && (
                        <span aria-hidden="true" className="w-16 shrink-0 text-end text-[12px] text-muted-foreground tabular-nums @max-[519px]:hidden">
                          {q.results} found
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      )}

      {t.sources.length > 0 && (
        <div className={cn("mt-2", isLast && "@min-[820px]:hidden")}>
          <button type="button" aria-expanded={sourcesOpen} aria-controls={`${uid}-sources`} onClick={() => onSources(!sourcesOpen)} className={cn("inline-flex h-8 items-center gap-2 rounded-full px-2.5 text-[12.5px] text-muted-foreground shadow-[0_0_0_1px_var(--border)] hover:text-foreground", focusRing)}>
            <span aria-hidden="true" className="flex -space-x-1">
              {t.sources.slice(0, 5).map((s) => (
                <Letter key={s.id} domain={s.domain} className="size-4.5 text-[9.5px] ring-2 ring-card" />
              ))}
            </span>
            <span className="tabular-nums">{read < t.sources.length && running ? `Sources: ${read} done, ${t.sources.length - read} to go` : `${t.sources.length} sources`}</span>
            <ChevronDown aria-hidden="true" className={cn("size-3.5 transition-transform duration-200 motion-reduce:transition-none", sourcesOpen && "rotate-180")} />
          </button>
          <div id={`${uid}-sources`} className="su-m-fold" data-open={sourcesOpen || undefined} inert={!sourcesOpen || undefined}>
            <div>
              <ol aria-label={`Sources for: ${t.question}`} className="mt-2 rounded-[12px] p-1 shadow-[0_0_0_1px_var(--border)]">
                {t.sources.map((s, k) => (
                  <SourceRow key={s.id} n={k + 1} source={s} open={openSource === `${t.id}-${s.id}`} onToggle={() => onOpenSource(openSource === `${t.id}-${s.id}` ? null : `${t.id}-${s.id}`)} />
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}

      <div aria-busy={running || undefined} aria-label="Answer" role="group" className="mt-4 text-[14.5px] leading-[1.65] [&_[data-su-sentence]]:rounded-[3px] [&_[data-su-sentence]]:transition-colors [&_[data-su-sentence]]:duration-150 [&_[data-su-sentence][data-su-lit]]:bg-[color-mix(in_srgb,var(--primary)_10%,transparent)] dark:[&_[data-su-sentence][data-su-lit]]:bg-[color-mix(in_srgb,var(--primary)_22%,transparent)] motion-reduce:[&_[data-su-sentence]]:transition-none">
        {running && !writing && t.sources.length > 0 && read === t.sources.length && <p className="text-muted-foreground animate-pulse motion-reduce:animate-none">Writing the answer…</p>}
        {blocks.map((b) => {
          const body = b.sentences.map((s) => {
            const key = `${t.id}-${s.id}`;
            return (
              <span key={s.parts[0]?.start ?? s.id} data-su-sentence={key}>
                {s.parts.map((p) => {
                  if (p.kind === "cite") {
                    const src = t.sources[p.n - 1];
                    if (!src) return null;
                    return (
                      <button
                        key={`c${p.start}`}
                        type="button"
                        aria-label={`Source ${p.n}: ${src.title}`}
                        onPointerEnter={() => onLight(key, src.id)}
                        onPointerLeave={() => onLight(null, null)}
                        onFocus={() => onLight(key, src.id)}
                        onBlur={() => onLight(null, null)}
                        onClick={() => onReveal(src.id)}
                        className={cn(
                          "mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-px items-center justify-center rounded-[5px] bg-muted px-1 align-middle text-[11px] font-medium leading-none text-muted-foreground tabular-nums transition-colors hover:bg-primary hover:text-primary-foreground",
                          CHUNK,
                          focusRing,
                        )}
                      >
                        {p.n}
                      </button>
                    );
                  }
                  const inner = pieces(p);
                  if (p.code) return <code key={`k${p.start}`} className="rounded-[4px] bg-muted px-1 py-px font-mono text-[0.88em]">{inner}</code>;
                  if (p.bold) return <strong key={`b${p.start}`} className="font-semibold">{inner}</strong>;
                  return <Fragment key={`t${p.start}`}>{inner}</Fragment>;
                })}
              </span>
            );
          });
          if (b.kind === "h") return <h4 key={b.key} className="mb-1.5 mt-5 text-[15px] font-semibold leading-6">{body}</h4>;
          if (b.kind === "li")
            return (
              <div key={b.key} className="mt-1.5 flex gap-2.5 pl-1">
                <span aria-hidden="true" className="w-3 shrink-0 text-muted-foreground">{b.ordered ? b.marker : "\u2022"}</span>
                <p className="min-w-0 flex-1">{body}</p>
              </div>
            );
          return <p key={b.key} className="mt-3 first:mt-0">{body}</p>;
        })}
      </div>

      {t.status === "error" && (
        <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-[10px] bg-destructive/8 px-3 py-2.5 text-[13px]">
          <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-red-700 dark:text-red-400" />
          <p className="min-w-0 flex-1">{t.error}</p>
        </div>
      )}

      <div className="mt-4 flex h-8 items-center gap-1.5 text-[12.5px] text-muted-foreground">
        {running ? (
          <>
            <Button size="sm" variant="ghost" icon={<Square className="fill-current" />} onClick={onStop} className="min-w-20 justify-start">
              Stop
            </Button>
            <span aria-hidden="true" className="tabular-nums">{writing ? `${words} words` : ""}</span>
          </>
        ) : (
          <>
            {t.answer && (
              <Button size="sm" variant="ghost" icon={copied ? <Check /> : <Copy />} onClick={onCopy} className="min-w-20 justify-start">
                {copied ? "Copied" : "Copy"}
              </Button>
            )}
            {isLast && (
              <Button size="sm" variant="ghost" icon={<RotateCcw />} onClick={onRerun} disabled={busy}>
                {t.status === "error" ? "Try again" : "Run again"}
              </Button>
            )}
            <span className="ml-auto truncate tabular-nums">
              {t.status === "stopped" ? "Stopped \u00b7 " : ""}
              {seconds((t.endedAt ?? now) - t.startedAt)}
              {t.answer ? ` \u00b7 about ${tokens.toLocaleString("en-US")} tokens` : ""}
            </span>
          </>
        )}
      </div>

      {isLast && t.status === "done" && t.followUps.length > 0 && (
        <div className="mt-4">
          <p className="text-[12.5px] font-medium text-muted-foreground">Keep going</p>
          <ul className="mt-1.5 flex flex-col">
            {t.followUps.map((q) => (
              <li key={q} className="border-t border-border first:border-t-0">
                <button type="button" onClick={() => onFollowUp(q)} className={cn("flex w-full items-center gap-2 rounded-[8px] px-1.5 py-2 text-start text-[13.5px] hover:bg-muted", focusRing)}>
                  <CornerDownRight aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                  {q}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

function Letter({ domain, className, pop }: { domain: string; className?: string; pop?: boolean }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-[5px] bg-muted font-semibold text-foreground/70", pop && "animate-[su-research-run-pop_220ms_var(--su-ease-pop,ease-out)] motion-reduce:animate-none", className)}>
      {markLetter(domain)}
    </span>
  );
}

function SourceRow({ n, source: s, open, onToggle }: { n: number; source: ResearchSource & { progress: number }; open: boolean; onToggle: () => void }) {
  const uid = useId();
  const href = safeHref(s.url);
  const done = s.progress >= 1;
  const r = 7;
  const c = 2 * Math.PI * r;
  return (
    <li data-su-source-row={s.id} className="rounded-[10px] transition-colors data-[su-lit]:bg-[color-mix(in_srgb,var(--primary)_8%,transparent)] dark:data-[su-lit]:bg-[color-mix(in_srgb,var(--primary)_18%,transparent)] motion-reduce:transition-none">
      <button type="button" aria-expanded={open} aria-controls={`${uid}-d`} onClick={onToggle} className={cn("flex w-full items-start gap-2.5 rounded-[10px] px-2 py-2 text-start", focusRing)}>
        <span className="relative mt-px inline-flex size-[18px] shrink-0 items-center justify-center text-[10.5px] font-medium text-muted-foreground tabular-nums">
          <svg aria-hidden="true" viewBox="0 0 18 18" className="absolute inset-0 -rotate-90">
            <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth="1.5" />
            <circle cx="9" cy="9" r={r} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - s.progress)} className={cn("transition-[stroke-dashoffset] duration-300 ease-out motion-reduce:transition-none", done && "opacity-0")} />
          </svg>
          {n}
          <span className="sr-only">{done ? ", read" : `, reading, ${Math.round(s.progress * 100)} percent`}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[13px] leading-[18px]">{s.title}</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <Letter domain={s.domain} className="size-3.5 text-[8.5px]" />
            <span className="truncate">{s.domain}</span>
            {s.date && <span className="shrink-0">{`\u00b7 ${s.date}`}</span>}
          </span>
        </span>
      </button>
      <div id={`${uid}-d`} className="su-m-fold" data-open={open || undefined} inert={!open || undefined}>
        <div>
          <div className="px-2 pb-2.5 pl-[38px] text-[12.5px] leading-5 text-muted-foreground">
            {s.snippet && <p>{s.snippet}</p>}
            {href && (
              <a href={href} target="_blank" rel="noopener noreferrer" className={cn("mt-1 inline-flex items-center gap-1 rounded-[4px] font-medium text-foreground underline-offset-2 hover:underline", focusRing)}>
                Open source
                <ExternalLink aria-hidden="true" className="size-3" />
                <span className="sr-only">(new tab)</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

export default ResearchRun;
