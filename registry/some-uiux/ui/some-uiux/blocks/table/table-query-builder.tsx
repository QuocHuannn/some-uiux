"use client";
/** @registry name="table-query-builder" type="block" title="Table Query Builder" description="A filter builder and a multi-sort builder for a data table: rules of field, operator and value joined by and or or, saved as plain JSON, and a sort list ordered by priority." */
import { useId, useRef, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle, RowShell, useMotionList } from "@/lib/some-uiux/motion";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Menu } from "@/components/ui/some-uiux/menu";
import { Select } from "@/components/ui/some-uiux/select";
import {
  EMPTY_GROUP,
  OPERATORS,
  changeField,
  changeOp,
  countLabel,
  moveSort,
  newRule,
  nextSortColumn,
  optionList,
  valueKind,
  type QueryField,
  type QueryGroup,
  type QueryOp,
  type QueryRule,
  type SortRule,
} from "./table-query-utils";

export * from "./table-query-utils";

/** Rows slide in and out over this long (ease out); reduced motion shows them at once. */
const ROW_MS = 180;
const LEAD = "w-[4.75rem] flex-none text-[12.5px] text-muted-foreground";
const ROW = "flex flex-wrap items-center gap-2 py-1 @[40rem]:flex-nowrap";
const ICON_BTN = cn(
  "inline-flex size-7 flex-none items-center justify-center rounded-[8px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground disabled:pointer-events-none disabled:opacity-40",
  focusRing,
);

const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
    <path d={d} />
  </svg>
);
const PLUS = "M8 3.5v9M3.5 8h9";
const CROSS = "M4.5 4.5l7 7M11.5 4.5l-7 7";
const UP = "M8 12.5v-9M4.5 7 8 3.5 11.5 7";
const DOWN = "M8 3.5v9M4.5 9 8 12.5 11.5 9";

/** Controlled or internal state, the same way DataTable keeps its own. */
function useControllable<V>(value: V | undefined, defaultValue: V, onChange?: (v: V) => void): [V, (v: V) => void] {
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;
  return [
    current,
    (v: V) => {
      if (value === undefined) setOwn(v);
      onChange?.(v);
    },
  ];
}

/* ── FilterBuilder ── */

export interface FilterBuilderProps<T> {
  /** What a rule can filter on. `type` decides the operators; `get` reads the cell from a row; `options` are a select's choices. */
  fields: QueryField<T>[];
  /** The query, controlled: { join, rules: { id, field, op, value }[] }, plain JSON. */
  value?: QueryGroup;
  defaultValue?: QueryGroup;
  onValueChange?: (group: QueryGroup) => void;
  /** The add button. Default "Add filter". */
  addLabel?: ReactNode;
  /** The text with no rules. */
  empty?: ReactNode;
  /** The name of the group. Default "Filters". */
  "aria-label"?: string;
  className?: string;
}

/**
 * Rules of field, operator and value joined by and or or. Operators fit the field's type; a new field resets the rule,
 * a new operator keeps what was typed when it can. Every control is a native select, input or button named for its rule,
 * and the count of live filters is announced politely.
 */
