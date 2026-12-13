"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useAbortable } from "@/lib/some-uiux/use-abortable";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { AgentLoader } from "@/components/ui/some-uiux/agent-loader/agent-loader";
import {
  CONFIDENCE_LABEL,
  DEFAULT_MIN_CONFIDENCE,
  acceptedChanges,
  applyLabel,
  confidenceOf,
  countDecisions,
  diffTwin,
  diffWords,
  matches,
  normalizeFields,
  percent,
  summaryText,
  type Confidence,
  type Decision,
  type EnrichmentChange,
  type EnrichmentField,
} from "./enrichment-panel-utils";

export * from "./enrichment-panel-utils";

export interface EnrichmentPanelProps {
  /** What the agent proposed. Empty values and repeated keys are dropped and confidence is clamped. A new array replaces the proposals unless a run is in flight. */
  fields?: EnrichmentField[];
  /** Asks the agent. The signal fires on Cancel, on a new run and when the panel unmounts. Without it there is no Find details button. */
  onEnrich?: (signal: AbortSignal) => Promise<EnrichmentField[]>;
  /** Called once per Apply with the accepted changes that differ from the current value. If it throws, the decisions stay and Apply can be pressed again. */
  onApply?: (changes: EnrichmentChange[]) => void | Promise<void>;
  /** Called when Undo opens the rows again. Reverting the write is yours. */
  onUndo?: () => void;
  /** Every accept, reject or cleared decision. */
  onDecide?: (key: string, decision: Decision | undefined) => void;
  /** The record the panel is about. */
  subject?: string;
  /** The heading. Default "Enrich this record". */
  title?: string;
  /** Below this a field is low confidence and shows its caution line. Never accepted for you. Default 0.5. */
  minConfidence?: number;
  className?: string;
}

const METER: Record<Confidence, { bar: string; word: string }> = {
  high: { bar: "bg-emerald-500", word: "text-emerald-700 dark:text-emerald-400" },
  medium: { bar: "bg-amber-500", word: "text-amber-700 dark:text-amber-300" },
  low: { bar: "bg-rose-500", word: "text-rose-600 dark:text-rose-400" },
};

const ACCEPTED =
  "bg-emerald-500/15 text-emerald-800 shadow-[0_0_0_1px_rgb(16_185_129/0.45)] not-disabled:hover:bg-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-200 dark:shadow-[0_0_0_1px_rgb(52_211_153/0.4)] dark:not-disabled:hover:bg-emerald-500/22";
const REJECTED =
  "bg-rose-500/12 text-rose-700 shadow-[0_0_0_1px_rgb(244_63_94/0.4)] not-disabled:hover:bg-rose-500/18 dark:bg-rose-500/15 dark:text-rose-200 dark:shadow-[0_0_0_1px_rgb(251_113_133/0.4)] dark:not-disabled:hover:bg-rose-500/22";

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const CheckIcon = () => (
  <svg {...svg}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const CrossIcon = () => (
  <svg {...svg}>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

const LOOKING_UP = "Looking up industry, size, funding and tools.";
const EMPTY = "No details yet. The agent can look this record up and propose values for you to review.";

/** The loader of a run: Searching, then Reading sources, with the time spent. Mounted once per run. */
function RunLoader({ startedAt }: { startedAt: number }) {
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReading(true), 1200);
    return () => clearTimeout(t);
  }, []);
  return <AgentLoader phase={reading ? "read" : "search"} label={reading ? "Reading sources" : "Searching"} startedAt={startedAt} className="min-h-7" />;
}

