"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Combobox, type ComboboxOption } from "@/components/ui/some-uiux/combobox";
import { Switch } from "@/components/ui/some-uiux/switch";
import { DEFAULT_REQUIRED, defaultDateOrder, reasonText } from "../import-core";
import type { ColumnMapping, PhoneFix, SourceColumn, TargetField } from "../import-core";
import { CREATE, IGNORE, dateReading, decidedLine, fixChips, orderOf, phoneRows, requiredChecklist } from "./column-mapper-utils";

export * from "./column-mapper-utils";

/**
 * Column Mapper: each column of the file goes to a field, with the reason for every guess and a mark on the ones to
 * check. A Vietnamese file shows its phones normalised and asks about day and month when the dates cannot tell.
 */
export interface ColumnMapperProps {
  /** From columnsOf(table): header, index and sample values. */
  columns: SourceColumn[];
  /** The fields of your CRM. CONTACT_FIELDS has the usual ones with English and Vietnamese synonyms. */
  fields: TargetField[];
  /** The mapping. Start it with suggestMapping(columns, fields, { saved, locale, country }). */
  value: ColumnMapping[];
  onChange: (value: ColumnMapping[]) => void;
  /** Groups of fields; one of each group must be mapped. Default [["email", "name", "firstName"]]. */
  required?: string[][];
  /** "VN" reads phones as Vietnamese numbers and shows what changed. */
  country?: string;
  /** From validateRows: how many values each fix touched. */
  phoneFixes?: Record<PhoneFix, number>;
  /** Offers Create a field. Leave out when the person may not create fields. */
  onCreateField?: (column: SourceColumn) => TargetField;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Check = ({ className }: { className?: string }) => (
  <svg {...svg} strokeWidth="1.7" className={cn("size-3.5 flex-none", className)}>
    <path d="m3.4 8.4 3 3 6.2-6.6" />
  </svg>
);
const Alert = ({ className }: { className?: string }) => (
  <svg {...svg} strokeWidth="2" className={cn("size-3 flex-none", className)}>
    <path d="M8 3.5v5.2M8 12.3v.1" />
  </svg>
);
const Open = ({ className }: { className?: string }) => (
  <svg {...svg} strokeWidth="1.5" className={cn("size-3.5 flex-none", className)}>
    <circle cx="8" cy="8" r="5.2" />
  </svg>
);

export function ColumnMapper({ columns, fields, value, onChange, required = DEFAULT_REQUIRED, country, phoneFixes, onCreateField, className }: ColumnMapperProps) {
  // Fields made here are offered in every row; the parent may add them to `fields` too.
  const [made, setMade] = useState<TargetField[]>([]);
  const all = useMemo(() => [...fields, ...made.filter((m) => !fields.some((f) => f.key === m.key))], [fields, made]);
  const byColumn = (i: number) => value.find((m) => m.column === i);

  const update = (column: SourceColumn, patch: Partial<ColumnMapping>) => onChange(value.map((m) => (m.column === column.index ? { ...m, ...patch } : m)));

  const choose = (column: SourceColumn, key: string) => {
    if (key === IGNORE) return update(column, { field: null, ignore: true, reason: "chosen", needsCheck: false, dateOrder: undefined });
    let field = all.find((f) => f.key === key);
    if (key === CREATE && onCreateField) {
      field = onCreateField(column);
      setMade((m) => [...m, field!]);
    }
    if (!field) return;
    update(column, {
      field: field.key,
      ignore: false,
      reason: "chosen",
      needsCheck: false,
      dateOrder: field.type === "date" ? (byColumn(column.index)?.dateOrder ?? defaultDateOrder(column, { country })) : undefined,
    });
  };

  const checklist = requiredChecklist(value, all, required);
  const status = decidedLine(value);

  return (
    <div className={cn("w-full text-[13.5px] text-foreground", className)}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-1 pb-3.5 text-[13px]">
        <ul aria-label="Required fields" className="flex flex-wrap gap-x-4 gap-y-1">
          {checklist.map((c) => (
            <li key={c.text} className="flex items-center gap-1.5">
              {c.done ? <Check className="text-emerald-600 dark:text-emerald-400" /> : <Open className="text-amber-600 dark:text-amber-400" />}
              <span className={cn(!c.done && "font-medium text-amber-800 dark:text-amber-300")}>{c.done ? `${c.text} mapped` : `${c.text}: not mapped yet`}</span>
            </li>
          ))}
        </ul>
        <p role="status" className={cn("font-medium", status.open ? "text-amber-700 dark:text-amber-300" : "font-normal text-muted-foreground")}>
          {status.text}
        </p>
      </div>

      <ul className="overflow-hidden rounded-2xl border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        {columns.map((column) => {
          const mapping = byColumn(column.index) ?? { column: column.index, field: null, reason: "none" as const };
          const field = all.find((f) => f.key === mapping.field);
          const options: ComboboxOption[] = [
            ...all.map((f) => {
              const taken = value.find((m) => m.field === f.key && m.column !== column.index);
              return { value: f.key, label: f.label, ...(taken && { disabled: true, supportingText: `used by ${columns.find((c) => c.index === taken.column)?.header}` }) };
            }),
            { value: IGNORE, label: "Don't import", group: "Other" },
            ...(onCreateField ? [{ value: CREATE, label: "Create a field", group: "Other" }] : []),
          ];
          const current = mapping.ignore ? IGNORE : (mapping.field ?? null);
          const reason = reasonText(mapping, all);
          const order = orderOf(mapping, column, country);
          return (
            <li key={column.index} className="border-b px-5 pt-5 pb-3 last:border-b-0">
              <div className="text-[13.5px] leading-5 font-medium">{column.header}</div>
              <div className="mt-2 truncate text-[12.5px] leading-5 text-muted-foreground">{column.samples.length ? column.samples.join(" · ") : "No values"}</div>
              <div className="mt-2">
                <Combobox options={options} value={current} onValueChange={(v) => choose(column, v)} placeholder="Choose a field…" aria-label={`Field for ${column.header}`} searchable={options.length > 9} size="md" />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] leading-5">
                {mapping.ignore ? (
                  <span className="text-muted-foreground">Not imported</span>
                ) : !mapping.field ? (
                  <span className="text-amber-700 dark:text-amber-400">{reason}</span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      {mapping.needsCheck ? <Alert className="text-amber-600 dark:text-amber-400" /> : <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />}
                      {reason}
                    </span>
                    {mapping.needsCheck && <span className="rounded-md bg-amber-500/15 px-1.5 py-px text-[11.5px] font-medium text-amber-800 dark:text-amber-300">Check this</span>}
                  </>
                )}
              </div>

              {field?.type === "phone" && country && column.samples.length > 0 && (
                <div className="mt-3">
                  <div className="overflow-hidden rounded-xl border">
                    <table className="w-full text-left text-[12.5px]">
                      <caption className="sr-only">Phone numbers in the file and as they will be saved</caption>
                      <thead>
                        <tr className="bg-muted/50 text-muted-foreground">
                          <th scope="col" className="w-[55%] px-3 py-[4px] font-medium">In the file</th>
                          <th scope="col" className="px-3 py-[4px] font-medium">Saved as</th>
                        </tr>
                      </thead>
                      <tbody>
                        {phoneRows(column, country).map((r) => (
                          <tr key={r.before} className="border-t font-mono">
                            <td className="px-3 py-[6px]">{r.before}</td>
                            <td className="px-3 py-[6px]">{r.after}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {fixChips(phoneFixes, country).length > 0 && (
                    <ul aria-label="What changed" className="mt-2 flex flex-wrap gap-1.5">
                      {fixChips(phoneFixes, country).map((c) => (
                        <li key={c.key} className="rounded-md bg-sky-500/12 px-2 py-0.5 text-[11px] leading-4 font-medium text-sky-800 dark:text-sky-300">
                          {c.text}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {field?.type === "date" && column.dateOrder === "ambiguous" && (
                <div className="mt-3 rounded-xl border bg-muted/40 px-3 py-[10px]">
                  <Switch
                    className="flex"
                    label={<span className="font-medium">Read as day/month</span>}
                    checked={order === "dmy"}
                    onCheckedChange={(on) => update(column, { dateOrder: on ? "dmy" : "mdy" })}
                  />
                  <p className="pl-[44px] text-[12.5px] leading-4 text-muted-foreground">
                    Every sample works both ways. {dateReading(column, order)}.
                  </p>
                </div>
              )}
              {field?.type === "date" && column.dateOrder === "mixed" && (
                <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-3 py-2.5 text-[12.5px] text-amber-900 dark:text-amber-200">
                  Some dates in this column can only be day/month and others only month/day. Fix the file or split the column.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
