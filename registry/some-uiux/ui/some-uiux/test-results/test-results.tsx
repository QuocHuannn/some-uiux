"use client";
/** @registry name="test-results" type="ui" title="Test Results" description="A test run by file: a summary and a bar of passed, failed and skipped, failing files open with their errors, slow tests marked, live progress while it runs, and Re-run per test, file or run." */
// Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) apps/v4/examples/radix/test-results-suites.tsx @4057453.

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Fold, MotionStyle, usePlay } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type TestStatus = "passed" | "failed" | "skipped" | "running" | "queued";

export interface TestCase {
  /** Default: the name. Must be unique in its suite. */
  id?: string;
  name: string;
  status: TestStatus;
  durationMs?: number;
  /** The failure: message and stack as printed. */
  error?: string;
}

export interface TestSuite {
  /** Default: the name. */
  id?: string;
  /** Usually the test file, e.g. `tests/billing/proration.test.ts`. */
  name: string;
  tests: TestCase[];
}

/** What a Re-run button asks for: the run (only its failed tests when it had failures), one suite, or one test in a suite. */
export type TestRerunTarget = { kind: "all"; failedOnly: boolean } | { kind: "suite"; suite: TestSuite } | { kind: "test"; suite: TestSuite; test: TestCase };

export interface TestResultsProps {
  suites: TestSuite[];
  /** Heading. Default "Tests". */
  title?: string;
  /** The command that ran, shown in mono under the title. */
  command?: string;
  /** Wall time of the run. Default: the sum of test durations. */
  durationMs?: number;
  /** Tests slower than this get an amber time and the word "slow". Default 1000 ms; 0 turns it off. */
  slowMs?: number;
  /** Shows Re-run on the run, on each suite and on failed tests. */
  onRerun?: (target: TestRerunTarget) => void;
  /** Replaces the plain error text of a failed test, e.g. with a Stack Trace. */
  renderError?: (test: TestCase, suite: TestSuite) => ReactNode;
  /** Suites open on first render. Default: those with a failure. */
  defaultOpen?: string[];
  /** "all" or "failed". Default "all". */
  defaultFilter?: "all" | "failed";
  /** Shown when there are no suites. */
  empty?: ReactNode;
  className?: string;
}

interface Counts {
  passed: number;
  failed: number;
  skipped: number;
  running: number;
  queued: number;
  total: number;
  ms: number;
}

/** Counts by status and the summed duration. */
export function countTests(tests: TestCase[]): Counts {
  const c: Counts = { passed: 0, failed: 0, skipped: 0, running: 0, queued: 0, total: tests.length, ms: 0 };
  for (const t of tests) {
    c[t.status]++;
    c.ms += t.durationMs ?? 0;
  }
  return c;
}

/** 412 -> "412 ms", 2712 -> "2.7 s", 74000 -> "1 m 14 s". */
export function formatDuration(ms: number): string {
  const v = Math.max(0, ms);
  if (v < 1000) return `${Math.round(v)} ms`;
  if (v < 60_000) return `${(v / 1000).toFixed(1)} s`;
  return `${Math.floor(v / 60_000)} m ${Math.round((v % 60_000) / 1000)} s`;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const INK: Record<TestStatus, string> = {
  passed: "text-emerald-700 dark:text-emerald-400",
  failed: "text-red-700 dark:text-red-400",
  skipped: "text-muted-foreground",
  running: "text-foreground",
  queued: "text-muted-foreground",
};
const WORD: Record<TestStatus, string> = { passed: "Passed", failed: "Failed", skipped: "Skipped", running: "Running", queued: "Queued" };

function StatusIcon({ status }: { status: TestStatus }) {
  const play = usePlay(status, (prev, next) => (prev === next ? undefined : next === "passed" ? "draw" : next === "failed" ? "shake" : undefined));
  return (
    <span key={status} data-su-m={play} role="img" aria-label={WORD[status]} className={cn("flex size-4 flex-none items-center justify-center", INK[status])}>
      {status === "running" ? (
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 animate-spin motion-reduce:animate-none">
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
          <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      ) : (
        <svg {...S} className="size-4">
          {status === "passed" && <path d="m3.75 8.4 2.75 2.75 5.75-6.4" pathLength={1} className="su-m-stroke" />}
          {status === "failed" && <path d="m4.5 4.5 7 7m0-7-7 7" pathLength={1} className="su-m-stroke" />}
          {status === "skipped" && (
            <>
              <circle cx="8" cy="8" r="5.5" strokeDasharray="2.2 2.2" />
              <path d="M5.75 8h4.5" />
            </>
          )}
          {status === "queued" && <circle cx="8" cy="8" r="5.5" strokeOpacity=".6" />}
        </svg>
      )}
    </span>
  );
}

const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} strokeWidth={1.5} className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-inout) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 4 4 4-4 4" />
  </svg>
);

