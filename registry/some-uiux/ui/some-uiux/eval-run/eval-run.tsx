"use client";
/**
 * Eval Run: score the next version of an LLM feature on its eval suite and set it against the previous version, in one card. Results
 * stream into a cell per case, grouped by category; the pass rate counts up beside the baseline; and the case list
 * calls out what newly fails, what newly passes and what still fails, each opening to both outputs, a word diff, the
 * judge's rubric and triage.
 */

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown, CircleAlert, Flag, Play, RotateCcw, Square, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { Fold, MotionStyle, SwapText, TickNumber } from "@/lib/some-uiux/motion";
import { cn, focusRing, NONE, orSample } from "@/lib/some-uiux/utils";
import { baselineScore, compare, sampleRuns, sampleSuite, simulateRun, wordDiff, type EvalCase, type EvalCaseResult, type EvalFilter, type EvalModel, type EvalOutcome, type EvalRunRecord, type EvalSuiteData } from "./eval-run-data";

export { baselineScore, compare, sampleRuns, sampleSuite, simulateRun, wordDiff } from "./eval-run-data";
export type { EvalCase, EvalCaseResult, EvalFilter, EvalModel, EvalOutcome, EvalRunRecord, EvalSuiteData } from "./eval-run-data";

export interface EvalRunProps {
  suite?: EvalSuiteData;
  /** Earlier runs, oldest first; the last one is the baseline. */
  runs?: EvalRunRecord[];
  /** Yield each result as it is scored, or resolve them all at once. Call started(caseId) for a case in flight. Throw to fail the run. Without it the sample is simulated, and your own suite has no Run button. */
  onRun?: (suite: EvalSuiteData, run: EvalRunContext) => AsyncIterable<EvalCaseResult> | Promise<EvalCaseResult[]>;
  /** Accept as intended or File an issue. Return an issue key to show it; reject to bring the buttons back. */
  onTriage?: (id: string, decision: EvalTriage) => TriageReply | Promise<TriageReply>;
  defaultFilter?: EvalFilter;
  className?: string;
}

/** Passed to onRun: abort with the signal; mark a case in flight with started(id). */
export interface EvalRunContext {
  signal: AbortSignal;
  started: (id: string) => void;
}
export type EvalTriage = "expected" | "issue";
/** An issue key to show in place of the buttons, or nothing. */
export type TriageReply = string | void;

type Phase = "idle" | "running" | "done" | "stopped" | "failed";
type Triage = { action: "expected" | "issue"; key?: string; pending?: boolean };

const PAGE = 6;
const pct = (n: number) => `${n.toFixed(1)}%`;
const money = (n: number) => `$${n.toFixed(2)}`;
const pts = (d: number) => `${d > 0 ? "+" : d < 0 ? "−" : "±"}${Math.abs(d).toFixed(1)} pts`;

function Spark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 1.5l1.6 4.9 4.9 1.6-4.9 1.6L8 14.5l-1.6-4.9L1.5 8l4.9-1.6z" />
    </svg>
  );
}

const FILTER_LABEL: Record<EvalFilter, string> = { broke: "Newly failing", fixed: "Newly passing", failing: "Still failing", all: "All" };
/** Labels for narrow cards, so the four segments fit at 320px. */
const FILTER_SHORT: Record<EvalFilter, string> = { broke: "Broke", fixed: "Fixed", failing: "Failing", all: "All" };

export function EvalRun(props: EvalRunProps) {
  // The sample suite shows when no data is given; earlier runs without a suite show as their history alone.
  const data = orSample(props, { suite: sampleSuite, runs: sampleRuns });
  const { suite, runs = NONE, className } = data;
  const reduced = useReducedMotion();
  if (suite) return <SuiteRun key={data === props ? "data" : "sample"} {...data} suite={suite} runs={runs} sample={data !== props} />;
  return (
    <section aria-label="Eval runs" className={cn("@container w-full max-w-[760px] rounded-[14px] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_var(--border)] @min-[440px]:px-5", className)}>
      {runs.length ? <History runs={runs} current={null} reduced={reduced} /> : <p className="py-2 text-center text-[13px] text-muted-foreground">No runs yet.</p>}
    </section>
  );
}

