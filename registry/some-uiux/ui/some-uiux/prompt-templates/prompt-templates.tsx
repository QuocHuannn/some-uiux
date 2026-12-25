"use client";
/** @registry name="prompt-templates" type="ui" title="Prompt Templates" description="Saved prompts you fill in place: a searchable list, the template as a sentence with its variables as fields, the assembled prompt, a token estimate, Copy and Use prompt." */

import { useCallback, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Menu, type MenuItem } from "@/components/ui/some-uiux/menu";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import {
  assemble,
  estimateTokens as defaultEstimate,
  fieldsOf,
  isFilled,
  labelOf,
  listNames,
  missingOf,
  parseBody,
  pieceText,
  splitPunct,
  type FieldSpec,
  type PromptTemplate,
  type Segment,
  type TemplateValues,
} from "./prompt-templates-utils";

export type { PromptTemplate, TemplateValues } from "./prompt-templates-utils";

export interface PromptTemplatesProps {
  templates: PromptTemplate[];
  selected?: string;
  defaultSelected?: string;
  onSelectedChange?: (id: string) => void;
  values?: TemplateValues;
  defaultValues?: TemplateValues;
  onValuesChange?: (values: TemplateValues) => void;
  /** Called with the assembled text once every required field is filled. */
  onUse?: (text: string, values: Record<string, string>, template: PromptTemplate) => void;
  /** Default "Use prompt". */
  useLabel?: ReactNode;
  /** Called after Copy puts the assembled prompt on the clipboard. */
  onCopy?: (text: string) => void;
  /** Default: about 4 characters a token. */
  estimateTokens?: (text: string) => number;
  /** Shown when the search finds nothing. Default "No templates match.". */
  emptyText?: ReactNode;
  /** The card's border and radius. false renders flush. Default true. */
  frame?: boolean;
  /** Level of the open template's title heading. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  className?: string;
}

function useControllable<T>(prop: T | undefined, initial: T, onChange?: (v: T) => void): [T, (v: T) => void] {
  const [inner, setInner] = useState(initial);
  const value = prop !== undefined ? prop : inner;
  const set = useCallback(
    (v: T) => {
      if (prop === undefined) setInner(v);
      onChange?.(v);
    },
    [prop, onChange],
  );
  return [value, set];
}

const NONE = "\u0000none";
const TAG = "flex-none rounded border border-border px-1.5 text-[11px] leading-[18px] font-normal text-muted-foreground";
const FIELD =
  "inline-block h-[1.4em] px-0.5 py-0 align-baseline text-[length:inherit] leading-[1.4em] font-medium outline-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:ring-2 focus-visible:ring-ring/70";
const FILLED =
  "rounded-[3px] border-0 border-b border-transparent bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_10%,transparent)] text-foreground dark:bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_16%,transparent)]";
const BLANK = "rounded-none border-0 border-b border-dashed border-foreground/40 bg-transparent";
const AUTO = "max-w-full text-ellipsis supports-[field-sizing:content]:w-auto! supports-[field-sizing:content]:[field-sizing:content]";

const Chevron = () => (
  <svg aria-hidden="true" viewBox="0 0 8 5" className="ml-1 inline-block h-[0.32em] w-[0.5em] align-middle opacity-60">
    <path d="M.5.5 4 4 7.5.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);

interface FieldProps {
  field: FieldSpec;
  value: string;
  onChange: (v: string) => void;
  onUse: () => void;
  register: (name: string, el: HTMLElement | null) => void;
  grouped: boolean;
}

function Field({ field, value, onChange, onUse, register, grouped }: FieldProps) {
  const filled = isFilled(value);
  const label = labelOf(field.name);
  const spacing = grouped ? "ml-0.5" : "mx-0.5";
  if (field.options) {
    const items: MenuItem[] = [
      ...(field.optional ? [{ id: NONE, label: "None", kind: "radio" as const, checked: !filled }] : []),
      ...field.options.map((o) => ({ id: o, label: o, kind: "radio" as const, checked: value === o })),
    ];
    return (
      <Menu
        role="listbox"
        aria-label={label + (field.optional ? " (optional)" : "")}
        items={items}
        onSelect={(item) => onChange(item.id === NONE ? "" : item.id)}
        trigger={
          <button
            type="button"
            data-var={field.name}
            ref={(el) => register(field.name, el)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                onUse();
              }
            }}
            className={cn(FIELD, filled ? FILLED : [BLANK, "text-muted-foreground"], spacing, "cursor-pointer whitespace-nowrap")}
          >
            <span className="sr-only">
              {label}
              {field.optional ? " (optional)" : ""}:{" "}
            </span>
            {filled ? value : label}
            <Chevron />
          </button>
        }
      />
    );
  }
  return (
    <input
      type="text"
      data-var={field.name}
      ref={(el) => register(field.name, el)}
      aria-label={label + (field.optional ? " (optional)" : "")}
      placeholder={label}
      title={filled ? value : undefined}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
          e.preventDefault();
          onUse();
        }
      }}
      style={{ width: `calc(${Math.max(value.length, label.length)}ch + 6px)` }}
      className={cn(FIELD, filled ? FILLED : [BLANK, "text-foreground placeholder:font-normal placeholder:text-muted-foreground"], spacing, AUTO)}
    />
  );
}

export function PromptTemplates({
  templates,
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  values: valuesProp,
  defaultValues,
  onValuesChange,
  onUse,
  useLabel = "Use prompt",
  onCopy,
  estimateTokens = defaultEstimate,
  emptyText = "No templates match.",
  frame = true,
  headingLevel = 3,
  className,
}: PromptTemplatesProps) {
  const uid = useId();
  const [selected, setSelected] = useControllable(selectedProp, defaultSelected ?? templates[0]?.id ?? "", onSelectedChange);
  const [values, setValues] = useControllable<TemplateValues>(valuesProp, defaultValues ?? {}, onValuesChange);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const refs = useRef(new Map<string, HTMLElement>());
  const listRef = useRef<HTMLUListElement>(null);

  const template = templates.find((t) => t.id === selected) ?? templates[0];
  const segments = useMemo(() => (template ? parseBody(template.body) : []), [template]);
  const fields = useMemo(() => fieldsOf(segments), [segments]);
  const vals = useMemo(() => (template && values[template.id]) || {}, [template, values]);
  const missing = missingOf(fields, vals);
  const ready = missing.length === 0;
  const pieces = useMemo(() => assemble(segments, vals), [segments, vals]);
  const text = pieceText(pieces);
  const tokens = estimateTokens(text);
  const filledCount = fields.filter((f) => isFilled(vals[f.name])).length;

  const q = query.trim().toLowerCase();
  const shown = q ? templates.filter((t) => `${t.title} ${t.tag ?? ""} ${t.description ?? ""}`.toLowerCase().includes(q)) : templates;

  const register = useCallback((name: string, el: HTMLElement | null) => {
    if (el) refs.current.set(name, el);
    else refs.current.delete(name);
  }, []);
  const setValue = (name: string, v: string) => {
    if (template) setValues({ ...values, [template.id]: { ...vals, [name]: v } });
  };

  const use = () => {
    if (!template) return;
    if (!ready) {
      refs.current.get(missing[0])?.focus();
      return;
    }
    onUse?.(text, vals, template);
  };
  const copy = async () => {
    try {
      await writeClipboard(text);
    } catch {
      return;
    }
    onCopy?.(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const move = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const i = shown.findIndex((t) => t.id === selected);
    const next = shown[Math.min(shown.length - 1, Math.max(0, i + (e.key === "ArrowDown" ? 1 : -1)))];
    if (!next) return;
    setSelected(next.id);
    listRef.current?.querySelector<HTMLElement>(`[data-template="${CSS.escape(next.id)}"]`)?.focus();
  };

  const Heading = `h${headingLevel}` as const;
  const titleId = `${uid}-title`;
  const promptId = `${uid}-prompt`;
  const missingText = ready ? "" : `Fill in ${listNames(missing)}`;

  // Group a field with the punctuation that follows it, so a "." never starts a line.
  const nodes: ReactNode[] = [];
  for (let i = 0; i < segments.length; i++) {
    const s: Segment = segments[i];
    if (s.type === "text") {
      nodes.push(<span key={i}>{s.text}</span>);
      continue;
    }
    const next = segments[i + 1];
    const [punct, rest] = next?.type === "text" ? splitPunct(next.text) : ["", ""];
    const node = (
      <Field key={s.field.name + i} field={s.field} value={vals[s.field.name] ?? ""} onChange={(v) => setValue(s.field.name, v)} onUse={use} register={register} grouped={!!punct} />
    );
    if (punct && next?.type === "text") {
      nodes.push(
        <span key={i} className="whitespace-nowrap">
          {node}
          {punct}
        </span>,
      );
      if (rest) nodes.push(<span key={`${i}r`}>{rest}</span>);
      i++;
    } else nodes.push(node);
  }

  const menuItems: MenuItem[] = shown.map((t) => ({ id: t.id, label: t.title, kind: "radio", checked: t.id === selected }));

  return (
    <section aria-labelledby={titleId} className={cn("@container overflow-hidden bg-card text-foreground", frame && "rounded-xl border", className)}>
      <div className="grid @2xl:grid-cols-[224px_1fr]">
        <div className="hidden min-h-0 flex-col border-r @2xl:flex">
          <label htmlFor={`${uid}-search`} className="flex items-center gap-2 border-b px-3.5 has-[input:focus-visible]:outline-solid has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-2 has-[input:focus-visible]:outline-ring">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 flex-none text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <circle cx="7" cy="7" r="4.5" />
              <path d="m10.5 10.5 3 3" />
            </svg>
            <span className="sr-only">Search templates</span>
            <input
              id={`${uid}-search`}
              type="search"
              placeholder="Search templates"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-10 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
            />
          </label>
          {shown.length ? (
            <ul ref={listRef} onKeyDown={move} aria-label="Templates" className="flex max-h-[360px] flex-col gap-px overflow-y-auto p-1.5">
              {shown.map((t) => {
                const on = t.id === template?.id;
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      data-template={t.id}
                      aria-current={on || undefined}
                      title={t.description}
                      onClick={() => setSelected(t.id)}
                      className={cn(
                        "flex h-8 w-full items-center gap-2 rounded-[9px] px-2.5 text-left text-[13px] outline-none transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:ring-2 focus-visible:ring-ring/70",
                        on ? "bg-muted font-medium text-foreground" : "text-foreground/80 hover:bg-muted/50 hover:text-foreground",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">{t.title}</span>
                      {t.tag && <span className={TAG}>{t.tag}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="p-4 text-[13px] text-muted-foreground">{emptyText}</div>
          )}
        </div>
        <div className="flex min-w-0 flex-col">
          <div className="border-b px-3 py-2 @2xl:hidden">
            <Menu
              role="listbox"
              aria-label="Template"
              width="trigger"
              items={menuItems}
              onSelect={(item) => setSelected(item.id)}
              trigger={
                <button type="button" className={cn("flex h-9 w-full items-center gap-2 rounded-[10px] px-2 text-left text-[13.5px] font-medium outline-none hover:bg-muted/50", focusRing)}>
                  <span className="sr-only">Template: </span>
                  <span className="min-w-0 flex-1 truncate">{template?.title}</span>
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 flex-none text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4.5 6.5 8 10l3.5-3.5" />
                  </svg>
                </button>
              }
            />
          </div>
          {template ? (
            <div className="flex flex-1 flex-col">
              <div className="flex flex-1 flex-col gap-4 p-4 @2xl:p-5">
                <header className="flex items-center gap-2">
                  <Heading title={template.description} className="sr-only min-w-0 truncate text-[14px] font-semibold @2xl:not-sr-only">
                    <span id={titleId}>{template.title}</span>
                  </Heading>
                  {template.tag && <span className={TAG}>{template.tag}</span>}
                  <span className="ml-auto flex flex-none items-center gap-2 text-[12px] text-muted-foreground tabular-nums" aria-live="polite">
                    <span aria-hidden="true" className="flex gap-0.5">
                      {fields.map((f) => (
                        <span key={f.name} className={cn("h-1.5 w-2.5 rounded-full", isFilled(vals[f.name]) ? "bg-[color:var(--su-accent,var(--primary))]" : "bg-foreground/12")} />
                      ))}
                    </span>
                    <span className={cn(ready && fields.length > 0 && "text-emerald-700 dark:text-emerald-400")}>
                      {filledCount} of {fields.length} filled
                    </span>
                  </span>
                </header>
                <div className="text-[14px] leading-7 whitespace-pre-wrap">{nodes}</div>
                <div className="flex flex-col gap-1.5">
                  <span id={promptId} className="text-[11.5px] font-medium text-muted-foreground">
                    Prompt
                  </span>
                  <p aria-labelledby={promptId} className="rounded-lg bg-muted/50 px-3 py-2.5 text-[13px] leading-[1.6] whitespace-pre-wrap text-foreground/75">
                    {pieces.map((p, i) => (
                      <span key={i} className={p.kind === "value" ? "font-medium text-foreground" : p.kind === "blank" ? "text-muted-foreground" : undefined}>
                        {p.text}
                      </span>
                    ))}
                  </p>
                </div>
              </div>
              <div className="mt-auto flex items-center justify-end gap-2 border-t px-4 py-2.5 @2xl:px-5">
                <span className="mr-auto flex min-w-0 items-baseline gap-2 text-[12px] text-muted-foreground">
                  <span className="flex-none tabular-nums">~{tokens} tokens</span>
                  {missingText && <span className="hidden truncate @md:inline">· {missingText}</span>}
                </span>
                <Button variant="ghost" size="sm" onClick={copy}>
                  {copied ? "Copied" : "Copy"}
                </Button>
                {ready ? (
                  <Button variant="primary" size="sm" onClick={use}>
                    {useLabel}
                  </Button>
                ) : (
                  <Tooltip content={missingText}>
                    <Button variant="secondary" size="sm" aria-disabled="true" onClick={use} className="cursor-not-allowed text-muted-foreground! shadow-[0_0_0_1px_var(--border)]!">
                      {useLabel}
                    </Button>
                  </Tooltip>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default PromptTemplates;
