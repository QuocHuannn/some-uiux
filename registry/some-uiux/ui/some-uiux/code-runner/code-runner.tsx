"use client";
/** @registry name="code-runner" type="ui" title="Code Runner" description="A code cell an agent wrote that the reader can run: the code with line numbers, Run and Stop (also Cmd/Ctrl+Enter), a live timer, streamed output with errors in red, exit code and time, Clear." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/code-runner.tsx @37792a4.

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { languageLabel } from "@/components/ui/some-uiux/code-block/code-block-utils";
import { MotionStyle, usePlay } from "@/lib/some-uiux/motion";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";

export type RunState = "idle" | "running" | "success" | "error" | "stopped";

export interface OutputLine {
  text: string;
  /** stderr lines are red. Default "stdout". */
  stream?: "stdout" | "stderr";
}

export interface CodeRunnerProps {
  code: string;
  /** For colours and the header label: `ts`, `js`, `python`, `bash` … */
  language?: string;
  /** Shown in the header instead of the language. */
  filename?: string;
  state: RunState;
  /** Everything printed so far: a string, or lines tagged stdout / stderr. */
  output?: string | OutputLine[];
  /** ms since epoch, for the live timer while running. */
  startedAt?: number;
  /** How long the last run took. */
  durationMs?: number;
  exitCode?: number | null;
  /** Shows Run (and Run again). Cmd/Ctrl+Enter inside the cell runs too. */
  onRun?: () => void;
  /** Shows Stop while running. */
  onStop?: () => void;
  /** Shows Clear next to the output. */
  onClear?: () => void;
  /** Line numbers in the code. Default true. */
  lineNumbers?: boolean;
  /** How tall the output grows before it scrolls. Default 220. */
  outputHeight?: number;
  /** Fold code longer than this many lines. Default 16. */
  collapseAfter?: number;
  /** Extra header controls, e.g. "Insert into file". */
  actions?: ReactNode;
  className?: string;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Play = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M5 3.4v9.2a.6.6 0 0 0 .9.5l7.3-4.6a.6.6 0 0 0 0-1L5.9 2.9a.6.6 0 0 0-.9.5Z" fill="currentColor" />
  </svg>
);
const CopyGlyph = () => (
  <svg {...S} strokeWidth={1.5}>
    <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
    <path d="M10.75 5.25V4A1.75 1.75 0 0 0 9 2.25H4A1.75 1.75 0 0 0 2.25 4v5A1.75 1.75 0 0 0 4 10.75h1.25" />
  </svg>
);
const CheckGlyph = () => (
  <svg {...S}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);
const StopGlyph = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor" />
  </svg>
);

function StatusMark({ state }: { state: RunState }) {
  const play = usePlay(state, (prev, next) => (prev === next ? undefined : next === "success" ? "draw" : next === "error" ? "shake" : undefined));
  if (state === "running")
    return (
      <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 animate-spin text-foreground motion-reduce:animate-none">
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2" />
        <path d="M14 8a6 6 0 0 0-6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  return (
    <span key={state} data-su-m={play} className={cn("flex", state === "success" ? "text-emerald-700 dark:text-emerald-400" : state === "error" ? "text-red-700 dark:text-red-400" : "text-muted-foreground")}>
      <svg {...S} className="size-3.5">
        {state === "success" && <path d="m3.5 8.5 3 3 6-7" pathLength={1} className="su-m-stroke" />}
        {state === "error" && <path d="m4.5 4.5 7 7m0-7-7 7" pathLength={1} className="su-m-stroke" />}
        {state === "stopped" && <rect x="4.5" y="4.5" width="7" height="7" rx="1.25" />}
      </svg>
    </span>
  );
}

const ms = (n: number) => (n < 1000 ? `${Math.round(n)} ms` : `${(n / 1000).toFixed(n < 10_000 ? 2 : 1)} s`);

/** Ticks every 100 ms while `on`. Null until the browser has a clock, so the server and the first client render agree. */
function useNow(on: boolean) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(t);
  }, [on]);
  return now;
}

