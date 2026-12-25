"use client";
/* Deploy Run: one deploy or build run as step cards. Finished steps fold into a stack, the running step stays open with a
   live dither band and its newest log line, a failed step shows the end of its log with the cause marked and the agent's
   fix waiting for approval, and the rest wait in a list. Takes everything from the app; never fetches. */

import { useEffect, useId, useState, type ReactNode } from "react";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { DitherField } from "@/components/ui/some-uiux/blocks/backgrounds/dither-field";
import { Button } from "@/components/ui/some-uiux/button";
import { Fold, MotionStyle, usePlay } from "@/lib/some-uiux/motion";
import type { Actor, ApprovalDecision } from "@/lib/some-uiux/types";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type DeployStepStatus = "pending" | "running" | "done" | "failed" | "skipped";
export type DeployRunStatus = "queued" | "running" | "done" | "failed" | "cancelled";

export interface DeployStep {
  id: string;
  name: string;
  detail?: string;
  status: DeployStepStatus;
  /** Epoch ms. */
  startedAt?: number;
  endedAt?: number;
}

export interface DeployLogLine {
  /** Epoch ms. Shown as an offset from the start of the run. */
  at: number;
  text: string;
  level?: "info" | "warn" | "error";
  step: string;
}

export interface DeployFix {
  id: string;
  title: string;
  summary?: string;
  /** A unified diff: lines starting with "+" or "-" are marked. */
  patch?: string;
  command?: string;
  requestedAt: number;
  decision?: ApprovalDecision;
  decidedAt?: number;
}

export interface DeployRunLabels {
  stepsDone: (n: number) => string;
  live: (time: string) => string;
  queued: string;
  redeploy: string;
  cancel: string;
  logTail: string;
}

export const DEPLOY_RUN_LABELS: DeployRunLabels = {
  stepsDone: (n) => `${n} step${n === 1 ? "" : "s"} done`,
  live: (t) => `Live in ${t}`,
  queued: "Queued",
  redeploy: "Redeploy",
  cancel: "Cancel",
  logTail: "End of the log",
};

export interface DeployRunProps {
  title: ReactNode;
  meta?: ReactNode;
  steps: DeployStep[];
  logs?: DeployLogLine[];
  status: DeployRunStatus;
  fix?: DeployFix;
  agent?: Actor;
  onApproveFix?: (fix: DeployFix) => void;
  onDeclineFix?: (fix: DeployFix) => void;
  onRedeploy?: () => void;
  onCancel?: () => void;
  result?: ReactNode;
  now?: number;
  band?: boolean;
  labels?: Partial<DeployRunLabels>;
  className?: string;
}

/** "1m 18s", "16s". */
export function deployDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}
const offset = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const DEFAULT_AGENT: Actor = { id: "deploy-agent", type: "agent", label: "Deploy agent" };

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function StepGlyph({ status }: { status: DeployStepStatus }) {
  const play = usePlay(status, (_, n) => (n === "done" ? "draw" : n === "failed" ? "shake" : undefined));
  if (status === "running") return <span aria-hidden className="size-4 flex-none animate-spin rounded-full border-[1.75px] border-[color-mix(in_srgb,var(--su-accent,var(--primary))_25%,transparent)] border-t-[var(--su-accent,var(--primary))] motion-reduce:animate-none" />;
  if (status === "pending" || status === "skipped") return <span aria-hidden className={cn("size-4 flex-none rounded-full border-[1.5px] border-[color-mix(in_srgb,var(--foreground)_30%,transparent)] bg-card", status === "skipped" && "border-dashed")} />;
  const ok = status === "done";
  return (
    <span key={status} data-su-m={play} aria-hidden className={cn("grid size-4 flex-none place-items-center rounded-full", ok ? "bg-[#d9f4e8] text-[#13865a] dark:bg-[#11402d] dark:text-[#3fd497]" : "bg-[#fde0e0] text-[#d63030] dark:bg-[#4a1a1a] dark:text-[#ff6b6b]")}>
      <svg {...S} className="su-m-ring size-2.5">
        <path className="su-m-stroke" pathLength={1} strokeDasharray={1} d={ok ? "m3.5 8.5 3 3 6-7" : "m4.5 4.5 7 7m0-7-7 7"} />
      </svg>
    </span>
  );
}

