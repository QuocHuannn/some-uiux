"use client";
/** @registry name="spend-insights" type="block" title="Spend insights" description="What an agent noticed in your spending, as cards: a budget that runs out early, a charge taken twice, a category that jumped. Each card has its numbers, the transactions behind it and one main action. Open one for a chart and the evidence (a sheet on a phone). Ask about your spending in a docked composer; the answer cites the transactions it used, numbered, and each number lights its row. Your ask function takes an AbortSignal." */

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { categoryOf, DEFAULT_CATEGORIES, type ExpenseCategory } from "@/components/ui/some-uiux/blocks/expense/expense-parts";
import { AgentMark, BlockHeading, EvidenceRows, Glyph, Meter, TONE_GLYPH, TONE_TEXT, TONE_TILE, useSheetSide } from "./expense-insight-parts";
import {
  clock12,
  money,
  money0,
  moneyCompact,
  shortDate,
  splitCitations,
  type AskAnswer,
  type Evidence,
  type Insight,
  type InsightAction,
} from "./expense-insight-utils";

export type { Insight, InsightAction, InsightTone, Evidence, AskAnswer } from "./expense-insight-utils";

export interface SpendInsightsProps {
  insights: Insight[];
  /** An action was pressed. The id "dismiss" also hides the card. */
  onAction?: (insight: Insight, action: InsightAction) => void;
  /** Answers from the transactions: text with [1], [2] markers and the sources they point at. Without it there is no Ask. */
  ask?: (question: string, signal: AbortSignal) => Promise<AskAnswer>;
  /** Questions offered as chips. */
  suggestions?: string[];
  /** A question already answered when the block opens. */
  defaultThread?: { question: string; answer: AskAnswer }[];
  /** YYYY-MM-DD, for the dates in the evidence. */
  today?: string;
  categories?: ExpenseCategory[];
  /** Default "USD". */
  currency?: string;
  /** Default "en-US". */
  locale?: string;
  className?: string;
}

interface Turn {
  id: string;
  question: string;
  answer?: AskAnswer;
  status: "pending" | "done" | "stopped" | "failed";
}

const BAR = "color-mix(in srgb, var(--foreground) 14%, var(--card))";
const ACCENT = "oklch(0.585 0.2 277)";

