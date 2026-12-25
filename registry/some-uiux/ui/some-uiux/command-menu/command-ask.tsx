"use client";
/** @registry part-of="command-menu" */
/*
 * The ask mode of CommandMenu: a question goes to your own handler, the answer streams where the list was, with numbered
 * sources, and what to do next runs as rows. Focus stays in the search field the whole time.
 */
import { useMemo, useRef, useState, type ReactNode } from "react";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { useAbortable } from "@/lib/some-uiux/use-abortable";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import type { AnswerSource } from "../ai-answer/ai-answer";
import { parseAnswer, toPlainText, trimPartialCite, type Inline } from "../ai-answer/ai-answer-utils";
import { Spinner } from "../spinner";

export interface CommandAskStep {
  id: string;
  /** What it does, starting with a verb: "Move the renewal to March". */
  label: string;
  description?: ReactNode;
  /** 16px box on the left; svgs fill it. */
  icon?: ReactNode;
  /**
   * Runs on Enter or a click. Text it returns or resolves to replaces the label ("Renewal moved to March"); a rejection
   * shows its message and Enter tries again. `signal` aborts when the answer is left or the menu closes.
   */
  run: (signal: AbortSignal) => string | void | Promise<string | void>;
  /** Close the menu once it is done, for a step that opens a page. */
  closes?: boolean;
}

export interface CommandAskTools {
  /** Aborts when the reader leaves the answer, asks something else or closes the menu. Pass it to fetch. */
  signal: AbortSignal;
  /** Adds text to the answer. Blank lines make paragraphs, "- " lines a list; **bold**, `code`, and [1] or [1, 3] point at sources. */
  write: (text: string) => void;
  /** Adds a source and returns its number, for [n] in the text. The same url keeps its number. */
  cite: (source: AnswerSource) => number;
}

export interface CommandAsk {
  /** Answers a question. Resolve once the text is complete, with next steps if there are any; reject to show the message with a way to try again. */
  onAsk: (question: string, tools: CommandAskTools) => Promise<{ steps?: CommandAskStep[] } | void>;
  /** Questions offered at the root while the search is empty. */
  questions?: string[];
  /** The verb in the field, the row and the footer. Default "Ask". */
  label?: string;
}

interface StepState {
  status: "running" | "done" | "failed";
  text?: string;
}

interface Turn {
  question: string;
  text: string;
  sources: AnswerSource[];
  steps: CommandAskStep[];
  status: "thinking" | "streaming" | "done" | "failed";
  error?: string;
}

const messageOf = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : typeof e === "string" && e ? e : fallback);
const RETRY = "retry";

/** The answer being shown, the row of next steps the arrows are on, and how to ask, leave and run. */
export function useCommandAsk(ask: CommandAsk | undefined, { onClose }: { onClose: () => void }) {
  const [turn, setTurn] = useState<Turn | null>(null);
  const [states, setStates] = useState<Record<string, StepState>>({});
  const [active, setActive] = useState(-1);
  /** What the last step said, for screen readers. */
  const [note, setNote] = useState("");
  const answer = useAbortable();
  // Steps outlive the answer's own request but not the answer: one controller for all of them.
  const work = useAbortable();
  const workSignal = useRef<AbortSignal | null>(null);

  const leave = () => {
    answer.cancel();
    work.cancel();
  };

  const start = (question: string) => {
    const q = question.trim();
    if (!ask || !q) return;
    const signal = answer.next();
    const fail = (error: string) => {
      put({ status: "failed", error });
      // The one row there is after a failure, "Try again", is where Enter lands.
      if (!signal.aborted) setActive(0);
    };
    workSignal.current = work.next();
    setStates({});
    setNote("");
    setActive(-1);
    let now: Turn = { question: q, text: "", sources: [], steps: [], status: "thinking" };
    const put = (next: Partial<Turn>) => {
      if (signal.aborted) return;
      now = { ...now, ...next };
      setTurn(now);
    };
    put({});
    // Text that arrives after the handler has resolved or failed is dropped: it would leave the answer busy for good.
    let settled = false;
    // Inside a promise, so a handler that throws before its first await lands in the same place as one that rejects.
    Promise.resolve()
      .then(() =>
        ask.onAsk(q, {
          signal,
          write: (text) => {
            if (text && !settled) put({ text: now.text + text, status: "streaming" });
          },
          cite: (source) => {
            const known = source.url ? now.sources.findIndex((s) => s.url === source.url) : -1;
            if (known >= 0) return known + 1;
            put({ sources: [...now.sources, source] });
            return now.sources.length;
          },
        }),
      )
      .finally(() => {
        settled = true;
      })
      .then((result) => {
        if (now.text.trim()) return put({ status: "done", steps: result?.steps ?? [] });
        fail("No answer came back.");
      })
      .catch((e) => fail(messageOf(e, "The answer could not be finished.")));
  };
  const rows: CommandAskStep[] =
    turn?.status === "failed" ? [{ id: RETRY, label: "Try again", run: () => {} }] : turn?.status === "done" ? turn.steps : [];

  const run = (i: number) => {
    const step = rows[i];
    if (!step || !turn) return;
    if (step.id === RETRY && turn.status === "failed") return start(turn.question);
    const before = states[step.id]?.status;
    const signal = workSignal.current;
    if (before === "running" || before === "done" || !signal) return;
    const put = (state: StepState) => {
      if (signal.aborted) return;
      setStates((s) => ({ ...s, [step.id]: state }));
      setNote(state.text ?? "");
    };
    put({ status: "running" });
    Promise.resolve()
      .then(() => step.run(signal))
      .then((text) => {
        if (signal.aborted) return;
        put({ status: "done", text: text || step.label });
        if (step.closes) onClose();
      })
      .catch((e) => put({ status: "failed", text: messageOf(e, "That did not work.") }));
  };

  return { turn, rows, states, note, active, setActive, start, run, leave, reset: () => setTurn(null) };
}

