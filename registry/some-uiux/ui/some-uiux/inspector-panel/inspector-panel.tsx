"use client";
/** @registry name="inspector-panel" type="ui" title="Inspector Panel" description="The property panel beside a canvas: the selected agent, node or step in folding sections of typed fields. Changed values are marked with a reset, a multi-selection shows Mixed where values differ, fields can be filtered, locked with a reason or checked, and read-only ids copy." */
/*
 * Adapted from joeseesun/qiaomu-ui-learn-agy (MIT, © 2026 向阳乔木) data/demos.json#inspector.html @3fe7293.
 * Rewritten for the kit: a data-driven panel of folding sections built on the kit's fields, with changed and mixed
 * values, per-field reset, a property filter, locked fields and validation.
 */

import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle } from "@/lib/some-uiux/motion";
import { Input } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";

export type InspectorValue = string | number | boolean | null;
export type InspectorValues = Record<string, InspectorValue>;
export interface InspectorOption {
  value: string;
  label: string;
}

interface FieldBase {
  /** Key in the values object. */
  key: string;
  label: string;
  /** One line under the control. */
  hint?: ReactNode;
  /** Locks the field. A string says why ("Set by the workspace policy"). */
  disabled?: boolean | string;
  /** A message refuses the value: shown under the field, and the field turns red. Single selection only. */
  validate?: (value: InspectorValue, values: InspectorValues) => string | null;
}

export type InspectorField = FieldBase &
  (
    | { type: "text"; placeholder?: string; mono?: boolean }
    | { type: "textarea"; placeholder?: string; rows?: number }
    | { type: "number"; min?: number; max?: number; step?: number; unit?: string }
    | { type: "slider"; min: number; max: number; step?: number; format?: (value: number) => string }
    | { type: "select"; options: InspectorOption[] }
    | { type: "segmented"; options: InspectorOption[] }
    | { type: "switch" }
    | { type: "readonly"; copy?: boolean; mono?: boolean }
  );

export interface InspectorSection {
  id: string;
  title: string;
  fields: InspectorField[];
  /** Default true. */
  defaultOpen?: boolean;
}

export interface InspectorPanelProps {
  sections: InspectorSection[];
  /** The selection's values: one object, an array for several (differing values show as Mixed), or null for none. */
  values: InspectorValues | InspectorValues[] | null;
  /** A field changed. With several selected, apply it to all of them. */
  onChange: (key: string, value: InspectorValue) => void;
  /** Baseline values: a field that differs is marked changed and gets a reset button. */
  defaults?: InspectorValues;
  /** The selection's name in the header ("Triage agent", "3 nodes"). */
  title?: ReactNode;
  /** A line under it: kind, id. */
  subtitle?: ReactNode;
  /** A small icon before the title. */
  icon?: ReactNode;
  /** Buttons at the end of the header. */
  actions?: ReactNode;
  /** A filter box over the fields. Default true. */
  searchable?: boolean;
  /** Shown with nothing selected. */
  empty?: ReactNode;
  /** Under the fields (a Save bar, a note). */
  footer?: ReactNode;
  /** Names the panel. Default "Inspector". */
  "aria-label"?: string;
  className?: string;
}

const MIXED = Symbol("mixed");
type Shown = InspectorValue | typeof MIXED;

