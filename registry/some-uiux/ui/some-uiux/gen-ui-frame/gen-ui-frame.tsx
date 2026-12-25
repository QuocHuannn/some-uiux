"use client";
/** @registry name="gen-ui-frame" type="ui" title="Gen UI frame" description="An agent streams a JSON UI spec and the frame builds the real interface from it, piece by piece, from a whitelist of types. Nothing is evaluated." */

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { Chart, type ChartDatum } from "@/components/ui/some-uiux/chart/chart";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { DataTable } from "@/components/ui/some-uiux/data-table/data-table";
import { Input } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { cn } from "@/lib/some-uiux/utils";
import { DEFAULT_SPECS, parsePartial, validateSpec, type NodeSpec, type SpecIssue, type SpecNode } from "./gen-ui-utils";

export { DEFAULT_SPECS, parsePartial, validateSpec } from "./gen-ui-utils";
export type { NodeSpec, SpecIssue, SpecNode } from "./gen-ui-utils";
export { t as genUiChecks } from "./gen-ui-utils";

export interface GenUiAction {
  action: string;
  /** The id of the button node. */
  id: string;
  label?: string;
  payload?: Record<string, unknown>;
  /** Every field in the frame by name. */
  values: Record<string, unknown>;
}

export interface GenUiContext {
  streaming: boolean;
  values: Record<string, unknown>;
  setValue: (name: string, value: unknown) => void;
  fire: (node: SpecNode) => void;
}

export type GenUiRenderer = (args: { node: SpecNode; children: ReactNode; ctx: GenUiContext }) => ReactNode;
export type GenUiRegistry = Record<string, GenUiRenderer | { render: GenUiRenderer; spec?: NodeSpec }>;

export interface GenUiFrameProps {
  /** The spec as JSON text, as much as has arrived, or an object. */
  spec: string | object | null;
  /** The agent is still sending: new nodes fade in and the controls are disabled. */
  streaming?: boolean;
  registry?: GenUiRegistry;
  onAction?: (action: GenUiAction) => void;
  onValuesChange?: (values: Record<string, unknown>) => void;
  showSpec?: boolean;
  defaultShowSpec?: boolean;
  onShowSpecChange?: (show: boolean) => void;
  title?: ReactNode;
  /** Shown before anything has arrived. */
  empty?: ReactNode;
  /** Height cap of the spec pane. Default 420. */
  specMaxHeight?: number;
  className?: string;
}

const CSS = `
@keyframes sugu-in{from{opacity:0;transform:translateY(4px)}}
.sugu-in{animation:sugu-in var(--su-dur, 180ms) var(--su-ease-out, cubic-bezier(.22, 1, .36, 1)) both}
@media (prefers-reduced-motion: reduce){.sugu-in{animation:none}}
`;

const ROW_ITEM =
  "[&>*]:min-w-0 [&>[data-gen-ui]:not([data-gen-ui=button],[data-gen-ui=badge],[data-gen-ui=switch])]:flex-[1_1_9rem]";

function fieldName(node: SpecNode): string | undefined {
  const n = node.props.name;
  return typeof n === "string" && n ? n : undefined;
}

function Label({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-medium">
        {children}
      </label>
    </span>
  );
}

const TREND = { up: "text-emerald-700 dark:text-emerald-300", down: "text-red-700 dark:text-red-300", flat: "text-muted-foreground" } as const;
const BADGE = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  warning: "bg-amber-500/12 text-amber-800 dark:text-amber-200",
  danger: "bg-red-500/10 text-red-700 dark:text-red-300",
  info: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
} as const;
const TEXT = {
  heading: "text-[15px] font-semibold tracking-tight text-foreground",
  body: "text-[13px] leading-relaxed text-foreground",
  muted: "text-[13px] leading-relaxed text-muted-foreground",
} as const;

const CHART_FALLBACK = ["oklch(0.585 0.2 277)", "oklch(0.7 0.15 160)", "oklch(0.75 0.15 70)", "oklch(0.65 0.2 25)", "oklch(0.65 0.15 230)"];

const asString = (v: unknown) => (typeof v === "string" ? v : v === undefined || v === null ? "" : String(v));

function CellText({ v }: { v: unknown }) {
  return <>{typeof v === "string" || typeof v === "number" ? String(v) : v === undefined || v === null ? "" : JSON.stringify(v)}</>;
}

