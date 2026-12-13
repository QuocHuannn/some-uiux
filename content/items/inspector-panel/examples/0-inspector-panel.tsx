"use client";

import { Fragment, useState, type MouseEvent, type ReactNode } from "react";
import { InspectorPanel, type InspectorSection, type InspectorValue, type InspectorValues } from "@/components/ui/some-uiux/inspector-panel/inspector-panel";
import { Button } from "@/components/ui/some-uiux/button";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { PRESSED } from "@/components/docs/example-kit";

export const title = "Inspector Panel";
export const flush = true;

type Kind = "trigger" | "agent" | "tool";
interface Node {
  id: string;
  kind: Kind;
  values: InspectorValues;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ICON: Record<Kind, ReactNode> = {
  trigger: (
    <svg {...svg}>
      <path d="M8.75 2.25 4 9h4l-.75 4.75L12 7H8z" />
    </svg>
  ),
  agent: (
    <svg {...svg}>
      <rect x="3" y="5" width="10" height="7.5" rx="2" />
      <path d="M8 5V2.75M6 8.5v.5M10 8.5v.5" />
    </svg>
  ),
  tool: (
    <svg {...svg}>
      <path d="M9.75 3.25a3 3 0 0 0-3.6 3.9L3 10.3 5.7 13l3.15-3.15a3 3 0 0 0 3.9-3.6l-1.8 1.8-1.6-.4-.4-1.6z" />
    </svg>
  ),
};
const KIND_LABEL: Record<Kind, [string, string]> = { trigger: ["Trigger", "triggers"], agent: ["Agent", "agents"], tool: ["Tool", "tools"] };

const MODELS = [
  { value: "a-large", label: "Provider A · Large" },
  { value: "a-small", label: "Provider A · Small" },
  { value: "b-reason", label: "Provider B · Reasoning" },
];

const SECTIONS: Record<Kind, InspectorSection[]> = {
  trigger: [
    {
      id: "general",
      title: "General",
      fields: [
        { key: "name", label: "Name", type: "text", validate: (v) => (String(v ?? "").trim() ? null : "Give the node a name.") },
        { key: "id", label: "Node id", type: "readonly", copy: true, mono: true },
      ],
    },
    {
      id: "trigger",
      title: "Trigger",
      fields: [
        {
          key: "source",
          label: "Source",
          type: "select",
          options: [
            { value: "inbox", label: "Support inbox" },
            { value: "widget", label: "Help center widget" },
            { value: "api", label: "API" },
          ],
        },
        { key: "filter", label: "Filter", type: "text", mono: true, placeholder: "priority:high", hint: "Only tickets that match start a run." },
        { key: "batch", label: "Batch tickets", type: "switch", hint: "Wait up to 30 s and send several at once." },
      ],
    },
  ],
  agent: [
    {
      id: "general",
      title: "General",
      fields: [
        { key: "name", label: "Name", type: "text", validate: (v) => (String(v ?? "").trim() ? null : "Give the agent a name.") },
        { key: "id", label: "Node id", type: "readonly", copy: true, mono: true },
        { key: "instructions", label: "Instructions", type: "textarea", rows: 3 },
      ],
    },
    {
      id: "model",
      title: "Model",
      fields: [
        { key: "model", label: "Model", type: "select", options: MODELS },
        { key: "temperature", label: "Temperature", type: "slider", min: 0, max: 2, step: 0.1, format: (n) => n.toFixed(1) },
        {
          key: "maxTokens",
          label: "Max output",
          type: "number",
          min: 1,
          step: 256,
          unit: "tokens",
          validate: (v, all) => (Number(v) > (all.model === "a-small" ? 8192 : 32768) ? `This model writes at most ${all.model === "a-small" ? "8,192" : "32,768"} tokens.` : null),
        },
        {
          key: "effort",
          label: "Reasoning",
          type: "segmented",
          options: [
            { value: "low", label: "Low" },
            { value: "medium", label: "Medium" },
            { value: "high", label: "High" },
          ],
        },
      ],
    },
    {
      id: "behaviour",
      title: "Behaviour",
      fields: [
        {
          key: "toolChoice",
          label: "Tool use",
          type: "segmented",
          options: [
            { value: "auto", label: "Auto" },
            { value: "required", label: "Required" },
            { value: "none", label: "None" },
          ],
        },
        { key: "retries", label: "Retries", type: "number", min: 0, max: 5 },
        { key: "timeout", label: "Timeout", type: "number", min: 5, max: 600, step: 5, unit: "s" },
        { key: "stream", label: "Stream output", type: "switch" },
      ],
    },
    {
      id: "guardrails",
      title: "Guardrails",
      defaultOpen: false,
      fields: [
        { key: "redact", label: "Redact PII", type: "switch", disabled: "Set by the workspace policy." },
        { key: "budget", label: "Budget per run", type: "number", min: 0, step: 0.05, unit: "USD", hint: "The run stops when it would spend more." },
      ],
    },
  ],
  tool: [
    {
      id: "general",
      title: "General",
      fields: [
        { key: "name", label: "Name", type: "text", validate: (v) => (String(v ?? "").trim() ? null : "Give the tool a name.") },
        { key: "id", label: "Node id", type: "readonly", copy: true, mono: true },
      ],
    },
    {
      id: "search",
      title: "Search",
      fields: [
        {
          key: "index",
          label: "Index",
          type: "select",
          options: [
            { value: "help", label: "Help center · 1,204 docs" },
            { value: "policies", label: "Policies · 86 docs" },
          ],
        },
        { key: "topK", label: "Results", type: "number", min: 1, max: 20 },
        { key: "minScore", label: "Min score", type: "slider", min: 0, max: 1, step: 0.05, format: (n) => n.toFixed(2) },
        { key: "cache", label: "Cache results", type: "switch" },
      ],
    },
  ],
};

const DEFAULTS: Record<Kind, InspectorValues> = {
  trigger: { source: "inbox", filter: "", batch: false },
  agent: { model: "a-large", temperature: 0.7, maxTokens: 4096, effort: "medium", toolChoice: "auto", retries: 2, timeout: 120, stream: true, redact: true, budget: 0.25 },
  tool: { index: "help", topK: 5, minScore: 0.5, cache: true },
};

const START: Node[] = [
  { id: "node_ticket", kind: "trigger", values: { name: "New ticket", id: "node_ticket", source: "inbox", filter: "priority:high", batch: false } },
  {
    id: "node_triage",
    kind: "agent",
    values: {
      name: "Triage",
      id: "node_triage",
      instructions: "Label the ticket (billing, bug, how-to), set urgency, and pull the order if one is mentioned.",
      model: "a-small",
      temperature: 0.2,
      maxTokens: 1024,
      effort: "low",
      toolChoice: "auto",
      retries: 2,
      timeout: 60,
      stream: false,
      redact: true,
      budget: 0.05,
    },
  },
  { id: "node_search", kind: "tool", values: { name: "Search docs", id: "node_search", index: "help", topK: 5, minScore: 0.55, cache: true } },
  {
    id: "node_reply",
    kind: "agent",
    values: {
      name: "Reply drafter",
      id: "node_reply",
      instructions: "Draft a reply in the customer's language. Cite the help center article you used.",
      model: "a-large",
      temperature: 0.7,
      maxTokens: 4096,
      effort: "medium",
      toolChoice: "required",
      retries: 2,
      timeout: 120,
      stream: true,
      redact: true,
      budget: 0.25,
    },
  },
];

export default function InspectorPanelExample() {
  const [nodes, setNodes] = useState(START);
  const [selected, setSelected] = useState<string[]>(["node_triage"]);
  // Touch has no Shift: a toggle that makes every tap add to (or take from) the selection.
  const [several, setSeveral] = useState(false);

  const picked = nodes.filter((n) => selected.includes(n.id));
  const kind = picked[0]?.kind;

  const select = (e: MouseEvent, n: Node) => {
    const extend = several || e.shiftKey || e.metaKey || e.ctrlKey;
    if (!extend || kind !== n.kind) return setSelected([n.id]);
    setSelected((s) => (s.includes(n.id) ? (s.length > 1 ? s.filter((x) => x !== n.id) : s) : [...s, n.id]));
  };
  const change = (key: string, value: InspectorValue) => setNodes((all) => all.map((n) => (selected.includes(n.id) ? { ...n, values: { ...n.values, [key]: value } } : n)));
  const changedCount = picked.reduce((sum, n) => sum + Object.keys(DEFAULTS[n.kind]).filter((k) => n.values[k] !== DEFAULTS[n.kind][k]).length, 0);

  return (
    <div className="grid gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]">
      <div className="grid min-w-0 content-start gap-3 rounded-xl border bg-[color-mix(in_srgb,var(--muted)_45%,var(--background))] bg-[radial-gradient(color-mix(in_srgb,var(--foreground)_9%,transparent)_1px,transparent_1px)] bg-size-[16px_16px] p-4">
        <div role="group" aria-label="Workflow nodes" aria-describedby="inspector-canvas-hint" className="flex flex-col items-stretch gap-0 sm:items-center">
          {nodes.map((n, i) => {
            const on = selected.includes(n.id);
            return (
              <Fragment key={n.id}>
                {i > 0 && <span aria-hidden="true" className="mx-auto h-5 w-px bg-border" />}
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={(e) => select(e, n)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 text-left transition-[box-shadow,border-color] duration-(--su-dur-fast) motion-reduce:transition-none sm:w-72",
                    on
                      ? "border-[color:var(--su-accent,var(--primary))] shadow-[0_0_0_1px_var(--su-accent,var(--primary)),0_6px_16px_-8px_rgb(0_0_0/0.25)]"
                      : "shadow-[0_1px_2px_rgb(0_0_0/0.05)] hover:border-[color-mix(in_srgb,var(--foreground)_25%,var(--border))]",
                    focusRing,
                  )}
                >
                  <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-[9px] bg-muted text-muted-foreground [&_svg]:size-4">
                    {ICON[n.kind]}
                  </span>
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate text-[13.5px] font-medium">{String(n.values.name || "Untitled")}</span>
                    <span className="truncate text-[12px] text-muted-foreground">
                      {KIND_LABEL[n.kind][0]}
                      {n.kind === "agent" && ` · ${MODELS.find((m) => m.value === n.values.model)?.label ?? ""}`}
                    </span>
                  </span>
                </button>
              </Fragment>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
          <Button size="xs" variant="secondary" aria-pressed={several} onClick={() => setSeveral(!several)} className={cn(several && PRESSED)}>
            Select several
          </Button>
          <p id="inspector-canvas-hint" className="text-center text-[12px] text-muted-foreground">
            Shift-click, or turn on Select several, to edit nodes of the same kind together.
          </p>
        </div>
      </div>

      <InspectorPanel
        className="h-[560px] lg:h-[600px]"
        sections={kind ? SECTIONS[kind] : []}
        values={picked.length === 0 ? null : picked.length === 1 ? picked[0].values : picked.map((n) => n.values)}
        defaults={kind ? DEFAULTS[kind] : undefined}
        onChange={change}
        icon={kind ? ICON[kind] : undefined}
        title={picked.length === 1 ? String(picked[0].values.name || "Untitled") : kind ? `${picked.length} ${KIND_LABEL[kind][1]}` : "Nothing selected"}
        subtitle={picked.length === 1 ? `${KIND_LABEL[kind!][0]} · ${picked[0].id}` : kind ? "Changes apply to all of them" : undefined}
        actions={
          picked.length > 0 && (
            <Button size="xs" variant="ghost" onClick={() => setSelected([])}>
              Deselect
            </Button>
          )
        }
        empty="Select a node on the canvas to see its settings."
        footer={
          <>
            <span className="min-w-0 flex-1 truncate text-[12px] text-muted-foreground tabular-nums">{changedCount === 0 ? "All defaults" : `${changedCount} ${changedCount === 1 ? "setting differs" : "settings differ"} from the defaults`}</span>
            <Button
              size="xs"
              variant="secondary"
              disabled={changedCount === 0}
              onClick={() => setNodes((all) => all.map((n) => (selected.includes(n.id) ? { ...n, values: { ...n.values, ...DEFAULTS[n.kind] } } : n)))}
            >
              Reset all
            </Button>
          </>
        }
      />
    </div>
  );
}
