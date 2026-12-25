"use client";
/** @registry name="agent-terminal" type="ui" title="Agent Terminal" description="Shell commands an agent runs, in one list: streaming output, commands waiting for approval, exit codes, long output folded, and Re-run." */

import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { TOKEN_CLASS, tokenize } from "@/components/ui/some-uiux/code-block/code-block-utils";
import { MotionStyle, usePlay } from "@/lib/some-uiux/motion";
import { cn } from "@/lib/some-uiux/utils";

export type TerminalStatus = "pending" | "running" | "done" | "failed" | "denied" | "cancelled";

export interface TerminalCommand {
  id: string;
  command: string;
  status: TerminalStatus;
  /** Why the agent wants to run it, shown above Approve and Deny. */
  reason?: string;
  cwd?: string;
  /** Everything printed so far. */
  output?: string;
  exitCode?: number | null;
  /** ms since epoch. */
  startedAt?: number;
  endedAt?: number;
}

export interface AgentTerminalProps {
  commands: TerminalCommand[];
  onApprove?: (command: TerminalCommand) => void;
  onDeny?: (command: TerminalCommand) => void;
  onStop?: (command: TerminalCommand) => void;
  onRerun?: (command: TerminalCommand) => void;
  /** Fold finished output longer than this many lines. Default 12. */
  collapseAfter?: number;
  /** How tall a running command's output grows before it scrolls. Default 220. */
  streamHeight?: number;
  title?: string;
  host?: string;
  empty?: ReactNode;
  className?: string;
}

const LABEL: Record<TerminalStatus, string> = { pending: "Waiting for approval", running: "Running", done: "Done", failed: "Failed", denied: "Denied", cancelled: "Stopped" };
const ARIA: Record<TerminalStatus, string> = { pending: "waiting for approval", running: "running", done: "done", failed: "failed", denied: "denied", cancelled: "stopped" };
const TEXT: Record<TerminalStatus, string> = {
  pending: "text-amber-700 dark:text-amber-300",
  running: "text-foreground",
  done: "text-emerald-700 dark:text-emerald-300",
  failed: "text-red-700 dark:text-red-300",
  denied: "text-muted-foreground",
  cancelled: "text-muted-foreground",
};

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

function StatusIcon({ status }: { status: TerminalStatus }) {
  if (status === "running")
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none">
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
        <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg {...svg}>
      <circle cx="8" cy="8" r="5.75" className={status === "done" ? "su-m-ring" : undefined} />
      {status === "done" && <path d="m5.5 8.2 1.8 1.8 3.2-3.8" pathLength={1} className="su-m-stroke" />}
      {status === "failed" && <path d="m5.9 5.9 4.2 4.2M10.1 5.9 5.9 10.1" pathLength={1} className="su-m-stroke" />}
      {status === "pending" && <path d="M8 4.75V8l2.1 1.4" />}
      {status === "denied" && <path d="m4.1 4.1 7.8 7.8" />}
      {status === "cancelled" && <circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none" />}
    </svg>
  );
}

const seconds = (ms: number) => `${(Math.max(0, ms) / 1000).toFixed(1)} s`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The clock, ticking while `active`; null until mounted so the server render matches. */
function useNow(active: boolean) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setNow(Date.now());
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

function Command({ text }: { text: string }) {
  const lines = tokenize(text, "bash");
  return (
    <code className="min-w-0 font-mono text-[13px] leading-[1.55] break-words whitespace-pre-wrap text-foreground">
      {lines.map((tokens, i) => (
        <span key={i} className="block">
          {tokens.map((t, k) => (t.kind === "plain" || !(t.kind in TOKEN_CLASS) ? t.text : <span key={k} className={TOKEN_CLASS[t.kind as keyof typeof TOKEN_CLASS]}>{t.text}</span>))}
        </span>
      ))}
    </code>
  );
}