/** The built-in renderers. Every one draws text as text: no HTML, no style, no link, no handler from the spec. */
const BUILTIN: Record<string, GenUiRenderer> = {
  stack: ({ node, children }) => (
    <div className={cn("flex min-w-0", node.props.direction === "row" ? `flex-row flex-wrap items-stretch ${ROW_ITEM}` : "flex-col", node.props.gap === "sm" ? "gap-2" : node.props.gap === "lg" ? "gap-5" : "gap-3")}>
      {children}
    </div>
  ),
  card: ({ node, children }) => {
    const title = asString(node.props.title);
    const description = asString(node.props.description);
    return (
      <Card className="min-w-0">
        {(title || description) && (
          <CardHeader>
            {title && <CardTitle>{title}</CardTitle>}
            {description && <CardDescription>{description}</CardDescription>}
          </CardHeader>
        )}
        {node.children.length > 0 && (
          <CardContent className={cn(!(title || description) && "pt-4.5")}>
            <div className="flex flex-col gap-3">{children}</div>
          </CardContent>
        )}
      </Card>
    );
  },
  text: ({ node }) => <p className={cn("break-words whitespace-pre-wrap", TEXT[(node.props.tone as keyof typeof TEXT) ?? "body"])}>{asString(node.props.text)}</p>,
  badge: ({ node }) => (
    <span className={cn("inline-flex w-fit items-center rounded-full px-2 py-0.5 text-[11.5px] font-medium", BADGE[(node.props.tone as keyof typeof BADGE) ?? "neutral"])}>{asString(node.props.label)}</span>
  ),
  stat: ({ node }) => {
    const label = asString(node.props.label);
    const trend = (node.props.trend as keyof typeof TREND | undefined) ?? "flat";
    return (
      <div role="group" aria-label={label || undefined} className="flex h-full min-w-0 flex-col gap-0.5 rounded-xl border border-border bg-muted/30 px-3.5 py-3">
        <span className="truncate text-[12px] text-muted-foreground">{label}</span>
        <span className="text-[22px] leading-tight font-semibold tracking-tight text-foreground tabular-nums">{asString(node.props.value)}</span>
        {node.props.delta !== undefined && <span className={cn("text-[12px] font-medium tabular-nums", TREND[trend])}>{asString(node.props.delta)}</span>}
      </div>
    );
  },
  table: ({ node }) => {
    const cols = (node.props.columns as { key: string; label: string; align?: "center" | "end" }[] | undefined) ?? [];
    const rows = (node.props.rows as Record<string, unknown>[] | undefined) ?? [];
    return (
      <DataTable
        aria-label={asString(node.props.label) || "Table"}
        rows={rows.map((r, i) => ({ ...r, __i: String(i) }))}
        getRowId={(r) => r.__i as string}
        columns={cols.map((c) => ({
          id: c.key,
          header: c.label,
          align: c.align === "end" ? ("end" as const) : c.align === "center" ? ("center" as const) : ("start" as const),
          accessor: (r: Record<string, unknown>) => r[c.key],
          cell: (r: Record<string, unknown>) => <CellText v={r[c.key]} />,
          sortable: true,
          hideable: false,
        }))}
        search={false}
        controls={false}
        pageSize={false}
        maxHeight={280}
      />
    );
  },
  chart: ({ node }) => {
    const kind = (node.props.kind as "bar" | "line" | "area" | undefined) ?? "bar";
    const sr = (node.props.series as { key: string; label: string }[] | undefined) ?? [];
    return (
      <Chart
        type={kind}
        label={asString(node.props.label) || "Chart"}
        x={asString(node.props.x) || "x"}
        series={sr.map((x, i) => ({ ...x, color: `var(--su-chart-${(i % 5) + 1}, ${CHART_FALLBACK[i % 5]})` }))}
        data={(node.props.data as ChartDatum[] | undefined) ?? []}
        height={typeof node.props.height === "number" ? Math.min(400, Math.max(80, node.props.height)) : 160}
        legend={sr.length > 1}
      />
    );
  },
  input: function InputNode({ node, ctx }) {
    return <FieldNode node={node} ctx={ctx} render={(id, v, set, disabled) => <Input id={id} name={fieldName(node)} type={node.props.kind === "email" ? "email" : node.props.kind === "number" ? "number" : "text"} placeholder={asString(node.props.placeholder)} value={asString(v)} disabled={disabled} onChange={(e) => set(e.target.value)} />} />;
  },
  textarea: function TextareaNode({ node, ctx }) {
    return <FieldNode node={node} ctx={ctx} render={(id, v, set, disabled) => <Textarea id={id} name={fieldName(node)} placeholder={asString(node.props.placeholder)} value={asString(v)} disabled={disabled} onChange={(e) => set(e.target.value)} />} />;
  },
  select: function SelectNode({ node, ctx }) {
    const options = (node.props.options as { value: string; label: string }[] | undefined) ?? [];
    return <FieldNode node={node} ctx={ctx} render={(id, v, set, disabled) => <Select id={id} name={fieldName(node)} options={options} placeholder={asString(node.props.placeholder) || "Choose"} value={asString(v)} disabled={disabled} onChange={(e) => set(e.target.value)} />} />;
  },
  switch: ({ node, ctx }) => {
    const name = fieldName(node);
    return <Switch label={asString(node.props.label)} checked={name ? Boolean(ctx.values[name]) : Boolean(node.props.checked)} disabled={ctx.streaming || !name} onCheckedChange={(c) => name && ctx.setValue(name, c)} />;
  },
  button: ({ node, ctx }) => (
    <Button variant={(node.props.variant as "primary" | "secondary" | "destructive" | undefined) ?? "secondary"} disabled={ctx.streaming} onClick={() => ctx.fire(node)}>
      {asString(node.props.label) || asString(node.props.action) || "Button"}
    </Button>
  ),
  divider: () => <hr className="border-t border-border" />,
};

