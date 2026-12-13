"use client";
/** @registry name="key-value" type="ui" title="Key-value editor" description="Rows of key and value fields for headers, environment variables or metadata: add and remove with the keyboard, paste a .env or 'key: value' block to fill many rows, duplicate and custom checks per row, masked secret values, min and max rows, and an Edit as text mode." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/key-value.tsx @9e4685e.
 *
 * KeyValue: one row per pair. Enter in a key moves to its value; Enter in a value moves to the next row, adding one
 * at the end (Shift+Enter is a new line); Backspace in an empty row removes it. Pasting several lines (`KEY=value`,
 * `key: value` or tab separated, quotes stripped, `#` comments skipped) into a key fills that many rows. Duplicate keys
 * are flagged at once; your own checks show once a field has been left. Secret values are masked with a reveal
 * toggle per row. `textMode` adds a switch to edit every row as KEY=value lines and back.
 */

import { useId, useLayoutEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { fieldClass } from "../field-class";

/* ── Pure helpers (exported for tests) ── */

export interface KeyValuePair {
  key: string;
  value: string;
}

/** Drops surrounding quotes; inside double quotes, \n, \" and \\ are read as a new line, a quote and a backslash. */
const unquote = (s: string) => {
  const t = s.trim();
  if (t.length > 1 && t.startsWith("'") && t.endsWith("'")) return t.slice(1, -1);
  if (t.length > 1 && t.startsWith('"') && t.endsWith('"')) return t.slice(1, -1).replace(/\\(n|"|\\)/g, (_, c: string) => (c === "n" ? "\n" : c));
  return t;
};

/** Lines of `KEY=value`, `key: value` or `key<TAB>value` → pairs. Blank lines, `#` comments and `export ` are skipped; quotes around values are dropped. */
export function parsePairs(text: string): KeyValuePair[] {
  const out: KeyValuePair[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^export\s+/, "");
    if (!line || line.startsWith("#")) continue;
    const m = /^([^=:\t]+?)\s*(?:=|:|\t)\s*(.*)$/.exec(line);
    if (m) out.push({ key: m[1]!.trim(), value: unquote(m[2] ?? "") });
    else out.push({ key: line, value: "" });
  }
  return out;
}

/** Pairs → `KEY=value` lines; values with spaces, quotes, # or new lines are double-quoted, new lines written as \\n. */
export function formatPairs(pairs: KeyValuePair[]): string {
  return pairs
    .filter((p) => p.key || p.value)
    .map((p) => `${p.key}=${/[\s#"'=]/.test(p.value) ? `"${p.value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}"` : p.value}`)
    .join("\n");
}

/** Indexes of rows whose non-empty key appears more than once. */
export function duplicateKeys(pairs: KeyValuePair[]): Set<number> {
  const seen = new Map<string, number[]>();
  pairs.forEach((p, i) => {
    const k = p.key.trim();
    if (k) seen.set(k, [...(seen.get(k) ?? []), i]);
  });
  return new Set([...seen.values()].filter((v) => v.length > 1).flat());
}

/** Upper-case, spaces and dashes to underscores, other symbols dropped: the shape of an environment variable name. */
export const envKey = (key: string) => key.toUpperCase().replace(/[\s-]+/g, "_").replace(/[^A-Z0-9_]/g, "");

/* ── Glyphs ── */

const Plus = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden className="size-3.5">
    <path d="M8 3.5v9M3.5 8h9" />
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden className="size-3.5">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);
const Eye = ({ off }: { off: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3.5">
    <path d="M1.75 8S4 3.75 8 3.75 14.25 8 14.25 8 12 12.25 8 12.25 1.75 8 1.75 8z" />
    <circle cx="8" cy="8" r="2" />
    {off && <path d="M2.5 2.5l11 11" />}
  </svg>
);

const iconButton = cn(
  "grid size-8 flex-none cursor-pointer place-items-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40 pointer-coarse:size-10",
  focusRing,
);
const quietButton = cn(
  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[8px] px-2 text-[12.5px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent",
  focusRing,
);
const cell = cn(fieldClass, "h-8 px-2.5 py-1.5 leading-5 pointer-coarse:h-10 pointer-coarse:py-2.5");

/* ── KeyValue ── */

export interface KeyValueProps {
  value?: KeyValuePair[];
  defaultValue?: KeyValuePair[];
  onValueChange?: (value: KeyValuePair[]) => void;
  /** Column headers. Default "Key" and "Value". */
  keyLabel?: string;
  valueLabel?: string;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
  /** Text of the add button. Default "Add row". */
  addLabel?: string;
  /** Fewest rows; remove is off at this count. Default 0. */
  minItems?: number;
  /** Most rows; add and paste stop here. */
  maxItems?: number;
  /** Allow the same key twice. Default false: duplicates are flagged. */
  allowDuplicateKeys?: boolean;
  /** A message refuses the key; shown once the field has been left. */
  validateKey?: (key: string, pairs: KeyValuePair[]) => string | null | undefined;
  /** A message refuses the value; shown once the field has been left. */
  validateValue?: (value: string, key: string, pairs: KeyValuePair[]) => string | null | undefined;
  /** Rewrites a key as it is typed, e.g. `envKey` for environment variable names. */
  formatKey?: (key: string) => string;
  /** Mask values (all, or the rows this returns true for) with a reveal toggle. */
  sensitive?: boolean | ((key: string) => boolean);
  /** A switch to edit every row as KEY=value lines. Default false. */
  textMode?: boolean;
  /** Paste several lines into a key to fill rows. Default true. */
  pasteMultiple?: boolean;
  /** Shown with no rows. Default "Nothing here yet". */
  emptyText?: ReactNode;
  disabled?: boolean;
  readOnly?: boolean;
  /** Submits a JSON object of the pairs through a hidden input. */
  name?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}

interface Pending {
  row: number;
  field: "key" | "value";
  at?: "end";
}

export function KeyValue({
  value: valueProp,
  defaultValue,
  onValueChange,
  keyLabel = "Key",
  valueLabel = "Value",
  keyPlaceholder = "KEY",
  valuePlaceholder = "value",
  addLabel = "Add row",
  minItems = 0,
  maxItems,
  allowDuplicateKeys = false,
  validateKey,
  validateValue,
  formatKey,
  sensitive = false,
  textMode = false,
  pasteMultiple = true,
  emptyText = "Nothing here yet",
  disabled = false,
  readOnly = false,
  name,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
}: KeyValueProps) {
  const [own, setOwn] = useState<KeyValuePair[]>(() => defaultValue ?? Array.from({ length: Math.max(minItems, 1) }, () => ({ key: "", value: "" })));
  const pairs = valueProp ?? own;
  const base = useId();
  /** Stable row ids, kept in step with the pairs by every add, remove and paste (React keys and element ids). Rows a parent adds get index ids. */
  const [ids, setIds] = useState<string[]>(() => pairs.map((_, i) => `${base}-i${i}`));
  const nextId = useRef(0);
  const makeId = () => `${base}-n${nextId.current++}`;
  const rowIds = pairs.map((_, i) => ids[i] ?? `${base}-x${i}`);

  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const [shown, setShown] = useState<Set<string>>(() => new Set());
  const [asText, setAsText] = useState(false);
  const [text, setText] = useState("");
  const [announce, setAnnounce] = useState("");
  const pending = useRef<Pending | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const locked = disabled || readOnly;
  const full = maxItems !== undefined && pairs.length >= maxItems;

  const focusCell = (p: Pending) => {
    const el = root.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-row="${p.row}"][data-field="${p.field}"]`);
    if (!el) return;
    el.focus();
    if (p.at === "end") el.setSelectionRange(el.value.length, el.value.length);
  };
  // Focus moves after rows are added or removed, once they are in the DOM.
  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    focusCell(p);
  });

  // Values grow with their text, up to six lines.
  useLayoutEffect(() => {
    for (const el of root.current?.querySelectorAll<HTMLTextAreaElement>("textarea[data-field=value]") ?? []) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 20 * 6 + 12)}px`;
    }
  });

  const commit = (next: KeyValuePair[], nextIds?: string[]) => {
    if (nextIds) setIds(nextIds);
    if (valueProp === undefined) setOwn(next);
    onValueChange?.(next);
  };

  const update = (i: number, patch: Partial<KeyValuePair>) => commit(pairs.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  const addRow = (at = pairs.length, focus = true) => {
    if (full || locked) return;
    commit([...pairs.slice(0, at), { key: "", value: "" }, ...pairs.slice(at)], [...rowIds.slice(0, at), makeId(), ...rowIds.slice(at)]);
    if (focus) pending.current = { row: at, field: "key" };
  };

  const removeRow = (i: number, focusTo?: Pending) => {
    if (pairs.length <= minItems || locked) return;
    const gone = pairs[i];
    commit(
      pairs.filter((_, j) => j !== i),
      rowIds.filter((_, j) => j !== i),
    );
    setAnnounce(`Removed ${gone?.key || `row ${i + 1}`}`);
    pending.current = focusTo ?? (pairs.length > 1 ? { row: Math.min(i, pairs.length - 2), field: "key" } : null);
    if (!pending.current) requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>("[data-add]")?.focus());
  };

  const onKeyPaste = (i: number, e: ClipboardEvent<HTMLInputElement>) => {
    if (!pasteMultiple || locked) return;
    const raw = e.clipboardData.getData("text");
    const lines = raw.split(/\r?\n/).filter((l) => l.trim());
    // One plain word is an ordinary paste; several lines, or one "A=B" line into an empty row, fill rows.
    const cur = pairs[i]!;
    if (lines.length < 2 && !(lines.length === 1 && /[=:\t]/.test(lines[0]!) && !cur.key && !cur.value)) return;
    e.preventDefault();
    let parsed = parsePairs(raw).map((p) => ({ ...p, key: formatKey ? formatKey(p.key) : p.key }));
    const replace = !cur.key && !cur.value;
    const room = maxItems === undefined ? Infinity : maxItems - pairs.length + (replace ? 1 : 0);
    const dropped = Math.max(0, parsed.length - room);
    parsed = parsed.slice(0, Math.max(0, room));
    if (!parsed.length) return setAnnounce(`Up to ${maxItems} rows`);
    const at = replace ? i : i + 1;
    commit(
      [...pairs.slice(0, at), ...parsed, ...pairs.slice(i + 1)],
      [...rowIds.slice(0, at), ...parsed.map(() => makeId()), ...rowIds.slice(i + 1)],
    );
    setAnnounce(`Added ${parsed.length} ${parsed.length === 1 ? "row" : "rows"}${dropped ? `; ${dropped} left out, up to ${maxItems} rows` : ""}`);
    pending.current = { row: at + parsed.length - 1, field: "value", at: "end" };
  };

  const onKeyKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    const p = pairs[i]!;
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      return focusCell({ row: i, field: "value", at: "end" });
    }
    if (e.key === "Backspace" && !p.key && !p.value && pairs.length > Math.max(minItems, 1)) {
      e.preventDefault();
      removeRow(i, i > 0 ? { row: i - 1, field: "value", at: "end" } : { row: 0, field: "key" });
    }
  };

  const onValueKey = (i: number, e: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (i < pairs.length - 1) {
      return focusCell({ row: i + 1, field: "key" });
    }
    if (!full && !locked) addRow(pairs.length);
  };

  const toggleText = () => {
    if (asText) {
      setAsText(false);
      return;
    }
    setText(formatPairs(pairs));
    setAsText(true);
  };

  const onTextChange = (t: string) => {
    setText(t);
    let parsed = parsePairs(t).map((p) => ({ ...p, key: formatKey ? formatKey(p.key) : p.key }));
    if (maxItems !== undefined) parsed = parsed.slice(0, maxItems);
    while (parsed.length < minItems) parsed.push({ key: "", value: "" });
    commit(
      parsed,
      parsed.map((_, i) => rowIds[i] ?? makeId()),
    );
  };

  /* Errors per row: duplicates now, custom checks once the field has been left. */
  const dups = allowDuplicateKeys ? new Set<number>() : duplicateKeys(pairs);
  const errors = pairs.map((p, i) => {
    const id = rowIds[i]!;
    const key = dups.has(i) ? "Duplicate key" : touched.has(`${id}:k`) && p.key ? (validateKey?.(p.key, pairs) ?? null) : null;
    const value = touched.has(`${id}:v`) && (p.key || p.value) ? (validateValue?.(p.value, p.key, pairs) ?? null) : null;
    return { key, value };
  });
  const isSecret = (k: string) => (typeof sensitive === "function" ? sensitive(k) : sensitive);
  const touch = (id: string, f: "k" | "v") => !touched.has(`${id}:${f}`) && setTouched((s) => new Set(s).add(`${id}:${f}`));
  const textId = `${base}-text`;
  // Keys get two fifths of the width, half on phones; the third column is the remove button.
  const cols = cn("grid gap-2", readOnly ? "grid-cols-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]");

  return (
    <div ref={root} role="group" aria-label={labelledBy ? undefined : (ariaLabel ?? "Key-value pairs")} aria-labelledby={labelledBy} className={cn("flex min-w-0 flex-col gap-2", className)}>
      {asText ? (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={textId} className="sr-only">
            {`${keyLabel}=${valueLabel} lines`}
          </label>
          <textarea
            id={textId}
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            disabled={disabled}
            readOnly={readOnly}
            rows={Math.min(12, Math.max(4, text.split("\n").length + 1))}
            spellCheck={false}
            placeholder={`${keyPlaceholder}=${valuePlaceholder}`}
            className={cn(fieldClass, "resize-y px-3 py-2 font-mono text-[12.5px] leading-5")}
          />
          <p className="text-[12px] text-muted-foreground">One per line as KEY=value. Lines starting with # are skipped.</p>
        </div>
      ) : (
        <>
          {pairs.length > 0 && (
            <div aria-hidden className={cn(cols, "px-0.5 text-[12px] font-medium text-muted-foreground")}>
              <span>{keyLabel}</span>
              <span>{valueLabel}</span>
              {!readOnly && <span className="w-8 pointer-coarse:w-10" />}
            </div>
          )}
          {pairs.length === 0 ? (
            <p className="rounded-[9px] border border-dashed px-3 py-4 text-center text-[12.5px] text-muted-foreground">{emptyText}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {pairs.map((p, i) => {
                const id = rowIds[i]!;
                const err = errors[i]!;
                const errId = `${id}-err`;
                const secret = isSecret(p.key);
                const revealed = shown.has(id);
                const keyName = p.key || `row ${i + 1}`;
                return (
                  <li key={id} className="flex flex-col gap-1">
                    <div className={cn(cols, "items-start")}>
                      <input
                        data-row={i}
                        data-field="key"
                        aria-label={`${keyLabel} ${i + 1}`}
                        aria-invalid={err.key ? true : undefined}
                        aria-describedby={err.key || err.value ? errId : undefined}
                        value={p.key}
                        placeholder={keyPlaceholder}
                        disabled={disabled}
                        readOnly={readOnly}
                        autoComplete="off"
                        spellCheck={false}
                        onChange={(e) => update(i, { key: formatKey ? formatKey(e.target.value) : e.target.value })}
                        onBlur={() => touch(id, "k")}
                        onKeyDown={(e) => onKeyKey(i, e)}
                        onPaste={(e) => onKeyPaste(i, e)}
                        className={cn(cell, "font-mono text-[12.5px]!")}
                      />
                      <div className="relative min-w-0">
                        {secret && !revealed ? (
                          <input
                            data-row={i}
                            data-field="value"
                            type="password"
                            aria-label={`${valueLabel} for ${keyName}`}
                            aria-invalid={err.value ? true : undefined}
                            aria-describedby={err.key || err.value ? errId : undefined}
                            value={p.value}
                            placeholder={valuePlaceholder}
                            disabled={disabled}
                            readOnly={readOnly}
                            autoComplete="off"
                            onChange={(e) => update(i, { value: e.target.value })}
                            onBlur={() => touch(id, "v")}
                            onKeyDown={(e) => onValueKey(i, e)}
                            className={cn(cell, "pr-9 font-mono text-[12.5px]!")}
                          />
                        ) : (
                          <textarea
                            data-row={i}
                            data-field="value"
                            rows={1}
                            aria-label={`${valueLabel} for ${keyName}`}
                            aria-invalid={err.value ? true : undefined}
                            aria-describedby={err.key || err.value ? errId : undefined}
                            value={p.value}
                            placeholder={valuePlaceholder}
                            disabled={disabled}
                            readOnly={readOnly}
                            spellCheck={false}
                            onChange={(e) => update(i, { value: e.target.value })}
                            onBlur={() => touch(id, "v")}
                            onKeyDown={(e) => onValueKey(i, e)}
                            className={cn(cell, "block h-auto min-h-8 resize-none overflow-y-auto font-mono text-[12.5px]! [overflow-wrap:anywhere] pointer-coarse:min-h-10", secret && "pr-9")}
                          />
                        )}
                        {secret && (
                          <button
                            type="button"
                            aria-label={revealed ? `Hide ${keyName}` : `Show ${keyName}`}
                            aria-pressed={revealed}
                            disabled={disabled}
                            onClick={() =>
                              setShown((s) => {
                                const n = new Set(s);
                                if (n.has(id)) n.delete(id);
                                else n.add(id);
                                return n;
                              })
                            }
                            className={cn(
                              "absolute top-1 right-1 grid size-6 cursor-pointer place-items-center rounded-[7px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground disabled:pointer-events-none pointer-coarse:top-2",
                              focusRing,
                            )}
                          >
                            <Eye off={revealed} />
                          </button>
                        )}
                      </div>
                      {!readOnly && (
                        <button type="button" aria-label={`Remove ${keyName}`} disabled={disabled || pairs.length <= minItems} onClick={() => removeRow(i)} className={iconButton}>
                          <Cross />
                        </button>
                      )}
                    </div>
                    {(err.key || err.value) && (
                      <p id={errId} className="px-0.5 text-[12px] text-red-600 dark:text-red-400">
                        {[err.key, err.value].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {(!readOnly || textMode) && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {!readOnly && !asText && (
            <button type="button" data-add onClick={() => addRow()} disabled={disabled || full} className={cn(quietButton, "-ml-2")}>
              <Plus />
              {addLabel}
            </button>
          )}
          {maxItems !== undefined && !asText && (
            <span className="text-[12px] text-muted-foreground tabular-nums">
              {pairs.length} of {maxItems}
            </span>
          )}
          {textMode && (
            <button type="button" aria-pressed={asText} onClick={toggleText} disabled={disabled} className={cn(quietButton, "ml-auto", asText ? "" : "-mr-2")}>
              {asText ? "Edit as rows" : "Edit as text"}
            </button>
          )}
        </div>
      )}
      <span aria-live="polite" className="sr-only">
        {announce}
      </span>
      {name && <input type="hidden" name={name} value={JSON.stringify(Object.fromEntries(pairs.filter((p) => p.key).map((p) => [p.key, p.value])))} />}
    </div>
  );
}

export default KeyValue;
