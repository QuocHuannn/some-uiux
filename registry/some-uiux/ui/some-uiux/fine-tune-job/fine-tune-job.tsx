"use client";
/**
 * Original some-uiux design.
 *
 * FineTuneJob: watch a fine-tune. Status steps, progress with the time left, live training and validation loss,
 * checkpoints with eval scores against the base model, and Deploy or Compare with base when it is done. Failures say
 * why and offer Retry; a running job can be stopped.
 *
 * Pass a new `job` as it changes (polling or a stream); the block only draws it.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Progress } from "@/components/ui/some-uiux/progress";
import { Stepper } from "@/components/ui/some-uiux/stepper";
import { cn } from "@/lib/some-uiux/utils";
import { STAGES, bestCheckpoint, formatWhen, minutes, stageOf, usd, type Checkpoint, type FineTuneJobData, type JobStatus, type LossPoint } from "./fine-tune-job-utils";

export * from "./fine-tune-job-utils";
export { FineTuneForm, type FineTuneFormProps } from "./fine-tune-form";

export interface FineTuneJobProps {
  job: FineTuneJobData;
  /** Adds Stop while it runs. A rejection shows its message. */
  onCancel?: () => Promise<unknown> | void;
  /** Adds Deploy once it succeeded. A rejection shows its message in the dialog. */
  onDeploy?: (checkpointId: string) => Promise<unknown> | void;
  /** Adds Compare with base once it succeeded: open your eval comparison. */
  onCompare?: (checkpointId: string) => void;
  /** Adds Retry after a failure. */
  onRetry?: () => void;
  /** How often training loss is logged, in steps, to lay out the chart before the points arrive. Default: from the points. */
  logEvery?: number;
  className?: string;
}

