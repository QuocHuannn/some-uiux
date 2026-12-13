"use client";
/** @registry name="description-list" type="ui" title="Description list" description="Label and value pairs for record details: label beside or above the value, one or two columns, or a compact summary. Divided, striped or carded, with a copy button, a row action, inline edit and empty values marked. A real <dl> that reflows to its container." */

/**
 * Adapted from markmead/hyperui (MIT, © Mark Mead) public/examples/application/details-list @01d8d6d.
 *
 * DescriptionList: a <dl> with one <div> per pair (valid HTML: dt then dd inside the group). The layout follows the width of
 * the list's own container, not the viewport: in "columns" the label sits beside the value from 30rem up and above it
 * below; `columns={2}` puts the pairs in two columns from 36rem up. A pair can carry a hint under the value, a monospace
 * value (ids, keys), a copy button ("Copy <label>", the check pops once and "Copied" is announced), a trailing action, or
 * an inline edit (the kit's Editable: Enter saves, Escape restores). A missing value shows the `empty` text in muted ink and
 * is never copied.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn, focusRing, writeClipboard } from "@/lib/some-uiux/utils";
import { Editable } from "../editable/editable";

export interface DescriptionEdit {
  /** The saved text the field edits. */
  value: string;
  onSave: (value: string) => void;
  validate?: (draft: string) => string | null | undefined;
  required?: boolean;
  placeholder?: string;
  multiline?: boolean;
}

export interface DescriptionItem {
  /** Stable key; defaults to the label. */
  id?: string;
  /** What the value is. Also names its copy button and its edit field. */
  label: string;
  /** The value. null, undefined or "" shows the `empty` text. */
  value?: ReactNode;
  /** A muted line under the value. */
  hint?: ReactNode;
  /** A copy button: `true` copies the value when it is a string or number; a string copies that text instead. */
  copy?: boolean | string;
  /** A trailing control: a link or a small button ("Change", "Manage"). */
  action?: ReactNode;
  /** Edit in place. The value then comes from `edit.value` (rendered by `value` when given). */
  edit?: DescriptionEdit;
  /** Monospace value, for ids, keys and hashes. */
  mono?: boolean;
  /** Take the full row in a two-column list (long text, an address). */
  wide?: boolean;
}

export interface DescriptionListProps {
  items: DescriptionItem[];
  /**
   * "columns": label beside the value (above it in a narrow container); "stacked": label above the value; "inline": label
   * left, value right, for a compact summary. Default "columns".
   */
  layout?: "columns" | "stacked" | "inline";
  /** Two columns of pairs from 36rem of container width up. Default 1. */
  columns?: 1 | 2;
  /** "divided" (hairlines between pairs), "striped", "card" (a bordered card with the title as its header) or "plain". Default "divided". */
  variant?: "divided" | "striped" | "card" | "plain";
  /** A heading above the list (inside the card header for "card"). */
  title?: ReactNode;
  /** A muted line under the title. */
  description?: ReactNode;
  /** A control beside the title, e.g. an "Edit" link. */
  headerAction?: ReactNode;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4;
  /** Shown for a missing value. Default "Not set". */
  empty?: ReactNode;
  /** "sm" for side panels and cards, "md" for a details page. Default "md". */
  size?: "sm" | "md";
  className?: string;
}

const Copy = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className="size-3.5">
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
    <path d="M10.5 3.5v-.3A1.7 1.7 0 0 0 8.8 1.5H4.2A1.7 1.7 0 0 0 2.5 3.2v4.6a1.7 1.7 0 0 0 1.7 1.7h.3" />
  </svg>
);
const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 text-emerald-600 dark:text-emerald-400 motion-safe:animate-[su-dl-pop_var(--su-dur)_var(--su-ease-out)]">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const isEmpty = (v: ReactNode) => v === null || v === undefined || v === "" || v === false;

/** The text a copy button copies, or null when there is nothing to copy. */
export function copyText(item: Pick<DescriptionItem, "copy" | "value" | "edit">): string | null {
  if (typeof item.copy === "string") return item.copy || null;
  if (!item.copy) return null;
  const v = item.edit ? item.edit.value : item.value;
  return typeof v === "string" || typeof v === "number" ? String(v) || null : null;
}

const SIZE = {
  sm: { label: "text-[12.5px]", value: "text-[12.5px]", row: "py-2.5", pad: "px-3", hint: "text-[11.5px]" },
  md: { label: "text-[13px]", value: "text-[13.5px]", row: "py-3", pad: "px-4", hint: "text-[12px]" },
} as const;