export function DeployRun({ title, meta, steps, logs = [], status, fix, agent = DEFAULT_AGENT, onApproveFix, onDeclineFix, onRedeploy, onCancel, result, now: nowProp, band = true, labels: labelsProp, className }: DeployRunProps) {
  const L = { ...DEPLOY_RUN_LABELS, ...labelsProp };
  const uid = useId();
  const [unfold, setUnfold] = useState(false);

  // The wall clock ticks once a second while running (text only); a replay passes its own.
  const [tick, setTick] = useState<number | null>(null);
  useEffect(() => {
    if (nowProp !== undefined) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setTick(Date.now());
    if (status !== "running") return;
    const t = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [nowProp, status]);
  const now = nowProp ?? tick ?? 0;

  const start = steps.find((s) => s.startedAt !== undefined)?.startedAt;
  const lastEnd = Math.max(0, ...steps.map((s) => s.endedAt ?? 0));
  const end = status === "running" || status === "queued" ? now : lastEnd || now;
  const elapsed = start !== undefined ? Math.max(0, end - start) : 0;

  const openIdx = (() => {
    const r = steps.findIndex((s) => s.status === "running");
    return r >= 0 ? r : steps.findIndex((s) => s.status === "failed");
  })();
  const open = openIdx >= 0 ? steps[openIdx] : undefined;
  const finished = (openIdx >= 0 ? steps.slice(0, openIdx) : steps).filter((s) => s.status === "done" || s.status === "skipped");
  const waiting = openIdx >= 0 ? steps.slice(openIdx + 1) : steps.filter((s) => s.status === "pending");
  const doneCount = steps.filter((s) => s.status === "done").length;
  const top = finished[finished.length - 1];
  const finishedTime = finished.length && start !== undefined ? Math.max(...finished.map((s) => s.endedAt ?? 0)) - start : 0;
  const stepTime = (s: DeployStep) => (s.startedAt !== undefined ? deployDuration((s.endedAt ?? now) - s.startedAt) : "");

  const badge =
    status === "done"
      ? ["Live", "bg-[#dcf5ea] text-[#0f7a50] dark:bg-[#123d2b] dark:text-[#4fdca0]"]
      : status === "failed"
        ? ["Failed", "bg-[#fde3e3] text-[#c42a2a] dark:bg-[#4a1919] dark:text-[#ff7b7b]"]
        : status === "cancelled"
          ? ["Cancelled", "bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] text-muted-foreground"]
          : status === "queued"
            ? [L.queued, "bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)] text-muted-foreground"]
            : ["Running", "bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_14%,transparent)] text-[color-mix(in_srgb,var(--su-accent,var(--primary))_85%,var(--foreground))]"];

  const announce =
    status === "done" ? `${L.live(deployDuration(elapsed))}.` : status === "failed" ? `${open?.name ?? "A step"} failed.` : status === "cancelled" ? "Deploy cancelled." : top ? `${top.name} done. ${open ? `${open.name} running.` : ""}` : "";

  const stepLogs = open ? logs.filter((l) => l.step === open.id) : [];
  const newest = stepLogs[stepLogs.length - 1];
  const tail = stepLogs.slice(-4);
  const lastError = [...tail].reverse().find((l) => l.level === "error");

  return (
    <section aria-labelledby={`${uid}-t`} className={cn("w-full overflow-hidden rounded-[18px] border border-border bg-card text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <MotionStyle />
      <span role="status" className="sr-only">
        {announce}
      </span>
      <header className="px-5 pt-4 pb-4">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 id={`${uid}-t`} className="truncate text-[14.5px] leading-5 font-semibold">
              {title}
            </h3>
            {meta && <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{meta}</p>}
          </div>
          <div className="flex flex-none items-center gap-2 font-mono text-[12px] text-muted-foreground tabular-nums">
            <span aria-label={`${doneCount} of ${steps.length} steps done`}>
              {doneCount}/{steps.length}
            </span>
            {start !== undefined && <span>{deployDuration(elapsed)}</span>}
            <span className={cn("rounded-full px-2 py-0.5 font-sans text-[12.5px] font-medium", badge[1])}>{badge[0]}</span>
          </div>
        </div>
        <div aria-hidden className="mt-3 flex gap-1">
          {steps.map((s) => (
            <span
              key={s.id}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors duration-(--su-dur) motion-reduce:transition-none",
                s.status === "done" ? "bg-[#2fbf86]" : s.status === "failed" ? "bg-[#e5383b]" : s.status === "running" ? "animate-pulse bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_70%,transparent)] motion-reduce:animate-none" : "bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]",
              )}
            />
          ))}
        </div>
      </header>

      <div className="flex flex-col gap-2.5 border-t border-border px-5 pt-4 pb-5">
        {top && (
          <div className="relative">
            {/* Older finished steps peek out as edges behind the top card. */}
            {!unfold && finished.length > 1 && <span aria-hidden className="absolute inset-x-2.5 -top-1.5 h-4 rounded-t-[12px] border border-border bg-card" />}
            {!unfold && finished.length > 2 && <span aria-hidden className="absolute inset-x-1.5 -top-[3px] h-4 rounded-t-[12px] border border-border bg-card" />}
            <button
              type="button"
              aria-expanded={unfold}
              aria-controls={`${uid}-done`}
              onClick={() => setUnfold((v) => !v)}
              className={cn("relative flex h-[38px] w-full items-center gap-2.5 rounded-[12px] border border-border bg-card px-3 text-left text-[13px] transition-colors hover:bg-[color-mix(in_srgb,var(--foreground)_3%,var(--card))]", focusRing)}
            >
              <span key={top.id} className="flex min-w-0 flex-1 items-center gap-2.5 animate-[su-word_var(--su-dur)_var(--su-ease-out)_both] motion-reduce:animate-none">
                <StepGlyph status={top.status} />
                <span className="truncate font-medium">{top.name}</span>
                <span className="font-mono text-[12px] text-muted-foreground">{stepTime(top)}</span>
              </span>
              <span className="flex-none font-mono text-[12px] text-muted-foreground">
                <span className="font-sans">{L.stepsDone(finished.length)}</span> · {deployDuration(finishedTime)}
              </span>
              <svg {...S} strokeWidth={1.5} className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", unfold && "rotate-180")}>
                <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
              </svg>
            </button>
            <Fold open={unfold}>
              <ol id={`${uid}-done`} className="mt-1.5 flex flex-col gap-1 pl-3">
                {[...finished].reverse().map((s) => (
                  <li key={s.id} className="flex items-center gap-2.5 py-1 text-[13px]">
                    <StepGlyph status={s.status} />
                    <span className="min-w-0 flex-1 truncate">{s.name}</span>
                    <span className="font-mono text-[12px] text-muted-foreground">{stepTime(s)}</span>
                  </li>
                ))}
              </ol>
            </Fold>
          </div>
        )}

        {open && (
          <div
            key={open.id}
            className={cn(
              "overflow-hidden rounded-[12px] border animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)_both] motion-reduce:animate-none",
              open.status === "failed" ? "border-[#f5c2c2] bg-[#fff5f5] dark:border-[#5a2323] dark:bg-[#2a1616]" : "border-border bg-card",
            )}
          >
            <div className="flex items-start gap-2.5 px-3 pt-3">
              <span className="mt-0.5">
                <StepGlyph status={open.status} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-medium">{open.name}</p>
                {open.detail && <p className="text-[12.5px] text-muted-foreground">{open.detail}</p>}
              </div>
              <span className="font-mono text-[12px] text-muted-foreground tabular-nums">{stepTime(open)}</span>
            </div>
            {open.status === "running" ? (
              <div className="px-3 pt-2.5 pb-3">
                {band && (
                  <div aria-hidden className="relative h-9 overflow-hidden rounded-[8px] bg-[color-mix(in_srgb,var(--foreground)_3%,var(--card))]">
                    <DitherField shape="waves" color="primary" dot={2} intensity={0.9} follow={false} mask="none" clear={false} className="absolute inset-0" />
                  </div>
                )}
                {newest && start !== undefined && (
                  <p className="mt-2 flex gap-2.5 font-mono text-[12px] text-muted-foreground">
                    <span className="flex-none tabular-nums">{offset(newest.at - start)}</span>
                    <span className="min-w-0 truncate text-foreground/85">{newest.text}</span>
                  </p>
                )}
              </div>
            ) : (
              <div className="px-3 pt-3 pb-3">
                {tail.length > 0 && start !== undefined && (
                  <>
                    <p className="text-[12px] text-muted-foreground">{L.logTail}</p>
                    <ol aria-label={L.logTail} className="mt-1.5 overflow-hidden rounded-[6px] bg-[color-mix(in_srgb,#d63030_6%,var(--card))] py-1 font-mono text-[12px] leading-5 dark:bg-[color-mix(in_srgb,#ff6b6b_6%,var(--card))]">
                      {tail.map((l, i) => {
                        const cause = l === lastError;
                        const d = Math.abs(tail.indexOf(lastError ?? tail[tail.length - 1]) - i);
                        return (
                          <li
                            key={`${l.at}-${i}`}
                            style={{ animationDelay: `${d * 40}ms` }}
                            className={cn("flex gap-2.5 px-2.5 py-0.5 animate-[su-word_var(--su-dur)_var(--su-ease-out)_both] motion-reduce:animate-none", cause && "bg-[#fbd5d5] text-[#b42121] dark:bg-[#4d1c1c] dark:text-[#ff8a8a]")}
                          >
                            <span className={cn("flex-none tabular-nums", cause ? "" : "text-muted-foreground")}>{offset(l.at - start)}</span>
                            <span className="min-w-0 [overflow-wrap:anywhere]">
                              {cause && <span className="sr-only">Cause: </span>}
                              {l.text}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </>
                )}
                {fix && (
                  <ApprovalPrompt
                    className="mt-3"
                    live={false}
                    now={nowProp ?? (tick ?? undefined)}
                    actors={[agent]}
                    approvals={[{ id: fix.id, actor: agent.id, title: fix.title, detail: fix.patch ?? fix.command, requestedAt: fix.requestedAt, decision: fix.decision, decidedAt: fix.decidedAt }]}
                    onDecision={(_, d) => (d === "approved" ? onApproveFix?.(fix) : onDeclineFix?.(fix))}
                    renderDetail={() => <FixDetail fix={fix} />}
                    labels={{ region: `Fix for ${open.name}` }}
                  />
                )}
              </div>
            )}
          </div>
        )}

        {waiting.length > 0 && (
          <ol className="relative mt-1 flex flex-col gap-2 pl-3" aria-label="Waiting steps">
            <span aria-hidden className="absolute top-2 bottom-2 left-[19px] w-px bg-[color-mix(in_srgb,var(--foreground)_14%,transparent)]" />
            {waiting.map((s) => (
              <li key={s.id} className="relative flex items-center gap-2.5 text-[13px] text-muted-foreground">
                <StepGlyph status={s.status === "running" ? "pending" : s.status} />
                {s.name}
              </li>
            ))}
          </ol>
        )}

        {status === "done" && (
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 rounded-[12px] border border-[#bfe9d6] bg-[#e9f8f1] px-3 py-2.5 text-[13px] animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)_both] motion-reduce:animate-none dark:border-[#1f5a40] dark:bg-[#10291e]">
            <StepGlyph status="done" />
            <span className="font-medium text-[#0f6e47] dark:text-[#55dca4]">{L.live(deployDuration(elapsed))}</span>
            {result && <span className="text-muted-foreground">{result}</span>}
          </p>
        )}

        {((status === "running" && onCancel) || ((status === "failed" || status === "cancelled") && onRedeploy)) && (
          <div className="mt-1 flex justify-end">
            {status === "running" ? (
              <Button variant="secondary" size="sm" onClick={onCancel}>
                {L.cancel}
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={onRedeploy}>
                {L.redeploy}
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function FixDetail({ fix }: { fix: DeployFix }) {
  const body = fix.patch ?? fix.command;
  return (
    <div className="mx-4 mb-3">
      {fix.summary && <p className="mb-2.5 text-[13px] leading-5 text-muted-foreground">{fix.summary}</p>}
      {body && (
        <pre dir="ltr" className="overflow-x-auto rounded-lg bg-[color-mix(in_srgb,var(--foreground)_4%,var(--card))] py-1.5 font-mono text-[12px] leading-5">
          {body.split("\n").map((line, i) => {
            const add = fix.patch && line.startsWith("+");
            const del = fix.patch && line.startsWith("-");
            return (
              <span key={i} className={cn("flex px-3", add && "bg-[#dcf3e6] text-[#126b3f] dark:bg-[#14341f] dark:text-[#6fe0a2]", del && "bg-[#fbe1e1] text-[#b02626] dark:bg-[#3b1717] dark:text-[#ff8f8f]")}>
                <span aria-hidden className="w-4 flex-none opacity-70">
                  {add ? "+" : del ? "-" : " "}
                </span>
                {add && <span className="sr-only">Added: </span>}
                {del && <span className="sr-only">Removed: </span>}
                <span className="whitespace-pre">{fix.patch && (add || del || line.startsWith(" ")) ? line.slice(1) : line}</span>
              </span>
            );
          })}
        </pre>
      )}
    </div>
  );
}

export default DeployRun;
