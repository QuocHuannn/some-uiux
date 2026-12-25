"use client";
/** @registry name="json-inspector-diff" type="ui" title="JSON inspector, diff and schema" description="The diff and schema layer of the JSON inspector: a diff of two versions as one tree with added, removed and changed nodes and old to new inline, step through the changes, and schema hints that show the expected type and flag values that do not fit." */

import { useCallback, useId, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Kbd } from "@/components/ui/some-uiux/kbd";
import {
  CopyButton,
  JSON_INDENT,
  JSON_PAD,
  JSON_ROW_H,
  JsonBroken,
  JsonChevron,
  JsonGuides,
  JsonInspector,
  JsonKey,
  JsonScalar,
  JsonSummary,
  useRowWindow,
  type JsonInspectorProps,
} from "@/components/ui/some-uiux/json-inspector/json-inspector";
import { copyText, cycle, formatPath, isContainer, parseJson, sizeOf, type JsonRow, type JsonType } from "@/components/ui/some-uiux/json-inspector/json-inspector-utils";
import { changesOf, countChanges, diffRows, diffTree, idsAbove, openByDefault, type DiffRow } from "./diff-utils";
import { pathLabel, schemaAt, schemaTypeOf, typesOf, validate, type JsonSchema } from "./schema-utils";

export type { JsonSchema } from "./schema-utils";

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 pointer-coarse:size-9", focusRing)}
    >
      {children}
    </button>
  );
}

/* ── Diff ── */

export interface JsonDiffProps {
  before?: unknown;
  after?: unknown;
  /** Raw JSON for either side; text that does not parse shows the broken state. */
  beforeText?: string;
  afterText?: string;
  /** Names of the two versions in the toolbar, such as "v12" and "v13". */
  beforeLabel?: string;
  afterLabel?: string;
  /** Match list items by this key instead of by position, so an item that moved or was inserted is not a change of every item after it. */
  arrayKey?: string;
  /** Start with only the changes and the containers that lead to them. */
  defaultOnlyChanges?: boolean;
  /** Height of the tree in px. Default 360. */
  height?: number;
  pathRoot?: string;
  onCopy?: (what: "path" | "before" | "after", text: string) => void;
  bare?: boolean;
  className?: string;
}

const TINT = { changed: "bg-amber-500/10", added: "bg-emerald-500/10", removed: "bg-red-500/10", same: "" } as const;
const MARK = { changed: "~", added: "+", removed: "−", same: "" } as const;
const MARK_INK = { changed: "text-amber-700 dark:text-amber-400", added: "text-emerald-700 dark:text-emerald-400", removed: "text-red-700 dark:text-red-400", same: "" } as const;

/** A value that is a container reads as its summary, a scalar in its type colour. */
function Value({ value, type, struck }: { value: unknown; type: JsonType; struck?: boolean }) {
  if (isContainer(type)) return <JsonSummary type={type} size={sizeOf(value)} />;
  return <JsonScalar value={value} className={cn(struck && "line-through decoration-red-500 dark:decoration-red-400")} />;
}