function Diff({ field }: { field: EnrichmentField }) {
  if (!field.current || matches(field)) return <>{field.proposed}</>;
  return (
    <>
      {diffWords(field.current, field.proposed).map((seg, i) => (
        <Fragment key={i}>
          {seg.space && " "}
          {seg.kind === "same" ? (
            seg.text
          ) : (
            <span
              className={cn(
                "rounded-[3px] px-[3px] py-px box-decoration-clone",
                seg.kind === "del"
                  ? "bg-rose-500/12 text-rose-700 line-through decoration-rose-600/70 dark:text-rose-200 dark:no-underline"
                  : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200",
              )}
            >
              {seg.text}
            </span>
          )}
        </Fragment>
      ))}
    </>
  );
}

interface RowProps {
  field: EnrichmentField;
  decision: Decision | undefined;
  min: number;
  locked: boolean;
  applied: boolean;
  onDecide: (key: string, d: Decision) => void;
}

function Row({ field, decision, min, locked, applied, onDecide }: RowProps) {
  const level = confidenceOf(field.confidence, min);
  const same = matches(field);
  const sourceText = field.source?.label;
  return (
    <li className="grid grid-cols-1 gap-x-5 gap-y-[9px] border-t px-5 py-[14px] first:border-t-0 @[540px]:grid-cols-[minmax(0,152px)_minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <p className="text-[13px] leading-5 font-semibold">{field.label}</p>
        <div className="mt-0.5 flex items-center gap-2 text-[12.5px] leading-5">
          <span aria-hidden className="h-1.5 w-14 flex-none overflow-hidden rounded-full bg-foreground/10">
            <span className={cn("block h-full rounded-full", METER[level].bar)} style={{ width: `${percent(field.confidence)}%` }} />
          </span>
          <span>
            <span className="sr-only">Confidence </span>
            {percent(field.confidence)}% <span className={METER[level].word}>{CONFIDENCE_LABEL[level]}</span>
          </span>
        </div>
      </div>

      <div className="min-w-0">
        <p className="text-[13px] leading-5 break-words">
          <span className="sr-only">{diffTwin(field)}</span>
          <span aria-hidden>
            <Diff field={field} />
          </span>
          {same && (
            <span aria-hidden className="ml-2 rounded-md bg-muted px-1.5 py-0.5 align-[1px] text-[11.5px] leading-4 text-muted-foreground">
              Matches
            </span>
          )}
        </p>
        {(field.source || field.note) && (
          <p className="mt-0.5 flex flex-wrap items-baseline gap-x-3 text-[12px] leading-[18px] text-muted-foreground">
            {field.source &&
              (field.source.href ? (
                <a href={field.source.href} target="_blank" rel="noopener noreferrer" className="rounded-sm underline decoration-muted-foreground/60 underline-offset-2 hover:text-foreground hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  {sourceText}
                </a>
              ) : (
                <span>{sourceText}</span>
              ))}
            {field.note && <span>{field.note}</span>}
          </p>
        )}
        {level === "low" && !same && <p className="text-[12px] leading-[17px] text-rose-600 dark:text-rose-400">Low confidence: check the source before you accept.</p>}
      </div>

      {!same && (
        <div className="flex items-start justify-start gap-1 @[540px]:justify-end">
          {applied && decision === "accept" ? (
            <Badge tone="success" size="md" className="mt-0.5">
              Applied
            </Badge>
          ) : (
            <>
              <Button
                variant="secondary"
                size="xs"
                icon={<CheckIcon />}
                aria-pressed={decision === "accept"}
                aria-label={`Accept ${field.label}`}
                disabled={locked}
                className={cn("h-[25px] px-2", decision === "accept" && ACCEPTED)}
                onClick={() => onDecide(field.key, "accept")}
              >
                Accept
              </Button>
              <Button
                variant="secondary"
                size="xs"
                icon={<CrossIcon />}
                aria-pressed={decision === "reject"}
                aria-label={`Reject ${field.label}`}
                disabled={locked}
                className={cn("h-[25px] px-2", decision === "reject" && REJECTED)}
                onClick={() => onDecide(field.key, "reject")}
              >
                Reject
              </Button>
            </>
          )}
        </div>
      )}
    </li>
  );
}