/** Label and value pairs for record details. */
export function DescriptionList({
  items,
  layout = "columns",
  columns = 1,
  variant = "divided",
  title,
  description,
  headerAction,
  headingLevel = 3,
  empty = "Not set",
  size = "md",
  className,
}: DescriptionListProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const clear = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(clear.current), []);

  const s = SIZE[size];
  const two = columns === 2;
  const card = variant === "card";
  const striped = variant === "striped";
  const divided = variant === "divided" || card;
  const Heading = `h${headingLevel}` as const;
  const pad = card || striped ? s.pad : "";

  const copy = async (key: string, label: string, text: string) => {
    await writeClipboard(text);
    clearTimeout(clear.current);
    setCopied(key);
    setAnnounce(`Copied ${label}`);
    clear.current = setTimeout(() => {
      setCopied(null);
      setAnnounce("");
    }, 1400);
  };

  const header =
    title || headerAction ? (
      <div className={cn("flex items-start justify-between gap-4", card ? cn("border-b py-3", s.pad) : "pb-1")}>
        <div className="min-w-0">
          {title && <Heading className={cn("font-semibold tracking-tight text-foreground", size === "sm" ? "text-[13.5px]" : "text-[15px]")}>{title}</Heading>}
          {description && <p className={cn("mt-0.5 text-muted-foreground", size === "sm" ? "text-[12.5px]" : "text-[13px]")}>{description}</p>}
        </div>
        {headerAction && <div className="flex flex-none items-center gap-2">{headerAction}</div>}
      </div>
    ) : null;

  return (
    <div className={cn("@container/dl min-w-0", card && "overflow-hidden rounded-xl border bg-card", className)}>
      {header}
      <dl
        className={cn(
          "grid min-w-0",
          two && "@[36rem]/dl:grid-cols-2 @[36rem]/dl:gap-x-8",
          two && card && "@[36rem]/dl:gap-x-0",
          layout === "inline" && !divided && !striped && "gap-y-2.5",
          // Hairlines between pairs. In two columns each pair draws its own top line, so both columns line up.
          divided && !two && "divide-y",
          striped && "gap-y-0.5 py-1",
          striped && card && "px-1.5",
          header && !card && divided && "mt-2 border-t",
          header && !card && !divided && "mt-3",
        )}
      >
        {items.map((item, i) => {
          const key = item.id ?? item.label;
          const value = item.edit ? (item.value ?? item.edit.value) : item.value;
          const blank = !item.edit && isEmpty(value);
          const text = blank ? null : copyText(item);
          const trailing = text !== null || item.action;

          const valueNode = item.edit ? (
            <Editable
              label={item.label}
              value={item.edit.value}
              onValueChange={item.edit.onSave}
              validate={item.edit.validate}
              required={item.edit.required}
              placeholder={item.edit.placeholder ?? (typeof empty === "string" ? empty : "Not set")}
              multiline={item.edit.multiline}
              size={size === "sm" ? "sm" : "md"}
              renderValue={item.value !== undefined ? () => item.value : undefined}
              className={cn(item.mono && "font-mono")}
            />
          ) : blank ? (
            <span className="text-muted-foreground">{empty}</span>
          ) : (
            <span className={cn("[overflow-wrap:anywhere]", item.mono && "font-mono text-[0.94em]")}>{value}</span>
          );

          return (
            <div
              key={key}
              className={cn(
                "grid min-w-0 gap-x-4",
                s.row,
                pad,
                layout === "columns" && "gap-y-1 @[30rem]/dl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]",
                layout === "columns" && two && "@[36rem]/dl:grid-cols-1 @[48rem]/dl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]",
                layout === "stacked" && "gap-y-1",
                layout === "inline" && "grid-cols-[minmax(0,auto)_minmax(0,1fr)] items-baseline",
                layout === "inline" && !divided && !striped && "py-0",
                striped && "rounded-[8px] odd:bg-[color-mix(in_srgb,var(--muted)_65%,transparent)]",
                two && item.wide && "@[36rem]/dl:col-span-2",
                // Two columns: every pair after the first row draws the line above it.
                two && divided && "border-t first:border-t-0 @[36rem]/dl:[&:nth-child(2)]:border-t-0",
                two && card && "@[36rem]/dl:odd:border-r",
              )}
            >
              <dt className={cn(s.label, "text-muted-foreground", layout === "columns" && "@[30rem]/dl:pt-px")}>
                {item.label}
              </dt>
              <dd className={cn("flex min-w-0 items-start gap-2", layout === "inline" && "justify-end text-right")}>
                <div className={cn("min-w-0 text-foreground", layout !== "inline" && "flex-1", s.value, layout === "inline" && "font-medium")}>
                  {valueNode}
                  {item.hint && <p className={cn("mt-0.5 text-muted-foreground", s.hint)}>{item.hint}</p>}
                </div>
                {trailing && (
                  <div className={cn("-my-0.5 flex flex-none items-center gap-1", layout === "inline" && "-my-1")}>
                    {text !== null && (
                      <button
                        type="button"
                        aria-label={`Copy ${item.label}`}
                        onClick={() => void copy(key, item.label, text)}
                        className={cn(
                          "grid size-6 cursor-pointer place-items-center rounded-[7px] text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted hover:text-foreground pointer-coarse:size-8",
                          focusRing,
                        )}
                      >
                        {copied === key ? <Check key={`${key}-${i}`} /> : <Copy />}
                      </button>
                    )}
                    {item.action}
                  </div>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <span role="status" className="sr-only">
        {announce}
      </span>
    </div>
  );
}

export default DescriptionList;