function DiffTreeRow({ id, row, focused, current, onFocus, onToggle }: { id: string; row: DiffRow; focused: boolean; current: boolean; onFocus: () => void; onToggle: () => void }) {
  const n = row.node;
  const foldable = !row.close && !!n.children?.length;
  const type = (n.status === "removed" ? n.beforeType : n.afterType) ?? "null";
  const [o, c] = type === "array" ? ["[", "]"] : ["{", "}"];
  const comma = row.last ? "" : ",";
  const scalarChange = n.status === "changed" && !(n.beforeType === n.afterType && isContainer(n.afterType!));
  return (
    <div
      id={id}
      role="treeitem"
      aria-level={row.depth + 1}
      aria-expanded={foldable ? row.open : undefined}
      aria-selected={focused}
      aria-label={row.close ? `end of ${n.name ?? "root"}` : n.status === "same" ? undefined : `${n.status}`}
      onMouseDown={(e) => {
        e.preventDefault();
        onFocus();
      }}
      onDoubleClick={() => foldable && onToggle()}
      data-focused={focused || undefined}
      data-current={current || undefined}
      data-status={row.close ? undefined : n.status}
      className={cn("relative flex items-center whitespace-pre transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/50", !row.close && TINT[n.status], current && "ring-1 ring-inset ring-foreground/25", focused && "bg-muted hover:bg-muted")}
      style={{ height: JSON_ROW_H, paddingLeft: JSON_PAD + row.depth * JSON_INDENT }}
    >
      <JsonGuides depth={row.depth} />
      {focused && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-primary" />}
      {!row.close && n.status !== "same" && (
        <span aria-hidden="true" className={cn("absolute top-0 left-1.5 flex h-full w-3 items-center justify-center font-mono text-[12.5px] font-semibold", MARK_INK[n.status])}>
          {MARK[n.status]}
        </span>
      )}
      {foldable ? (
        <span
          aria-hidden="true"
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onFocus();
            onToggle();
          }}
          className="mr-0.5 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-muted-foreground hover:bg-foreground/8 hover:text-foreground"
        >
          <JsonChevron open={row.open} />
        </span>
      ) : (
        <span aria-hidden="true" className="mr-0.5 inline-block w-4 shrink-0" />
      )}
      <span className="min-w-0 truncate pr-3">
        {row.close ? (
          <span className="text-muted-foreground">
            {c}
            {comma}
          </span>
        ) : (
          <>
            {n.name !== undefined && (
              <>
                <JsonKey name={n.name} />
                <span className="text-muted-foreground">: </span>
              </>
            )}
            {scalarChange ? (
              <>
                <Value value={n.before} type={n.beforeType!} struck />
                <span className="text-muted-foreground"> -&gt; </span>
                <Value value={n.after} type={n.afterType!} />
                <span className="text-muted-foreground">{comma}</span>
              </>
            ) : isContainer(type) ? (
              row.open ? (
                <span className="text-muted-foreground">{o}</span>
              ) : (
                <>
                  <JsonSummary type={type} size={sizeOf(n.status === "removed" ? n.before : n.after)} />
                  <span className="text-muted-foreground">{comma}</span>
                </>
              )
            ) : (
              <>
                <Value value={n.status === "removed" ? n.before : n.after} type={type} />
                <span className="text-muted-foreground">{comma}</span>
              </>
            )}
          </>
        )}
      </span>
    </div>
  );
}

function Chip({ tone, children }: { tone: "changed" | "added" | "removed"; children: ReactNode }) {
  const t = { changed: "bg-amber-500/14 text-amber-800 dark:text-amber-300", added: "bg-emerald-500/14 text-emerald-800 dark:text-emerald-300", removed: "bg-red-500/14 text-red-800 dark:text-red-300" }[tone];
  return <span className={cn("inline-flex h-5.5 items-center rounded-full px-2 font-sans text-[11.5px] font-medium whitespace-nowrap tabular-nums", t)}>{children}</span>;
}