/** The bar: one segment per status, in proportion. */
function Bar({ c }: { c: Counts }) {
  const parts: [keyof Counts, string][] = [
    ["passed", "bg-emerald-500"],
    ["failed", "bg-red-500"],
    ["skipped", "bg-foreground/25"],
    ["running", "bg-sky-500/70"],
  ];
  return (
    <div aria-hidden="true" className="flex h-1.5 w-full gap-px overflow-hidden rounded-full bg-foreground/[0.08]">
      {c.total > 0 &&
        parts.map(([k, color]) =>
          c[k] > 0 ? <span key={k} className={cn("h-full transition-[flex-grow] duration-(--su-dur) ease-(--su-ease-out) first:rounded-l-full last:rounded-r-full motion-reduce:transition-none", color)} style={{ flexGrow: c[k], flexBasis: 0 }} /> : null,
        )}
      {c.queued > 0 && <span className="h-full" style={{ flexGrow: c.queued, flexBasis: 0 }} />}
    </div>
  );
}

/**
 * Items with a "·" between them that never starts a line: each dot sits in the gap left of its item, and the row is
 * shifted left by one gap and clipped, so the dot of an item that wraps to a new line falls outside.
 */
function DotList({ items, className }: { items: ReactNode[]; className?: string }) {
  return (
    <span className={cn("block overflow-hidden", className)}>
      <span className="-ml-4 flex flex-wrap gap-y-0.5">
        {items.map((it, i) => (
          <span key={i} className="relative pl-4 before:absolute before:left-[0.3rem] before:text-muted-foreground before:content-['·']">
            {it}
          </span>
        ))}
      </span>
    </span>
  );
}

function Summary({ c, ms }: { c: Counts; ms?: number }) {
  const done = c.passed + c.failed + c.skipped;
  const active = c.running + c.queued > 0;
  const bits: ReactNode[] = [];
  if (active) bits.push(<span key="p" className="font-medium text-foreground">{`${done} of ${c.total} done`}</span>);
  if (c.failed) bits.push(<span key="f" className="font-medium text-red-700 dark:text-red-400">{c.failed} failed</span>);
  if (c.passed) bits.push(<span key="ok" className="text-emerald-700 dark:text-emerald-400">{c.passed} passed</span>);
  if (c.skipped) bits.push(<span key="s">{c.skipped} skipped</span>);
  if (!active && ms !== undefined) bits.push(<span key="t" className="tabular-nums">{formatDuration(ms)}</span>);
  if (!bits.length) bits.push(<span key="n">No tests</span>);
  return (
    <p className="m-0 text-[12.5px] text-muted-foreground">
      <DotList items={bits} />
    </p>
  );
}

const sid = (s: TestSuite) => s.id ?? s.name;
const tid = (t: TestCase) => t.id ?? t.name;

