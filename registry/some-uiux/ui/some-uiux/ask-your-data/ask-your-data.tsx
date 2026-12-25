"use client";
/** @registry name="ask-your-data" type="ui" title="Ask Your Data" description="Put a question to your data in plain words and see the work: SQL written in front of you, rows counted while the query runs, then bars, a trend line or rows with a takeaway sentence. The SQL stays one click away to check or copy." */

/*
 * Ask Your Data. A run has two steps on a small rail, then a result. Step one streams the SQL from `writeSql` into an
 * open panel whose final size is reserved when the whole text is known; step two folds that panel away and runs
 * `runQuery`, rolling the row count it reports. The result is drawn in plain SVG measured by one ResizeObserver:
 * stacked or grouped bars that rise, lines that draw, or a real table. Arrow keys move a readout across categories.
 * Every run owns an AbortController: Stop, Escape, a new question or unmounting cancels both steps.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, Odometer, SwapText, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { SERIES_COLORS, linePath, niceTicks } from "../chart/chart-utils";
import { TOKEN_CLASS } from "../code-block/code-block-utils";

export type AskDataView = "bars" | "lines" | "table";

export interface AskDataSeries {
  id: string;
  label: string;
  /** One value per category. */
  values: number[];
  color?: string;
}

export interface AskDataResult {
  title: string;
  /** Muted second line, for example the date range. */
  subtitle?: string;
  categories: string[];
  series: AskDataSeries[];
  /** Series add up (stacked bars, totals in the readout). Default true; set false for averages and rates. */
  stacked?: boolean;
  /** The view this result opens in. */
  view?: AskDataView;
  /** Header of the table's first column. Default "Category". */
  categoryLabel?: string;
  /** Formats ticks, legend totals, the readout and table cells. Default en-US grouping. */
  format?: (value: number) => string;
  /** A short reading of the chart, a sentence or two, streamed in below it. */
  insight?: string;
  /** Rows the query returned. */
  rows?: number;
  /** Query time in ms. */
  ms?: number;
}

export interface AskYourDataProps {
  question?: string;
  /** Default "". */
  defaultQuestion?: string;
  onQuestionChange?: (question: string) => void;
  /** Default "What do you want to know?". */
  placeholder?: string;
  /** The database being asked; shown above the field. */
  source?: { name: string; dialect?: string };
  /** Questions offered before the first run and after one that finds nothing. */
  suggestions?: string[];
  /** Writes SQL for the question: the whole string, or chunks as your model streams them. Honour the signal. */
  writeSql: (question: string, context: { signal: AbortSignal }) => Promise<string> | AsyncIterable<string>;
  /** Executes the SQL with read-only rights and resolves what to draw. Report rows through onProgress; a throw shows its message. */
  runQuery: (sql: string, context: { signal: AbortSignal; question: string; onProgress: (rows: number) => void }) => Promise<AskDataResult>;
  onResult?: (result: AskDataResult, details: { question: string; sql: string }) => void;
  /** A step failed. Stopping is not a failure. */
  onError?: (error: unknown, details: { question: string; step: "sql" | "query" }) => void;
  view?: AskDataView;
  /** Default "bars". */
  defaultView?: AskDataView;
  onViewChange?: (view: AskDataView) => void;
  /** When the card has been half visible for a second and nobody touched it, the starting question runs. Silent. */
  autoRun?: boolean;
  /** Adds "Simulated, nothing was queried" to announcements. */
  simulated?: boolean;
  className?: string;
}

type Phase = "idle" | "sql" | "query" | "done" | "failed" | "stopped";
interface Run {
  id: number;
  question: string;
  phase: Phase;
  sql: string;
  /** Characters of the SQL on screen. */
  shown: number;
  /** The SQL came back whole, so the panel can reserve its final size. */
  whole: boolean;
  rows: number;
  ms: number;
  /** The query step was reached. */
  queried: boolean;
  result: AskDataResult | null;
  error: { step: "sql" | "query"; message: string } | null;
  quiet: boolean;
}