export function FilterBuilder<T>({ fields, value, defaultValue = EMPTY_GROUP, onValueChange, addLabel = "Add filter", empty = "No filters. Every row shows.", "aria-label": ariaLabel = "Filters", className }: FilterBuilderProps<T>) {
  const [group, setGroup] = useControllable(value, defaultValue, onValueChange);
  const uid = useId();
  const seq = useRef(0);
  const rows = useMotionList(group.rules, (r) => r.id, ROW_MS);
  const fieldOf = (id: string) => fields.find((f) => f.id === id) ?? fields[0];
  const update = (rule: QueryRule) => setGroup({ ...group, rules: group.rules.map((r) => (r.id === rule.id ? rule : r)) });
  const add = () => {
    if (!fields.length) return;
    seq.current += 1;
    setGroup({ ...group, rules: [...group.rules, newRule(fields[0], `${uid}-r${seq.current}-${Date.now().toString(36)}`)] });
  };
  const has = group.rules.length > 0;

  return (
    <div role="group" aria-label={ariaLabel} className={cn("@container flex flex-col gap-2", className)}>
      <MotionStyle />
      {rows.length > 0 ? (
        <ul className="flex flex-col">
          {rows.map((row) => {
            const rule = row.item;
            const index = group.rules.findIndex((r) => r.id === rule.id);
            const field = fieldOf(rule.field);
            // Saved rules can be here before the fields they name.
            if (!field) return null;
            return (
              <RowShell key={row.key} row={row} innerClassName={ROW}>
                <FilterRow
                  rule={rule}
                  index={index}
                  join={group.join}
                  onJoin={(join) => setGroup({ ...group, join })}
                  fields={fields}
                  field={field}
                  onChange={update}
                  onRemove={() => setGroup({ ...group, rules: group.rules.filter((r) => r.id !== rule.id) })}
                />
              </RowShell>
            );
          })}
        </ul>
      ) : (
        <p className="py-1 text-[12.5px] text-muted-foreground">{empty}</p>
      )}
      <div className="flex items-center gap-2">
        <Button size="sm" variant="secondary" icon={<Glyph d={PLUS} />} onClick={add}>
          {addLabel}
        </Button>
        {has && (
          <Button size="sm" variant="quiet" className="text-muted-foreground not-disabled:hover:text-foreground" onClick={() => setGroup({ ...group, rules: [] })}>
            Clear all
          </Button>
        )}
        {has && (
          <span className="ml-auto text-[12px] text-muted-foreground tabular-nums" aria-live="polite">
            {countLabel(group)}
          </span>
        )}
      </div>
    </div>
  );
}

interface FilterRowProps<T> {
  rule: QueryRule;
  index: number;
  join: QueryGroup["join"];
  onJoin: (join: QueryGroup["join"]) => void;
  fields: QueryField<T>[];
  field: QueryField<T>;
  onChange: (rule: QueryRule) => void;
  onRemove: () => void;
}