/** The review step after an agent looked a record up: each field's value now against the proposal, its source and confidence, and accept or reject. Only what is accepted is handed to `onApply`. */
export function EnrichmentPanel({ fields, onEnrich, onApply, onUndo, onDecide, subject, title = "Enrich this record", minConfidence = DEFAULT_MIN_CONFIDENCE, className }: EnrichmentPanelProps) {
  const ids = useId();
  const [proposals, setProposals] = useState<EnrichmentField[]>(() => normalizeFields(fields));
  const [seen, setSeen] = useState(fields);
  const [decisions, setDecisions] = useState<Record<string, Decision | undefined>>({});
  const [applied, setApplied] = useState<{ count: number } | null>(null);
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [run, setRun] = useState<{ startedAt: number } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const { next: nextSignal, cancel: cancelRun } = useAbortable();
  const call = useRef(0);
  const applyingRef = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // A new `fields` array replaces the proposals, unless a run is in flight.
  if (fields !== seen) {
    setSeen(fields);
    if (!run) {
      setProposals(normalizeFields(fields));
      setDecisions({});
      setApplied(null);
      setApplyError(null);
    }
  }

  const running = run !== null;
  const locked = running || applying || applied !== null;
  const counts = countDecisions(proposals, decisions);
  const changes = acceptedChanges(proposals, decisions);

  const decide = (key: string, d: Decision) => {
    if (locked) return;
    const field = proposals.find((f) => f.key === key);
    if (!field) return;
    const next = decisions[key] === d ? undefined : d;
    setDecisions((cur) => ({ ...cur, [key]: next }));
    setApplyError(null);
    setLive(next ? `${field.label} ${next === "accept" ? "accepted" : "rejected"}.` : `${field.label} decision cleared.`);
    onDecide?.(key, next);
  };

  const decideAll = (d: Decision) => {
    if (locked) return;
    const pending = proposals.filter((f) => !matches(f) && !decisions[f.key]);
    if (!pending.length) return;
    setDecisions((cur) => ({ ...cur, ...Object.fromEntries(pending.map((f) => [f.key, d])) }));
    setApplyError(null);
    setLive(`All pending fields ${d === "accept" ? "accepted" : "rejected"}.`);
    for (const f of pending) onDecide?.(f.key, d);
  };

  const apply = async () => {
    if (locked || applyingRef.current || changes.length === 0) return;
    applyingRef.current = true;
    setApplying(true);
    setApplyError(null);
    try {
      await onApply?.(changes);
    } catch {
      applyingRef.current = false;
      if (!mounted.current) return;
      setApplying(false);
      setApplyError("The changes were not applied.");
      setLive("The changes were not applied.");
      return;
    }
    applyingRef.current = false;
    if (!mounted.current) return;
    setApplying(false);
    setApplied({ count: changes.length });
    setLive(`Applied ${changes.length} ${changes.length === 1 ? "change" : "changes"}.`);
  };

  const undo = () => {
    setApplied(null);
    setLive("Apply undone.");
    onUndo?.();
  };

  const enrich = async () => {
    if (!onEnrich) return;
    const signal = nextSignal();
    const n = ++call.current;
    setRun({ startedAt: Date.now() });
    setRunError(null);
    setLive("The agent is looking the record up.");
    let result: EnrichmentField[] | undefined;
    let message = "";
    try {
      const raw = await onEnrich(signal);
      if (Array.isArray(raw)) result = normalizeFields(raw);
      else message = "The agent's answer could not be read.";
    } catch (e) {
      message = e instanceof Error && e.message ? e.message : "The agent could not finish the lookup.";
    }
    // A late answer (cancelled, run again or unmounted since) is dropped.
    if (!mounted.current || n !== call.current || signal.aborted) return;
    setRun(null);
    if (!result) {
      setRunError(message);
      setLive("The agent could not finish.");
      return;
    }
    setProposals(result);
    setDecisions({});
    setApplied(null);
    setApplyError(null);
    setLive(result.length ? "The agent has proposals to review." : "The agent found nothing to propose.");
  };

  const cancel = () => {
    call.current++;
    cancelRun();
    setRun(null);
    setLive("Run cancelled.");
  };

  const hasRows = proposals.length > 0;

  return (
    <section aria-labelledby={`${ids}-title`} className={cn("@container w-full overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xs", className)}>
      <header className="flex items-start justify-between gap-3 px-5 py-[15px]">
        <div className="min-w-0">
          <h3 id={`${ids}-title`} className="text-[15px] leading-5 font-semibold">
            {title}
          </h3>
          {subject && <p className="text-[12.5px] leading-[18px] text-muted-foreground">{subject}</p>}
        </div>
        <div className="flex flex-none flex-wrap items-center justify-end gap-2">
          {run ? (
            <>
              <RunLoader key={run.startedAt} startedAt={run.startedAt} />
              <Button variant="ghost" size="sm" onClick={cancel}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              {hasRows && !applied && counts.pending > 0 && (
                <>
                  <Button variant="secondary" size="sm" disabled={locked} onClick={() => decideAll("reject")}>
                    Reject all
                  </Button>
                  <Button variant="secondary" size="sm" disabled={locked} onClick={() => decideAll("accept")}>
                    Accept all
                  </Button>
                </>
              )}
              {onEnrich && hasRows && (
                <Button variant="ghost" size="sm" onClick={() => void enrich()}>
                  Run again
                </Button>
              )}
              {onEnrich && !hasRows && !runError && (
                <Button variant="primary" size="sm" onClick={() => void enrich()}>
                  Find details
                </Button>
              )}
            </>
          )}
        </div>
      </header>

      {runError && !run && (
        <div role="alert" className="flex items-center justify-between gap-3 border-t bg-rose-500/8 px-5 py-3 text-[13px] leading-5 text-rose-700 dark:bg-rose-500/12 dark:text-rose-300">
          <p>{runError}</p>
          {onEnrich && (
            <Button variant="secondary" size="sm" className="flex-none" onClick={() => void enrich()}>
              Retry
            </Button>
          )}
        </div>
      )}

      {!hasRows && !runError && (
        <p className="border-t px-5 py-[31px] text-center text-[13px] leading-5 text-muted-foreground">{run ? LOOKING_UP : onEnrich ? EMPTY : "No details to review."}</p>
      )}

      {hasRows && (
        <ul className={cn("border-t transition-opacity duration-[var(--su-dur-fast,120ms)] motion-reduce:transition-none", running && "pointer-events-none opacity-55")} aria-busy={running || undefined}>
          {proposals.map((f) => (
            <Row key={f.key} field={f} decision={decisions[f.key]} min={minConfidence} locked={locked} applied={applied !== null} onDecide={decide} />
          ))}
        </ul>
      )}

      {hasRows && !running && (
        <footer className="flex items-center justify-between gap-3 border-t bg-muted/30 px-5 py-3">
          {applyError ? (
            <p role="alert" className="text-[13px] leading-5 text-rose-600 dark:text-rose-400">
              {applyError}
            </p>
          ) : (
            <p className="text-[12.5px] leading-5 text-muted-foreground">{applied ? `Applied ${applied.count} ${applied.count === 1 ? "change" : "changes"}.` : summaryText(counts)}</p>
          )}
          {applied ? (
            <Button variant="ghost" size="sm" className="flex-none" onClick={undo}>
              Undo
            </Button>
          ) : (
            <Button variant="primary" size="sm" className="flex-none" disabled={changes.length === 0 || applying} loading={applying} onClick={() => void apply()}>
              {applyLabel(changes.length)}
            </Button>
          )}
        </footer>
      )}

      <p role="status" aria-live="polite" className="sr-only">
        {live}
      </p>
    </section>
  );
}

export default EnrichmentPanel;