function SuiteRun({ suite, runs, onRun, onTriage, defaultFilter = "broke", className, sample }: EvalRunProps & { suite: EvalSuiteData; runs: EvalRunRecord[]; sample: boolean }) {
  // Results come from onRun, or from the script of the sample.
  const canRun = sample || !!onRun;
  const id = useId();
  const reduced = useReducedMotion();
  const simulated = !onRun;
  const categories = useMemo(() => suite.categories ?? [...new Set(suite.cases.map((c) => c.category))], [suite]);
  const byId = useMemo(() => new Map(suite.cases.map((c) => [c.id, c])), [suite]);
  const base = baselineScore(suite.cases);

  const [phase, setPhase] = useState<Phase>("idle");
  const [results, setResults] = useState<Record<string, EvalCaseResult>>({});
  const [arrival, setArrival] = useState<string[]>([]);
  const [inflight, setInflight] = useState<Set<string>>(() => new Set());
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<EvalFilter>(defaultFilter);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [limit, setLimit] = useState(PAGE);
  const [triage, setTriage] = useState<Record<string, Triage>>({});
  const [say, setSay] = useState("");
  const abort = useRef<AbortController | null>(null);
  const root = useRef<HTMLElement>(null);
  /** Focus inside this card only, and only if the reader is still here (focus on the page or inside the given case). */
  const focusIn = (selector: string, caseId?: string) =>
    requestAnimationFrame(() => {
      const active = document.activeElement;
      const region = caseId ? root.current?.querySelector(`[data-su-eval-case="${CSS.escape(caseId)}"]`) : root.current;
      if (active && active !== document.body && !region?.contains(active)) return;
      root.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
    });
  const startedAt = useRef(0);
  const latest = useRef({ onRun, onTriage, suite });
  useEffect(() => {
    latest.current = { onRun, onTriage, suite };
  });
  useEffect(() => () => abort.current?.abort(), []);

  // The duration ticks in tenths while running.
  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => setElapsed(performance.now() - startedAt.current), 100);
    return () => clearInterval(t);
  }, [phase]);

  const scored = Object.values(results);
  const passed = scored.filter((r) => r.outcome === "pass").length;
  const score = suite.cases.length ? (passed / suite.cases.length) * 100 : 0;
  const cost = scored.reduce((n, r) => n + (r.costUsd ?? 0), 0);
  const finished = phase === "done";

  const buckets = useMemo(() => {
    const out: Record<EvalFilter, string[]> = { broke: [], fixed: [], failing: [], all: suite.cases.map((c) => c.id) };
    for (const cid of arrival) {
      const c = byId.get(cid);
      const kind = c ? compare(c, results[cid]) : null;
      if (kind === "broke" || kind === "fixed" || kind === "failing") out[kind].push(cid);
    }
    return out;
  }, [arrival, byId, results, suite.cases]);

  const run = useCallback(async () => {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    const { onRun: hook, suite: s } = latest.current;
    setPhase("running");
    setResults({});
    setArrival([]);
    setInflight(new Set());
    setError("");
    setOpen(new Set());
    setLimit(PAGE);
    setTriage({});
    startedAt.current = performance.now();
    setElapsed(0);
    setSay(`Running ${s.cases.length} cases on ${s.candidate.version}.${hook ? "" : " This run is simulated."}`);
    const started = (cid: string) => !ctrl.signal.aborted && setInflight((f) => new Set(f).add(cid));
    const take = (r: EvalCaseResult) => {
      setResults((m) => ({ ...m, [r.caseId]: r }));
      setArrival((a) => (a.includes(r.caseId) ? a : [...a, r.caseId]));
      setInflight((f) => {
        if (!f.has(r.caseId)) return f;
        const n = new Set(f);
        n.delete(r.caseId);
        return n;
      });
    };
    try {
      const out = (hook ?? simulateRun)(s, { signal: ctrl.signal, started });
      if (Symbol.asyncIterator in out) {
        for await (const r of out) {
          if (ctrl.signal.aborted) break;
          take(r);
        }
      } else {
        const list = await out;
        if (ctrl.signal.aborted) return;
        list.forEach(take);
      }
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setPhase("failed");
      setInflight(new Set());
      const msg = e instanceof Error && e.message ? e.message : "The run did not finish.";
      setError(msg);
      setSay(`The run failed. ${msg}`);
      return;
    }
    if (ctrl.signal.aborted) return;
    setElapsed(performance.now() - startedAt.current);
    setInflight(new Set());
    setPhase("done");
  }, []);

  // Announce the outcome once the run lands (counts come from the final render).
  const announcedRun = useRef(false);
  useEffect(() => {
    if (phase !== "done") {
      announcedRun.current = false;
      return;
    }
    if (announcedRun.current) return;
    announcedRun.current = true;
    setSay(`Done. ${suite.candidate.version} passed ${pct(score)}, ${pts(score - base)} against ${suite.baseline.version}. ${buckets.broke.length} newly failing, ${buckets.fixed.length} newly passing.`);
  }, [phase, score, base, buckets, suite]);

  const stop = () => {
    abort.current?.abort();
    setPhase("stopped");
    setInflight(new Set());
    setSay(`Stopped after ${scored.length} of ${suite.cases.length} cases.`);
  };

  const doTriage = async (cid: string, action: "expected" | "issue") => {
    const c = byId.get(cid);
    setTriage((t) => ({ ...t, [cid]: { action, pending: true } }));
    const handler = latest.current.onTriage;
    try {
      const key = handler ? await handler(cid, action) : action === "issue" ? "NOTES-412" : undefined;
      setTriage((t) => ({ ...t, [cid]: { action, key: typeof key === "string" ? key : undefined } }));
      setSay(action === "issue" ? `Filed ${typeof key === "string" ? key : "an issue"} for “${c?.title}”.${handler ? "" : " Simulated."}` : `Marked “${c?.title}” as intended.${handler ? "" : " Simulated."}`);
      focusIn(`[data-su-eval-undo="${CSS.escape(cid)}"]`, cid);
    } catch (e) {
      setTriage((t) => {
        const n = { ...t };
        delete n[cid];
        return n;
      });
      setSay(`Could not triage. ${e instanceof Error ? e.message : ""}`);
      focusIn(`[data-su-eval-triage="${CSS.escape(cid)}"]`, cid);
    }
  };
  const undoTriage = (cid: string) => {
    setTriage((t) => {
      const n = { ...t };
      delete n[cid];
      return n;
    });
    setSay("Triage undone.");
    focusIn(`[data-su-eval-triage="${CSS.escape(cid)}"]`, cid);
  };

  const listIds = buckets[filter];
  const visible = listIds.slice(0, limit);
  const running = phase === "running";
  const runLabel = running ? "Stop" : phase === "idle" ? "Run" : "Run again";

  return (
    <section ref={root} aria-labelledby={`${id}-title`} className={cn("@container w-full max-w-[760px] rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]", className)}>
      <MotionStyle />
      <header className="border-b border-border px-4 pb-4 pt-4 @min-[440px]:px-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id={`${id}-title`} className="text-[15px] font-semibold leading-6 tracking-[-0.01em] [overflow-wrap:anywhere]">
              {suite.name}
            </h3>
            <p className="text-[12.5px] leading-5 text-muted-foreground">
              {suite.candidate.version} vs {suite.baseline.version} · {suite.cases.length} cases
            </p>
          </div>
          {canRun && <Button size="sm" variant={running ? "secondary" : "primary"} icon={running ? <Square /> : phase === "idle" ? <Play /> : <RotateCcw />} onClick={running ? stop : () => void run()}>
            <span className="grid [&>*]:[grid-area:1/1]">
              {["Run", "Stop", "Run again"].map((l) => (
                <span key={l} aria-hidden={runLabel !== l || undefined} className={cn("whitespace-nowrap transition-opacity motion-reduce:transition-none", runLabel === l ? "opacity-100 duration-160" : "invisible opacity-0 duration-100")}>
                  {l}
                </span>
              ))}
            </span>
          </Button>}
        </div>
        <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-2.5 gap-y-1.5 text-[12.5px] leading-5 @min-[480px]:flex @min-[480px]:flex-wrap @min-[480px]:gap-x-2">
          <ModelChip label={suite.candidate.version} model={suite.candidate.model} />
          <span aria-hidden="true" className="hidden text-muted-foreground @min-[480px]:inline">
            vs
          </span>
          <ModelChip label={suite.baseline.version} model={suite.baseline.model} />
          <span aria-hidden="true" className="hidden text-muted-foreground/60 @min-[480px]:inline">
            ·
          </span>
          <ModelChip label="Judge" model={suite.judge} />
        </dl>
      </header>

      <div className="grid gap-x-8 gap-y-4 border-b border-border px-4 py-4 @min-[440px]:px-5 @min-[620px]:grid-cols-[1.2fr_1fr]">
        <History runs={runs} current={phase === "idle" ? null : { label: suite.candidate.version, score, landed: finished }} reduced={reduced} />
        <div className="min-w-0 @min-[620px]:order-first">
          {phase === "idle" ? (
            <p className="text-[13px] leading-5 text-muted-foreground">
              {suite.candidate.version} has not been graded.{suite.estimate && ` A full pass takes around ${suite.estimate.seconds}s and ${money(suite.estimate.costUsd)} of judge calls.`}
            </p>
          ) : (
            <>
              <p className="flex items-baseline gap-2">
                <span className="text-[26px] font-semibold leading-8 tracking-[-0.02em] tabular-nums">
                  <span className="sr-only">{pct(score)} pass rate</span>
                  <span aria-hidden="true">
                    <TickNumber value={score} format={pct} ms={reduced ? 0 : 420} />
                  </span>
                </span>
                <span className="text-[12.5px] text-muted-foreground" aria-hidden="true">
                  pass rate
                </span>
                {finished && (
                  <span key="delta" className={cn("text-[12.5px] font-medium tabular-nums animate-[su-eval-run-rise_200ms_ease-out] motion-reduce:animate-none", score >= base ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>
                    {pts(score - base)}
                  </span>
                )}
              </p>
              <p className="mt-1 text-[12.5px] leading-5 text-muted-foreground tabular-nums">
                <TickNumber value={cost} format={money} ms={reduced ? 0 : 300} /> in {(elapsed / 1000).toFixed(1)}s · against {pct(base)} on {suite.baseline.version}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="border-b border-border px-4 py-4 @min-[440px]:px-5">
        <div className="flex flex-col gap-3.5">
          {categories.map((cat) => (
            <CategoryRow key={cat} name={cat} cases={suite.cases.filter((c) => c.category === cat)} results={results} inflight={inflight} finished={finished} baselineVersion={suite.baseline.version} />
          ))}
        </div>
        <ul aria-label="Legend" className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] leading-4 text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <Cell outcome="fail" broke /> Passed on {suite.baseline.version}, fails now
          </li>
          <li className="inline-flex items-center gap-1">
            <Cell outcome="pass" />
            <Cell outcome="fail" />
            <Cell outcome="error" />
            <span className="ml-0.5">pass, fail, judge error</span>
          </li>
        </ul>
      </div>

      <div className="px-4 pb-3 pt-4 @min-[440px]:px-5">
        <div className="-mx-1 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          <SegmentedControl
            aria-label="Show cases"
            size="sm"
            className="w-max"
            value={filter}
            onValueChange={(v) => {
              setFilter(v as EvalFilter);
              setLimit(PAGE);
            }}
            options={(["broke", "fixed", "failing", "all"] as const).map((f) => ({
              value: f,
              label: (
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="@max-[479px]:hidden">{FILTER_LABEL[f]}</span>
                  <span className="@min-[480px]:hidden">{FILTER_SHORT[f]}</span>
                  {(phase !== "idle" || f === "all") && <span className="tabular-nums text-muted-foreground @max-[479px]:hidden">{buckets[f].length}</span>}
                </span>
              ),
            }))}
          />
        </div>
        {phase === "failed" && (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-[10px] bg-destructive/8 px-3 py-2.5 text-[12.5px] leading-5">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-red-700 dark:text-red-400" />
            <span>
              <span className="font-medium">The run did not finish.</span> {error}
            </span>
          </p>
        )}
        {visible.length === 0 ? (
          <p className="px-1 py-6 text-center text-[13px] leading-5 text-muted-foreground">
            {phase === "idle" && !canRun ? "No case has been scored yet." : phase === "idle" ? `Press Run to score ${suite.candidate.version} on every case and see which ones moved against ${suite.baseline.version}.` : running ? "Cases land here as they are scored." : filter === "broke" ? "Nothing that passed before fails now." : filter === "fixed" ? "No case that failed before passes now." : phase === "stopped" ? "None of the cases graded before the stop fails in both versions." : filter === "failing" ? "No case fails in both versions." : "No cases in this suite."}
          </p>
        ) : (
          <ul className="mt-2 flex flex-col">
            {visible.map((cid) => {
              const c = byId.get(cid);
              if (!c) return null;
              return (
                <CaseRow
                  key={cid}
                  c={c}
                  result={results[cid]}
                  expanded={open.has(cid)}
                  onToggle={() =>
                    setOpen((o) => {
                      const n = new Set(o);
                      if (n.has(cid)) n.delete(cid);
                      else n.add(cid);
                      return n;
                    })
                  }
                  suite={suite}
                  triage={triage[cid]}
                  onTriage={sample || onTriage ? (a) => void doTriage(cid, a) : undefined}
                  onUndo={() => undoTriage(cid)}
                  simulated={!onTriage}
                />
              );
            })}
          </ul>
        )}
        {listIds.length > limit && (
          <Button
            size="sm"
            variant="quiet"
            className="mt-1"
            onClick={() => {
              const first = listIds[limit];
              setLimit((n) => n + 10);
              // The button may vanish when the list runs out: focus goes to the first row that just appeared.
              focusIn(`[data-su-eval-row="${CSS.escape(first ?? "")}"]`);
            }}
          >
            Show {Math.min(10, listIds.length - limit)} more
          </Button>
        )}
        <p className="mt-2 text-[12px] leading-4 text-muted-foreground">{simulated && sample ? "Simulated run with sample costs and timings." : `Scored by ${suite.judge.name}.`}</p>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {say}
      </p>
    </section>
  );
}

function ModelChip({ label, model }: { label: string; model: EvalModel }) {
  return (
    <>
      <dt className="text-muted-foreground @min-[480px]:sr-only">{label}</dt>
      <dd className="inline-flex min-w-0 items-center gap-1.5 justify-self-start rounded-full bg-muted/70 py-0.5 pl-1.5 pr-2.5 dark:bg-muted/60">
        <span aria-hidden="true" className="inline-flex size-3.5 shrink-0 items-center justify-center text-primary [&_svg]:size-3">
          {model.mark ?? <Spark />}
        </span>
        <span className="truncate">{model.name}</span>
        <span aria-hidden="true" className="hidden text-muted-foreground @min-[480px]:inline">
          {label}
        </span>
      </dd>
    </>
  );
}

function Cell({ outcome, broke, inflight, className }: { outcome?: EvalOutcome; broke?: boolean; inflight?: boolean; className?: string }) {
  const glyph = outcome === "pass" ? <Check strokeWidth={3} /> : outcome === "fail" ? <X strokeWidth={3} /> : outcome === "error" ? <span className="text-[9px] font-bold leading-none">!</span> : null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-3.5 shrink-0 items-center justify-center rounded-[3px] transition-colors duration-240 motion-reduce:transition-none [&_svg]:size-2.5",
        !outcome && "bg-muted",
        inflight && !outcome && "animate-[su-eval-run-breathe_1s_ease-in-out_infinite] motion-reduce:animate-none",
        outcome === "pass" && "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-400",
        outcome === "fail" && !broke && "bg-red-500/12 text-red-700 dark:bg-red-400/15 dark:text-red-400",
        outcome === "fail" && broke && "bg-red-600 text-white dark:bg-red-500",
        outcome === "error" && "bg-amber-500/18 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
        className,
      )}
    >
      {glyph && <span className="inline-flex animate-[su-eval-run-pop_240ms_ease-out] motion-reduce:animate-none">{glyph}</span>}
    </span>
  );
}

