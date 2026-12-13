"use client";
/** @registry name="mcp-add-server" type="ui" title="MCP Add Server" description="Add a tool server in three steps: a remote URL with a header or sign-in, a local command, or a pasted config; a connection check with a live log; then every tool it offers with Off, Ask or Auto and a trust confirmation." */
// Adapted from langflow-ai/langflow (MIT, © 2024 Langflow) src/frontend/src/modals/addMcpServerModal/index.tsx @153b63a
// and danny-avila/LibreChat (MIT, © 2026 LibreChat) client/src/components/SidePanel/MCPBuilder/MCPServerDialog/sections/{Transport,Auth,Trust}Section.tsx @0587a81. Rewritten for some-uiux.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Stepper } from "@/components/ui/some-uiux/stepper";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { modePatch, plural, toolMode, type McpTool, type McpToolMode } from "@/components/ui/some-uiux/mcp-servers/mcp-utils";
import { cleanDraft, emptyDraft, parseConfig, serverDraftProblems, simulateConnect, withDefaults, type ConnectResult, type LogLevel, type LogLine, type McpAuth, type McpConnect, type McpNewServer, type McpServerDraft } from "./add-server-utils";

export * from "./add-server-utils";

export interface McpAddServerProps {
  /** Adds the server. A promise keeps the button busy; a rejection shows its message on the last step. */
  onAdd: (server: McpNewServer) => void | Promise<unknown>;
  /** The connection check. Default: simulateConnect, a believable demo. */
  onConnect?: McpConnect;
  /** Shows Cancel on the first step. */
  onCancel?: () => void;
  /** Start from a filled draft, e.g. from a catalogue entry. */
  defaultDraft?: Partial<McpServerDraft>;
  title?: ReactNode;
  className?: string;
}

type Source = "http" | "stdio" | "config";
type Phase = "edit" | "check" | "tools" | "added";

const MODES: { value: McpToolMode; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "ask", label: "Ask" },
  { value: "auto", label: "Auto" },
];

const Trash = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8h5.8l.6-8M6.8 7v3.5M9.2 7v3.5" />
  </svg>
);
const Plus = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);

function LogGlyph({ level }: { level: LogLevel }) {
  const tone = level === "ok" ? "text-emerald-600 dark:text-emerald-400" : level === "error" ? "text-red-600 dark:text-red-400" : level === "warn" ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground";
  const d = level === "ok" ? "M3.5 8.5l3 3 6-7" : level === "error" ? "M4.5 4.5l7 7M11.5 4.5l-7 7" : level === "warn" ? "M8 3.5v5.5M8 12v.01" : "M5 8h6";
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("mt-px size-3.5 shrink-0", tone)}>
      <path d={d} />
    </svg>
  );
}
const LEVEL_WORD: Record<LogLevel, string> = { info: "", ok: "Done: ", warn: "Note: ", error: "Error: " };

const label = "text-[13px] font-medium";
const errText = "text-xs text-red-600 dark:text-red-400";

/**
 * The add-a-server flow for MCP: Connect (where it lives and how it signs in), Check (a live log while the client
 * connects, signs in and lists tools), and Tools (Off, Ask or Auto for each one, write tools starting at Ask, and a
 * trust confirmation). Secrets never go in the form: header and environment values must be placeholders.
 */