function FieldNode({ node, ctx, render }: { node: SpecNode; ctx: GenUiContext; render: (id: string, value: unknown, set: (v: unknown) => void, disabled: boolean) => ReactNode }) {
  const id = useId();
  const name = fieldName(node);
  const label = asString(node.props.label);
  return (
    <div className="flex flex-col gap-1.5">
      {label && <Label htmlFor={id}>{label}</Label>}
      {render(id, name ? ctx.values[name] : node.props.value, (v) => name && ctx.setValue(name, v), ctx.streaming || !name)}
    </div>
  );
}

/** Mounts with the arrival animation if the stream was still going when it appeared. */
function Shell({ node, index, streaming, children }: { node: SpecNode; index: number; streaming: boolean; children: ReactNode }) {
  const [animate] = useState(streaming);
  return (
    <div data-gen-ui={node.type} className={cn("min-w-0", animate && "sugu-in")} style={animate ? { animationDelay: `${(index % 4) * 40}ms` } : undefined}>
      {children}
    </div>
  );
}

function defaults(node: SpecNode | null, out: Record<string, unknown> = {}): Record<string, unknown> {
  if (!node) return out;
  const name = fieldName(node);
  if (name && !node.unknown) {
    if (node.type === "switch") out[name] = node.props.checked === true;
    else if (node.type === "input" || node.type === "textarea" || node.type === "select") out[name] = typeof node.props.value === "string" ? node.props.value : "";
  }
  node.children.forEach((c) => defaults(c, out));
  return out;
}

function sameValues(a: Record<string, unknown>, b: Record<string, unknown>) {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => Object.is(a[k], b[k]));
}