export function JsonDiff({ before, after, beforeText, afterText, beforeLabel = "Before", afterLabel = "After", arrayKey, defaultOnlyChanges = false, height = 360, pathRoot = "", onCopy, bare, className }: JsonDiffProps) {
  const pb = useMemo(() => (before !== undefined ? ({ ok: true, value: before } as const) : parseJson(beforeText ?? "null")), [before, beforeText]);
  const pa = useMemo(() => (after !== undefined ? ({ ok: true, value: after } as const) : parseJson(afterText ?? "null")), [after, afterText]);
  const root = useMemo(() => (pb.ok && pa.ok ? diffTree(pb.value, pa.value, arrayKey) : null), [pb, pa, arrayKey]);
  const changes = useMemo(() => (root ? changesOf(root) : []), [root]);
  const counts = useMemo(() => countChanges(changes), [changes]);

  const [onlyChanges, setOnlyChanges] = useState(defaultOnlyChanges);
  const [expanded, setExpanded] = useState<Set<string>>(() => (root ? openByDefault(root) : new Set()));
  const [seen, setSeen] = useState(root);
  if (seen !== root) {
    setSeen(root);
    setExpanded(root ? openByDefault(root) : new Set());
  }
  const rows = useMemo(() => (root ? diffRows(root, expanded, onlyChanges) : []), [root, expanded, onlyChanges]);
  const [focus, setFocus] = useState(0);
  const at = Math.min(focus, Math.max(0, rows.length - 1));
  const row = rows[at];
  const [step, setStep] = useState(-1);
  const [pings, setPings] = useState({ path: 0, before: 0, after: 0 });

  const viewH = Math.min(height, Math.max(1, rows.length) * JSON_ROW_H + 8);
  const { ref: treeRef, start: winStart, end: winEnd, onScroll: onWinScroll, reveal } = useRowWindow(rows.length, viewH);
  const uid = useId();
  const focusAt = useCallback(
    (i: number) => {
      setFocus(i);
      reveal(i);
    },
    [reveal],
  );

  const toggle = (id: string) => {
    const next = new Set(expanded);
    if (!next.delete(id)) next.add(id);
    setExpanded(next);
    const idx = root ? diffRows(root, next, onlyChanges).findIndex((r) => r.id === id && !r.close) : -1;
    if (idx >= 0) focusAt(idx);
  };

  const goChange = (i: number) => {
    const c = changes[i];
    if (!c || !root) return;
    setStep(i);
    const next = new Set(expanded);
    for (const id of idsAbove(c.path)) next.add(id);
    setExpanded(next);
    const idx = diffRows(root, next, onlyChanges).findIndex((r) => r.id === c.id && !r.close);
    if (idx >= 0) focusAt(idx);
  };

  const rowPath = row ? row.node.path : [];
  const copyPath = () => formatPath(rowPath, pathRoot);
  const copySide = (side: "before" | "after") => copyText(row ? (side === "before" ? row.node.before : row.node.after) : undefined);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || !row) return;
    const kids = !row.close && row.node.children?.length;
    const go = (i: number) => {
      e.preventDefault();
      focusAt(Math.max(0, Math.min(rows.length - 1, i)));
    };
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(rows.length - 1);
    else if (e.key === "ArrowRight") {
      e.preventDefault();
      if (kids && !row.open) toggle(row.node.id);
      else if (kids) go(at + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (kids && row.open) toggle(row.node.id);
      else if (row.depth > 0) {
        for (let i = at - 1; i >= 0; i--) if (rows[i]!.depth === row.depth - 1 && !rows[i]!.close) return go(i);
      }
    } else if ((e.key === "Enter" || e.key === " ") && kids) {
      e.preventDefault();
      toggle(row.node.id);
    } else if (e.key === "n" || e.key === "N") {
      e.preventDefault();
      goChange(cycle(step, changes.length, e.key === "N" ? -1 : 1));
    } else if (e.key === "p" || e.key === "c") {
      e.preventDefault();
      const what = e.key === "p" ? "path" : "after";
      const t = what === "path" ? copyPath() : copySide("after");
      void writeClipboard(t);
      setPings((p) => ({ ...p, [what]: p[what] + 1 }));
      onCopy?.(what, t);
    }
  };

  const shell = cn(!bare && "overflow-hidden rounded-2xl border border-border bg-card shadow-xs", "flex min-w-0 flex-col text-foreground", className);
  const bad = !pb.ok ? { side: "before" as const, error: pb.error } : !pa.ok ? { side: "after" as const, error: pa.error } : null;
  if (bad) {
    return (
      <div className={shell} data-state="broken">
        <div className="flex h-11 items-center gap-2 border-b border-border px-3 text-[13px] font-medium">{bad.side === "before" ? beforeLabel : afterLabel}</div>
        <JsonBroken text={(bad.side === "before" ? beforeText : afterText) ?? ""} error={bad.error} />
      </div>
    );
  }
  const total = changes.length;
  const current = step >= 0 ? changes[step] : undefined;

  return (
    <div className={shell} data-state={total ? "ready" : "same"}>
      <MotionStyle />
      <div className="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-border px-3 py-2">
        <div className="flex min-w-0 items-center gap-2 max-sm:basis-full">
          <span className="flex items-center gap-1.5 truncate text-[13px] font-medium">
            {beforeLabel}
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3 text-muted-foreground">
              <path d="M3 8h9M9 5l3 3-3 3" {...stroke} />
            </svg>
            {afterLabel}
          </span>
          {counts.changed > 0 && <Chip tone="changed">{counts.changed} changed</Chip>}
          {counts.added > 0 && <Chip tone="added">{counts.added} added</Chip>}
          {counts.removed > 0 && <Chip tone="removed">{counts.removed} removed</Chip>}
          {total === 0 && <span className="text-[12.5px] text-muted-foreground">No differences</span>}
        </div>
        <div className="ml-auto flex min-w-0 items-center justify-end gap-1">
          <button
            type="button"
            aria-pressed={onlyChanges}
            onClick={() => setOnlyChanges((o) => !o)}
            className={cn("inline-flex h-7 items-center rounded-[8px] px-2 text-[12.5px] font-medium transition-colors duration-(--su-dur-fast) hover:bg-muted hover:text-foreground pointer-coarse:h-9", onlyChanges ? "text-foreground underline decoration-foreground/40 underline-offset-4" : "text-muted-foreground", focusRing)}
          >
            Only changes
          </button>
          <span aria-live="polite" className="px-1 text-[12px] text-muted-foreground tabular-nums">
            {current ? `${step + 1} of ${total}` : `${total} ${total === 1 ? "change" : "changes"}`}
          </span>
          <IconButton label="Previous change" disabled={!total} onClick={() => goChange(cycle(step, total, -1))}>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
              <path d="M4.5 9.5L8 6l3.5 3.5" {...stroke} />
            </svg>
          </IconButton>
          <IconButton label="Next change" disabled={!total} onClick={() => goChange(cycle(step, total, 1))}>
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
              <path d="M4.5 6.5L8 10l3.5-3.5" {...stroke} />
            </svg>
          </IconButton>
        </div>
      </div>
      <div
        ref={treeRef}
        id={`${uid}-tree`}
        role="tree"
        dir="ltr"
        aria-label={`${beforeLabel} to ${afterLabel}`}
        aria-activedescendant={row ? `${uid}-r${at}` : undefined}
        tabIndex={0}
        onKeyDown={onKey}
        onScroll={onWinScroll}
        style={{ height: viewH }}
        className="relative overflow-auto py-1 font-mono text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div style={{ height: rows.length * JSON_ROW_H, position: "relative" }}>
          <div style={{ transform: `translateY(${winStart * JSON_ROW_H}px)` }}>
            {rows.slice(winStart, winEnd).map((r, k) => {
              const i = winStart + k;
              return (
                <DiffTreeRow
                  key={r.id}
                  id={`${uid}-r${i}`}
                  row={r}
                  focused={i === at}
                  current={!!current && current.id === r.id && !r.close}
                  onFocus={() => {
                    setFocus(i);
                    treeRef.current?.focus({ preventScroll: true });
                  }}
                  onToggle={() => toggle(r.node.id)}
                />
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex min-h-10 flex-wrap items-center gap-x-2 gap-y-1 border-t border-border px-3 py-1.5">
        <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-muted-foreground max-sm:basis-full" title={formatPath(rowPath, pathRoot)}>
          {formatPath(rowPath, pathRoot) || "(root)"}
        </code>
        <span className="hidden items-center gap-1 text-[11px] text-muted-foreground lg:inline-flex" aria-hidden="true">
          <Kbd size="sm">n</Kbd> next change
        </span>
        <CopyButton label="Copy path" ping={pings.path} text={copyPath} onCopied={(t) => onCopy?.("path", t)} />
        <CopyButton label={`Copy ${beforeLabel}`} ping={pings.before} text={() => copySide("before")} onCopied={(t) => onCopy?.("before", t)} />
        <CopyButton label={`Copy ${afterLabel}`} ping={pings.after} text={() => copySide("after")} onCopied={(t) => onCopy?.("after", t)} />
      </div>
    </div>
  );
}

/* ── Schema hints ── */

export interface JsonSchemaInspectorProps extends Omit<JsonInspectorProps, "decorate" | "banner"> {
  /** A JSON Schema: type, enum, required, properties, items. */
  schema: JsonSchema;
  /** Show the expected type at the end of every row. Default: only the root and the rows that do not fit. */
  showTypes?: boolean;
}

export function JsonSchemaInspector({ schema, showTypes = false, value, text, ...rest }: JsonSchemaInspectorProps) {
  const parsed = useMemo(() => (value !== undefined ? ({ ok: true, value } as const) : text !== undefined ? parseJson(text) : ({ ok: true, value: undefined } as const)), [value, text]);
  const data = parsed.ok ? parsed.value : undefined;
  const issues = useMemo(() => (data === undefined ? [] : validate(data, schema)), [data, schema]);
  const byId = useMemo(() => new Map(issues.map((i) => [i.id, i])), [issues]);

  const decorate = useCallback(
    (row: JsonRow) => {
      const issue = byId.get(row.id);
      const s = schemaAt(schema, row.path);
      const expected = typesOf(s).join(" | ") || undefined;
      const hint = showTypes || row.path.length === 0 ? (expected ?? schemaTypeOf(row.value)) : undefined;
      if (issue)
        return {
          tone: "error" as const,
          after: (
            <>
              <span className="text-red-700 dark:text-red-300">{issue.message}</span>
              {hint && issue.kind !== "type" && <span className="text-muted-foreground">{hint}</span>}
            </>
          ),
        };
      if (hint) return { after: <span className="text-muted-foreground">{hint}</span> };
      return undefined;
    },
    [byId, schema, showTypes],
  );

  const first = issues[0];
  const banner = issues.length ? (
    <div role="status" className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 border-b border-red-500/15 bg-red-500/8 px-3 py-2 text-[12.5px]">
      <span className="font-medium text-red-700 dark:text-red-300">
        {issues.length} {issues.length === 1 ? "value does" : "values do"} not match the schema
      </span>
      {first && (
        <span className="text-muted-foreground">
          {pathLabel(first.path)}: {first.message}
        </span>
      )}
    </div>
  ) : null;

  return <JsonInspector {...rest} value={value} text={text} decorate={decorate} banner={banner} />;
}