/** The value to show for a key: the shared value, or MIXED when the selected objects disagree. */
export function sharedValue(list: InspectorValues[], key: string): InspectorValue | typeof MIXED {
  const first = list[0]?.[key] ?? null;
  return list.every((v) => (v[key] ?? null) === first) ? first : MIXED;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I = {
  chevron: (
    <svg {...svg}>
      <path d="m6 3.75 4.25 4.25L6 12.25" />
    </svg>
  ),
  reset: (
    <svg {...svg}>
      <path d="M3.5 7.5a4.5 4.5 0 1 1 1.3 3.2M3.5 4v3.5H7" />
    </svg>
  ),
  copy: (
    <svg {...svg}>
      <rect x="5.25" y="5.25" width="7.5" height="7.5" rx="1.5" />
      <path d="M10.75 5.25V4.5a1.25 1.25 0 0 0-1.25-1.25h-5A1.25 1.25 0 0 0 3.25 4.5v5a1.25 1.25 0 0 0 1.25 1.25h.75" />
    </svg>
  ),
  check: (
    <svg {...svg}>
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  ),
  lock: (
    <svg {...svg}>
      <rect x="3.5" y="7" width="9" height="6.25" rx="1.25" />
      <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" />
    </svg>
  ),
  search: (
    <svg {...svg}>
      <circle cx="7" cy="7" r="4.25" />
      <path d="m10.25 10.25 3 3" />
    </svg>
  ),
  empty: (
    <svg {...svg} strokeWidth={1.3}>
      <rect x="2.5" y="3" width="11" height="10" rx="1.75" />
      <path d="M9.5 3v10M11 6h1M11 8h1" />
    </svg>
  ),
};

const iconButton = cn(
  "grid size-6 flex-none place-items-center rounded-[6px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)] hover:text-foreground motion-reduce:transition-none [&_svg]:size-3.5",
  focusRing,
);

/**
 * A property inspector: the selection's fields in folding sections. Everything is controlled through `values` and
 * `onChange`; the panel keeps only which sections are open, the filter, and the "Copied" note.
 */
export function InspectorPanel({
  sections,
  values,
  onChange,
  defaults,
  title,
  subtitle,
  icon,
  actions,
  searchable = true,
  empty,
  footer,
  "aria-label": ariaLabel = "Inspector",
  className,
}: InspectorPanelProps) {
  const id = useId();
  // Only sections the reader toggled are stored; the rest follow their defaultOpen, so new sections open as declared.
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  const list = values === null ? [] : Array.isArray(values) ? values : [values];
  const single = list.length === 1 ? list[0] : null;
  const q = query.trim().toLowerCase();
  const shown = sections
    .map((s) => ({ ...s, fields: q ? s.fields.filter((f) => f.label.toLowerCase().includes(q) || f.key.toLowerCase().includes(q)) : s.fields }))
    .filter((s) => s.fields.length > 0);
  const matches = shown.reduce((n, s) => n + s.fields.length, 0);

  const changed = (f: InspectorField) => !!defaults && f.key in defaults && f.type !== "readonly" && list.some((v) => (v[f.key] ?? null) !== defaults[f.key]);

  const copy = (f: InspectorField, text: string) => {
    void navigator.clipboard
      ?.writeText(text)
      .then(() => setCopied(f.key))
      .catch(() => setCopied(null));
  };

  /**
   * `spoken`: the name for the Switch, Slider and SegmentedControl, which take no aria-describedby, so their hint, lock
   * reason or error is folded into the name ("Redact PII, Set by the workspace policy.").
   */
  const control = (f: InspectorField, v: Shown, fid: string, describedBy: string | undefined, invalid: boolean, spoken: string) => {
    const mixed = v === MIXED;
    const locked = !!f.disabled;
    const common = { id: fid, "aria-describedby": describedBy, disabled: locked } as const;
    switch (f.type) {
      case "text":
        return (
          <Input
            {...common}
            size="sm"
            value={mixed ? "" : String(v ?? "")}
            placeholder={mixed ? "Mixed" : f.placeholder}
            invalid={invalid}
            onChange={(e) => onChange(f.key, e.target.value)}
            className={cn(f.mono && "font-mono")}
          />
        );
      case "textarea":
        return (
          <Textarea
            {...common}
            value={mixed ? "" : String(v ?? "")}
            placeholder={mixed ? "Mixed" : f.placeholder}
            invalid={invalid}
            rows={f.rows ?? 3}
            autosize
            maxRows={10}
            onChange={(e) => onChange(f.key, e.target.value)}
            className="text-[12.5px]"
          />
        );
      case "number":
        return (
          <NumberField
            {...common}
            size="sm"
            value={mixed || v === null || v === undefined ? null : Number(v)}
            placeholder={mixed ? "Mixed" : undefined}
            min={f.min}
            max={f.max}
            step={f.step}
            suffix={f.unit}
            invalid={invalid}
            onValueChange={(n) => onChange(f.key, n)}
          />
        );
      case "slider": {
        // Mixed: the thumb sits at the first selected value, dimmed, and the value reads Mixed.
        const num = Number((mixed ? list[0]?.[f.key] : v) ?? f.min);
        return (
          <div className="flex h-7 min-w-0 items-center gap-3">
            <Slider
              id={fid}
              aria-label={spoken}
              size="sm"
              min={f.min}
              max={f.max}
              step={f.step ?? 1}
              value={num}
              hideValue
              formatValue={mixed ? () => "Mixed" : f.format}
              disabled={locked}
              onValueChange={(n) => onChange(f.key, n)}
              className={cn("min-w-0 flex-1", mixed && "opacity-60")}
            />
            <span aria-hidden="true" className={cn("w-12 flex-none text-right text-[12.5px] tabular-nums", mixed && "text-muted-foreground")}>
              {mixed ? "Mixed" : f.format ? f.format(num) : num}
            </span>
          </div>
        );
      }
      case "segmented":
      case "select":
        // Mixed: a segmented control cannot show "none of these", so it falls back to a select with a Mixed placeholder.
        if (f.type === "segmented" && !mixed)
          return (
            <SegmentedControl
              aria-label={spoken}
              size="sm"
              value={String(v ?? "")}
              options={f.options}
              disabled={locked}
              onValueChange={(next) => onChange(f.key, next)}
              className="max-w-full"
            />
          );
        return (
          <Select
            {...common}
            size="sm"
            options={f.options}
            value={mixed ? "" : String(v ?? "")}
            placeholder={mixed ? "Mixed" : undefined}
            invalid={invalid}
            onChange={(e) => onChange(f.key, e.target.value)}
          />
        );
      case "switch":
        return (
          <span className="flex h-7 items-center gap-2">
            <Switch id={fid} aria-label={mixed ? `${spoken}, mixed` : spoken} checked={mixed ? false : !!v} disabled={locked} onCheckedChange={(on) => onChange(f.key, on)} />
            {mixed && <span aria-hidden="true" className="text-[12.5px] text-muted-foreground">Mixed</span>}
          </span>
        );
      case "readonly": {
        const text = mixed ? "Mixed" : String(v ?? "—");
        return (
          <span className="flex h-7 min-w-0 items-center gap-1">
            <span id={fid} className={cn("min-w-0 flex-1 truncate text-[12.5px]", f.mono && "font-mono text-[12px]", mixed && "text-muted-foreground")} title={text}>
              {text}
            </span>
            {f.copy && !mixed && v !== null && (
              <Tooltip content={copied === f.key ? "Copied" : "Copy"}>
                <button type="button" aria-label={`Copy ${f.label}`} onClick={() => copy(f, text)} className={iconButton}>
                  {copied === f.key ? I.check : I.copy}
                </button>
              </Tooltip>
            )}
          </span>
        );
      }
    }
  };

  const onSearchKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" && query) {
      e.preventDefault();
      e.stopPropagation();
      setQuery("");
    }
  };

  return (
    <section
      aria-label={ariaLabel}
      // Empty, the panel shrinks to its message instead of keeping a tall blank card (a height you set gives way).
      className={cn("@container flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground", className, list.length === 0 && "h-auto!")}
    >
      <MotionStyle />
      {(title || actions) && (
        <header className="flex flex-none items-center gap-2.5 border-b px-3 py-2.5">
          {icon && <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-[9px] bg-muted text-muted-foreground [&_svg]:size-4">{icon}</span>}
          <div className="grid min-w-0 flex-1">
            {title && <h2 className="truncate text-[13.5px] font-semibold tracking-tight">{title}</h2>}
            {subtitle && <p className="truncate text-[12px] text-muted-foreground">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-none items-center gap-1">{actions}</div>}
        </header>
      )}

      {list.length === 0 ? (
        <div className="grid flex-1 place-items-center px-6 py-10 text-center">
          <div className="grid justify-items-center gap-2">
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-[10px] bg-muted text-muted-foreground [&_svg]:size-4.5">{I.empty}</span>
            <p className="max-w-56 text-[13px] text-muted-foreground">{empty ?? "Select something on the canvas to see its properties."}</p>
          </div>
        </div>
      ) : (
        <>
          {searchable && (
            <div className="flex-none border-b px-3 py-2">
              <Input
                type="search"
                size="sm"
                aria-label="Filter properties"
                placeholder="Filter properties"
                icon={I.search}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onSearchKey}
                // Escape clears; the browser's own blue clear button would not match the kit.
                className="[&_input::-webkit-search-cancel-button]:hidden"
              />
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto">
            {shown.length === 0 && (
              <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">
                No property matches “<span className="break-all">{query.trim()}</span>”.
              </p>
            )}
            {shown.map((s) => {
              const isOpen = q ? true : (open[s.id] ?? s.defaultOpen ?? true);
              const bodyId = `${id}-section-${s.id}`;
              const nChanged = s.fields.filter(changed).length;
              return (
                <div key={s.id} className="border-b last:border-b-0">
                  <h3 className="m-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={bodyId}
                      disabled={!!q}
                      onClick={() => setOpen((o) => ({ ...o, [s.id]: !isOpen }))}
                      className={cn(
                        "flex h-9 w-full items-center gap-1.5 px-3 text-left text-[12.5px] font-semibold text-foreground transition-colors duration-(--su-dur-fast) hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] disabled:cursor-default disabled:hover:bg-transparent motion-reduce:transition-none pointer-coarse:h-11",
                        "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                      )}
                    >
                      <span aria-hidden="true" className={cn("grid size-4 place-items-center text-muted-foreground transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none [&_svg]:size-3", isOpen && "rotate-90")}>
                        {I.chevron}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{s.title}</span>
                      {nChanged > 0 && <span className="text-[12px] font-normal text-muted-foreground tabular-nums">{nChanged} changed</span>}
                    </button>
                  </h3>
                  <Fold open={isOpen}>
                    <div id={bodyId} className="grid gap-3 px-3 pt-0.5 pb-3.5">
                      {s.fields.map((f) => {
                        const fid = `${id}-field-${f.key}`;
                        const v: Shown = list.length > 1 ? sharedValue(list, f.key) : (single?.[f.key] ?? null);
                        const error = single && f.validate && !f.disabled ? f.validate(v as InspectorValue, single) : null;
                        const reason = typeof f.disabled === "string" ? f.disabled : null;
                        const note = error ?? reason ?? f.hint;
                        const noteId = note ? `${fid}-note` : undefined;
                        const isChanged = changed(f);
                        const spoken = typeof note === "string" ? `${f.label}, ${note}` : f.label;
                        // A Slider (and a SegmentedControl that is not falling back to a select) has no element a <label for> can
                        // point at: their label is plain text and the control carries the name itself.
                        const plainLabel = f.type === "readonly" || f.type === "slider" || (f.type === "segmented" && v !== MIXED);
                        return (
                          // The label cell is as tall as one control row, so the label lines up with the control, not with the control plus its message.
                          <div key={f.key} className="grid min-w-0 gap-1.5 @[20rem]:grid-cols-[7.5rem_minmax(0,1fr)] @[20rem]:items-start @[20rem]:gap-x-3">
                            <div className="flex min-w-0 items-center gap-1 @[20rem]:min-h-7 @[20rem]:pointer-coarse:min-h-9">
                              {plainLabel ? (
                                <span aria-hidden={f.type !== "readonly" || undefined} className={cn("min-w-0 truncate text-[12.5px]", f.type === "readonly" || f.disabled ? "text-muted-foreground" : "text-foreground")}>
                                  {f.label}
                                </span>
                              ) : (
                                <label htmlFor={fid} className={cn("min-w-0 truncate text-[12.5px]", f.disabled ? "text-muted-foreground" : "text-foreground")}>
                                  {f.label}
                                </label>
                              )}
                              {isChanged && (
                                <>
                                  <span aria-hidden="true" className="size-1.5 flex-none rounded-full bg-[color:var(--su-accent,var(--primary))]" />
                                  <span className="sr-only">changed</span>
                                </>
                              )}
                              {reason && <span aria-hidden="true" className="flex-none text-muted-foreground [&_svg]:size-3">{I.lock}</span>}
                              {isChanged && !f.disabled && (
                                <span className="-my-1 ml-auto flex flex-none">
                                  <Tooltip content="Reset to default">
                                    <button type="button" aria-label={`Reset ${f.label}`} onClick={() => onChange(f.key, defaults![f.key])} className={iconButton}>
                                      {I.reset}
                                    </button>
                                  </Tooltip>
                                </span>
                              )}
                            </div>
                            <div className="grid min-w-0 gap-1">
                              {control(f, v, fid, noteId, !!error, spoken)}
                              {note && (
                                <p id={noteId} className={cn("text-[12px] leading-snug", error ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                                  {note}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Fold>
                </div>
              );
            })}
          </div>
          <p role="status" className="sr-only">
            {copied ? "Copied" : ""}
            {q ? ` ${matches} ${matches === 1 ? "property matches" : "properties match"}` : ""}
          </p>
        </>
      )}
      {footer && list.length > 0 && <div className="flex flex-none items-center gap-2 border-t bg-[color-mix(in_srgb,var(--muted)_40%,var(--card))] px-3 py-2">{footer}</div>}
    </section>
  );
}