/** A runnable code cell. It runs nothing itself: `onRun` starts your sandbox, and you pass the state and output back. */
export function CodeRunner({ code, language, filename, state, output, startedAt, durationMs, exitCode, onRun, onStop, onClear, lineNumbers = true, outputHeight = 220, collapseAfter = 16, actions, className }: CodeRunnerProps) {
  const running = state === "running";
  const now = useNow(running && startedAt !== undefined);
  const lines: OutputLine[] = typeof output === "string" ? (output === "" ? [] : output.replace(/\n$/, "").split("\n").map((text) => ({ text }))) : (output ?? []);
  const outRef = useRef<HTMLDivElement>(null);
  const stuck = useRef(true);
  const outId = useId();

  useEffect(() => {
    const el = outRef.current;
    if (el && stuck.current) el.scrollTop = el.scrollHeight;
  }, [lines.length, running]);

  // Announce the end of a run, not each line.
  const [live, setLive] = useState("");
  const [told, setTold] = useState(state);
  if (state !== told) {
    setTold(state);
    if (state === "running") setLive("Running");
    else if (state === "success") setLive(`Finished${durationMs !== undefined ? ` in ${ms(durationMs)}` : ""}`);
    else if (state === "error") setLive(`Failed${exitCode !== undefined && exitCode !== null ? ` with exit code ${exitCode}` : ""}`);
    else if (state === "stopped") setLive("Stopped");
  }

  const status =
    state === "running"
      ? `Running${startedAt !== undefined && now !== null ? ` · ${ms(Math.max(0, now - startedAt))}` : "…"}`
      : state === "success"
        ? `Ran${durationMs !== undefined ? ` in ${ms(durationMs)}` : ""}`
        : state === "error"
          ? `Failed${exitCode !== undefined && exitCode !== null ? ` · exit ${exitCode}` : ""}${durationMs !== undefined ? ` · ${ms(durationMs)}` : ""}`
          : state === "stopped"
            ? "Stopped"
            : null;

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && onRun && !running) {
      e.preventDefault();
      onRun();
    }
  };
  const label = filename ?? languageLabel(language) ?? "Code";
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await writeClipboard(code);
    } catch {
      return;
    }
    setCopied(true);
    setLive("Code copied to clipboard");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section data-slot="code-runner" aria-label={`${label}, runnable`} onKeyDown={onKeyDown} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <header className="flex min-h-11 items-center gap-2.5 border-b border-border bg-muted/40 py-1.5 pr-1.5 pl-3 @[30rem]:pl-4">
        {/* Narrow cards stack the label over the status, so neither is cut. */}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 @[30rem]:flex-row @[30rem]:items-center @[30rem]:gap-2.5">
          <span className={cn("min-w-0 truncate text-[12.5px]", filename ? "font-mono text-foreground" : "font-medium text-muted-foreground")} title={label}>
            {label}
          </span>
          {status && (
            <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted-foreground">
              <span aria-hidden="true" className="hidden @[30rem]:inline">
                ·
              </span>
              <StatusMark state={state} />
              <span className={cn("min-w-0 tabular-nums @[30rem]:truncate", state === "error" && "text-red-700 dark:text-red-400")}>{status}</span>
            </span>
          )}
        </div>
        <div className="flex flex-none items-center gap-1.5">
          {actions}
          <button type="button" onClick={copy} aria-label={copied ? "Copied to clipboard" : "Copy code"} title="Copy code" className={cn("inline-flex size-7 flex-none cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:size-9 [&_svg]:size-3.5", focusRing)}>
            {copied ? <CheckGlyph /> : <CopyGlyph />}
          </button>
          {running && onStop ? (
            <Button size="sm" variant="secondary" onClick={onStop} icon={<StopGlyph />}>
              Stop
            </Button>
          ) : onRun ? (
            <Button size="sm" variant={state === "idle" ? "primary" : "secondary"} onClick={onRun} disabled={running} icon={<Play />} aria-keyshortcuts="Meta+Enter Control+Enter" title="Run (Cmd/Ctrl+Enter)">
              {state === "idle" ? "Run" : "Run again"}
            </Button>
          ) : null}
        </div>
      </header>
      <span role="status" aria-live="polite" className="sr-only">
        {live}
      </span>
      <CodeBlock flush code={code} language={language} lineNumbers={lineNumbers} label="" copy={false} wrapToggle={false} collapseAfter={collapseAfter} aria-label={`${label} code`} />
      {state !== "idle" && (
        <div className="border-t border-border bg-muted/40 dark:bg-muted/25" aria-busy={running || undefined}>
          <div className="flex min-h-9 items-center gap-2 py-1 pr-1.5 pl-3 @[30rem]:pl-4">
            <span id={outId} className="text-[12px] font-medium text-muted-foreground">
              Output
            </span>
            {lines.length > 0 && <span className="text-[12px] text-muted-foreground tabular-nums">{`${lines.length} ${lines.length === 1 ? "line" : "lines"}`}</span>}
            {onClear && !running && lines.length > 0 && (
              <Button size="xs" variant="ghost" className="ml-auto" onClick={onClear}>
                Clear
              </Button>
            )}
          </div>
          <div
            ref={outRef}
            role="region"
            dir="ltr"
            aria-labelledby={outId}
            tabIndex={0}
            onScroll={(e) => (stuck.current = e.currentTarget.scrollHeight - e.currentTarget.scrollTop - e.currentTarget.clientHeight < 24)}
            style={{ maxHeight: outputHeight }}
            className={cn("overflow-auto pb-3", focusRing, "focus-visible:-outline-offset-2")}
          >
            <pre className="m-0 w-max min-w-full px-3 font-mono text-[12.5px] leading-[1.65] @[30rem]:px-4">
              {lines.length === 0 ? (
                <span className="text-muted-foreground">{running ? "Waiting for output…" : "No output"}</span>
              ) : (
                lines.map((l, i) => (
                  <span key={i} className={cn("block min-h-[1.65em]", l.stream === "stderr" ? "text-red-700 dark:text-red-300" : "text-foreground")}>
                    {l.text || "\u200b"}
                  </span>
                ))
              )}
              {running && lines.length > 0 && <span aria-hidden="true" className="inline-block h-[1.1em] w-[7px] translate-y-[3px] animate-pulse rounded-[1px] bg-foreground/50 motion-reduce:animate-none" />}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
