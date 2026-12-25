"use client";
/** @registry part-of="mcp-servers" */

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { Dialog } from "@/components/ui/some-uiux/dialog";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { draftProblems, simulateTest, testText, type McpDraft, type McpTestResult, type McpTransport } from "./mcp-utils";

const EMPTY: McpDraft = { name: "", transport: "http", target: "", entries: [{ key: "", value: "" }] };

const Plus = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const Trash = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8h5.8l.6-8M6.8 7v3.5M9.2 7v3.5" />
  </svg>
);

const label = "text-[13px] font-medium";
const hint = "text-[12.5px] text-muted-foreground";

/** The Add server dialog: name, transport, URL or command, headers or env vars. Refuses pasted secrets. */
export function AddServerDialog({
  open,
  onOpenChange,
  onAdd,
  onTest = simulateTest,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (draft: McpDraft) => void | Promise<unknown>;
  onTest?: (draft: McpDraft, signal?: AbortSignal) => Promise<McpTestResult>;
}) {
  const id = useId();
  const [draft, setDraft] = useState<McpDraft>(EMPTY);
  const [touched, setTouched] = useState(false);
  const [testing, setTesting] = useState(false);
  const [adding, setAdding] = useState(false);
  const [result, setResult] = useState<McpTestResult | null>(null);
  const abort = useRef<AbortController | null>(null);
  // Counts closings: a server that was added after one must not close the dialog that is open now.
  const turn = useRef(0);

  // Closing stops a running test and empties the form.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) {
      setDraft(EMPTY);
      setTouched(false);
      setTesting(false);
      setAdding(false);
      setResult(null);
    }
  }
  useEffect(() => {
    if (!open) return;
    return () => {
      turn.current += 1;
      abort.current?.abort();
    };
  }, [open]);

  const set = (patch: Partial<McpDraft>) => {
    // A test that is still running was for the old draft. The name is not part of what it tests.
    if (!("name" in patch)) {
      abort.current?.abort();
      setTesting(false);
    }
    setDraft((d) => ({ ...d, ...patch }));
    setResult(null);
  };
  const setEntry = (i: number, patch: Partial<McpDraft["entries"][number]>) => set({ entries: draft.entries.map((e, j) => (j === i ? { ...e, ...patch } : e)) });
  const problems = draftProblems(draft);
  const entryErrors = draft.entries.map((e, i) => (e.value ? problems.entries[i] : undefined));
  const blocked = !!(problems.name || problems.target || entryErrors.some(Boolean));
  const http = draft.transport === "http";
  const clean = (): McpDraft => ({ ...draft, name: draft.name.trim(), target: draft.target.trim(), entries: draft.entries.filter((e) => e.key.trim() || e.value.trim()) });

  const test = async () => {
    setTouched(true);
    if (problems.target || entryErrors.some(Boolean)) return;
    abort.current?.abort();
    const ctl = (abort.current = new AbortController());
    setTesting(true);
    setResult(null);
    try {
      const tested = await onTest(clean(), ctl.signal);
      if (!ctl.signal.aborted) setResult(tested);
    } catch (e) {
      if (!ctl.signal.aborted) setResult({ ok: false, message: (e as Error).message || "Could not reach the server." });
    } finally {
      if (!ctl.signal.aborted) setTesting(false);
    }
  };
  const add = async () => {
    setTouched(true);
    if (blocked) return;
    setAdding(true);
    const mine = turn.current;
    try {
      await onAdd(clean());
      if (mine === turn.current) onOpenChange(false);
    } finally {
      if (mine === turn.current) setAdding(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add MCP server"
      description="Secrets stay out of here: use placeholders like ${FORGE_TOKEN} that your app fills in."
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="secondary" loading={testing} onClick={test}>
            Test connection
          </Button>
          <Button loading={adding} onClick={add}>
            Add server
          </Button>
        </>
      }
    >
      <div className="grid gap-4 pb-2">
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-name`} className={label}>
            Name
          </label>
          <Input id={`${id}-name`} placeholder="Forge" value={draft.name} onChange={(e) => set({ name: e.target.value })} invalid={touched && !!problems.name} autoComplete="off" />
          {touched && problems.name && <p className="text-[12.5px] text-red-600 dark:text-red-400">{problems.name}</p>}
        </div>
        <div className="grid gap-1.5">
          <span className={label} id={`${id}-transport`}>
            Transport
          </span>
          <SegmentedControl
            aria-label="Transport"
            value={draft.transport}
            onValueChange={(v) => set({ transport: v as McpTransport, entries: [{ key: "", value: "" }] })}
            options={[
              { value: "http", label: "HTTP (remote)" },
              { value: "stdio", label: "stdio (local command)" },
            ]}
            className="w-full [&>*]:flex-1"
          />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-target`} className={label}>
            {http ? "URL" : "Command"}
          </label>
          <Input
            id={`${id}-target`}
            className="font-mono text-[13px]"
            placeholder={http ? "https://mcp.example.com/mcp" : "npx -y @acme/db-mcp"}
            value={draft.target}
            onChange={(e) => set({ target: e.target.value })}
            invalid={touched && !!problems.target}
            autoComplete="off"
            spellCheck={false}
          />
          {touched && problems.target ? <p className="text-[12.5px] text-red-600 dark:text-red-400">{problems.target}</p> : <p className={hint}>{http ? "Streamable HTTP endpoint." : "Runs on this machine; its stdout speaks MCP."}</p>}
        </div>
        <div className="grid gap-1.5">
          <span className={label}>{http ? "Headers" : "Environment variables"}</span>
          {draft.entries.map((e, i) => (
            <div key={i} className="grid gap-1">
              <div className="flex items-center gap-2">
                <Input aria-label={`${http ? "Header" : "Variable"} ${i + 1} name`} className="w-[34%] flex-none font-mono text-[13px]" placeholder={http ? "Authorization" : "DATABASE_URL"} value={e.key} onChange={(ev) => setEntry(i, { key: ev.target.value })} autoComplete="off" spellCheck={false} />
                <Input aria-label={`${http ? "Header" : "Variable"} ${i + 1} value`} className="min-w-0 flex-1 font-mono text-[13px]" placeholder={http ? "Bearer ${API_TOKEN}" : "${DATABASE_URL}"} value={e.value} onChange={(ev) => setEntry(i, { value: ev.target.value })} invalid={!!entryErrors[i]} autoComplete="off" spellCheck={false} />
                <Button variant="ghost" size="sm" aria-label={`Remove ${http ? "header" : "variable"} ${i + 1}`} icon={<Trash />} onClick={() => set({ entries: draft.entries.filter((_, j) => j !== i) })} />
              </div>
              {entryErrors[i] && <p className="text-[12.5px] text-red-600 dark:text-red-400">{entryErrors[i]}</p>}
            </div>
          ))}
          <div>
            <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => set({ entries: [...draft.entries, { key: "", value: "" }] })}>
              {http ? "Add header" : "Add variable"}
            </Button>
          </div>
        </div>
        <p role="status" className={cn("min-h-5 text-[13px]", result ? (result.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400") : "text-muted-foreground")}>
          {testing ? "Testing connection…" : result ? testText(result) : null}
        </p>
      </div>
    </Dialog>
  );
}