function TestRow({ test, suite, slowMs, onRerun, renderError }: { test: TestCase; suite: TestSuite; slowMs: number; onRerun?: TestResultsProps["onRerun"]; renderError?: TestResultsProps["renderError"] }) {
  const slow = slowMs > 0 && test.durationMs !== undefined && test.durationMs >= slowMs && test.status !== "running";
  const failed = test.status === "failed";
  return (
    <li data-status={test.status} className="py-1">
      <div className="flex min-h-7 items-center gap-2.5 pr-2 pl-9 @[30rem]:pl-10">
        <StatusIcon status={test.status} />
        <span className={cn("min-w-0 flex-1 text-[13px] leading-snug break-words", test.status === "skipped" || test.status === "queued" ? "text-muted-foreground" : "text-foreground")}>{test.name}</span>
        {test.durationMs !== undefined && test.status !== "running" && test.status !== "queued" && (
          <span className={cn("flex-none text-[12px] tabular-nums", slow ? "font-medium text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
            {slow && <span className="mr-1">slow</span>}
            {formatDuration(test.durationMs)}
          </span>
        )}
        {failed && onRerun && (
          <Button variant="secondary" size="xs" aria-label={`Re-run ${test.name}`} onClick={() => onRerun({ kind: "test", suite, test })}>
            Re-run
          </Button>
        )}
      </div>
      {failed && test.error && (
        <div className="mt-1 mr-2 mb-1.5 ml-9 min-w-0 @[30rem]:ml-[3.75rem]">
          {renderError ? (
            renderError(test, suite)
          ) : (
            <div role="group" aria-label={`Error in ${test.name}`} className="overflow-hidden rounded-[8px] bg-red-500/[0.06] ring-1 ring-red-500/15 dark:bg-red-400/[0.08] dark:ring-red-400/20">
              <CodeBlock flush code={test.error} language="text" label="" copy={false} wrapToggle={false} defaultWrap collapseAfter={10} aria-label={`Error output of ${test.name}`} className="[&_pre]:py-2 [&_[data-line]]:px-3" />
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function SuiteRow({ suite, open, onToggle, filter, slowMs, onRerun, renderError }: { suite: TestSuite; open: boolean; onToggle: () => void; filter: "all" | "failed"; slowMs: number; onRerun?: TestResultsProps["onRerun"]; renderError?: TestResultsProps["renderError"] }) {
  const c = countTests(suite.tests);
  const status: TestStatus = c.failed ? "failed" : c.running ? "running" : c.queued === c.total ? "queued" : c.passed ? "passed" : c.skipped ? "skipped" : "queued";
  const tests = filter === "failed" ? suite.tests.filter((t) => t.status === "failed") : suite.tests;
  const id = useId();
  const slash = suite.name.lastIndexOf("/");
  return (
    <li data-status={status}>
      <div className="flex items-center">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={onToggle}
          className={cn("flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-2 pr-2 pl-3 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.03] @[30rem]:pl-4", focusRing, "focus-visible:-outline-offset-2")}
        >
          <Chevron open={open} />
          <StatusIcon status={status} />
          <span className="sr-only">{suite.name}</span>
          <span aria-hidden="true" className="flex min-w-0 flex-1 font-mono text-[12.5px]" title={suite.name}>
            <span className="min-w-0 truncate text-muted-foreground">{suite.name.slice(0, slash + 1)}</span>
            <span className="max-w-full flex-none truncate text-foreground">{suite.name.slice(slash + 1)}</span>
          </span>
          <span className="flex-none text-[12px] text-muted-foreground tabular-nums">
            {c.failed ? <span className="font-medium text-red-700 dark:text-red-400">{c.failed} failed</span> : `${c.passed + c.skipped}/${c.total}`}
          </span>
        </button>
        {onRerun && c.failed > 0 && (
          <Button variant="secondary" size="xs" aria-label={`Re-run ${suite.name}`} onClick={() => onRerun({ kind: "suite", suite })} className="mr-2 flex-none">
            Re-run
          </Button>
        )}
      </div>
      <Fold open={open}>
        <ul id={id} aria-label={`Tests in ${suite.name}`} className="m-0 list-none pb-2 pl-0">
          {tests.length ? tests.map((t) => <TestRow key={tid(t)} test={t} suite={suite} slowMs={slowMs} onRerun={onRerun} renderError={renderError} />) : <li className="py-1 pl-9 text-[12.5px] text-muted-foreground @[30rem]:pl-10">No failed tests in this file.</li>}
        </ul>
      </Fold>
    </li>
  );
}

/** A test run, by file: summary, bar, failing files open with their errors, and Re-run. The block runs nothing; pass the results as they come in. */
export function TestResults({ suites, title = "Tests", command, durationMs, slowMs = 1000, onRerun, renderError, defaultOpen, defaultFilter = "all", empty, className }: TestResultsProps) {
  const all = useMemo(() => countTests(suites.flatMap((s) => s.tests)), [suites]);
  const [filter, setFilter] = useState<"all" | "failed">(defaultFilter);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(defaultOpen ?? suites.filter((s) => s.tests.some((t) => t.status === "failed")).map(sid)));
  // The filter only applies while something fails; otherwise its control is gone, so the list must not stay filtered.
  const effectiveFilter = all.failed ? filter : "all";
  const shown = effectiveFilter === "failed" ? suites.filter((s) => s.tests.some((t) => t.status === "failed")) : suites;
  const active = all.running + all.queued > 0;

  // A suite that starts failing while the run goes on opens by itself, once.
  const opened = useRef(new Set<string>(open));
  useEffect(() => {
    const add = suites.filter((s) => !opened.current.has(sid(s)) && s.tests.some((t) => t.status === "failed")).map(sid);
    if (!add.length) return;
    for (const a of add) opened.current.add(a);
    setOpen((o) => new Set([...o, ...add]));
  }, [suites]);

  // Announce the end of a run (and its start), not every test.
  const [live, setLive] = useState("");
  const was = useRef(active);
  useEffect(() => {
    if (was.current === active) return;
    was.current = active;
    setLive(active ? "Tests running" : `Tests finished: ${all.failed ? `${all.failed} failed, ` : ""}${all.passed} passed${all.skipped ? `, ${all.skipped} skipped` : ""}`);
  }, [active, all.failed, all.passed, all.skipped]);

  const toggle = (id: string) =>
    setOpen((o) => {
      const n = new Set(o);
      if (!n.delete(id)) n.add(id);
      return n;
    });

  return (
    <section data-slot="test-results" aria-label={title} aria-busy={active || undefined} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <header className="flex flex-col gap-2.5 border-b border-border bg-muted/40 px-3 py-3 @[30rem]:px-4">
        <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
          <div className="min-w-[min(100%,14rem)] flex-1">
            <h3 className="m-0 text-[13.5px] font-semibold">{title}</h3>
            {command && <p className="m-0 mt-0.5 truncate font-mono text-[12px] text-muted-foreground" title={command}>{command}</p>}
          </div>
          <div className="flex flex-none items-center gap-2">
            {all.failed > 0 && (
              <SegmentedControl
                aria-label="Show"
                size="sm"
                value={effectiveFilter}
                onValueChange={(v) => setFilter(v as "all" | "failed")}
                options={[
                  { value: "all", label: "All" },
                  { value: "failed", label: `Failed ${all.failed}` },
                ]}
              />
            )}
            {onRerun && (
              <Button variant="secondary" size="sm" disabled={active} onClick={() => onRerun({ kind: "all", failedOnly: all.failed > 0 })}>
                {all.failed && !active ? "Re-run failed" : "Re-run"}
              </Button>
            )}
          </div>
        </div>
        <Bar c={all} />
        <Summary c={all} ms={durationMs ?? (all.ms || undefined)} />
      </header>
      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
      {suites.length === 0 ? (
        <div className="px-4 py-8 text-center text-[13.5px] text-muted-foreground">{empty ?? "No tests have run yet."}</div>
      ) : (
        <ul aria-label={`${title}, by file`} className="m-0 list-none divide-y divide-border p-0">
          {shown.map((s) => (
            <SuiteRow key={sid(s)} suite={s} open={open.has(sid(s))} onToggle={() => toggle(sid(s))} filter={effectiveFilter} slowMs={slowMs} onRerun={onRerun} renderError={renderError} />
          ))}
        </ul>
      )}
    </section>
  );
}