function FilterRow<T>({ rule, index, join, onJoin, fields, field, onChange, onRemove }: FilterRowProps<T>) {
  const kind = valueKind(rule.op);
  const input = field.type === "number" ? "number" : field.type === "date" ? "date" : "text";
  const name = field.label;
  const options = optionList(field);
  const text = (v: string, label: string, set: (v: string) => void) => (
    <Input size="sm" type={input} aria-label={label} placeholder={input === "text" ? "Value" : undefined} value={v} onChange={(e) => set(e.target.value)} />
  );

  let valueEl: ReactNode = null;
  if (kind === "single") {
    const v = typeof rule.value === "string" ? rule.value : "";
    valueEl =
      field.type === "select" ? (
        <Select size="sm" aria-label={`${name} value`} options={[{ value: "", label: "Choose" }, ...options]} value={v} onChange={(e) => onChange({ ...rule, value: e.target.value })} />
      ) : (
        text(v, `${name} value`, (value) => onChange({ ...rule, value }))
      );
  } else if (kind === "pair") {
    const [a, b] = Array.isArray(rule.value) ? (rule.value as [string, string]) : ["", ""];
    valueEl = (
      <span className="flex min-w-0 items-center gap-1.5">
        {text(a ?? "", `${name} value, from`, (v) => onChange({ ...rule, value: [v, b ?? ""] }))}
        <span className="text-[12px] text-muted-foreground">and</span>
        {text(b ?? "", `${name} value, to`, (v) => onChange({ ...rule, value: [a ?? "", v] }))}
      </span>
    );
  } else if (kind === "list") {
    const picked = Array.isArray(rule.value) ? (rule.value as string[]) : [];
    const label = picked.length === 0 ? "Choose" : picked.length === 1 ? (options.find((o) => o.value === picked[0])?.label ?? picked[0]) : `${picked.length} selected`;
    valueEl = (
      <Menu
        aria-label={`${name} values`}
        width="trigger"
        items={options.map((o) => ({ id: o.value, label: o.label, kind: "switch" as const, checked: picked.includes(o.value), textValue: o.label }))}
        onSelect={(item) => onChange({ ...rule, value: picked.includes(item.id) ? picked.filter((p) => p !== item.id) : [...picked, item.id] })}
        trigger={
          <Button size="sm" variant="secondary" className="w-full justify-start">
            {label}
          </Button>
        }
      />
    );
  }

  return (
    <>
      {index === 0 ? (
        <span className={LEAD}>Where</span>
      ) : index === 1 ? (
        <span className={LEAD}>
          <Select size="sm" aria-label="Join rules with" options={[{ value: "and", label: "And" }, { value: "or", label: "Or" }]} value={join} onChange={(e) => onJoin(e.target.value as QueryGroup["join"])} />
        </span>
      ) : (
        <span className={LEAD}>{join === "and" ? "And" : "Or"}</span>
      )}
      <span className="flex w-full min-w-0 flex-1 @[40rem]:w-36 @[40rem]:flex-none">
        <Select
          size="sm"
          aria-label="Field"
          options={fields.map((f) => ({ value: f.id, label: f.label }))}
          value={field.id}
          onChange={(e) => onChange(changeField(rule, fields.find((f) => f.id === e.target.value)!))}
        />
      </span>
      <span className="flex w-full min-w-0 flex-1 @[40rem]:w-40 @[40rem]:flex-none">
        <Select size="sm" aria-label={`${name} operator`} options={OPERATORS[field.type]} value={rule.op} onChange={(e) => onChange(changeOp(rule, e.target.value as QueryOp))} />
      </span>
      <div className="order-last w-full pl-[calc(4.75rem+0.5rem)] @[40rem]:order-none @[40rem]:w-auto @[40rem]:min-w-0 @[40rem]:flex-1 @[40rem]:pl-0">{valueEl}</div>
      <button type="button" aria-label={`Remove filter on ${name}`} className={cn(ICON_BTN, "ml-auto")} onClick={onRemove}>
        <Glyph d={CROSS} />
      </button>
    </>
  );
}

/* ── SortBuilder ── */

export interface SortBuilderProps {
  /** The columns that can be sorted; use the ids of your DataTable columns. */
  columns: { id: string; label: string }[];
  /** Sort rules in priority order, the same shape as DataTable's `sort`. */
  value?: SortRule[];
  defaultValue?: SortRule[];
  onValueChange?: (sort: SortRule[]) => void;
  /** The add button. Default "Add sort". */
  addLabel?: ReactNode;
  /** The text with no rules. */
  empty?: ReactNode;
  /** The name of the group. Default "Sort". */
  "aria-label"?: string;
  className?: string;
}

/** The row keys of a sort list, one per rule. `next` numbers new keys; `moved` are the keys a change made here needs once its rules arrive. */
interface SortKeys {
  sort: SortRule[];
  keys: string[];
  next: number;
  moved: string[] | null;
}

/** The keys for a new list of rules: the moved ones, cut or filled up to its length. */
function keysFor(sort: SortRule[], from: SortKeys): SortKeys {
  const keys = (from.moved ?? from.keys).slice(0, sort.length);
  let next = from.next;
  while (keys.length < sort.length) keys.push(`s${next++}`);
  return { sort, keys, next, moved: null };
}