function Row({ c, now, p }: { c: TerminalCommand; now: number | null; p: AgentTerminalProps }) {
  const play = usePlay(c.status, (prev, next) => (prev === next ? undefined : next === "done" ? "draw" : next === "failed" ? "shake" : undefined));
  const finished = c.status === "done" || c.status === "failed" || c.status === "cancelled";
  const end = c.endedAt ?? now;
  const dur = c.startedAt !== undefined && end !== null && (finished || c.status === "running") ? seconds(end - c.startedAt) : undefined;
  const hasOutput = c.status === "running" || (c.output !== undefined && c.output !== "") || (finished && c.output !== undefined);
  const out = c.output ?? "";
  const n = out === "" ? 0 : out.replace(/\n$/, "").split("\n").length;
  const action =
    c.status === "running" && p.onStop ? (
      <Button variant="secondary" size="xs" aria-label={`Stop: ${c.command}`} onClick={() => p.onStop?.(c)}>
        Stop
      </Button>
    ) : finished && p.onRerun ? (
      <Button variant="secondary" size="xs" aria-label={`Run again: ${c.command}`} onClick={() => p.onRerun?.(c)}>
        Re-run
      </Button>
    ) : null;
  return (
    <li aria-label={`${c.command}, ${ARIA[c.status]}`} data-status={c.status} className="group/row">
      <div className="px-3 py-3.5 @[30rem]:px-4">
        <div className="flex items-start gap-3">
          <span key={c.status} data-su-m={play} className={cn("mt-[3px] flex size-4 flex-none", TEXT[c.status])}>
            <StatusIcon status={c.status} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex items-start gap-2">
              <span aria-hidden="true" className="font-mono text-[13px] leading-[1.55] text-muted-foreground select-none">$</span>
              <Command text={c.command} />
              {action && <span className={cn("-my-1 ml-auto flex flex-none items-center transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", c.status === "done" ? "opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100" : "opacity-100")}>{action}</span>}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-muted-foreground">
              <span className={cn("font-medium", TEXT[c.status])}>{LABEL[c.status]}</span>
              {(c.status === "done" || c.status === "failed") && c.exitCode !== undefined && c.exitCode !== null && (
                <span className="font-mono text-[11.5px] tabular-nums">
                  exit <span className={c.exitCode !== 0 ? "text-red-700 dark:text-red-300" : undefined}>{c.exitCode}</span>
                </span>
              )}
              {dur && <span className="tabular-nums">{dur}</span>}
            </div>
            {c.reason && (c.status === "pending" || c.status === "denied") && <p className="m-0 text-[13.5px] leading-snug text-foreground/80">{c.reason}</p>}
            {hasOutput && (
              <div className="mt-1 overflow-hidden rounded-[8px] bg-muted/50 dark:bg-muted/30" aria-busy={c.status === "running" || undefined}>
                <CodeBlock
                  flush
                  wrapToggle={false}
                  trim={false}
                  code={out === "" ? "Waiting for output…" : out.replace(/\n$/, "")}
                  language="text"
                  label={out === "" ? "Output" : `Output, ${plural(n, "line")}`}
                  aria-label={`Output of ${c.command}`}
                  collapseAfter={c.status === "running" ? undefined : (p.collapseAfter ?? 12)}
                  maxHeight={c.status === "running" ? (p.streamHeight ?? 220) : undefined}
                  follow={c.status === "running"}
                />
              </div>
            )}
            {c.status === "pending" && (p.onApprove || p.onDeny) && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {p.onApprove && (
                  <Button size="sm" aria-label={`Approve: ${c.command}`} onClick={() => p.onApprove?.(c)}>
                    Approve
                  </Button>
                )}
                {p.onDeny && (
                  <Button variant="secondary" size="sm" aria-label={`Deny: ${c.command}`} onClick={() => p.onDeny?.(c)}>
                    Deny
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

/** What to say when a command needs approval or ends; "" when nothing did. */
function newsOf(before: TerminalCommand[], after: TerminalCommand[]): string {
  const prev = new Map(before.map((c) => [c.id, c.status]));
  const said: string[] = [];
  for (const c of after) {
    if (prev.get(c.id) === c.status) continue;
    if (c.status === "pending") said.push(`Approval needed to run ${c.command}`);
    else if (c.status === "done" || c.status === "failed") said.push(`${c.command} ${c.status === "failed" ? "failed" : "finished"} with exit code ${c.exitCode ?? 0}`);
    else if (c.status === "denied") said.push(`${c.command} was denied`);
    else if (c.status === "cancelled") said.push(`${c.command} was stopped`);
  }
  return said.join(". ");
}

/** Shell commands an agent runs: output, approvals, exit codes and Re-run. The block holds no process; your app runs the commands and writes their output into `commands`. */
export function AgentTerminal(props: AgentTerminalProps) {
  const { commands, title = "Terminal", host, empty, className } = props;
  const running = commands.some((c) => c.status === "running");
  const now = useNow(running);
  const counts = { waiting: 0, running: 0, failed: 0 };
  for (const c of commands) {
    if (c.status === "pending") counts.waiting++;
    else if (c.status === "running") counts.running++;
    else if (c.status === "failed") counts.failed++;
  }
  const parts = (["waiting", "running", "failed"] as const).filter((k) => counts[k] > 0);

  // A polite announcement when a command needs approval or ends.
  const [seen, setSeen] = useState(commands);
  const [live, setLive] = useState("");
  if (commands !== seen) {
    setSeen(commands);
    const news = newsOf(seen, commands);
    if (news) setLive(news);
  }
  // At first only what waits for approval is said, and after mount.
  const [waiting] = useState(() => newsOf([], commands.filter((c) => c.status === "pending")));
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a live region has to be on the page, empty, before its text can be announced
    if (waiting) setLive(waiting);
  }, [waiting]);

  return (
    <section data-slot="agent-terminal" aria-label={title} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <header className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-muted/40 px-3 py-2 @[30rem]:px-4">
        <h3 className="text-[13.5px] font-semibold">{title}</h3>
        {host && <span className="min-w-0 truncate font-mono text-[12px] text-muted-foreground">{host}</span>}
        {commands.length > 0 && (
          <p className="m-0 ml-auto text-[12.5px] text-muted-foreground">
            {parts.length === 0
              ? plural(commands.length, "command")
              : parts.map((k, i) => (
                  <span key={k}>
                    {i > 0 && <span aria-hidden="true"> · </span>}
                    <span className={k === "waiting" ? "font-medium text-amber-700 dark:text-amber-300" : undefined}>
                      {counts[k]} {k}
                    </span>
                  </span>
                ))}
          </p>
        )}
        {commands.length === 0 && <p className="m-0 ml-auto text-[12.5px] text-muted-foreground" />}
      </header>
      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
      {commands.length === 0 ? (
        <div className="px-4 py-8 text-center text-[13.5px] text-muted-foreground">{empty ?? "The agent has not run anything yet."}</div>
      ) : (
        <ol aria-label={`${title}, commands`} className="m-0 list-none divide-y divide-border p-0">
          {commands.map((c) => (
            <Row key={c.id} c={c} now={now} p={props} />
          ))}
        </ol>
      )}
    </section>
  );
}