function CategoryRow({ name, cases, results, inflight, finished, baselineVersion }: { name: string; cases: EvalCase[]; results: Record<string, EvalCaseResult>; inflight: Set<string>; finished: boolean; baselineVersion: string }) {
  const scored = cases.filter((c) => results[c.id]);
  const pass = scored.filter((c) => results[c.id]!.outcome === "pass").length;
  const fail = scored.filter((c) => results[c.id]!.outcome === "fail").length;
  const err = scored.length - pass - fail;
  const now = cases.length ? (pass / cases.length) * 100 : 0;
  const was = baselineScore(cases);
  const delta = now - was;
  const label = `${name}: ${pass} passed, ${fail} failed, ${err} error${err === 1 ? "" : "s"}${scored.length < cases.length ? `, ${cases.length - scored.length} not scored yet` : ""}, ${scored.length ? `${Math.round(now)} percent` : "no score yet"}, ${baselineVersion} had ${Math.round(was)} percent.`;
  return (
    <div role="img" aria-label={label} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 @min-[680px]:grid-cols-[140px_1fr_auto]">
      <span className="min-w-0 truncate text-[13px] leading-5">{name}</span>
      <span className="col-span-2 row-start-2 flex flex-wrap gap-[3px] @min-[680px]:col-span-1 @min-[680px]:col-start-2 @min-[680px]:row-start-1">
        {cases.map((c) => {
          const r = results[c.id];
          return <Cell key={c.id} outcome={r?.outcome} broke={!!r && c.baseline === "pass" && r.outcome !== "pass"} inflight={inflight.has(c.id)} />;
        })}
      </span>
      <span className="col-start-2 row-start-1 flex items-center gap-2 @min-[680px]:col-start-3">
        <span className="relative h-1.5 w-16 rounded-full bg-muted @min-[480px]:w-20">
          <span
            className={cn("absolute inset-0 rounded-full transition-[clip-path,background-color] duration-300 ease-out motion-reduce:transition-none", finished ? (delta >= 0 ? "bg-emerald-600 dark:bg-emerald-400" : "bg-red-600 dark:bg-red-400") : "bg-foreground/35")}
            style={{ clipPath: `inset(0 ${100 - now}% 0 0 round 999px)` }}
          />
          <span className="absolute -top-0.5 h-2.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground/60" style={{ left: `${was}%` }} />
        </span>
        <span className="w-[4.5rem] text-right text-[12px] tabular-nums text-muted-foreground">
          {scored.length ? `${Math.round(now)}%` : "–"}
          {finished && (
            <span key="d" className={cn("ml-1 inline-block animate-[su-eval-run-rise_200ms_ease-out] motion-reduce:animate-none", delta > 0 ? "text-emerald-700 dark:text-emerald-400" : delta < 0 ? "text-red-700 dark:text-red-400" : "")}>
              {delta > 0 ? "+" : delta < 0 ? "−" : "±"}
              {Math.abs(Math.round(delta))}
            </span>
          )}
        </span>
      </span>
    </div>
  );
}