/** A sort list ordered by priority: a column, a direction, and move up, move down and remove per rule. */
export function SortBuilder({ columns, value, defaultValue = [], onValueChange, addLabel = "Add sort", empty = "No sort. Rows keep their order.", "aria-label": ariaLabel = "Sort", className }: SortBuilderProps) {
  const [sort, setSort] = useControllable(value, defaultValue, onValueChange);
  // A rule's column can change, so rows are keyed by a stable id kept alongside.
  const [held, setHeld] = useState(() => keysFor(sort, { sort, keys: [], next: 0, moved: null }));
  const current = sort === held.sort ? held : keysFor(sort, held);
  if (current !== held) setHeld(current);
  const keys = current.keys;
  const keyed = sort.map((s, i) => ({ s, key: keys[i] }));
  const rows = useMotionList(keyed, (k) => k.key, ROW_MS);
  const labelOf = (id: string) => columns.find((c) => c.id === id)?.label ?? id;
  const free = nextSortColumn(sort, columns);

  const set = (next: SortRule[], moved: string[]) => {
    setHeld((h) => ({ ...h, moved }));
    setSort(next);
  };

  return (
    <div role="group" aria-label={ariaLabel} className={cn("@container flex flex-col gap-2", className)}>
      <MotionStyle />
      {rows.length > 0 ? (
        <ol className="flex flex-col">
          {rows.map((row) => {
            const index = keyed.findIndex((k) => k.key === row.key);
            const rule = row.item.s;
            const name = labelOf(rule.id);
            const used = new Set(sort.filter((_, i) => i !== index).map((s) => s.id));
            return (
              <RowShell key={row.key} row={row} innerClassName={ROW}>
                <span className={LEAD}>{index <= 0 ? "Sort by" : "Then by"}</span>
                <span className="flex w-full min-w-0 flex-1 basis-[calc(100%-5.25rem)] @[40rem]:w-32 @[40rem]:flex-none @[40rem]:basis-auto">
                  <Select
                    size="sm"
                    aria-label={`Column for sort ${index + 1}`}
                    options={columns.filter((c) => c.id === rule.id || !used.has(c.id)).map((c) => ({ value: c.id, label: c.label }))}
                    value={rule.id}
                    onChange={(e) => set(sort.map((s, i) => (i === index ? { ...s, id: e.target.value } : s)), keys)}
                  />
                </span>
                <span className="ml-[5.25rem] flex w-32 flex-none @[40rem]:ml-0">
                  <Select
                    size="sm"
                    aria-label={`Direction for ${name}`}
                    options={[{ value: "asc", label: "Ascending" }, { value: "desc", label: "Descending" }]}
                    value={rule.desc ? "desc" : "asc"}
                    onChange={(e) => set(sort.map((s, i) => (i === index ? { ...s, desc: e.target.value === "desc" } : s)), keys)}
                  />
                </span>
                <span className="flex items-center">
                  <button type="button" className={ICON_BTN} aria-label={`Move ${name} up`} disabled={index <= 0} onClick={() => set(moveSort(sort, index, -1), moveSort(keys, index, -1))}>
                    <Glyph d={UP} />
                  </button>
                  <button type="button" className={ICON_BTN} aria-label={`Move ${name} down`} disabled={index < 0 || index >= sort.length - 1} onClick={() => set(moveSort(sort, index, 1), moveSort(keys, index, 1))}>
                    <Glyph d={DOWN} />
                  </button>
                  <button type="button" className={ICON_BTN} aria-label={`Remove sort on ${name}`} onClick={() => set(sort.filter((_, j) => j !== index), keys.filter((_, j) => j !== index))}>
                    <Glyph d={CROSS} />
                  </button>
                </span>
              </RowShell>
            );
          })}
        </ol>
      ) : (
        <p className="py-1 text-[12.5px] text-muted-foreground">{empty}</p>
      )}
      <div className="flex items-center gap-2">
        <Button size="sm" variant="secondary" icon={<Glyph d={PLUS} />} disabled={!free} onClick={() => free && set([...sort, { id: free, desc: false }], keys)}>
          {addLabel}
        </Button>
        {sort.length > 0 && (
          <Button size="sm" variant="quiet" className="text-muted-foreground not-disabled:hover:text-foreground" onClick={() => set([], [])}>
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}
