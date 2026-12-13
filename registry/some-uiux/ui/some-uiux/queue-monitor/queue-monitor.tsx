"use client";
/** @registry name="queue-monitor" type="ui" title="Queue Monitor" description="The job queues behind an agent fleet: four metric cards (backlog, running against the concurrency limit, throughput, oldest wait), then one row per queue with its status, a concurrency bar, backlog, a throughput sparkline and head-of-line wait, and pause, resume and limit override with confirmation." */
/**
 * QueueMonitor: live state of the queues agent jobs run from. Totals on top, then each queue; a queue running at its
 * limit with a backlog reads At capacity, one whose oldest job has waited 5 minutes reads Backed up.
 *
 * Adapted from triggerdotdev/trigger.dev (Apache-2.0, © 2023 Trigger.dev) apps/webapp/app/components/queues/
 * {QueueMetricCards.tsx,QueueControls.tsx,MetricTileChart.tsx,queue-thresholds.ts} @0df2f58. Modified by some-uiux:
 * rewritten on kit parts with SVG sparklines instead of a chart library, status filter, search and sort.
 */
import { useId, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Empty } from "@/components/ui/some-uiux/empty";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { Menu } from "@/components/ui/some-uiux/menu";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { SparkChart } from "@/components/ui/some-uiux/spark-chart/spark-chart";
import { cn } from "@/lib/some-uiux/utils";
import { OLDEST_WAIT_WARNING_MS, formatWait, last, needsAttention, overrideValue, queueStatus, sumSeries, type AgentQueue, type QueueStatus } from "./queue-monitor-utils";

export * from "./queue-monitor-utils";

export interface QueueMonitorProps {
  queues: AgentQueue[];
  /** Totals over the same minutes as each queue's throughput, oldest first, for the Backlog and Running cards. */
  trend?: { queued: number[]; running: number[] };
  /** Pause or Resume confirmed. Throw to show the message in the dialog. */
  onPauseChange?: (queue: AgentQueue, paused: boolean) => Promise<void> | void;
  /** Override saved with a new limit, or null to go back to the declared one. */
  onOverride?: (queue: AgentQueue, limit: number | null) => Promise<void> | void;
  /** Label of each sparkline point, oldest first. Default "−29 min" … "now". */
  minuteLabel?: (index: number, count: number) => string;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

type View = "all" | "attention" | "paused";
type Sort = "backlog" | "wait" | "name";

const glyph = (d: string, className = "size-4") => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d={d} />
  </svg>
);
const SEARCH = "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.5 10.5l3 3";
const PAUSE = "M5.5 3.5v9M10.5 3.5v9";
const PLAY = "M5 3.5v9l7-4.5-7-4.5z";
const MORE = "M3.5 8h.01M8 8h.01M12.5 8h.01";
const QUEUE = "M2.5 4.5h11M2.5 8h11M2.5 11.5h7";
const ERROR = "text-[12.5px] text-red-600 dark:text-red-400";