/** A spec that streams in as JSON, drawn as the real components, from a whitelist of types. */
export function GenUiFrame({
  spec,
  streaming = false,
  registry,
  onAction,
  onValuesChange,
  showSpec: showProp,
  defaultShowSpec = false,
  onShowSpecChange,
  title = "Generated interface",
  empty,
  specMaxHeight = 420,
  className,
}: GenUiFrameProps) {
  const paneId = useId();
  const titleId = useId();
  const [ownShow, setOwnShow] = useState(defaultShowSpec);
  const show = showProp ?? ownShow;
  const setShow = (v: boolean) => {
    if (showProp === undefined) setOwnShow(v);
    onShowSpecChange?.(v);
  };

  const parsed = useMemo(() => (typeof spec === "string" ? parsePartial(spec) : { value: spec ?? undefined, complete: spec !== null, error: undefined as string | undefined }), [spec]);
  const whole = parsed.complete && !streaming;

  const specs = useMemo(() => {
    const m: Record<string, NodeSpec | null> = { ...DEFAULT_SPECS };
    for (const [k, v] of Object.entries(registry ?? {})) m[k] = typeof v === "function" ? null : (v.spec ?? null);
    return m;
  }, [registry]);
  const result = useMemo(() => validateSpec(parsed.value, { complete: parsed.complete, specs }), [parsed, specs]);
  const issues: SpecIssue[] = parsed.error ? [{ path: "", message: parsed.error }, ...result.issues] : result.issues;

  const initial = useMemo(() => defaults(result.tree), [result.tree]);
  const [edits, setEdits] = useState<Record<string, unknown>>({});
  // A new document (the spec restarted) forgets what was typed.
  const source = typeof spec === "string" ? spec : "";
  const [sawText, setSawText] = useState(source);
  if (source !== sawText) {
    setSawText(source);
    if (typeof spec === "string" && !source.startsWith(sawText)) setEdits({});
  }
  const values = useMemo(() => ({ ...initial, ...edits }), [initial, edits]);
  const lastValues = useRef<Record<string, unknown> | null>(null);
  const notify = useRef(onValuesChange);
  useEffect(() => {
    notify.current = onValuesChange;
  });
  useEffect(() => {
    if (lastValues.current && sameValues(lastValues.current, values)) return;
    lastValues.current = values;
    if (Object.keys(values).length) notify.current?.(values);
  }, [values]);

  const setValue = useCallback((name: string, v: unknown) => setEdits((e) => ({ ...e, [name]: v })), []);
  const fire = useCallback(
    (node: SpecNode) => {
      const action = typeof node.props.action === "string" ? node.props.action : "";
      onAction?.({ action, id: node.id, label: typeof node.props.label === "string" ? node.props.label : undefined, payload: node.props.payload as Record<string, unknown> | undefined, values });
    },
    [onAction, values],
  );
  const ctx: GenUiContext = { streaming, values, setValue, fire };

  function draw(node: SpecNode, index: number): ReactNode {
    const children = node.children.map((c, i) => draw(c, i));
    const custom = registry && Object.prototype.hasOwnProperty.call(registry, node.type) ? registry[node.type] : undefined;
    let body: ReactNode;
    if (node.unknown) {
      body = (
        <div data-gen-ui-unknown="true" className="flex min-w-0 flex-col gap-2 rounded-xl border border-dashed border-border px-3 py-2 text-[12.5px] text-muted-foreground">
          <span>
            Can&apos;t draw <code className="font-mono text-foreground">{node.type}</code>
          </span>
          {children}
        </div>
      );
    } else if (custom) {
      const render = typeof custom === "function" ? custom : custom.render;
      body = render({ node, children, ctx });
    } else {
      body = BUILTIN[node.type]!({ node, children, ctx });
    }
    return (
      <Shell key={node.path} node={node} index={index} streaming={streaming}>
        {body}
      </Shell>
    );
  }

  const text = typeof spec === "string" ? spec : spec ? JSON.stringify(spec, null, 2) : "";
  const pretty = useMemo(() => {
    if (!parsed.complete) return text;
    try {
      return JSON.stringify(parsed.value, null, 2);
    } catch {
      return text;
    }
  }, [parsed, text]);

  const count = result.count;
  const summary = streaming ? `Building: ${count} ${count === 1 ? "element" : "elements"}` : count ? `${count} ${count === 1 ? "element" : "elements"}${issues.length ? `, ${issues.length} ${issues.length === 1 ? "issue" : "issues"}` : ""}` : "";
  const nothing = !result.tree;

  return (
    <section aria-labelledby={typeof title === "string" ? undefined : titleId} aria-label={typeof title === "string" ? title : undefined} aria-busy={streaming || undefined} className={cn("@container flex min-w-0 flex-col rounded-2xl border bg-card text-[13px] text-card-foreground shadow-xs", className)}>
      <style href="su-gen-ui" precedence="default">
        {CSS}
      </style>
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span id={titleId} className="truncate text-[13px] font-semibold tracking-tight text-foreground">
            {title}
          </span>
          {summary && (
            <span aria-hidden="true" className="text-[12px] text-muted-foreground tabular-nums">
              {summary}
            </span>
          )}
          <span role="status" className="sr-only">
            {!streaming ? summary : ""}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={show}
          aria-controls={paneId}
          onClick={() => setShow(!show)}
          icon={
            <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5.5 4 2 8l3.5 4M10.5 4 14 8l-3.5 4" />
            </svg>
          }
        >
          View spec
        </Button>
      </header>
      <div className={cn("grid min-w-0 gap-0 border-t", show && "@2xl:grid-cols-2 @2xl:divide-x")}>
        <div className="min-w-0 p-4">{nothing ? <div className="text-[13px] text-muted-foreground">{empty ?? null}</div> : draw(result.tree!, 0)}</div>
        <div id={paneId} hidden={!show} className={cn("min-w-0 flex-col gap-3 border-t p-4 @2xl:border-t-0", show ? "flex" : "hidden")}>
          <CodeBlock code={pretty || " "} language="json" label="Spec" aria-label="Spec" flush trim={false} wrapToggle defaultWrap copy maxHeight={specMaxHeight} follow={streaming} />
          {whole && issues.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <h4 className="text-[11.5px] font-medium text-muted-foreground">
                {issues.length} {issues.length === 1 ? "issue" : "issues"}
              </h4>
              <ul className="flex flex-col gap-1">
                {issues.map((it, i) => (
                  <li key={i} className="flex gap-2 text-[12.5px]">
                    {it.path && <code className="font-mono text-muted-foreground">{it.path}</code>}
                    <span className="text-foreground">{it.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default GenUiFrame;
