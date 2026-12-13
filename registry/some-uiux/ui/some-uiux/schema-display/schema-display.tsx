"use client";
/** @registry name="schema-display" type="ui" title="Schema Display" description="An API endpoint an agent calls or builds: method and path with its parameters marked, path, query and header parameters, the request body and each response as a field tree with types, required marks, enums and examples." */
// Adapted from vercel/ai-elements (Apache-2.0, © 2023 Vercel, Inc.) packages/elements/src/schema-display.tsx @ca8be60. Modified by some-uiux.

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";

export interface SchemaField {
  name: string;
  /** `string`, `integer`, `object`, `array` … */
  type: string;
  required?: boolean;
  description?: string;
  /** e.g. `email`, `date-time`, `uuid`. */
  format?: string;
  enum?: (string | number)[];
  default?: string | number | boolean;
  example?: string | number | boolean;
  deprecated?: boolean;
  nullable?: boolean;
  /** Fields of an object. */
  properties?: SchemaField[];
  /** The element of an array (its name is ignored). */
  items?: SchemaField;
}

export interface SchemaParameter extends Omit<SchemaField, "properties" | "items"> {
  in: "path" | "query" | "header" | "cookie";
}

export interface SchemaResponse {
  status: number | string;
  description?: string;
  contentType?: string;
  fields?: SchemaField[];
}

export interface SchemaDisplayProps {
  method: HttpMethod;
  /** With `{name}` or `:name` path parameters, e.g. `/v1/invoices/{invoice_id}`. */
  path: string;
  /** Prefix for the copied URL, e.g. `https://api.example.com`. */
  baseUrl?: string;
  summary?: string;
  description?: ReactNode;
  deprecated?: boolean;
  parameters?: SchemaParameter[];
  body?: { contentType?: string; required?: boolean; fields: SchemaField[] };
  responses?: SchemaResponse[];
  /** Fields nested deeper than this start folded. Default 1 (top-level fields show their children). */
  expandDepth?: number;
  className?: string;
}

const METHOD: Record<HttpMethod, string> = {
  GET: "bg-emerald-500/[0.12] text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  POST: "bg-sky-500/[0.12] text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
  PUT: "bg-amber-500/[0.14] text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
  PATCH: "bg-violet-500/[0.12] text-violet-700 dark:bg-violet-400/15 dark:text-violet-300",
  DELETE: "bg-red-500/[0.12] text-red-700 dark:bg-red-400/15 dark:text-red-300",
  HEAD: "bg-foreground/[0.07] text-muted-foreground",
  OPTIONS: "bg-foreground/[0.07] text-muted-foreground",
};

/** Status code colour by class: 2xx green, 3xx neutral, 4xx amber, 5xx red. */
const statusInk = (s: number | string) => {
  const c = String(s)[0];
  return c === "2" ? "text-emerald-700 dark:text-emerald-400" : c === "4" ? "text-amber-700 dark:text-amber-400" : c === "5" ? "text-red-700 dark:text-red-400" : "text-muted-foreground";
};

/** `/a/{id}/b/:slug` → text runs and parameter names. */
export function pathParts(path: string): { text: string; param: boolean }[] {
  const out: { text: string; param: boolean }[] = [];
  const re = /\{([^}]+)\}|:([A-Za-z_]\w*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(path))) {
    if (m.index > last) out.push({ text: path.slice(last, m.index), param: false });
    out.push({ text: m[0], param: true });
    last = re.lastIndex;
  }
  if (last < path.length) out.push({ text: path.slice(last), param: false });
  return out;
}