const STATUS: Record<JobStatus, { label: string; tone: BadgeTone }> = {
  validating: { label: "Validating", tone: "info" },
  queued: { label: "Queued", tone: "neutral" },
  running: { label: "Training", tone: "accent" },
  evaluating: { label: "Evaluating", tone: "info" },
  succeeded: { label: "Ready", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  cancelled: { label: "Stopped", tone: "neutral" },
};

const S = { viewBox: "0 0 16 16", width: 16, height: 16, fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Rocket = () => (
  <svg {...S}>
    <path d="M9.5 10.5 5.5 6.5c1.6-2.8 4-4.3 7.5-4.5-.2 3.5-1.7 5.9-4.5 7.5ZM5.5 6.5H3l1.5-2h3M9.5 10.5V13l2-1.5v-3M4.5 11.5l-1.5 1.5" />
  </svg>
);
const Scale = () => (
  <svg {...S}>
    <path d="M8 2.5v11M4.5 13.5h7M3 5h10M3 5l-1.75 4.5a1.9 1.9 0 0 0 3.5 0L3 5Zm10 0-1.75 4.5a1.9 1.9 0 0 0 3.5 0L13 5Z" />
  </svg>
);
const Stop = () => (
  <svg {...S}>
    <rect x="4" y="4" width="8" height="8" rx="1.5" />
  </svg>
);

/**
 * Chart rows. Validation loss is logged less often than training loss; the line joins its logged points, so the
 * steps between them carry the straight-line value (before the first and after the last there is none).
 */
function withValidationLine(points: LossPoint[]) {
  const known = points.map((p, i) => [i, p.val] as const).filter((k): k is readonly [number, number] => k[1] !== undefined);
  return points.map((p, i) => {
    let val: number | null = p.val ?? null;
    if (val === null) {
      const after = known.findIndex(([j]) => j > i);
      const a = after > 0 ? known[after - 1] : undefined;
      const b = after >= 0 ? known[after] : undefined;
      if (a && b) val = Math.round((a[1] + ((b[1] - a[1]) * (i - a[0])) / (b[0] - a[0])) * 1000) / 1000;
    }
    return { step: String(p.step), train: p.train, val };
  });
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const loss = (v?: number) => (v === undefined ? "—" : v.toFixed(3));

export function FineTuneJob({ job, onCancel, onDeploy, onCompare, onRetry, logEvery, className }: FineTuneJobProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [dialog, setDialog] = useState<null | "deploy" | "cancel">(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deployedHere, setDeployed] = useState<string | undefined>();
  const deployed = deployedHere ?? job.deployedCheckpoint;
  const [announce, setAnnounce] = useState("");
  const lastStatus = useRef(job.status);

  // Say each status change once.
  useEffect(() => {
    if (lastStatus.current === job.status) return;
    lastStatus.current = job.status;
    setAnnounce(job.status === "failed" ? `Failed: ${job.error ?? "the job stopped."}` : job.status === "succeeded" ? `Ready. ${plural(job.checkpoints.length, "checkpoint")} to choose from.` : `${STATUS[job.status].label}.`);
  }, [job.status, job.error, job.checkpoints.length]);

  const best = bestCheckpoint(job.checkpoints);
  const chosen = job.checkpoints.find((c) => c.id === picked) ?? best;
  const stage = stageOf(job);
  const running = job.status === "running";
  const active = job.status === "validating" || job.status === "queued" || running || job.status === "evaluating";
  const done = job.status === "succeeded";
  const epoch = Math.min(job.epochs, Math.floor((job.step / Math.max(1, job.totalSteps)) * job.epochs) + 1);

  const gap = logEvery ?? (job.loss.length > 1 ? job.loss[1]!.step - job.loss[0]!.step : 10);
  const slots = Math.max(2, Math.ceil(job.totalSteps / Math.max(1, gap)) + 1);
  const chartData = useMemo(() => withValidationLine(job.loss), [job.loss]);
  const hasVal = job.loss.some((p) => p.val !== undefined);

  const run = async (fn: () => Promise<unknown> | void, after: () => void) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      after();
      setDialog(null);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "That did not work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const steps = STAGES.map((title, i) => ({ id: title, title, status: stage.failed && i === stage.index ? ("error" as const) : undefined }));

  return (
    <div className={cn("@container/fj relative flex min-w-0 flex-col overflow-hidden rounded-[14px] border bg-card text-foreground", className)}>
      <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border-b px-3.5 py-2.5">
        <h2 className="m-0 min-w-0 truncate font-mono text-[13.5px] font-semibold tracking-tight">{job.model}</h2>
        <Badge size="sm" tone={STATUS[job.status].tone} dot>
          {STATUS[job.status].label}
        </Badge>
        <span className="flex-1" />
        <span className="flex flex-wrap items-center gap-1.5">
          {active && onCancel ? (
            <Button variant="ghost" size="sm" icon={<Stop />} onClick={() => setDialog("cancel")}>
              Stop
            </Button>
          ) : null}
          {job.status === "failed" && onRetry ? (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Retry
            </Button>
          ) : null}
          {done && onCompare && chosen ? (
            <Button variant="secondary" size="sm" icon={<Scale />} onClick={() => onCompare(chosen.id)}>
              Compare with base
            </Button>
          ) : null}
          {done && onDeploy && chosen ? (
            <Button size="sm" icon={<Rocket />} disabled={deployed === chosen.id} onClick={() => setDialog("deploy")}>
              {deployed === chosen.id ? "Deployed" : `Deploy epoch ${chosen.epoch}`}
            </Button>
          ) : null}
        </span>
      </div>

      <div className="flex flex-col gap-4 px-4 py-4">
        <Stepper steps={steps} current={stage.index} size="sm" aria-label="Job stages" />

        <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12.5px] @2xl/fj:grid-cols-4">
          {[
            ["Base model", job.baseModel],
            ["Training data", job.dataset],
            ["Epochs", String(job.epochs)],
            [done || job.status === "failed" || job.status === "cancelled" ? "Cost" : "Estimated cost", job.costUsd !== undefined ? usd(job.costUsd) : job.estimatedCostUsd !== undefined ? usd(job.estimatedCostUsd) : "—"],
          ].map(([k, v]) => (
            <div key={k} className="flex min-w-0 flex-col">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="m-0 truncate tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>

        {running || job.status === "evaluating" ? (
          <div className="flex flex-col gap-1.5">
            <Progress aria-label="Training progress" value={job.step} max={job.totalSteps} valueLabel="none" tone="accent" size="sm" />
            <p className="m-0 flex flex-wrap gap-x-2 text-[12.5px] text-muted-foreground tabular-nums">
              <span>
                Step {job.step.toLocaleString("en-US")} of {job.totalSteps.toLocaleString("en-US")}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Epoch {epoch} of {job.epochs}
              </span>
              {running && job.etaMinutes !== undefined ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>about {minutes(job.etaMinutes)} left</span>
                </>
              ) : null}
              {job.status === "evaluating" ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>scoring checkpoints on the eval set</span>
                </>
              ) : null}
            </p>
          </div>
        ) : null}
        {job.status === "validating" || job.status === "queued" ? (
          <p className="m-0 text-[12.5px] text-muted-foreground">{job.status === "validating" ? "Checking every row of the training data before anything is charged." : "Waiting for a training slot. Training starts on its own."}</p>
        ) : null}
        {job.status === "failed" ? (
          <div role="alert" className="rounded-[12px] border border-red-500/30 bg-red-500/[0.06] px-3.5 py-2.5 text-[13px] dark:bg-red-400/[0.08]">
            <p className="m-0 font-medium text-red-700 dark:text-red-300">The job failed{job.step ? ` at step ${job.step.toLocaleString("en-US")}` : ""}.</p>
            <p className="m-0 mt-0.5 text-foreground/85">{job.error ?? "No reason was given."}</p>
            {job.checkpoints.length ? <p className="m-0 mt-0.5 text-muted-foreground">{plural(job.checkpoints.length, "checkpoint")} made before it stopped can still be used.</p> : null}
          </div>
        ) : null}
        {job.status === "cancelled" ? <p className="m-0 text-[12.5px] text-muted-foreground">Stopped at step {job.step.toLocaleString("en-US")}. Checkpoints made so far are kept.</p> : null}

        <section aria-labelledby={`${job.id}-loss`} className="rounded-[12px] border px-3.5 pt-3 pb-2">
          <div className="mb-1 flex flex-wrap items-baseline gap-x-3">
            <h3 id={`${job.id}-loss`} className="m-0 text-[13px] font-semibold">
              Loss
            </h3>
            <span className="text-[12px] text-muted-foreground">By training step. Lower is better; validation loss rising while training loss falls means it is memorising.</span>
          </div>
          {chartData.length ? (
            <Chart
              type="line"
              label="Training and validation loss by step"
              data={chartData}
              x="step"
              series={[{ key: "train", label: "Training" }, ...(hasVal ? [{ key: "val", label: "Validation", dashed: true }] : [])]}
              height={190}
              curve="linear"
              slots={running ? slots : undefined}
              endDot={running}
              format={(v) => v.toFixed(2)}
              formatX={(x) => Number(x).toLocaleString("en-US")}
            />
          ) : (
            <p className="m-0 grid h-[190px] place-items-center text-[12.5px] text-muted-foreground">The curves start with the first training step.</p>
          )}
        </section>

        <section aria-labelledby={`${job.id}-cp`} className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h3 id={`${job.id}-cp`} className="m-0 text-[13px] font-semibold">
              Checkpoints
            </h3>
            {job.baseScore !== undefined ? <span className="text-[12px] text-muted-foreground tabular-nums">Base model scores {job.baseScore.toFixed(2)}</span> : null}
          </div>
          {job.checkpoints.length ? (
            <div className="relative overflow-x-auto rounded-[12px] border">
              <table className="w-full min-w-[34rem] border-separate border-spacing-0 text-[13px]">
                <caption className="sr-only">Checkpoints, one per epoch{done && onDeploy ? "; choose the one to deploy" : ""}</caption>
                <thead>
                  <tr className="text-left text-[12px] text-muted-foreground">
                    {done && onDeploy ? (
                      <th scope="col" className="w-10 border-b py-2 pl-3.5 font-medium">
                        <span className="sr-only">Deploy</span>
                      </th>
                    ) : null}
                    <th scope="col" className="border-b px-3 py-2 font-medium">
                      Epoch
                    </th>
                    <th scope="col" className="border-b px-3 py-2 text-right font-medium">
                      Step
                    </th>
                    <th scope="col" className="border-b px-3 py-2 text-right font-medium">
                      Training loss
                    </th>
                    <th scope="col" className="border-b px-3 py-2 text-right font-medium">
                      Validation loss
                    </th>
                    <th scope="col" className="border-b px-3 py-2 text-right font-medium">
                      Eval score
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {job.checkpoints.map((c) => (
                    <CheckpointRow key={c.id} c={c} best={c.id === best?.id} deployed={c.id === deployed} pickable={done && !!onDeploy} picked={c.id === chosen?.id} onPick={() => setPicked(c.id)} baseScore={job.baseScore} jobId={job.id} />
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="m-0 rounded-[12px] border border-dashed px-3.5 py-4 text-center text-[12.5px] text-muted-foreground">A checkpoint is saved at the end of every epoch.</p>
          )}
        </section>
        <p className="m-0 text-[12px] text-muted-foreground">
          Started {formatWhen(job.createdAt)} · job <span className="font-mono">{job.id}</span>
        </p>
      </div>

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announce}
      </div>

      <Dialog
        open={dialog === "deploy" && !!chosen}
        onOpenChange={(o) => !o && !busy && (setDialog(null), setError(null))}
        size="sm"
        sheet
        title={`Deploy epoch ${chosen?.epoch ?? ""}?`}
        description={`Requests to ${job.model} are answered by this checkpoint from now on.`}
        footer={
          <>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              data-autofocus=""
              loading={busy}
              icon={<Rocket />}
              onClick={() =>
                chosen &&
                run(
                  () => onDeploy?.(chosen.id),
                  () => {
                    setDeployed(chosen.id);
                    setAnnounce(`Deployed epoch ${chosen.epoch}.`);
                  },
                )
              }
            >
              Deploy
            </Button>
          </>
        }
      >
        {chosen ? (
          <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 pb-2 text-[12.5px]">
            <dt className="text-muted-foreground">Checkpoint</dt>
            <dd className="m-0 tabular-nums">
              Epoch {chosen.epoch}, step {chosen.step.toLocaleString("en-US")}
            </dd>
            <dt className="text-muted-foreground">Validation loss</dt>
            <dd className="m-0 tabular-nums">{loss(chosen.valLoss)}</dd>
            {chosen.evalScore !== undefined ? (
              <>
                <dt className="text-muted-foreground">Eval score</dt>
                <dd className="m-0 tabular-nums">
                  {chosen.evalScore.toFixed(2)}
                  {job.baseScore !== undefined ? <span className="text-muted-foreground"> (base {job.baseScore.toFixed(2)})</span> : null}
                </dd>
              </>
            ) : null}
            {error ? (
              <dd role="alert" className="col-span-2 m-0 pt-1 text-red-700 dark:text-red-300">
                {error}
              </dd>
            ) : null}
          </dl>
        ) : null}
      </Dialog>
      <Dialog
        open={dialog === "cancel"}
        onOpenChange={(o) => !o && !busy && (setDialog(null), setError(null))}
        size="sm"
        sheet
        title="Stop training?"
        description="Checkpoints made so far are kept. You pay for the steps that ran."
        footer={
          <>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => setDialog(null)}>
              Keep training
            </Button>
            <Button variant="destructive" size="sm" data-autofocus="" loading={busy} onClick={() => run(() => onCancel?.(), () => setAnnounce("Stopped."))}>
              Stop
            </Button>
          </>
        }
      >
        {error ? (
          <p role="alert" className="m-0 pb-2 text-[12.5px] text-red-700 dark:text-red-300">
            {error}
          </p>
        ) : null}
      </Dialog>
    </div>
  );
}

function CheckpointRow({ c, best, deployed, pickable, picked, onPick, baseScore, jobId }: { c: Checkpoint; best: boolean; deployed: boolean; pickable: boolean; picked: boolean; onPick: () => void; baseScore?: number; jobId: string }) {
  const diff = c.evalScore !== undefined && baseScore !== undefined ? c.evalScore - baseScore : undefined;
  return (
    <tr className={cn(pickable && "cursor-pointer hover:bg-muted/35", picked && pickable && "bg-muted/60")} onClick={pickable ? onPick : undefined}>
      {pickable ? (
        <td className="border-b py-2 pl-3.5">
          <input type="radio" name={`${jobId}-cp`} aria-label={`Epoch ${c.epoch}`} checked={picked} onChange={onPick} className="size-4 cursor-pointer accent-[color:var(--su-accent,var(--primary))]" />
        </td>
      ) : null}
      <td className="border-b px-3 py-2">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="tabular-nums">{c.epoch}</span>
          {best ? (
            <Badge size="sm" tone="success">
              Best
            </Badge>
          ) : null}
          {deployed ? (
            <Badge size="sm" tone="accent" dot>
              Deployed
            </Badge>
          ) : null}
        </span>
      </td>
      <td className="border-b px-3 py-2 text-right tabular-nums">{c.step.toLocaleString("en-US")}</td>
      <td className="border-b px-3 py-2 text-right tabular-nums">{loss(c.trainLoss)}</td>
      <td className="border-b px-3 py-2 text-right tabular-nums">{loss(c.valLoss)}</td>
      <td className="border-b px-3 py-2 text-right tabular-nums">
        {c.evalScore !== undefined ? c.evalScore.toFixed(2) : "—"}
        {diff !== undefined ? (
          <span className={cn("ml-1.5 text-[12px]", diff >= 0 ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}>
            {diff >= 0 ? "+" : "−"}
            {Math.abs(diff).toFixed(2)}
            <span className="sr-only">{diff >= 0 ? " over the base model" : " under the base model"}</span>
          </span>
        ) : null}
      </td>
    </tr>
  );
}