export function McpAddServer({ onAdd, onConnect = simulateConnect, onCancel, defaultDraft, title = "Add an MCP server", className }: McpAddServerProps) {
  const id = useId();
  const [draft, setDraft] = useState<McpServerDraft>(() => ({ ...emptyDraft(), ...defaultDraft }));
  const [source, setSource] = useState<Source>(defaultDraft?.transport ?? "http");
  const [config, setConfig] = useState("");
  const [configProblem, setConfigProblem] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [phase, setPhase] = useState<Phase>("edit");
  const [log, setLog] = useState<LogLine[]>([]);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [result, setResult] = useState<ConnectResult | null>(null);
  const [tools, setTools] = useState<McpTool[]>([]);
  const [openTool, setOpenTool] = useState<string | null>(null);
  const [trusted, setTrusted] = useState(false);
  const [trustTried, setTrustTried] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLOListElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const http = draft.transport === "http";
  const problems = serverDraftProblems(draft);
  const entryErrors = draft.entries.map((e, i) => (e.value ? problems.entries[i] : undefined));
  const blocked = !!(problems.name || problems.target || problems.header || entryErrors.some(Boolean));

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log]);
  const focusTop = () => requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: false }));

  const set = (patch: Partial<McpServerDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const setEntry = (i: number, patch: Partial<McpServerDraft["entries"][number]>) => set({ entries: draft.entries.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const pickSource = (s: Source) => {
    setSource(s);
    setConfigProblem(null);
    if (s !== "config" && s !== draft.transport) set({ transport: s, entries: [{ key: "", value: "" }], auth: "none" });
  };
  const readConfig = () => {
    const out = parseConfig(config);
    if (!out.draft) return setConfigProblem(out.problem ?? "Could not read that config.");
    setDraft({ ...out.draft, name: out.draft.name || draft.name });
    setSource(out.draft.transport);
    setConfigProblem(null);
  };

  const check = async () => {
    setTouched(true);
    if (blocked) {
      const first = problems.name ? "name" : problems.target ? "target" : null;
      if (first) document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    abort.current?.abort();
    const ctl = (abort.current = new AbortController());
    const started = performance.now();
    const clean = cleanDraft(draft);
    setPhase("check");
    setLog([]);
    setCheckError(null);
    setResult(null);
    setChecking(true);
    focusTop();
    try {
      const r = await onConnect(clean, { signal: ctl.signal, log: (level, text) => !ctl.signal.aborted && setLog((l) => [...l, { at: Math.round(performance.now() - started), level, text }]) });
      if (ctl.signal.aborted) return;
      setResult(r);
      setTools(withDefaults(r.tools));
    } catch (e) {
      if (ctl.signal.aborted) return;
      setCheckError(e instanceof Error && e.message ? e.message : "Could not connect.");
    } finally {
      if (!ctl.signal.aborted) setChecking(false);
    }
  };
  const backToEdit = () => {
    abort.current?.abort();
    setChecking(false);
    setPhase("edit");
    focusTop();
  };
  const toToolStep = () => {
    setPhase("tools");
    focusTop();
  };
  const setMode = (name: string, m: McpToolMode) => setTools((ts) => ts.map((t) => (t.name === name ? { ...t, ...modePatch(m) } : t)));
  const setAll = (fn: (t: McpTool) => McpToolMode) => setTools((ts) => ts.map((t) => ({ ...t, ...modePatch(fn(t)) })));
  const add = async () => {
    setTrustTried(true);
    if (!trusted || adding) return;
    setAdding(true);
    setAddError(null);
    try {
      await onAdd({ draft: cleanDraft(draft), tools, serverInfo: result?.serverInfo });
      setPhase("added");
      focusTop();
    } catch (e) {
      setAddError(e instanceof Error && e.message ? e.message : "The server could not be added. Try again.");
    } finally {
      setAdding(false);
    }
  };
  const restart = () => {
    setDraft({ ...emptyDraft(), ...defaultDraft });
    setSource(defaultDraft?.transport ?? "http");
    setConfig("");
    setTouched(false);
    setLog([]);
    setResult(null);
    setTools([]);
    setTrusted(false);
    setTrustTried(false);
    setPhase("edit");
    focusTop();
  };

  const stepIndex = phase === "edit" ? 0 : phase === "check" ? 1 : 2;
  const on = tools.filter((t) => t.enabled);
  const writes = on.filter((t) => t.access === "write").length;

  return (
    <section aria-labelledby={`${id}-t`} className={cn("w-full max-w-2xl overflow-hidden rounded-2xl border bg-card text-[13.5px] text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", className)}>
      <header className="grid gap-3 border-b px-4 pt-4 pb-3.5 sm:px-5">
        <h3 id={`${id}-t`} ref={headingRef} tabIndex={-1} className="text-[15px] leading-6 font-semibold tracking-tight outline-none">
          {title}
        </h3>
        {phase !== "added" ? (
          <Stepper
            aria-label="Steps"
            size="sm"
            current={stepIndex}
            steps={[
              { id: "connect", title: "Connect" },
              { id: "check", title: "Check", status: phase === "check" && checkError ? "error" : undefined },
              { id: "tools", title: "Tools" },
            ]}
          />
        ) : null}
      </header>

      {phase === "edit" ? (
        <div className="grid gap-4 px-4 py-4 sm:px-5">
          <Field id={`${id}-name`} label="Name" required hint="How the server shows in your list and in tool calls." error={touched ? problems.name : undefined}>
            <Input id={`${id}-name`} placeholder="Issue tracker" value={draft.name} onChange={(e) => set({ name: e.target.value })} invalid={touched && !!problems.name} autoComplete="off" />
          </Field>
          <div className="grid gap-1.5">
            <span className={label} id={`${id}-src`}>
              Where it runs
            </span>
            <div className="-mx-1 overflow-x-auto px-1 py-0.5">
              <SegmentedControl
                aria-label="Where it runs"
                value={source}
                onValueChange={(v) => pickSource(v as Source)}
                options={[
                  { value: "http", label: "Remote" },
                  { value: "stdio", label: "Local" },
                  { value: "config", label: "Paste config" },
                ]}
                className="w-full min-w-max [&>*]:flex-1"
              />
            </div>
          </div>

          {source === "config" ? (
            <div className="grid gap-2">
              <label htmlFor={`${id}-config`} className={label}>
                Client config
              </label>
              <Textarea
                id={`${id}-config`}
                minRows={6}
                spellCheck={false}
                value={config}
                onChange={(e) => {
                  setConfig(e.target.value);
                  setConfigProblem(null);
                }}
                invalid={!!configProblem}
                placeholder={'{\n  "mcpServers": {\n    "tracker": { "url": "https://mcp.example.com/mcp" }\n  }\n}'}
                className="font-mono text-[12.5px]"
              />
              {configProblem ? <p className={errText}>{configProblem}</p> : <p className="text-xs text-muted-foreground">The first server in it fills the form. Secrets in it are refused like anywhere else.</p>}
              <div>
                <Button variant="secondary" size="sm" onClick={readConfig} disabled={!config.trim()}>
                  Read config
                </Button>
              </div>
            </div>
          ) : (
            <>
              <Field id={`${id}-target`} label={http ? "Server URL" : "Command"} required hint={http ? "The streamable HTTP endpoint, often ending in /mcp." : "Runs on this machine. Its output must speak MCP."} error={touched ? problems.target : undefined}>
                <Input id={`${id}-target`} className="font-mono text-[13px]" placeholder={http ? "https://mcp.example.com/mcp" : "npx -y @acme/tracker-mcp --readonly"} value={draft.target} onChange={(e) => set({ target: e.target.value })} invalid={touched && !!problems.target} autoComplete="off" spellCheck={false} />
              </Field>
              {http ? (
                <div className="grid gap-1.5">
                  <span className={label}>Sign-in</span>
                  <div className="-mx-1 overflow-x-auto px-1 py-0.5">
                    <SegmentedControl
                      aria-label="Sign-in"
                      size="sm"
                      value={draft.auth}
                      onValueChange={(v) => set({ auth: v as McpAuth })}
                      options={[
                        { value: "none", label: "None" },
                        { value: "header", label: "Header" },
                        { value: "oauth", label: "Sign in" },
                      ]}
                      className="min-w-max"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {draft.auth === "none" ? "For public servers or ones on your network." : draft.auth === "header" ? "Sent with every request, like an API key. Use a placeholder your app fills in." : "You sign in during the check; the token stays with the client."}
                  </p>
                </div>
              ) : null}
              {!http || draft.auth === "header" ? (
                <div className="grid gap-1.5">
                  <span className={label}>{http ? "Headers" : "Environment variables"}</span>
                  {draft.entries.map((e, i) => (
                    <div key={i} className="grid gap-1">
                      <div className="flex items-center gap-2">
                        <Input aria-label={`${http ? "Header" : "Variable"} ${i + 1} name`} className="w-[38%] flex-none font-mono text-[13px]" placeholder={http ? "Authorization" : "TRACKER_TOKEN"} value={e.key} onChange={(ev) => setEntry(i, { key: ev.target.value })} autoComplete="off" spellCheck={false} />
                        <Input aria-label={`${http ? "Header" : "Variable"} ${i + 1} value`} className="min-w-0 flex-1 font-mono text-[13px]" placeholder={http ? "Bearer ${TRACKER_TOKEN}" : "${TRACKER_TOKEN}"} value={e.value} onChange={(ev) => setEntry(i, { value: ev.target.value })} invalid={!!entryErrors[i]} autoComplete="off" spellCheck={false} />
                        <Button variant="ghost" size="sm" aria-label={`Remove ${http ? "header" : "variable"} ${i + 1}`} icon={<Trash />} onClick={() => set({ entries: draft.entries.filter((_, j) => j !== i) })} />
                      </div>
                      {entryErrors[i] ? <p className={errText}>{entryErrors[i]}</p> : null}
                    </div>
                  ))}
                  {touched && problems.header ? <p className={errText}>{problems.header}</p> : null}
                  <div>
                    <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => set({ entries: [...draft.entries, { key: "", value: "" }] })}>
                      {http ? "Add header" : "Add variable"}
                    </Button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {phase === "check" ? (
        <div className="grid gap-3 px-4 py-4 sm:px-5">
          <p className="text-[13px] text-muted-foreground">
            {checking ? "Connecting and asking the server what it offers…" : checkError ? "The check stopped. Fix the setting it points at, then try again." : `Connected to ${result?.serverInfo?.name ?? draft.name}${result?.serverInfo?.version ? ` ${result.serverInfo.version}` : ""}.`}
          </p>
          <ol ref={logRef} role="log" aria-label="Connection log" aria-live="polite" tabIndex={0} className="grid max-h-56 min-h-28 content-start gap-1 overflow-y-auto rounded-xl bg-muted/60 px-3 py-2.5 font-mono text-[12px] leading-[18px] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
            {log.map((l, i) => (
              <li key={i} className="flex min-w-0 items-start gap-2">
                <span className="w-12 shrink-0 text-right text-muted-foreground tabular-nums">{(l.at / 1000).toFixed(2)}s</span>
                <LogGlyph level={l.level} />
                <span className={cn("min-w-0 break-words", l.level === "error" && "text-red-700 dark:text-red-400")}>
                  <span className="sr-only">{LEVEL_WORD[l.level]}</span>
                  {l.text}
                </span>
              </li>
            ))}
            {checking ? (
              <li className="flex items-center gap-2 pl-14 text-muted-foreground">
                <span aria-hidden="true" className="inline-block size-1.5 rounded-full bg-current animate-pulse motion-reduce:animate-none" />
                <span className="sr-only">Working</span>
              </li>
            ) : null}
          </ol>
          {checkError ? (
            <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/[0.06] px-3 py-2.5 text-[13px] text-red-800 dark:text-red-300">
              {checkError}
            </p>
          ) : null}
          {result ? (
            <p className="text-[13px]">
              Found <span className="font-medium">{plural(result.tools.length, "tool")}</span>, {plural(result.tools.filter((t) => t.access === "write").length, "write tool")}. You choose what each may do next.
            </p>
          ) : null}
        </div>
      ) : null}

      {phase === "tools" ? (
        <div className="grid gap-3 px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <p className="text-[13px] text-muted-foreground tabular-nums">
              {on.length} of {tools.length} on · {writes} write · {on.filter((t) => t.requiresApproval).length} ask first
            </p>
            <div className="flex gap-1">
              <Button variant="ghost" size="xs" onClick={() => setAll((t) => (t.access === "write" ? "ask" : "auto"))}>
                Ask for writes
              </Button>
              <Button variant="ghost" size="xs" onClick={() => setAll((t) => (t.access === "write" ? "off" : "auto"))}>
                Read only
              </Button>
            </div>
          </div>
          <ul className="grid rounded-xl border">
            {tools.map((t) => {
              const src = result?.tools.find((d) => d.name === t.name);
              const open = openTool === t.name;
              const panel = `${id}-tool-${t.name}`;
              return (
                <li key={t.name} className="border-t px-3 py-2.5 first:border-t-0">
                  <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                    <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpenTool(open ? null : t.name)} className="min-w-0 flex-[1_1_220px] cursor-pointer rounded-md text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid">
                      <span className="flex min-w-0 items-baseline gap-2">
                        <code className={cn("truncate font-mono text-[13px]", !t.enabled && "text-muted-foreground")}>{t.name}</code>
                        <span className={cn("shrink-0 text-[12px]", t.access === "write" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>{t.access === "write" ? "Write" : "Read"}</span>
                      </span>
                      <span className={cn("mt-0.5 block text-[12.5px] leading-snug text-muted-foreground", !open && "line-clamp-1")}>{t.description}</span>
                    </button>
                    <SegmentedControl aria-label={`Permission for ${t.name}`} size="sm" value={toolMode(t)} onValueChange={(m) => setMode(t.name, m as McpToolMode)} options={MODES} className="ml-auto w-[135px] shrink-0 [&>*]:flex-1" />
                  </div>
                  <div id={panel} hidden={!open} className="mt-2">
                    {src?.params?.length ? (
                      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-0.5 rounded-lg bg-muted/50 px-2.5 py-2 font-mono text-[12px]">
                        {src.params.map((p) => (
                          <div key={p.name} className="contents">
                            <dt>
                              {p.name}
                              {p.required ? <span className="text-muted-foreground">*</span> : null}
                            </dt>
                            <dd className="text-muted-foreground">{p.type}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="text-[12px] text-muted-foreground">Takes no arguments.</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="grid gap-1">
            <Checkbox
              checked={trusted}
              onChange={(e) => setTrusted(e.target.checked)}
              label="I trust this server"
              description="Its tools can read and change data in the accounts it connects to. Only add servers you or your team run, or that you have reviewed."
              aria-invalid={trustTried && !trusted ? true : undefined}
            />
            {trustTried && !trusted ? <p className={cn(errText, "pl-6.5")}>Confirm you trust it to add it.</p> : null}
          </div>
          {addError ? (
            <p role="alert" className="text-[12.5px] text-red-700 dark:text-red-400">
              {addError}
            </p>
          ) : null}
        </div>
      ) : null}

      {phase === "added" ? (
        <div role="status" className="grid gap-1 px-4 py-6 text-center sm:px-5">
          <p className="text-[14px] font-medium">{draft.name.trim()} is connected</p>
          <p className="text-[13px] text-muted-foreground">
            {plural(on.length, "tool")} on, {on.filter((t) => t.requiresApproval).length} of them ask first. Change this any time in your server list.
          </p>
        </div>
      ) : null}

      <footer className="flex flex-wrap items-center justify-end gap-2 border-t bg-muted/30 px-4 py-3 sm:px-5">
        {phase === "edit" ? (
          <>
            {onCancel ? (
              <Button variant="ghost" onClick={onCancel} className="mr-auto">
                Cancel
              </Button>
            ) : null}
            <Button onClick={() => void check()} disabled={source === "config"}>
              Connect
            </Button>
          </>
        ) : phase === "check" ? (
          <>
            <Button variant="ghost" onClick={backToEdit} className="mr-auto">
              {checking ? "Stop" : "Back"}
            </Button>
            {checkError ? (
              <Button variant="secondary" onClick={() => void check()}>
                Try again
              </Button>
            ) : null}
            <Button onClick={toToolStep} disabled={!result} loading={checking}>
              Choose tools
            </Button>
          </>
        ) : phase === "tools" ? (
          <>
            <Button variant="ghost" onClick={() => setPhase("check")} className="mr-auto" disabled={adding}>
              Back
            </Button>
            <Button onClick={() => void add()} loading={adding}>
              Add server
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={restart}>
            Add another
          </Button>
        )}
      </footer>
    </section>
  );
}

export default McpAddServer;
