"use client";
/** @registry part-of="workflow-builder" */

import { useId } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { TRIGGER_TYPES, nodeById, type Issue, type Workflow, type WorkflowEdge, type WorkflowNode } from "./workflow-utils";

const label = "text-[13px] font-medium";

function Field({ id, name, issues, field, children }: { id: string; name: string; issues: Issue[]; field: string; children: React.ReactNode }) {
  const problem = issues.find((i) => i.field === field);
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className={label}>
        {name}
      </label>
      {children}
      {problem && (
        <p id={`${id}-error`} className="text-[12.5px] text-red-600 dark:text-red-400">
          {problem.message}
        </p>
      )}
    </div>
  );
}

export interface StepInspectorProps {
  node: WorkflowNode;
  workflow: Workflow;
  issues: Issue[];
  models: string[];
  tools: string[];
  readOnly?: boolean;
  onChange: (patch: { title?: string; config?: Record<string, string> }) => void;
  onRemoveEdge: (id: string) => void;
  onDelete: () => void;
}

/** The form for one step: name, its config, its links, the config as JSON, and delete. */
export function StepInspector({ node, workflow, issues, models, tools, readOnly, onChange, onRemoveEdge, onDelete }: StepInspectorProps) {
  const id = useId();
  const mine = issues.filter((i) => i.node === node.id);
  const c = node.config;
  const set = (key: string, value: string) => onChange({ config: { ...c, [key]: value } });
  const incoming = workflow.edges.filter((e) => e.to === node.id);
  const outgoing = workflow.edges.filter((e) => e.from === node.id);
  const name = (e: WorkflowEdge, who: string) => nodeById(workflow, who)?.title ?? e.id;
  const bad = (f: string) => mine.some((i) => i.field === f) || undefined;
  const json = { id: node.id, type: node.kind, name: node.title, ...c };

  return (
    <div className="grid gap-5 p-4">
      <Field id={`${id}-name`} name="Name" issues={mine} field="title">
        <Input id={`${id}-name`} value={node.title} disabled={readOnly} onChange={(e) => onChange({ title: e.target.value })} />
      </Field>

      {node.kind === "trigger" && (
        <>
          <Field id={`${id}-type`} name="Type" issues={mine} field="type">
            <Select id={`${id}-type`} value={c.type ?? "manual"} disabled={readOnly} options={TRIGGER_TYPES.map((t) => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }))} onChange={(e) => set("type", e.target.value)} />
          </Field>
          {c.type === "schedule" && (
            <Field id={`${id}-schedule`} name="Schedule" issues={mine} field="schedule">
              <Input id={`${id}-schedule`} className="font-mono text-[13px]" placeholder="0 9 * * 1-5" value={c.schedule ?? ""} disabled={readOnly} onChange={(e) => set("schedule", e.target.value)} />
            </Field>
          )}
        </>
      )}
      {node.kind === "agent" && (
        <>
          <Field id={`${id}-model`} name="Model" issues={mine} field="model">
            <Select id={`${id}-model`} placeholder="Pick a model" value={c.model ?? ""} invalid={!!bad("model")} disabled={readOnly} options={models} onChange={(e) => set("model", e.target.value)} />
          </Field>
          <Field id={`${id}-prompt`} name="Instruction" issues={mine} field="prompt">
            <Textarea id={`${id}-prompt`} rows={3} value={c.prompt ?? ""} invalid={!!bad("prompt")} disabled={readOnly} onChange={(e) => set("prompt", e.target.value)} />
          </Field>
        </>
      )}
      {node.kind === "tool" && (
        <>
          <Field id={`${id}-tool`} name="Tool" issues={mine} field="tool">
            <Select id={`${id}-tool`} placeholder="Pick a tool" value={c.tool ?? ""} invalid={!!bad("tool")} disabled={readOnly} options={tools} onChange={(e) => set("tool", e.target.value)} />
          </Field>
          <Field id={`${id}-args`} name="Arguments (JSON)" issues={mine} field="args">
            <Textarea id={`${id}-args`} rows={3} className="font-mono text-[13px]" placeholder='{ "channel": "#oncall" }' value={c.args ?? ""} invalid={!!bad("args")} disabled={readOnly} onChange={(e) => set("args", e.target.value)} />
          </Field>
        </>
      )}
      {node.kind === "condition" && (
        <Field id={`${id}-expr`} name="Expression" issues={mine} field="expression">
          <Input id={`${id}-expr`} className="font-mono text-[13px]" placeholder="urgency > 0.8" value={c.expression ?? ""} invalid={!!bad("expression")} disabled={readOnly} onChange={(e) => set("expression", e.target.value)} />
        </Field>
      )}

      {mine.filter((i) => !i.field).length > 0 && (
        <ul className="grid gap-1 text-[12.5px] text-red-600 dark:text-red-400">
          {mine
            .filter((i) => !i.field)
            .map((i) => (
              <li key={i.message}>{i.message}</li>
            ))}
        </ul>
      )}

      <div className="grid gap-2">
        <h4 className={label}>Links</h4>
        {incoming.length + outgoing.length === 0 && <p className="text-[13px] text-muted-foreground">No links yet.</p>}
        {incoming.map((e) => (
          <p key={e.id} className="text-[13px] text-muted-foreground">
            From <span className="font-medium text-foreground">{name(e, e.from)}</span>
            {nodeById(workflow, e.from)?.kind === "condition" && <span className="ml-1.5 text-[11px] font-medium uppercase tracking-wide">{e.port}</span>}
          </p>
        ))}
        {outgoing.map((e) => (
          <div key={e.id} className="flex items-center justify-between gap-2 text-[13px] text-muted-foreground">
            <span>
              to <span className="font-medium text-foreground">{name(e, e.to)}</span>
              {node.kind === "condition" && <span className="ml-1.5 text-[11px] font-medium uppercase tracking-wide">{e.port}</span>}
            </span>
            {!readOnly && (
              <Button variant="ghost" size="sm" aria-label={`Remove link to ${name(e, e.to)}`} onClick={() => onRemoveEdge(e.id)}>
                Remove
              </Button>
            )}
          </div>
        ))}
      </div>

      <div className="grid gap-2">
        <h4 className={label}>Config</h4>
        <CodeBlock code={JSON.stringify(json, null, 2)} language="json" wrapToggle={false} />
      </div>

      {!readOnly && (
        <div>
          <Button variant="secondary" className={cn("border-red-500/30 bg-red-500/10 text-red-700 hover:bg-red-500/15 dark:text-red-300")} onClick={onDelete}>
            Delete step
          </Button>
        </div>
      )}
    </div>
  );
}