const SQL_KEYWORDS = new Set(
  "select from where and or not group by order having limit offset join left right inner outer full on using as with case when then else end distinct union all in is null like between asc desc over partition count sum avg min max round coalesce cast date interval extract date_trunc".split(" "),
);
const SQL_TOKEN = /(--[^\n]*)|('(?:[^']|'')*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w.]*)|(\s+)|([^\sA-Za-z_\d']+)/g;

/** One regular-expression pass over SQL, for colouring. */
export function tokenizeSql(sql: string): { text: string; cls?: string }[] {
  const out: { text: string; cls?: string }[] = [];
  for (const m of sql.matchAll(SQL_TOKEN)) {
    const [text, comment, str, num, word] = m;
    out.push({
      text,
      cls: comment ? TOKEN_CLASS.comment : str ? TOKEN_CLASS.string : num ? TOKEN_CLASS.number : word && SQL_KEYWORDS.has(word.toLowerCase()) ? TOKEN_CLASS.keyword : undefined,
    });
  }
  return out;
}

const groupFmt = new Intl.NumberFormat("en-US");
const defaultFormat = (n: number) => groupFmt.format(Math.round(n * 100) / 100);
const plural = (n: number, one: string, many: string) => `${groupFmt.format(n)} ${n === 1 ? one : many}`;
const duration = (ms: number) => (ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`);
/** Where the next chunk of streamed SQL ends: four tokens on from `at`. */
function nextSqlStop(sql: string, at: number): number {
  const re = /\S+\s*/g;
  re.lastIndex = at;
  let end = at;
  for (let i = 0; i < 4; i++) {
    const m = re.exec(sql);
    if (!m) return sql.length;
    end = m.index + m[0].length;
  }
  return end;
}

export function AskYourData({
  question: questionProp,
  defaultQuestion = "",
  onQuestionChange,
  placeholder = "What do you want to know?",
  source,
  suggestions = [],
  writeSql,
  runQuery,
  onResult,
  onError,
  view: viewProp,
  defaultView = "bars",
  onViewChange,
  autoRun = false,
  simulated = false,
  className,
}: AskYourDataProps) {
  const uid = useId();
  const [ownQuestion, setOwnQuestion] = useState(defaultQuestion);
  const question = questionProp ?? ownQuestion;
  const [run, setRun] = useState<Run | null>(null);
  const [ownView, setOwnView] = useState<AskDataView | null>(null);
  const [sqlOpen, setSqlOpen] = useState<boolean | null>(null);
  const [live, setLive] = useState("");
  const [copied, setCopied] = useState(false);
  const suffix = simulated ? " Simulated, nothing was queried." : "";
  const nextId = useRef(1);
  const ctl = useRef<AbortController | null>(null);
  const touched = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const latest = useRef({ writeSql, runQuery, onResult, onError, suffix });
  useEffect(() => {
    latest.current = { writeSql, runQuery, onResult, onError, suffix };
  });
  useEffect(() => () => ctl.current?.abort(), []);

  const result = run?.phase === "done" ? run.result : null;
  const view: AskDataView = viewProp ?? ownView ?? result?.view ?? defaultView;
  const busy = run?.phase === "sql" || run?.phase === "query";

  const setQuestion = (q: string) => {
    if (questionProp === undefined) setOwnQuestion(q);
    onQuestionChange?.(q);
  };

  const ask = async (q = question, quiet = false) => {
    const text = q.trim();
    if (!text) {
      field.current?.focus();
      return;
    }
    ctl.current?.abort();
    const c = new AbortController();
    ctl.current = c;
    const id = nextId.current++;
    const { signal } = c;
    const say = (msg: string) => !quiet && setLive(msg);
    const patch = (fn: (r: Run) => Run) => setRun((prev) => (prev && prev.id === id ? fn(prev) : prev));
    setOwnView(null);
    setSqlOpen(null);
    setRun({ id, question: text, phase: "sql", sql: "", shown: 0, whole: false, rows: 0, ms: 0, queried: false, result: null, error: null, quiet });
    say(`Writing SQL for: ${text}.${latest.current.suffix}`);

    const fail = (step: "sql" | "query", err: unknown) => {
      if (signal.aborted) return;
      const message = err instanceof Error && err.message ? err.message : step === "sql" ? "No SQL came back." : "The query failed.";
      patch((r) => ({ ...r, phase: "failed", shown: r.sql.length, error: { step, message } }));
      say(`${step === "sql" ? "Couldn't write the SQL" : "The query failed"}. ${message}`);
      latest.current.onError?.(err, { question: text, step });
    };

    // Step one: the SQL, paced four tokens at a time when it arrives whole, as it comes when streamed.
    let sql = "";
    try {
      const out = latest.current.writeSql(text, { signal });
      if (typeof (out as AsyncIterable<string>)[Symbol.asyncIterator] === "function") {
        for await (const chunk of out as AsyncIterable<string>) {
          if (signal.aborted) return;
          sql += chunk;
          const now = sql;
          patch((r) => ({ ...r, sql: now, shown: now.length }));
        }
      } else {
        sql = await (out as Promise<string>);
        if (signal.aborted) return;
        const full = sql;
        patch((r) => ({ ...r, sql: full, whole: true }));
        if (!prefersReducedMotion()) {
          let at = 0;
          while (at < full.length) {
            await new Promise<void>((resolve, reject) => {
              const t = setTimeout(resolve, 34);
              signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
            });
            at = nextSqlStop(full, at);
            const shown = at;
            patch((r) => ({ ...r, shown }));
          }
        }
        patch((r) => ({ ...r, shown: full.length }));
      }
      if (!sql.trim()) throw new Error("The model sent back no SQL.");
    } catch (err) {
      return fail("sql", err);
    }
    if (signal.aborted) return;

    // Step two: run it.
    patch((r) => ({ ...r, phase: "query", queried: true }));
    say("Running the query.");
    const started = performance.now();
    let res: AskDataResult;
    try {
      res = await latest.current.runQuery(sql, { signal, question: text, onProgress: (rows) => !signal.aborted && patch((r) => ({ ...r, rows })) });
    } catch (err) {
      return fail("query", err);
    }
    if (signal.aborted) return;
    const ms = res.ms ?? performance.now() - started;
    const rows = res.rows ?? res.categories.length * res.series.length;
    patch((r) => ({ ...r, phase: "done", result: res, rows, ms }));
    const empty = !res.categories.length || !res.series.length;
    say(empty ? `No rows matched.${latest.current.suffix}` : `${res.title}. ${plural(rows, "row", "rows")}.${res.insight ? ` ${res.insight}` : ""}${latest.current.suffix}`);
    if (!empty) latest.current.onResult?.(res, { question: text, sql });
  };

  const stop = () => {
    if (!busy) return;
    ctl.current?.abort();
    setRun((r) => (r ? { ...r, phase: "stopped", shown: r.sql.length } : r));
    setLive("Stopped. Nothing else will run.");
  };

  // Autorun: half on screen for a second, untouched.
  const askRef = useRef(ask);
  useEffect(() => {
    askRef.current = ask;
  });
  const startQuestion = useRef(question);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!autoRun || !el || typeof IntersectionObserver === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        clearTimeout(timer);
        if (!e.isIntersecting || touched.current) return;
        timer = setTimeout(() => {
          if (touched.current) return;
          io.disconnect();
          void askRef.current(startQuestion.current, true);
        }, 1000);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, [autoRun]);

  const pickView = (v: AskDataView) => {
    if (viewProp === undefined) setOwnView(v);
    onViewChange?.(v);
  };

  const copy = async () => {
    if (!run?.sql) return;
    try {
      await writeClipboard(run.sql);
      setCopied(true);
      setLive("SQL copied.");
    } catch {
      setLive("Couldn't copy the SQL.");
    }
  };
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(t);
  }, [copied]);

  // The SQL panel is open while it is written; the query starting folds it away, unless someone chose otherwise.
  const panelOpen = sqlOpen ?? run?.phase === "sql";
  const lines = run ? run.sql.split("\n").length : 0;
  const sqlText = run?.sql ?? "";
  const tokens = useMemo(() => tokenizeSql(sqlText), [sqlText]);
  const empty = result ? !result.categories.length || !result.series.length : false;
  const showSuggestions = suggestions.length > 0 && (!run || empty || run.phase === "stopped");

  return (
    <section
      ref={root}
      aria-label={source ? `Ask ${source.name}` : "Ask your data"}
      onPointerDownCapture={() => (touched.current = true)}
      onKeyDownCapture={() => (touched.current = true)}
      onFocusCapture={() => (touched.current = true)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && busy) {
          e.preventDefault();
          stop();
        }
      }}
      className={cn("@container w-full max-w-[680px] rounded-[16px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}
    >
      <MotionStyle />
      <form
        className="px-4 pt-4 @min-[480px]:px-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) stop();
          else void ask();
        }}
      >
        {source && (
          <p className="mb-2 flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
            <DatabaseGlyph />
            <span className="truncate font-medium text-foreground/80">{source.name}</span>
            {source.dialect && <span className="shrink-0">· {source.dialect}</span>}
          </p>
        )}
        <div className="flex items-center gap-2 rounded-[12px] bg-card p-1.5 ps-3 shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent),0_1px_2px_rgb(0_0_0/0.04)] transition-[box-shadow] duration-150 focus-within:shadow-[0_0_0_1px_color-mix(in_srgb,var(--ring)_80%,transparent),0_0_0_4px_color-mix(in_srgb,var(--ring)_22%,transparent)] dark:bg-[color-mix(in_srgb,var(--muted)_35%,var(--card))]">
          <label htmlFor={`${uid}-q`} className="sr-only">
            Question
          </label>
          <input
            ref={field}
            id={`${uid}-q`}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            enterKeyHint="go"
            className="h-8 min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
          />
          <Button ref={submitRef} type="submit" size="sm" variant={busy ? "secondary" : "primary"} aria-keyshortcuts={busy ? "Escape" : undefined} icon={busy ? <StopGlyph /> : <AskGlyph />}>
            <Reserve values={["Ask", "Stop"]} current={busy ? "Stop" : "Ask"} />
          </Button>
        </div>
      </form>

      {showSuggestions && (
        <div className="px-4 pt-3 @min-[480px]:px-5">
          <p className="text-[12px] text-muted-foreground">{empty ? "Nothing matched. Try one of these:" : "Try asking"}</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {suggestions.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => {
                    setQuestion(s);
                    void ask(s);
                    field.current?.focus();
                  }}
                  className={cn("rounded-full px-2.5 py-1 text-start text-[12.5px] shadow-[0_0_0_1px_var(--border)] transition-colors hover:bg-muted pointer-coarse:py-1.5", focusRing)}
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {run && (
        <div aria-busy={busy || undefined} className="px-4 pb-4 pt-4 @min-[480px]:px-5">
          {/* Step one: the SQL. */}
          <ol className="relative space-y-0">
            <Step n={1} state={run.phase === "sql" ? "busy" : run.error?.step === "sql" ? "error" : run.phase === "stopped" && !run.sql ? "stopped" : "done"} last={false}>
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[13px] font-medium">{run.phase === "sql" ? <ShimmerText text="Writing the query" /> : run.error?.step === "sql" ? "Couldn't write the query" : "Wrote the query"}</span>
                {run.sql && run.phase !== "sql" && <span className="text-[12px] text-muted-foreground">{plural(lines, "line", "lines")}</span>}
                <span className="ms-auto flex items-center gap-0.5">
                  {run.sql && (
                    <Button variant="ghost" size="xs" onClick={copy} aria-label={copied ? "SQL copied" : "Copy SQL"} icon={copied ? <CheckGlyph /> : <CopyGlyph />} />
                  )}
                  {run.sql && (
                    <Button variant="ghost" size="xs" aria-expanded={panelOpen} aria-controls={`${uid}-sql`} onClick={() => setSqlOpen(!panelOpen)} iconRight={<ChevronGlyph open={panelOpen} />}>
                      <Reserve values={["Show SQL", "Hide SQL"]} current={panelOpen ? "Hide SQL" : "Show SQL"} />
                    </Button>
                  )}
                </span>
              </div>
              {run.error?.step === "sql" && <p className="mt-1 break-words text-[12.5px] text-red-600 dark:text-red-400">{run.error.message}</p>}
              <div id={`${uid}-sql`}>
                <Fold open={panelOpen && !!run.sql}>
                  <pre dir="ltr" tabIndex={0} aria-label="Generated SQL" className={cn("mt-2 max-h-[220px] overflow-auto rounded-[10px] bg-muted/50 p-3 font-mono text-[12px] leading-[1.6] shadow-[inset_0_0_0_1px_var(--border)]", focusRing)}>
                    <code className="grid">
                      {/* An invisible copy of the full SQL sits underneath, reserving the panel's height before a token shows. */}
                      {run.whole && (
                        <span aria-hidden="true" className="invisible [grid-area:1/1]">
                          {run.sql}
                        </span>
                      )}
                      <span className="[grid-area:1/1]">
                        <SqlText tokens={tokens} upTo={run.shown} />
                      </span>
                    </code>
                  </pre>
                </Fold>
              </div>
            </Step>

            {/* Step two: the query. */}
            {run.queried && (
              <Step n={2} state={run.phase === "query" ? "busy" : run.error?.step === "query" ? "error" : run.phase === "stopped" ? "stopped" : "done"} last>
                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[13px] font-medium">{run.phase === "query" ? <ShimmerText text="Running it" /> : run.error ? "The query failed" : run.phase === "stopped" ? "Stopped" : "Ran it"}</span>
                  <span className="text-[12px] tabular-nums text-muted-foreground">
                    {run.phase === "query" ? (
                      <>
                        <Odometer value={run.rows} format={(n) => groupFmt.format(Math.round(n))} /> rows so far
                      </>
                    ) : run.phase === "done" ? (
                      `${plural(run.rows, "row", "rows")} · ${duration(run.ms)}`
                    ) : null}
                  </span>
                </div>
                {run.error?.step === "query" && <p className="mt-1 break-words font-mono text-[12px] text-red-600 dark:text-red-400">{run.error.message}</p>}
              </Step>
            )}
          </ol>

          {(run.phase === "failed" || run.phase === "stopped") && (
            <div className="mt-3 flex items-center gap-2 ps-8">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  // This button leaves as the run starts; Stop (the same button as Ask) takes focus.
                  submitRef.current?.focus();
                  void ask(run.question);
                }}
                icon={<AgainGlyph />}
              >
                Try again
              </Button>
            </div>
          )}

          {result && !empty && <ResultView key={run.id} uid={uid} result={result} view={view} onView={pickView} />}
          {result && empty && <p className="mt-3 ps-8 text-[13px] text-muted-foreground">The query ran but no rows matched.</p>}
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {live}
      </p>
    </section>
  );
}

/** A step on the rail: a numbered dot that turns into a check, a spinner or an alert. */
function Step({ n, state, last, children }: { n: number; state: "busy" | "done" | "error" | "stopped"; last: boolean; children: ReactNode }) {
  return (
    <li className="relative flex gap-3 pb-3 last:pb-0">
      {!last && <span aria-hidden="true" className="absolute start-[9.5px] top-6 bottom-0 w-px bg-border" />}
      <span
        aria-hidden="true"
        className={cn(
          "relative mt-px inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-medium [&_svg]:size-3",
          state === "done" && "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
          state === "busy" && "bg-primary/10 text-primary",
          state === "error" && "bg-red-500/12 text-red-600 dark:text-red-400",
          state === "stopped" && "bg-muted text-muted-foreground",
        )}
      >
        {state === "done" ? <CheckGlyph /> : state === "error" ? <AlertGlyph /> : state === "stopped" ? <StopGlyph /> : <span className="size-3 rounded-full border-[1.5px] border-current border-t-transparent animate-spin motion-reduce:animate-none" />}
      </span>
      <span className="sr-only">Step {n}, {state === "busy" ? "in progress" : state === "done" ? "done" : state === "error" ? "failed" : "stopped"}:</span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

function SqlText({ tokens, upTo }: { tokens: { text: string; cls?: string }[]; upTo: number }) {
  const out: ReactNode[] = [];
  let at = 0;
  for (let i = 0; i < tokens.length && at < upTo; i++) {
    const t = tokens[i];
    const text = at + t.text.length > upTo ? t.text.slice(0, upTo - at) : t.text;
    at += t.text.length;
    out.push(
      <span key={i} className={cn(t.cls, "animate-[su-ask-your-data-fade_140ms_ease-out_both] motion-reduce:animate-none")}>
        {text}
      </span>,
    );
  }
  return <>{out}</>;
}

/* ── Result ── */

function ResultView({ uid, result, view, onView }: { uid: string; result: AskDataResult; view: AskDataView; onView: (v: AskDataView) => void }) {
  const fmt = result.format ?? defaultFormat;
  const stacked = result.stacked ?? true;
  const colors = result.series.map((s, i) => s.color ?? SERIES_COLORS[i % SERIES_COLORS.length]);
  const totals = result.series.map((s) => s.values.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0));
  return (
    <div className="mt-4 border-t border-border pt-4 animate-[su-ask-your-data-rise_200ms_var(--su-ease-out)_both] motion-reduce:animate-none">
      <div className="flex flex-col gap-3 @min-[520px]:flex-row @min-[520px]:items-start @min-[520px]:justify-between">
        <div className="min-w-0">
          <h4 className="text-[14.5px] font-semibold leading-snug">{result.title}</h4>
          {result.subtitle && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{result.subtitle}</p>}
        </div>
        <SegmentedControl
          aria-label="Show the answer as"
          size="sm"
          value={view}
          onValueChange={(v) => onView(v as AskDataView)}
          options={[
            { value: "bars", label: "Bars" },
            { value: "lines", label: "Trend" },
            { value: "table", label: "Rows" },
          ]}
          className="shrink-0 self-start"
        />
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]" aria-label="Series">
        {result.series.map((s, i) => (
          <li key={s.id} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2 rounded-[2px]" style={{ background: colors[i] }} />
            <span className="text-muted-foreground">{s.label}</span>
            {stacked && <span className="font-medium tabular-nums">{fmt(totals[i])}</span>}
          </li>
        ))}
      </ul>
      <div key={view} className="mt-3 animate-[su-ask-your-data-fade_160ms_ease-out_both] motion-reduce:animate-none">
        {view === "table" ? <DataTable result={result} fmt={fmt} stacked={stacked} /> : <Chart uid={uid} result={result} kind={view} fmt={fmt} stacked={stacked} colors={colors} />}
      </div>
      {result.insight && <Insight text={result.insight} />}
    </div>
  );
}

function DataTable({ result, fmt, stacked }: { result: AskDataResult; fmt: (n: number) => string; stacked: boolean }) {
  return (
    <div tabIndex={0} role="region" aria-label={`${result.title}, table`} className={cn("max-h-[260px] overflow-auto rounded-[10px] shadow-[inset_0_0_0_1px_var(--border)]", focusRing)}>
      <table className="w-full min-w-[360px] border-collapse text-[12.5px] tabular-nums">
        <thead className="sticky top-0 bg-card">
          <tr className="border-b border-border text-muted-foreground">
            <th scope="col" className="px-3 py-2 text-start font-medium">
              {result.categoryLabel ?? "Category"}
            </th>
            {result.series.map((s) => (
              <th key={s.id} scope="col" className="px-3 py-2 text-end font-medium">
                {s.label}
              </th>
            ))}
            {stacked && result.series.length > 1 && (
              <th scope="col" className="px-3 py-2 text-end font-medium">
                Total
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {result.categories.map((c, i) => (
            <tr key={c} className="border-b border-border last:border-b-0">
              <th scope="row" className="px-3 py-1.5 text-start font-normal">
                {c}
              </th>
              {result.series.map((s) => (
                <td key={s.id} className="px-3 py-1.5 text-end">
                  {fmt(s.values[i] ?? 0)}
                </td>
              ))}
              {stacked && result.series.length > 1 && <td className="px-3 py-1.5 text-end font-medium">{fmt(result.series.reduce((a, s) => a + (s.values[i] ?? 0), 0))}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const H = 220;
const PAD = { top: 10, right: 8, bottom: 26, left: 44 };

function Chart({ uid, result, kind, fmt, stacked, colors }: { uid: string; result: AskDataResult; kind: "bars" | "lines"; fmt: (n: number) => string; stacked: boolean; colors: string[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  // Only a keyboard move is read out; a pointer sweeping across the bars stays quiet.
  const [byKey, setByKey] = useState(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    // Measured before the first paint, so a view switch never shows an empty frame.
    setWidth(Math.round(el.getBoundingClientRect().width));
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const n = result.categories.length;
  const sums = result.categories.map((_, i) => result.series.reduce((a, s) => a + Math.max(0, s.values[i] ?? 0), 0));
  const max = stacked && kind === "bars" ? Math.max(...sums, 0) : Math.max(...result.series.flatMap((s) => s.values), 0);
  const ticks = niceTicks(0, max, 5);
  const top = ticks[ticks.length - 1] || 1;
  const innerW = Math.max(0, width - PAD.left - PAD.right);
  const innerH = H - PAD.top - PAD.bottom;
  const band = n ? innerW / n : 0;
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const cx = (i: number) => PAD.left + band * i + band / 2;
  const every = Math.max(1, Math.ceil(46 / Math.max(1, band)));

  const readout = at === null || !byKey ? "" : `${result.categories[at]}: ${result.series.map((s) => `${s.label} ${fmt(s.values[at] ?? 0)}`).join(", ")}${stacked && result.series.length > 1 ? `, total ${fmt(sums[at])}` : ""}`;
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = n - 1;
    const move: Record<string, number> = { ArrowRight: Math.min(last, (at ?? -1) + 1), ArrowLeft: Math.max(0, (at ?? n) - 1), Home: 0, End: last };
    if (e.key in move) {
      e.preventDefault();
      setByKey(true);
      setAt(move[e.key]);
    } else if (e.key === "Escape" && at !== null) {
      e.preventDefault();
      setAt(null);
    }
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left - PAD.left) / (band || 1));
    setByKey(false);
    setAt(i >= 0 && i < n ? i : null);
  };

  const tipLeft = at === null ? 0 : cx(at);
  const flip = tipLeft > width / 2;

  return (
    <div
      ref={box}
      tabIndex={0}
      role="group"
      aria-roledescription="chart"
      aria-label={`${result.title}. ${kind === "bars" ? (stacked ? "Stacked bars" : "Bars") : "Lines"} for ${n} categories. Use the arrow keys to read values.`}
      onKeyDown={onKey}
      onPointerMove={onMove}
      onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}
      onBlur={() => setAt(null)}
      className={cn("relative touch-pan-y select-none rounded-[8px]", focusRing)}
      style={{ height: H }}
    >
      {width > 0 && (
        <svg width={width} height={H} aria-hidden="true" className="block overflow-visible">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="stroke-border" strokeDasharray={t === 0 ? undefined : "2 3"} />
              <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[10.5px] tabular-nums">
                {fmt(t)}
              </text>
            </g>
          ))}
          {result.categories.map((c, i) =>
            i % every === 0 ? (
              <text key={c} x={cx(i)} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[10.5px]">
                {c}
              </text>
            ) : null,
          )}
          {at !== null && <rect x={PAD.left + band * at} y={PAD.top} width={band} height={innerH} className="fill-foreground/[0.04]" />}
          {kind === "bars"
            ? result.categories.map((c, i) => {
                const w = Math.max(2, Math.min(36, band * 0.62));
                let base = 0;
                const group = stacked ? 1 : result.series.length;
                const gw = stacked ? w : Math.max(2, (band * 0.72) / group - 2);
                return (
                  <g key={c} style={{ animationDelay: `${Math.min(180, i * (180 / Math.max(1, n)))}ms`, transformBox: "fill-box", transformOrigin: "bottom" }} className="animate-[su-ask-your-data-grow_320ms_var(--su-ease-out)_both] motion-reduce:animate-none">
                    {result.series.map((s, k) => {
                      const v = Math.max(0, s.values[i] ?? 0);
                      if (stacked) {
                        const y0 = y(base);
                        base += v;
                        const y1 = y(base);
                        return <rect key={s.id} x={cx(i) - w / 2} y={y1} width={w} height={Math.max(0, y0 - y1 - (k < result.series.length - 1 ? 1 : 0))} rx={k === result.series.length - 1 ? 2 : 0} fill={colors[k]} />;
                      }
                      const x = cx(i) - (group * (gw + 2)) / 2 + k * (gw + 2);
                      return <rect key={s.id} x={x} y={y(v)} width={gw} height={Math.max(0, y(0) - y(v))} rx={2} fill={colors[k]} />;
                    })}
                  </g>
                );
              })
            : result.series.map((s, k) => (
                <g key={s.id}>
                  <path d={linePath(s.values.map((v, i) => ({ x: cx(i), y: y(v ?? 0) })))} fill="none" stroke={colors[k]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={1} className="animate-[su-ask-your-data-draw_460ms_var(--su-ease-out)_both] motion-reduce:animate-none" />
                  {at !== null && <circle cx={cx(at)} cy={y(s.values[at] ?? 0)} r={3.5} fill={colors[k]} className="stroke-card" strokeWidth={2} />}
                </g>
              ))}
        </svg>
      )}
      {at !== null && (
        <div
          id={`${uid}-tip`}
          className="pointer-events-none absolute top-1 z-10 min-w-[140px] rounded-[10px] bg-popover px-3 py-2 text-[12px] text-popover-foreground shadow-[0_0_0_1px_var(--border),0_8px_24px_-8px_rgb(0_0_0/0.25)]"
          style={flip ? { right: Math.max(4, width - tipLeft + 12) } : { left: Math.min(width - 150, tipLeft + 12) }}
        >
          <p className="font-medium">{result.categories[at]}</p>
          <ul className="mt-1 space-y-0.5">
            {result.series.map((s, k) => (
              <li key={s.id} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: colors[k] }} />
                <span className="text-muted-foreground">{s.label}</span>
                <span className="ms-auto ps-3 font-medium tabular-nums">{fmt(s.values[at] ?? 0)}</span>
              </li>
            ))}
            {stacked && result.series.length > 1 && (
              <li className="flex border-t border-border pt-0.5">
                <span className="text-muted-foreground">Total</span>
                <span className="ms-auto ps-3 font-medium tabular-nums">{fmt(sums[at])}</span>
              </li>
            )}
          </ul>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {readout}
      </p>
    </div>
  );
}

/** The takeaway, four words a tick, its final height held from the start. */
function Insight({ text }: { text: string }) {
  const words = useMemo(() => text.match(/\S+\s*/g) ?? [], [text]);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) {
      const t = setTimeout(() => setShown(words.length), 0);
      return () => clearTimeout(t);
    }
    const t = setInterval(() => setShown((s) => Math.min(words.length, s + 4)), 40);
    const end = setTimeout(() => clearInterval(t), 40 * Math.ceil(words.length / 4) + 80);
    return () => {
      clearInterval(t);
      clearTimeout(end);
    };
  }, [words]);
  return (
    <p className="mt-3 flex gap-2 rounded-[10px] bg-muted/45 px-3 py-2.5 text-[13px] leading-[1.5]">
      <BulbGlyph />
      <span className="grid min-w-0">
        <span aria-hidden="true" className="invisible [grid-area:1/1]">
          {text}
        </span>
        <span className="[grid-area:1/1]">
          <span className="sr-only">Takeaway: {text}</span>
          <span aria-hidden="true">
            {words.slice(0, shown).map((w, i) => (
              <span key={i} className="animate-[su-ask-your-data-fade_140ms_ease-out_both] motion-reduce:animate-none">
                {w}
              </span>
            ))}
          </span>
        </span>
      </span>
    </p>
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
      <span className="[grid-area:1/1]">
        <SwapText value={current}>{current}</SwapText>
      </span>
    </span>
  );
}

const stroke = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function DatabaseGlyph() {
  return (
    <svg {...stroke} className="size-3.5 shrink-0">
      <ellipse cx="8" cy="4" rx="5" ry="2" />
      <path d="M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4M3 8c0 1.1 2.2 2 5 2s5-.9 5-2" />
    </svg>
  );
}
function AskGlyph() {
  return (
    <svg {...stroke}>
      <path d="M8 13V3M4 7l4-4 4 4" />
    </svg>
  );
}
function StopGlyph() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="4" y="4" width="8" height="8" rx="1.5" />
    </svg>
  );
}
function CheckGlyph() {
  return (
    <svg {...stroke}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}
function AlertGlyph() {
  return (
    <svg {...stroke}>
      <path d="M8 3.5v5.5M8 12h.01" />
    </svg>
  );
}
function CopyGlyph() {
  return (
    <svg {...stroke}>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
    </svg>
  );
}
function ChevronGlyph({ open }: { open: boolean }) {
  return (
    <svg {...stroke} className={cn("transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")}>
      <path d="M4.5 6.5L8 10l3.5-3.5" />
    </svg>
  );
}
function AgainGlyph() {
  return (
    <svg {...stroke}>
      <path d="M2.8 8a5.2 5.2 0 1 0 1.6-3.8M2.8 2.5v2.8h2.8" />
    </svg>
  );
}
function BulbGlyph() {
  return (
    <svg {...stroke} className="mt-[2px] size-3.5 shrink-0 text-amber-700 dark:text-amber-400">
      <path d="M5.5 10.5a4 4 0 1 1 5 0c-.6.5-.8 1-.8 1.7H6.3c0-.7-.2-1.2-.8-1.7zM6.5 14h3" />
    </svg>
  );
}

export default AskYourData;