/** Cards with what an agent noticed in spending, each with its evidence and one action, and a composer to ask about the rest. */
export function SpendInsights({ insights, onAction, ask, suggestions = [], defaultThread = [], today, categories = DEFAULT_CATEGORIES, currency = "USD", locale = "en-US", className }: SpendInsightsProps) {
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [detail, setDetail] = useState<string | null>(null);
  const [thread, setThread] = useState<Turn[]>(() => defaultThread.map((t, i) => ({ id: `d${i}`, question: t.question, answer: t.answer, status: "done" })));
  const [draft, setDraft] = useState("");
  const [lit, setLit] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const seq = useRef(defaultThread.length);
  const litTimer = useRef<number | undefined>(undefined);
  const side = useSheetSide();
  const fmt = (n: number) => money0(n, { currency, locale });
  const cat = (id: string | undefined) => categoryOf(categories, id ?? "other");

  const visible = insights.filter((i) => !dismissed.includes(i.id));
  const opened = detail ? insights.find((i) => i.id === detail) : undefined;
  const pending = thread.some((t) => t.status === "pending");
  const meta = (e: Evidence) => [shortDate(e.date, today), e.time ? clock12(e.time) : undefined, e.note ?? e.account].filter(Boolean).join(" · ");

  useEffect(
    () => () => {
      abort.current?.abort();
      clearTimeout(litTimer.current);
    },
    [],
  );

  const act = (insight: Insight, action: InsightAction) => {
    onAction?.(insight, action);
    if (action.id === "dismiss") {
      setDismissed((d) => [...d, insight.id]);
      setDetail(null);
    }
  };

  const send = async (question: string) => {
    const q = question.trim();
    if (!q || !ask || pending) return;
    const id = `t${++seq.current}`;
    const ctl = new AbortController();
    abort.current = ctl;
    setDraft("");
    setThread((t) => [...t, { id, question: q, status: "pending" }]);
    try {
      const answer = await ask(q, ctl.signal);
      if (ctl.signal.aborted) return;
      setThread((t) => t.map((x) => (x.id === id ? { ...x, answer, status: "done" } : x)));
    } catch {
      if (ctl.signal.aborted) return;
      setThread((t) => t.map((x) => (x.id === id ? { ...x, status: "failed" } : x)));
    }
  };

  const stop = () => {
    abort.current?.abort();
    setThread((t) => t.map((x) => (x.status === "pending" ? { ...x, status: "stopped" } : x)));
  };

  const cite = (turn: string, source: Evidence) => {
    const key = `${turn}-${source.id}`;
    setLit(key);
    document.getElementById(`su-ev-${key}`)?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    clearTimeout(litTimer.current);
    litTimer.current = window.setTimeout(() => setLit(null), 1400);
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(draft);
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (pending) stop();
    else void send(draft);
  };

  const actions = (i: Insight, stretch?: boolean) =>
    i.actions &&
    i.actions.length > 0 && (
      <div className={cn("flex flex-wrap gap-2", stretch && "pt-1 [&>*]:flex-1")}>
        {i.actions.map((a, n) => (
          <Button key={a.id} size={stretch ? "md" : "sm"} variant={a.primary ?? n === 0 ? "primary" : "secondary"} onClick={() => act(i, a)}>
            {a.label}
          </Button>
        ))}
      </div>
    );

  const kicker = (i: Insight) => (
    <span className={cn("flex items-center gap-2 text-[12.5px] font-medium", TONE_TEXT[i.tone])}>
      <span aria-hidden="true" className={cn("flex size-6 items-center justify-center rounded-lg [&_svg]:size-3.5", TONE_TILE[i.tone])}>
        <Glyph name={i.icon ?? TONE_GLYPH[i.tone]} />
      </span>
      {i.kicker}
    </span>
  );

  return (
    <section aria-label="Insights" className={cn("@container flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4 text-[13px] sm:p-5", className)}>
      <header>
        <BlockHeading title="Insights">{visible.length === 0 ? "Nothing needs a look" : `${visible.length} thing${visible.length === 1 ? "" : "s"} worth a look`}</BlockHeading>
      </header>

      <div className={cn("grid gap-3", ask && "@3xl:grid-cols-[minmax(0,1fr)_minmax(0,340px)] @3xl:items-start")}>
        <ul className="flex min-w-0 flex-col gap-3" aria-label="Insights">
          {visible.map((i) => {
            const open = expanded.includes(i.id);
            const evidence = i.evidence ?? [];
            return (
              <li key={i.id}>
                <article aria-label={i.title} className="flex flex-col gap-3 rounded-2xl border border-border p-4">
                  <div className="flex items-center gap-2">
                    {kicker(i)}
                    <span className="flex-1" />
                    {(i.series || evidence.length > 0) && (
                      <Button variant="ghost" size="xs" iconRight={<Glyph name="chevron" />} onClick={() => setDetail(i.id)}>
                        Details
                      </Button>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <h3 className="text-[16px] leading-snug font-semibold sm:text-[14px]">{i.title}</h3>
                    <p className="text-[14px] leading-5 text-muted-foreground sm:text-[13px]">{i.body}</p>
                  </div>
                  {i.meter && (
                    <div className="flex flex-col gap-1.5">
                      <Meter ratio={i.meter.spent / i.meter.limit} pace={i.meter.pace} color={i.meter.spent / i.meter.limit >= 1 ? "var(--color-red-500, #ef4444)" : "var(--color-amber-500, #f59e0b)"} label={`${fmt(i.meter.spent)} spent, ${fmt(i.meter.limit - i.meter.spent)} left`} />
                      <span className="flex justify-between text-[12px] text-muted-foreground tabular-nums">
                        <span>{fmt(i.meter.spent)} spent</span>
                        <span>{fmt(i.meter.limit - i.meter.spent)} left</span>
                      </span>
                    </div>
                  )}
                  {evidence.length > 0 && (
                    <div className="flex flex-col">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setExpanded((e) => (open ? e.filter((x) => x !== i.id) : [...e, i.id]))}
                        className="flex cursor-pointer items-center gap-1.5 self-start rounded text-[12.5px] font-medium text-muted-foreground hover:text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <span className={cn("transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) [&_svg]:size-3.5", open && "rotate-90")}>
                          <Glyph name="chevron" />
                        </span>
                        The {evidence.length} charge{evidence.length === 1 ? "" : "s"} behind it
                      </button>
                      {open && (
                        <div className="pt-2">
                          <EvidenceRows items={evidence} currency={currency} locale={locale} idPrefix={`su-ev-${i.id}`} meta={meta} category={cat} />
                        </div>
                      )}
                    </div>
                  )}
                  {actions(i)}
                </article>
              </li>
            );
          })}
        </ul>

        {ask && (
          <div className="flex min-w-0 flex-col rounded-xl border border-border bg-muted/30 @3xl:sticky @3xl:top-4">
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex items-center gap-2 px-4 pt-3.5 pb-2 max-sm:hidden">
                <AgentMark />
                <span className="font-semibold">Ask about your spending</span>
              </div>
              {thread.length > 0 && (
                <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-2" aria-live="polite">
                  {thread.map((t) => (
                    <div key={t.id} className="flex flex-col gap-2.5">
                      <p className="max-w-[88%] self-end rounded-2xl rounded-br-md bg-foreground px-3.5 py-2 text-[14px] text-background sm:text-[13px]">{t.question}</p>
                      {t.status === "pending" && (
                        <p className="flex items-center gap-2 text-muted-foreground">
                          <AgentMark className="animate-pulse motion-reduce:animate-none" />
                          Reading your transactions
                        </p>
                      )}
                      {t.status === "stopped" && <p className="text-muted-foreground">Stopped.</p>}
                      {t.status === "failed" && <p className="text-red-700 dark:text-red-400">That did not work. Try again.</p>}
                      {t.answer && (
                        <div className="flex gap-2.5">
                          <AgentMark className="mt-0.5 size-6 [&_svg]:size-3.5" />
                          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                            <p className="text-[14.5px] leading-[22px] sm:text-[13.5px] sm:leading-5">
                              {splitCitations(t.answer.text).map((part, n) => {
                                if ("text" in part) return <span key={n}>{part.text}</span>;
                                const source = t.answer?.sources[part.cite - 1];
                                if (!source) return null;
                                return (
                                  <button
                                    key={n}
                                    type="button"
                                    aria-label={`Source ${part.cite}: ${source.merchant}, ${money(Math.abs(source.amount), { currency, locale })}`}
                                    onClick={() => cite(t.id, source)}
                                    className="mx-0.5 inline-flex h-4.5 min-w-4.5 cursor-pointer items-center justify-center rounded-[5px] bg-muted px-1 align-[1px] text-[11px] font-medium tabular-nums hover:bg-foreground hover:text-background focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                  >
                                    {part.cite}
                                  </button>
                                );
                              })}
                            </p>
                            <EvidenceRows numbered items={t.answer.sources} currency={currency} locale={locale} idPrefix={`su-ev-${t.id}`} lit={lit?.startsWith(`${t.id}-`) ? lit.slice(t.id.length + 1) : null} meta={meta} category={cat} />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {suggestions.length > 0 && (
                <div className="flex gap-2 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none]" role="group" aria-label="Suggested questions">
                  {suggestions.map((s) => (
                    <button key={s} type="button" disabled={pending} onClick={() => void send(s)} className="h-9 flex-none cursor-pointer rounded-full border bg-card px-3.5 text-[13px] whitespace-nowrap hover:bg-muted disabled:cursor-default disabled:opacity-60 sm:h-8 sm:text-[12.5px] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                      {s}
                    </button>
                  ))}
                </div>
              )}
              <form onSubmit={submit} className="flex items-end gap-2 border-t px-3 pt-2.5 pb-[max(10px,env(safe-area-inset-bottom))] sm:pb-3 max-sm:sticky max-sm:bottom-0 max-sm:bg-card">
                <Textarea aria-label="Ask about your spending" placeholder={thread.length ? "Ask a follow-up" : "Ask about your spending"} autosize minRows={1} maxRows={4} resize="none" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKey} className="flex-1" />
                {pending ? (
                  <Button variant="secondary" type="submit">
                    Stop
                  </Button>
                ) : (
                  <Button variant="secondary" type="submit" aria-label="Send" disabled={!draft.trim()} icon={<Glyph name="arrow-up" />} className="size-8 min-w-8 rounded-full px-0" />
                )}
              </form>
            </div>
          </div>
        )}
      </div>

      <Sheet key={opened?.id ?? "closed"} open={Boolean(opened)} onOpenChange={(o) => !o && setDetail(null)} side={side} title={opened?.title ?? "Details"} description={opened?.kicker}>
        {opened && (
          <div className="flex flex-col gap-4 pb-2 text-[13.5px]">
            {kicker(opened)}
            <p className="leading-5 text-muted-foreground">{opened.body}</p>
            {opened.series && (
              <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
                <span className="text-[12px] font-medium text-muted-foreground">{opened.series.label}</span>
                <Chart
                  type="bar"
                  label={opened.series.label}
                  x="x"
                  series={[{ key: "value", label: opened.series.label }]}
                  data={opened.series.points.map((p) => ({ x: p.x, value: p.value }))}
                  height={150}
                  valueLabels
                  barColors={opened.series.points.map((_, n, all) => (n === all.length - 1 ? ACCENT : BAR))}
                  format={(v) => moneyCompact(v, { currency, locale })}
                />
              </div>
            )}
            {opened.evidence && opened.evidence.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium text-muted-foreground">The evidence</span>
                <EvidenceRows items={opened.evidence} currency={currency} locale={locale} idPrefix={`su-ev-sheet-${opened.id}`} meta={meta} category={cat} />
              </div>
            )}
            {actions(opened, true)}
          </div>
        )}
      </Sheet>
    </section>
  );
}