const STATUS: Record<QueueStatus, { label: string; className: string }> = {
  running: { label: "Running", className: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" },
  idle: { label: "Idle", className: "bg-muted text-muted-foreground" },
  paused: { label: "Paused", className: "bg-muted text-foreground" },
  capacity: { label: "At capacity", className: "bg-amber-500/15 text-amber-800 dark:text-amber-300" },
  "backed-up": { label: "Backed up", className: "bg-red-500/12 text-red-700 dark:text-red-400" },
};

const defaultMinute = (i: number, n: number) => (i === n - 1 ? "now" : `−${n - 1 - i} min`);

function Metric({ label, value, note, tone, children }: { label: string; value: ReactNode; note?: ReactNode; tone?: "warning"; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border bg-card px-3.5 pt-3 pb-2.5">
      <p className="text-[12.5px] text-muted-foreground">{label}</p>
      <p className={cn("text-[20px] leading-7 font-semibold tracking-tight tabular-nums", tone === "warning" && "text-amber-700 dark:text-amber-400")}>{value}</p>
      {note && <p className="truncate text-[12px] text-muted-foreground">{note}</p>}
      {children && <div className="mt-auto pt-1">{children}</div>}
    </div>
  );
}

function OverrideDialog({ open, onClose, queue, onSubmit }: { open: boolean; onClose: () => void; queue: AgentQueue; onSubmit: (limit: number | null) => Promise<void> }) {
  const uid = useId();
  const base = queue.baseLimit !== undefined ? queue.baseLimit : queue.limit;
  const overridden = queue.baseLimit !== undefined && queue.limit !== queue.baseLimit;
  const [mode, setMode] = useState<"absolute" | "percent">("absolute");
  const [value, setValue] = useState<number | null>(queue.limit);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = value != null ? overrideValue(mode, value, base) : null;
  const invalid = mode === "absolute" ? !(value != null && value >= 1 && Number.isInteger(value)) : !(value != null && value >= 1 && value <= 100);
  const submit = async (limit: number | null) => {
    setBusy(true);
    setError(null);
    try {
      await onSubmit(limit);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The limit could not be changed.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => !o && !busy && onClose()}
      title={overridden ? `Edit the ${queue.name} override` : `Override the ${queue.name} limit`}
      description={`How many jobs may run at once until you reset it. ${base != null ? `Declared limit: ${base}.` : "No limit is declared."}`}
      footer={
        <>
          {overridden && (
            <Button size="sm" variant="ghost" disabled={busy} className="mr-auto" onClick={() => void submit(null)}>
              Reset to {base ?? "none"}
            </Button>
          )}
          <Button size="sm" variant="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form={`${uid}-f`} loading={busy}>
            {overridden ? "Update override" : "Override limit"}
          </Button>
        </>
      }
    >
      <form
        id={`${uid}-f`}
        noValidate
        className="flex flex-col gap-3 pb-2"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!invalid && next != null) void submit(next);
        }}
      >
        {base != null && (
          <SegmentedControl
            size="sm"
            aria-label="Set the limit as"
            value={mode}
            onValueChange={(v) => {
              setMode(v as "absolute" | "percent");
              setValue(v === "percent" ? 100 : queue.limit);
            }}
            options={[
              { value: "absolute", label: "Number" },
              { value: "percent", label: "Percent" },
            ]}
            className="self-start"
          />
        )}
        <Field
          label={mode === "absolute" ? "Jobs at once" : "Share of the declared limit"}
          id={`${uid}-v`}
          error={tried && invalid ? (mode === "absolute" ? "A whole number of 1 or more." : "A percent from 1 to 100.") : null}
          hint={mode === "percent" && next != null ? `${next} at once` : undefined}
        >
          <NumberField id={`${uid}-v`} data-autofocus locale="en-US" min={1} max={mode === "percent" ? 100 : undefined} suffix={mode === "percent" ? "%" : undefined} value={value} onValueChange={setValue} className="w-40" />
        </Field>
        {error && (
          <p role="alert" className={ERROR}>
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}

/** Metric cards and a row per queue with pause, resume and a limit override. */
export function QueueMonitor({
  queues,
  trend,
  onPauseChange,
  onOverride,
  minuteLabel = defaultMinute,
  title = "Queues",
  description = "Where agent jobs wait for a slot. A queue at its limit with a backlog, or whose oldest job has waited 5 minutes, needs a look.",
  className,
}: QueueMonitorProps) {
  const uid = useId();
  const [view, setView] = useState<View>("all");
  const [sort, setSort] = useState<Sort>("backlog");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState<{ kind: "pause" | "override"; id: string; open: boolean; seq: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");

  const total = useMemo(() => {
    const thr = sumSeries(queues.map((q) => q.throughput));
    const limit = queues.every((q) => q.limit != null) ? queues.reduce((s, q) => s + (q.limit ?? 0), 0) : null;
    const oldest = queues.filter((q) => !q.paused && q.oldestWaitMs != null).sort((a, b) => b.oldestWaitMs! - a.oldestWaitMs!)[0];
    return { queued: queues.reduce((s, q) => s + q.queued, 0), running: queues.reduce((s, q) => s + q.running, 0), limit, thr, oldest };
  }, [queues]);

  const counts = { attention: queues.filter(needsAttention).length, paused: queues.filter((q) => q.paused).length };
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return queues
      .filter((x) => (view === "attention" ? needsAttention(x) : view === "paused" ? x.paused : true) && (!q || x.name.toLowerCase().includes(q)))
      .sort((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "wait" ? (b.oldestWaitMs ?? -1) - (a.oldestWaitMs ?? -1) : b.queued - a.queued || a.name.localeCompare(b.name)));
  }, [queues, view, sort, query]);

  const target = dialog ? queues.find((q) => q.id === dialog.id) : undefined;
  const open = (kind: "pause" | "override", id: string) => {
    setError(null);
    setDialog((d) => ({ kind, id, open: true, seq: (d?.seq ?? 0) + 1 }));
  };
  const close = () => setDialog((d) => (d ? { ...d, open: false } : d));

  const pauseChange = async () => {
    if (!target) return;
    setBusy(true);
    setError(null);
    try {
      await onPauseChange?.(target, !target.paused);
      close();
      setAnnounce(`${target.name} ${target.paused ? "resumed" : "paused"}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const points = (s: number[]) => s.map((v, i) => ({ t: minuteLabel(i, s.length), v }));
  const oldestWarn = total.oldest != null && total.oldest.oldestWaitMs! >= OLDEST_WAIT_WARNING_MS;

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container flex flex-col rounded-2xl border bg-card text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <header className="px-4 pt-4 sm:px-5 sm:pt-5">
        <h2 id={`${uid}-title`} className="text-[15px] font-semibold">
          {title}
        </h2>
        {description && <p className="mt-1 max-w-[64ch] text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
      </header>
      <p aria-live="polite" className="sr-only">
        {announce}
      </p>

      <div className="grid grid-cols-2 gap-2 px-4 pt-4 sm:px-5 @[36rem]:grid-cols-4">
        <Metric label="Backlog" value={total.queued.toLocaleString("en-US")} note={`${counts.attention} ${counts.attention === 1 ? "queue needs" : "queues need"} a look`}>
          {trend && <SparkChart type="area" data={points(trend.queued)} x="t" series={[{ key: "v", label: "Jobs waiting" }]} label="Backlog, last 30 minutes" height={28} />}
        </Metric>
        <Metric label="Running" value={total.limit != null ? `${total.running} / ${total.limit}` : total.running} note={total.limit != null ? `${Math.round((total.running / Math.max(1, total.limit)) * 100)}% of all slots` : `${queues.filter((q) => q.limit == null).length} without a limit`}>
          {trend && <SparkChart type="area" data={points(trend.running)} x="t" series={[{ key: "v", label: "Jobs running" }]} label="Running jobs, last 30 minutes" height={28} />}
        </Metric>
        <Metric label="Throughput" value={`${last(total.thr)}/min`} note={`${total.thr.reduce((s, v) => s + v, 0).toLocaleString("en-US")} jobs in ${total.thr.length} min`}>
          {total.thr.length > 0 && <SparkChart type="bar" data={points(total.thr)} x="t" series={[{ key: "v", label: "Jobs finished" }]} label="Jobs finished per minute, last 30 minutes" height={28} format={(v) => `${v}/min`} />}
        </Metric>
        <Metric label="Oldest wait" value={formatWait(total.oldest?.oldestWaitMs ?? null)} tone={oldestWarn ? "warning" : undefined} note={total.oldest ? `in ${total.oldest.name}` : "Nothing waiting"} />
      </div>

      <div className="flex flex-wrap items-center gap-2 px-4 pt-4 pb-3 sm:px-5">
        <SegmentedControl
          size="sm"
          aria-label="Show"
          value={view}
          onValueChange={(v) => setView(v as View)}
          options={[
            { value: "all", label: `All ${queues.length}` },
            { value: "attention", label: `Needs a look ${counts.attention}` },
            { value: "paused", label: `Paused ${counts.paused}` },
          ]}
        />
        <div className="flex w-full items-center gap-2 @[44rem]:ml-auto @[44rem]:w-auto">
          <Input size="sm" type="search" icon={glyph(SEARCH)} aria-label="Search queues" placeholder="Search queues" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-0 flex-1 @[44rem]:w-48 @[44rem]:flex-none" />
          <Select
            size="sm"
            aria-label="Sort by"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            options={[
              { value: "backlog", label: "Largest backlog" },
              { value: "wait", label: "Longest wait" },
              { value: "name", label: "Name" },
            ]}
            className="w-40 flex-none"
          />
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="border-t">
          <Empty
            size="sm"
            className="py-10"
            icon={glyph(QUEUE, "size-5")}
            title={queues.length === 0 ? "No queues yet" : "No queues match"}
            description={queues.length === 0 ? "Queues appear when the first agent job is sent." : view === "attention" ? "Every queue is keeping up." : "Try another name or show all queues."}
          />
        </div>
      ) : (
        <ul aria-label="Queues" className="flex flex-col border-t">
          {shown.map((q) => {
            const st = queueStatus(q);
            const s = STATUS[st];
            const pct = q.limit ? Math.min(100, (q.running / q.limit) * 100) : 0;
            const overridden = q.baseLimit !== undefined && q.limit !== q.baseLimit;
            const waitWarn = !q.paused && q.oldestWaitMs != null && q.oldestWaitMs >= OLDEST_WAIT_WARNING_MS;
            return (
              <li key={q.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b px-4 py-3 last:border-b-0 sm:px-5 @[60rem]:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="truncate font-mono text-[13px] font-medium">{q.name}</span>
                    <span className={cn("rounded-md px-1.5 py-px text-[11.5px] font-medium", s.className)}>{s.label}</span>
                  </p>
                </div>
                <div className="col-start-2 row-start-1 flex items-center gap-1 @[60rem]:col-start-3">
                  <Button size="xs" variant="secondary" icon={glyph(q.paused ? PLAY : PAUSE, "size-3.5")} aria-label={`${q.paused ? "Resume" : "Pause"} ${q.name}`} onClick={() => open("pause", q.id)}>
                    {q.paused ? "Resume" : "Pause"}
                  </Button>
                  <Menu
                    aria-label={`${q.name} actions`}
                    align="end"
                    trigger={<Button variant="ghost" size="sm" aria-label={`${q.name} actions`} icon={glyph(MORE, "size-4 [stroke-width:2.6]")} />}
                    items={[{ id: "override", label: overridden ? "Edit override" : "Override limit" }]}
                    onSelect={() => open("override", q.id)}
                  />
                </div>
                <div className="col-span-2 grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 @[36rem]:grid-cols-[minmax(0,1.3fr)_5.5rem_minmax(0,1fr)_6.5rem] @[60rem]:col-span-1 @[60rem]:col-start-2 @[60rem]:row-start-1">
                  <div className="col-span-3 flex min-w-0 flex-col gap-1 @[36rem]:col-span-1">
                    <span className="text-[12px] text-muted-foreground tabular-nums">
                      <span className="text-[13px] font-medium text-foreground">{q.running}</span> {q.limit != null ? `/ ${q.limit} running` : "running, no limit"}
                      {overridden && <span className="ml-1.5 text-amber-700 dark:text-amber-400">override</span>}
                    </span>
                    <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-full bg-muted">
                      <span className={cn("block h-full rounded-full transition-[width] duration-300 ease-(--su-ease-out) motion-reduce:transition-none", st === "capacity" ? "bg-amber-500 dark:bg-amber-400" : q.paused ? "bg-muted-foreground/40" : "bg-[color:var(--su-accent,var(--primary))]")} style={{ width: `${pct}%` }} />
                    </span>
                  </div>
                  <p className="text-[12px] text-muted-foreground tabular-nums @[36rem]:text-right">
                    <span className="text-[13px] font-medium text-foreground">{q.queued.toLocaleString("en-US")}</span> queued
                  </p>
                  <div className="flex min-w-0 items-center gap-2">
                    <SparkChart type="bar" data={points(q.throughput)} x="t" series={[{ key: "v", label: "Jobs finished" }]} label={`${q.name} jobs finished per minute`} height={22} format={(v) => `${v}/min`} className="min-w-0 flex-1" />
                    <span className="w-12 flex-none text-right text-[12px] text-muted-foreground tabular-nums">{last(q.throughput)}/min</span>
                  </div>
                  <p className={cn("text-right text-[12px] tabular-nums", waitWarn ? "font-medium text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>{q.oldestWaitMs == null ? "nothing waiting" : `oldest ${formatWait(q.oldestWaitMs)}`}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="h-1" />

      {dialog?.kind === "pause" && target && (
        <Dialog
          key={dialog.seq}
          open={dialog.open}
          size="sm"
          onOpenChange={(o) => !o && !busy && close()}
          title={target.paused ? `Resume ${target.name}?` : `Pause ${target.name}?`}
          description={
            target.paused
              ? `Its ${target.queued.toLocaleString("en-US")} waiting ${target.queued === 1 ? "job starts" : "jobs start"} as slots free up, oldest first.`
              : `Running jobs finish; nothing new starts until you resume. New jobs keep queuing (${target.queued.toLocaleString("en-US")} waiting now).`
          }
          footer={
            <>
              <Button size="sm" variant="ghost" disabled={busy} onClick={close}>
                Cancel
              </Button>
              <Button size="sm" variant={target.paused ? "primary" : "destructive"} loading={busy} onClick={() => void pauseChange()}>
                {target.paused ? "Resume queue" : "Pause queue"}
              </Button>
            </>
          }
        >
          {error && (
            <p role="alert" className={cn(ERROR, "pb-2")}>
              {error}
            </p>
          )}
        </Dialog>
      )}
      {dialog?.kind === "override" && target && (
        <OverrideDialog
          key={dialog.seq}
          open={dialog.open}
          onClose={close}
          queue={target}
          onSubmit={async (limit) => {
            await onOverride?.(target, limit);
            close();
            setAnnounce(limit == null ? `${target.name} is back to its declared limit.` : `${target.name} now runs ${limit} at once.`);
          }}
        />
      )}
    </section>
  );
}

export default QueueMonitor;