type AskState = ReturnType<typeof useCommandAsk>;

export const AskGlyph = () => (
  <svg viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13.5 7.5a5.25 5.25 0 0 1-7.6 4.7L2.75 13l.9-2.8A5.25 5.25 0 1 1 13.5 7.5Z" />
  </svg>
);
const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const DONE = "M3.5 8.5l3 3 6-7";
const AGAIN = "M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3";
const NEXT = "M3 8h9.5M9 4.5 12.5 8 9 11.5";

/** The question, its answer, the sources and the next steps, in place of the list. */
export function CommandAnswer({ state, listId, optId }: { state: AskState; listId: string; optId: (i: number) => string }) {
  const { turn, rows, states, note, active, setActive, run } = state;
  const busy = turn?.status === "thinking" || turn?.status === "streaming";
  const text = turn?.text ?? "";
  const blocks = useMemo(() => parseAnswer(trimPartialCite(text)), [text]);
  if (!turn) return null;
  const { sources } = turn;

  const inline = (parts: Inline[], last: boolean) => (
    <>
      {parts.map((p, i) => {
        if (p.kind === "bold") return <strong key={i} className="font-semibold text-foreground">{p.text}</strong>;
        if (p.kind === "code") return <code key={i} className="rounded-[5px] bg-muted px-1 py-px font-mono text-[0.9em]">{p.text}</code>;
        if (p.kind !== "cite") return <span key={i}>{p.text}</span>;
        // A number with no source behind it is not shown.
        return p.refs.filter((n) => sources[n - 1]).map((n) => <Cite key={`${i}-${n}`} n={n} source={sources[n - 1]!} />);
      })}
      {last && busy && <span aria-hidden className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] rounded-full bg-[color:var(--su-accent,var(--primary))] motion-safe:animate-pulse" />}
    </>
  );

  // Said once at the start and once at the end; the words in between are not read out as they arrive.
  const said = busy
    ? "Looking for an answer"
    : turn.status === "failed"
      ? `${turn.error} Press Enter to try again.`
      : `${toPlainText(text, [])} ${sources.length ? `${sources.length} ${sources.length === 1 ? "source" : "sources"}.` : ""} ${rows.length ? `${rows.length} next ${rows.length === 1 ? "step" : "steps"}, down arrow to reach them.` : ""}`;

  return (
    <div className="grid gap-4 p-3 pb-2">
      <div className="grid gap-2 px-1.5">
        <h3 className="text-[14px] leading-snug font-semibold [overflow-wrap:anywhere]">{turn.question}</h3>
        <div aria-busy={busy} className="grid gap-2 text-[13.5px] leading-[1.6] text-foreground/90 [overflow-wrap:anywhere]">
          {turn.status === "thinking" ? (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Spinner className="size-3.5" label="" />
              {sources.length ? `Reading ${sources[sources.length - 1]!.title}` : "Looking for an answer"}
            </p>
          ) : (
            blocks.map((b, bi) => {
              const last = bi === blocks.length - 1;
              return b.kind === "p" ? (
                <p key={bi}>{inline(b.inline, last)}</p>
              ) : (
                <ul key={bi} className="grid list-disc gap-1 pl-4 marker:text-muted-foreground">
                  {b.items.map((it, ii) => (
                    <li key={ii}>{inline(it, last && ii === b.items.length - 1)}</li>
                  ))}
                </ul>
              );
            })
          )}
          {turn.status === "failed" && <p className="text-red-700 dark:text-red-300">{turn.error}</p>}
        </div>
      </div>

      {sources.length > 0 && turn.status !== "thinking" && (
        <section aria-label="Sources">
          <h4 className="px-1.5 pb-1 text-[11.5px] font-medium text-muted-foreground">Sources</h4>
          <ol>
            {sources.map((s, i) => {
              const href = safeHref(s.url);
              const body = (
                <>
                  <span className="w-3 flex-none text-right text-[11.5px] text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{s.title}</span>
                  <span className="max-w-[45%] flex-none truncate text-[12px] text-muted-foreground">{s.site}</span>
                </>
              );
              const row = "flex min-h-7 items-center gap-2.5 rounded-[min(8px,calc(var(--radius,1rem)*99))] px-1.5 text-[13px]";
              return (
                <li key={i}>
                  {href ? (
                    <a href={href} target="_blank" rel="noreferrer" className={cn(row, focusRing, "focus-visible:-outline-offset-2 [@media(hover:hover)]:hover:bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)]")}>
                      {body}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : (
                    <span className={row}>{body}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {rows.length > 0 && (
        <div>
          {turn.status === "done" && <p id={`${listId}-title`} className="px-1.5 pb-1 text-[11.5px] font-medium text-muted-foreground">Next steps</p>}
          <div role="listbox" id={listId} aria-label={turn.status === "done" ? "Next steps" : "Try again"}>
            {rows.map((step, i) => {
              const s = states[step.id];
              const again = turn.status === "failed";
              return (
                <div
                  key={step.id}
                  id={optId(i)}
                  role="option"
                  aria-selected={i === active}
                  aria-disabled={s?.status === "running" || s?.status === "done" || undefined}
                  onPointerMove={() => active !== i && setActive(i)}
                  // The field keeps focus when a row is pressed.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => run(i)}
                  className={cn(
                    "flex min-h-9 items-center gap-2.5 rounded-[min(8px,calc(var(--radius,1rem)*99))] px-1.5 py-1.5 text-[13.5px] select-none",
                    s?.status === "done" || s?.status === "running" ? "cursor-default" : "cursor-pointer",
                    i === active && "bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] forced-colors:outline forced-colors:outline-1",
                  )}
                >
                  <span aria-hidden className={cn("grid size-4 flex-none place-items-center [&_svg]:size-full", s?.status === "done" ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
                    {s?.status === "running" ? <Spinner className="size-4" label="" /> : s?.status === "done" ? <Glyph d={DONE} /> : again ? <Glyph d={AGAIN} /> : (step.icon ?? <Glyph d={NEXT} />)}
                  </span>
                  <span className="grid min-w-0 flex-1">
                    <span className="[overflow-wrap:anywhere]">{s?.status === "done" ? s.text : step.label}</span>
                    {s?.status === "failed" ? (
                      <span className="text-[12px] text-red-700 [overflow-wrap:anywhere] dark:text-red-300">{s.text} Choose it again to retry.</span>
                    ) : (
                      step.description && s?.status !== "done" && <span className="text-[12px] text-muted-foreground">{step.description}</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <p role="status" className="sr-only">
        {said}
      </p>
      <p role="status" className="sr-only">
        {note}
      </p>
    </div>
  );
}

/** [n] in the text: a link to the source for the pointer. The list below is the keyboard's way to it. */
function Cite({ n, source }: { n: number; source: AnswerSource }) {
  const href = safeHref(source.url);
  const cls = "mr-px inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] px-1 align-[1px] text-[11px] leading-none font-semibold text-muted-foreground tabular-nums";
  if (!href) return <span className={cls} title={source.title}>{n}</span>;
  return (
    <a href={href} target="_blank" rel="noreferrer" tabIndex={-1} aria-label={`Source ${n}: ${source.title}`} title={source.title} className={cn(cls, "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) [@media(hover:hover)]:hover:text-foreground")}>
      {n}
    </a>
  );
}