function History({ runs, current, reduced }: { runs: EvalRunRecord[]; current: { label: string; score: number; landed: boolean } | null; reduced: boolean }) {
  const shown = runs.slice(-6);
  const points: (EvalRunRecord & { current?: boolean })[] = current?.landed ? [...shown, { id: "current", label: current.label, score: current.score, current: true }] : shown;
  const [index, setIndex] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  // The line is only there with a run to draw, which can come after mount.
  const drawn = points.length > 0;
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, [drawn]);
  const sel = index === null ? points.length - 1 : Math.min(index, points.length - 1);
  const pick = points[sel];
  const H = 40;
  const PAD = 6;
  const min = Math.min(...points.map((p) => p.score), current?.score ?? 100) - 4;
  const max = Math.max(...points.map((p) => p.score), current?.score ?? 0) + 4;
  // Leave a slot at the end for the current run, so the line does not jump when it lands.
  const slots = shown.length + 1;
  const x = (i: number) => PAD + (slots > 1 ? (i / (slots - 1)) * Math.max(0, w - PAD * 2) : 0);
  const y = (sc: number) => PAD + (1 - (sc - min) / Math.max(1, max - min)) * (H - PAD * 2);
  const baselineIdx = shown.length - 1;
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = points.length;
    const to = e.key === "ArrowRight" || e.key === "ArrowUp" ? Math.min(n - 1, sel + 1) : e.key === "ArrowLeft" || e.key === "ArrowDown" ? Math.max(0, sel - 1) : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : e.key === "Escape" ? -1 : -2;
    if (to === -2) return;
    e.preventDefault();
    setIndex(to === -1 ? null : to);
  };
  if (!pick) return null;
  const text = (p: EvalRunRecord) => `${p.label}, ${pct(p.score)}${p.date ? `, ${p.date}` : ""}`;
  const last = shown[shown.length - 1];
  return (
    <div className="min-w-0 @min-[420px]:col-span-2 @min-[620px]:col-span-1">
      <div className="flex items-baseline justify-between gap-2 text-[12px] leading-4">
        <span className="text-muted-foreground">History</span>
        <span className="min-w-0 truncate tabular-nums text-muted-foreground">
          <SwapText value={sel} className="inline-block max-w-full truncate align-top">{`${pick.label} · ${pct(pick.score)}${pick.date ? ` · ${pick.date}` : ""}${!pick.current && sel === baselineIdx ? " · baseline" : ""}`}</SwapText>
        </span>
      </div>
      <div
        ref={box}
        role="slider"
        tabIndex={0}
        aria-label="Run history"
        aria-valuemin={0}
        aria-valuemax={points.length - 1}
        aria-valuenow={sel}
        aria-valuetext={text(pick)}
        onKeyDown={onKey}
        onBlur={() => setIndex(null)}
        className={cn("mt-2 h-10 rounded-[6px]", focusRing)}
      >
        {w > 0 && (
          <svg width={w} height={H} aria-hidden="true" className="block overflow-visible">
            <path d={shown.map((p, i) => `${i ? "L" : "M"}${x(i)} ${y(p.score)}`).join("")} fill="none" stroke="var(--muted-foreground)" strokeOpacity="0.55" strokeWidth="1.5" strokeLinejoin="round" />
            {current?.landed && last && (
              <path d={`M${x(shown.length - 1)} ${y(last.score)}L${x(shown.length)} ${y(current.score)}`} fill="none" stroke="var(--primary)" strokeWidth="1.75" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" className={cn(!reduced && "animate-[su-eval-run-draw_360ms_ease-out_backwards]")} />
            )}
            {points.map((p, i) => (
              <g key={p.id} className={cn(p.current && !reduced && "origin-center animate-[su-eval-run-pop_240ms_ease-out_340ms_backwards] [transform-box:fill-box]")}>
                {i === sel && <circle cx={x(i)} cy={y(p.score)} r={7} fill="var(--primary)" fillOpacity="0.16" />}
                <circle cx={x(i)} cy={y(p.score)} r={p.current ? 4 : 3.5} fill={p.current ? "var(--primary)" : i === baselineIdx ? "var(--card)" : "var(--muted-foreground)"} stroke={i === baselineIdx && !p.current ? "var(--foreground)" : "none"} strokeOpacity="0.7" strokeWidth="1.5" />
              </g>
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}

function OutcomeMark({ outcome, label }: { outcome?: EvalOutcome; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Cell outcome={outcome} />
      <span className="sr-only">
        {label} {outcome ? (outcome === "pass" ? "passed" : outcome === "fail" ? "failed" : "errored") : "not scored"}
      </span>
    </span>
  );
}

function CaseRow({ c, result, expanded, onToggle, suite, triage, onTriage, onUndo, simulated }: { c: EvalCase; result?: EvalCaseResult; expanded: boolean; onToggle: () => void; suite: EvalSuiteData; triage?: Triage; onTriage?: (a: "expected" | "issue") => void; onUndo: () => void; simulated: boolean }) {
  const region = useId();
  const detail = !!c.input && !!result;
  const tag = triage && !triage.pending ? (triage.action === "issue" ? (triage.key ?? "Issue filed") : "Intended") : null;
  const inner = (
    <>
      <span className="flex shrink-0 items-center gap-1 text-muted-foreground">
        <OutcomeMark outcome={c.baseline} label={suite.baseline.version} />
        <span aria-hidden="true" className="text-[11px]">
          →
        </span>
        <OutcomeMark outcome={result?.outcome} label={suite.candidate.version} />
      </span>
      <span className="min-w-0 flex-1 truncate text-[13px] leading-5" title={c.title}>
        {c.title}
      </span>
      <span className="shrink-0 text-[12px] text-muted-foreground @max-[479px]:hidden">{c.category}</span>
      {tag && (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-1.5 text-[11.5px] leading-5 text-muted-foreground">
          {triage?.action === "issue" ? <Flag aria-hidden="true" className="size-3" /> : <Check aria-hidden="true" className="size-3" />}
          <span className="@max-[479px]:sr-only">{tag}</span>
        </span>
      )}
      {detail && <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none", expanded && "rotate-180")} />}
    </>
  );
  const rowClass = "flex min-h-10 w-full items-center gap-3 rounded-[8px] px-2 py-1.5 text-left";
  return (
    <li data-su-eval-case={c.id} className="border-b border-border last:border-b-0">
      {detail ? (
        <button type="button" data-su-eval-row={c.id} aria-expanded={expanded} aria-controls={region} onClick={onToggle} className={cn(rowClass, "transition-colors hover:bg-muted/50", focusRing)}>
          {inner}
        </button>
      ) : (
        <div data-su-eval-row={c.id} tabIndex={-1} className={cn(rowClass, "outline-none")}>
          {inner}
        </div>
      )}
      {detail && (
        <Fold open={expanded} ms={260}>
          <div id={region} role="region" aria-label={c.title} className="px-2 pb-4 pt-1">
            <Drilldown c={c} result={result!} suite={suite} />
            {onTriage && <div className="mt-3 flex flex-wrap items-center gap-2">
              {triage && !triage.pending ? (
                <>
                  <span className="text-[12.5px] leading-5 text-muted-foreground">
                    {triage.action === "issue" ? `Filed ${triage.key ?? "an issue"}${simulated ? " (simulated)" : ""}.` : `Marked as intended${simulated ? " (simulated)" : ""}.`}
                  </span>
                  <Button size="xs" variant="secondary" icon={<Undo2 />} data-su-eval-undo={c.id} onClick={onUndo}>
                    Undo
                  </Button>
                </>
              ) : (
                <>
                  <Button size="xs" variant="secondary" icon={<Check />} data-su-eval-triage={c.id} loading={triage?.pending && triage.action === "expected"} onClick={() => !triage?.pending && onTriage("expected")}>
                    Accept as intended
                  </Button>
                  <Button size="xs" variant="secondary" icon={<Flag />} loading={triage?.pending && triage.action === "issue"} onClick={() => !triage?.pending && onTriage("issue")}>
                    File an issue
                  </Button>
                </>
              )}
            </div>}
          </div>
        </Fold>
      )}
    </li>
  );
}

function Drilldown({ c, result, suite }: { c: EvalCase; result: EvalCaseResult; suite: EvalSuiteData }) {
  const diff = useMemo(() => (c.baselineOutput && result.output ? wordDiff(c.baselineOutput, result.output) : null), [c.baselineOutput, result.output]);
  const rubric = suite.rubric ?? [];
  const label = "text-[11.5px] font-medium uppercase tracking-[0.04em] text-muted-foreground";
  const block = (title: string, children: ReactNode) => (
    <div className="grid gap-1 @min-[560px]:grid-cols-[96px_1fr] @min-[560px]:gap-3">
      <p className={cn(label, "@min-[560px]:pt-0.5")}>{title}</p>
      <div className="min-w-0 text-[13px] leading-5 [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
  return (
    <div className="flex flex-col gap-3">
      {block("Input", c.input)}
      {c.expected && block("Expected", c.expected)}
      <div className="grid overflow-hidden rounded-[10px] shadow-[0_0_0_1px_var(--border)] @min-[560px]:grid-cols-2">
        <div className="min-w-0 px-3 py-2.5">
          <p className={label}>
            {suite.baseline.version} · {c.baseline === "pass" ? "passed" : "failed"}
          </p>
          <p className="mt-1 text-[13px] leading-5 [overflow-wrap:anywhere]">
            {diff
              ? diff
                  .filter((d) => d.type !== "add")
                  .map((d, i) =>
                    d.type === "del" ? (
                      <del key={i} className="rounded-[3px] bg-red-500/12 text-red-800 decoration-red-700/40 dark:bg-red-400/15 dark:text-red-300">
                        <span className="sr-only">Removed: </span>
                        {d.text}
                      </del>
                    ) : (
                      <span key={i}>{d.text}</span>
                    ),
                  )
              : (c.baselineOutput ?? "No output recorded.")}
          </p>
        </div>
        <div className="min-w-0 border-t border-border px-3 py-2.5 @min-[560px]:border-l @min-[560px]:border-t-0">
          <p className={label}>
            {suite.candidate.version} · {result.outcome === "pass" ? "passed" : result.outcome === "fail" ? "failed" : "error"}
          </p>
          <p className="mt-1 text-[13px] leading-5 [overflow-wrap:anywhere]">
            {result.outcome === "error"
              ? (result.error ?? "No output.")
              : diff
                ? diff
                    .filter((d) => d.type !== "del")
                    .map((d, i) =>
                      d.type === "add" ? (
                        <ins key={i} className="rounded-[3px] bg-emerald-500/15 text-emerald-800 no-underline dark:bg-emerald-400/15 dark:text-emerald-300">
                          <span className="sr-only">Added: </span>
                          {d.text}
                        </ins>
                      ) : (
                        <span key={i}>{d.text}</span>
                      ),
                    )
                : (result.output ?? "No output.")}
          </p>
        </div>
      </div>
      {rubric.length > 0 && result.scores && (
        <div className="grid gap-1 @min-[560px]:grid-cols-[96px_1fr] @min-[560px]:gap-3">
          <p className={cn(label, "@min-[560px]:pt-0.5")}>Rubric</p>
          <ul className="flex flex-col gap-1.5">
            {rubric.map((r, i) => {
              const now = result.scores?.[i] ?? 0;
              const was = c.baselineScores?.[i];
              const d = was === undefined ? 0 : now - was;
              return (
                <li key={r} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-[12.5px] leading-5 @min-[480px]:grid-cols-[90px_1fr_auto]">
                  <span>{r}</span>
                  <span className="col-span-2 row-start-2 @min-[480px]:col-span-1 @min-[480px]:col-start-2 @min-[480px]:row-start-1">
                    <span className="relative block h-1.5 rounded-full bg-muted">
                      <span className={cn("absolute inset-0 rounded-full", d < 0 ? "bg-red-600 dark:bg-red-400" : "bg-foreground/50")} style={{ clipPath: `inset(0 ${100 - (now / 5) * 100}% 0 0 round 999px)` }} />
                      {was !== undefined && <span className="absolute -top-0.5 h-2.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground/60" style={{ left: `${(was / 5) * 100}%` }} />}
                    </span>
                  </span>
                  <span className="col-start-2 row-start-1 tabular-nums text-muted-foreground @min-[480px]:col-start-3">
                    {now}/5
                    {was !== undefined && d !== 0 && <span className={cn("ml-1", d > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>{d > 0 ? `+${d}` : `−${Math.abs(d)}`}</span>}
                    <span className="sr-only">{was !== undefined ? `, ${suite.baseline.version} scored ${was}` : ""}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {result.rationale && block(suite.judge.name, <span className="text-muted-foreground">{result.rationale}</span>)}
    </div>
  );
}