/** The type as written in docs: `Invoice[]`, `string<email>`, `"draft" | "open"`. */
export function typeLabel(f: Pick<SchemaField, "type" | "format" | "items" | "nullable">): string {
  const base = f.type === "array" && f.items ? `${typeLabel(f.items)}[]` : f.format ? `${f.type}<${f.format}>` : f.type;
  return f.nullable ? `${base} | null` : base;
}

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Chevron = ({ open }: { open: boolean }) => (
  <svg {...S} className={cn("size-3.5 flex-none text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-inout) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 4 4 4-4 4" />
  </svg>
);
const CopyGlyph = () => (
  <svg {...S} className="size-3.5">
    <rect x="5.25" y="5.25" width="8" height="8" rx="1.75" />
    <path d="M10.75 5.25V4A1.75 1.75 0 0 0 9 2.25H4A1.75 1.75 0 0 0 2.25 4v5A1.75 1.75 0 0 0 4 10.75h1.25" />
  </svg>
);
const CheckGlyph = () => (
  <svg {...S} className="size-3.5">
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

const INDENT = 16;

function FieldMeta({ f }: { f: Omit<SchemaField, "name"> }) {
  const chips: ReactNode[] = [];
  if (f.enum?.length)
    chips.push(
      <span key="enum" className="inline-flex flex-wrap items-center gap-1">
        <span className="text-muted-foreground">One of</span>
        {f.enum.map((e) => (
          <code key={String(e)} className="rounded-[5px] bg-foreground/[0.06] px-1 py-px font-mono text-[11.5px] text-foreground/90">
            {typeof e === "string" ? `"${e}"` : e}
          </code>
        ))}
      </span>,
    );
  if (f.default !== undefined)
    chips.push(
      <span key="def">
        <span className="text-muted-foreground">Default </span>
        <code className="font-mono text-[11.5px] text-foreground/90">{JSON.stringify(f.default)}</code>
      </span>,
    );
  if (f.example !== undefined)
    chips.push(
      <span key="ex">
        <span className="text-muted-foreground">Example </span>
        <code className="font-mono text-[11.5px] text-foreground/90">{JSON.stringify(f.example)}</code>
      </span>,
    );
  if (!f.description && !chips.length) return null;
  return (
    <div className="mt-0.5 flex flex-col gap-1 text-[12.5px] leading-snug">
      {f.description && <p className="m-0 text-muted-foreground">{f.description}</p>}
      {chips.length > 0 && <div className="flex flex-wrap items-center gap-x-3 gap-y-1">{chips}</div>}
    </div>
  );
}

function FieldHead({ name, f, location }: { name: string; f: Omit<SchemaField, "name">; location?: string }) {
  return (
    <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <code className={cn("font-mono text-[12.5px] font-medium break-all text-foreground", f.deprecated && "text-muted-foreground line-through")}>{name}</code>
      <span className="font-mono text-[12px] break-all text-muted-foreground">{typeLabel(f)}</span>
      {location && <span className="rounded-[5px] bg-foreground/[0.06] px-1 py-px text-[11px] text-muted-foreground">{location}</span>}
      {f.required && <span className="text-[11.5px] font-medium text-red-700 dark:text-red-400">required</span>}
      {f.deprecated && <span className="text-[11.5px] font-medium text-amber-700 dark:text-amber-400">deprecated</span>}
    </span>
  );
}

function FieldRow({ f, depth, expandDepth }: { f: SchemaField; depth: number; expandDepth: number }) {
  // An object's properties, or the properties of an array's element.
  const kids = f.properties ?? f.items?.properties;
  const [open, setOpen] = useState(depth < expandDepth);
  const id = useId();
  const pad = { paddingLeft: 12 + depth * INDENT } as CSSProperties;
  return (
    <li>
      {kids?.length ? (
        <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} style={pad} className={cn("flex w-full cursor-pointer items-start gap-1.5 py-2 pr-3 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.03] @[30rem]:pr-4", focusRing, "focus-visible:-outline-offset-2")}>
          <span className="mt-px">
            <Chevron open={open} />
          </span>
          <span className="min-w-0 flex-1">
            <FieldHead name={f.name} f={f} />
            <FieldMeta f={f} />
          </span>
        </button>
      ) : (
        <div style={pad} className="flex items-start gap-1.5 py-2 pr-3 @[30rem]:pr-4">
          <span className="w-3.5 flex-none" />
          <span className="min-w-0 flex-1">
            <FieldHead name={f.name} f={f} />
            <FieldMeta f={f} />
          </span>
        </div>
      )}
      {kids?.length ? (
        <Fold open={open}>
          <ul id={id} aria-label={`Fields of ${f.name}`} className="relative m-0 list-none p-0 before:pointer-events-none before:absolute before:inset-y-1 before:left-(--sd-guide) before:w-px before:bg-border" style={{ "--sd-guide": `${12 + depth * INDENT + 6.5}px` } as CSSProperties}>
            {kids.map((k) => (
              <FieldRow key={k.name} f={k} depth={depth + 1} expandDepth={expandDepth} />
            ))}
          </ul>
        </Fold>
      ) : null}
    </li>
  );
}

function Fields({ fields, expandDepth, label }: { fields: SchemaField[]; expandDepth: number; label: string }) {
  return (
    <ul aria-label={label} className="m-0 list-none divide-y divide-border/60 p-0">
      {fields.map((f) => (
        <FieldRow key={f.name} f={f} depth={0} expandDepth={expandDepth} />
      ))}
    </ul>
  );
}

function Section({ title, meta, children }: { title: string; meta?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <section aria-label={title} className="border-t border-border">
      <button type="button" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} className={cn("flex min-h-10 w-full cursor-pointer items-center gap-2 bg-muted/30 px-3 py-2 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/50 @[30rem]:px-4", focusRing, "focus-visible:-outline-offset-2")}>
        <Chevron open={open} />
        <span className="text-[12.5px] font-semibold text-foreground">{title}</span>
        {meta && <span className="ml-auto flex min-w-0 items-center gap-2 text-[12px] text-muted-foreground">{meta}</span>}
      </button>
      <Fold open={open}>
        <div id={id} className="border-t border-border/60">
          {children}
        </div>
      </Fold>
    </section>
  );
}

/** An API endpoint: method and path, parameters, request body and responses as field trees. */
export function SchemaDisplay({ method, path, baseUrl, summary, description, deprecated, parameters = [], body, responses = [], expandDepth = 1, className }: SchemaDisplayProps) {
  const [status, setStatus] = useState(responses[0] ? String(responses[0].status) : "");
  const current = responses.find((r) => String(r.status) === status) ?? responses[0];
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const url = `${baseUrl ?? ""}${path}`;
  const tabsId = useId();

  return (
    <article data-slot="schema-display" aria-label={`${method} ${path}`} className={cn("@container min-w-0 overflow-hidden rounded-[14px] border border-border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <header className="flex flex-col gap-1.5 px-3 py-3 @[30rem]:px-4">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className={cn("mt-px inline-flex h-6 flex-none items-center rounded-[6px] px-2 font-mono text-[11.5px] font-semibold tracking-wide", METHOD[method])}>{method}</span>
          <code className={cn("min-w-0 flex-1 pt-0.5 font-mono text-[13.5px] leading-snug break-all text-foreground", deprecated && "line-through decoration-muted-foreground")}>
            {pathParts(path).map((p, i) =>
              p.param ? (
                <span key={i} className="rounded-[4px] bg-sky-500/[0.1] px-0.5 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">
                  {p.text}
                </span>
              ) : (
                <span key={i}>{p.text}</span>
              ),
            )}
          </code>
          <button
            type="button"
            onClick={async () => {
              try {
                await writeClipboard(url);
              } catch {
                return;
              }
              setCopied(true);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => setCopied(false), 1600);
            }}
            aria-label={copied ? "Copied to clipboard" : `Copy ${baseUrl ? "URL" : "path"}`}
            className={cn("inline-flex size-7 flex-none cursor-pointer items-center justify-center rounded-[7px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/[0.06] hover:text-foreground pointer-coarse:size-9", focusRing)}
          >
            {copied ? <CheckGlyph /> : <CopyGlyph />}
          </button>
          <span role="status" aria-live="polite" className="sr-only">
            {copied ? `${baseUrl ? "URL" : "Path"} copied to clipboard` : ""}
          </span>
        </div>
        {(summary || deprecated) && (
          <p className="m-0 flex flex-wrap items-center gap-2 text-[13.5px] font-medium text-foreground">
            {summary}
            {deprecated && <span className="rounded-full bg-amber-500/[0.14] px-2 py-px text-[11.5px] font-medium text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">Deprecated</span>}
          </p>
        )}
        {description && <div className="text-[13px] leading-[1.55] text-muted-foreground">{description}</div>}
      </header>
      {parameters.length > 0 && (
        <Section title="Parameters" meta={`${parameters.length}`}>
          <ul aria-label="Parameters" className="m-0 list-none divide-y divide-border/60 p-0">
            {parameters.map((p) => (
              <li key={`${p.in}:${p.name}`} className="py-2 pr-3 pl-8 @[30rem]:pr-4 @[30rem]:pl-[2.125rem]">
                <FieldHead name={p.name} f={p} location={p.in} />
                <FieldMeta f={p} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {body && (
        <Section
          title="Request body"
          meta={
            <>
              {body.required && <span className="font-medium text-red-700 dark:text-red-400">required</span>}
              {body.contentType && <code className="truncate font-mono text-[11.5px]">{body.contentType}</code>}
            </>
          }
        >
          <Fields fields={body.fields} expandDepth={expandDepth} label="Request body fields" />
        </Section>
      )}
      {responses.length > 0 && current && (
        <Section title="Responses" meta={current.contentType && <code className="truncate font-mono text-[11.5px]">{current.contentType}</code>}>
          {responses.length > 1 && (
            <div className="overflow-x-auto px-3 pt-2.5 @[30rem]:px-4">
              <SegmentedControl
                aria-label="Response status"
                size="sm"
                role="tablist"
                value={String(current.status)}
                onValueChange={setStatus}
                options={responses.map((r) => ({ value: String(r.status), id: `${tabsId}-t-${r.status}`, controls: `${tabsId}-p`, label: <span className={cn("font-mono tabular-nums", statusInk(r.status))}>{r.status}</span> }))}
              />
            </div>
          )}
          <div id={`${tabsId}-p`} role={responses.length > 1 ? "tabpanel" : undefined} aria-labelledby={responses.length > 1 ? `${tabsId}-t-${current.status}` : undefined}>
            <p className="m-0 flex items-baseline gap-2 px-3 pt-2.5 pb-1 text-[13px] @[30rem]:px-4">
              {responses.length === 1 && <span className={cn("font-mono font-semibold tabular-nums", statusInk(current.status))}>{current.status}</span>}
              <span className="text-muted-foreground">{current.description ?? (current.fields?.length ? "" : "No body")}</span>
            </p>
            {current.fields?.length ? <Fields key={String(current.status)} fields={current.fields} expandDepth={expandDepth} label={`Fields of the ${current.status} response`} /> : <div className="h-1.5" />}
          </div>
        </Section>
      )}
    </article>
  );
}
