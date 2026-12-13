"use client";
/** @registry name="option-list" type="ui" title="Option List" description="Options an agent offers in its reply: pick one or several, confirm, and the card turns into a receipt of what was sent. Keys 1 to 9 pick, Enter confirms, a minimum and a maximum are enforced, and a slow or failed send is shown." */
// Adapted from assistant-ui/tool-ui (MIT, © 2025 AgentbaseAI Inc.) apps/www/components/tool-ui/option-list/option-list.tsx @49a8702,
// and assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/option-list.tsx @37792a4.

import { useCallback, useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { cn } from "@/lib/some-uiux/utils";
import {
  AnswerCardFooter,
  AnswerCardHeader,
  CheckGlyph,
  FooterNote,
  LiveNote,
  ReceiptNote,
  SubmitError,
  answerCardClass,
  joinWords,
  useAnswerSubmit,
  useKeepFocus,
} from "@/lib/some-uiux/answer-card";

export interface AnswerOption {
  id: string;
  label: string;
  description?: string;
  /** A small icon or monogram before the label. */
  icon?: ReactNode;
  disabled?: boolean;
}

export interface OptionRowsProps {
  options: AnswerOption[];
  mode: "single" | "multiple";
  value: readonly string[];
  onToggle: (id: string) => void;
  /** No changes: pending, submitted or disabled. */
  locked?: boolean;
  /** Most picks in multiple mode: the rest of the boxes lock once it is reached. */
  max?: number;
  /** Name of the radio group. */
  name: string;
  /** What the group answers, for screen readers. */
  legend: string;
  /** Show the 1 to 9 key on each row. */
  showKeys?: boolean;
  autoFocus?: boolean;
  className?: string;
}

/** The rows of an option list: native radio buttons or checkboxes, so arrows, Space and the role words just work. */
export function OptionRows({ options, mode, value, onToggle, locked = false, max, name, legend, showKeys = false, autoFocus, className }: OptionRowsProps) {
  const multi = mode === "multiple";
  const full = multi && max !== undefined && value.length >= max;
  const firstFocusable = options.findIndex((o) => !o.disabled);
  return (
    <fieldset className={cn("m-0 grid min-w-0 gap-1.5 border-0 p-0", className)}>
      <legend className="sr-only">{legend}</legend>
      {options.map((o, i) => {
        const on = value.includes(o.id);
        const off = locked || !!o.disabled || (full && !on);
        return (
          <label
            key={o.id}
            data-selected={on || undefined}
            data-off={off || undefined}
            className={cn(
              "group/row relative flex min-h-11 items-start gap-3 rounded-xl border bg-background px-3 py-2.5 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
              "has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
              o.disabled ? "cursor-not-allowed border-dashed bg-transparent" : off ? "cursor-default" : "cursor-pointer hover:bg-accent/60",
              // Read only (pending, sent, disabled): the unpicked rows fade back so the card no longer looks live.
              locked && !on && "border-border/60 bg-transparent",
              on && "border-foreground/40 bg-accent",
            )}
          >
            <input
              type={multi ? "checkbox" : "radio"}
              name={name}
              value={o.id}
              data-option={o.id}
              checked={on}
              disabled={off}
              autoFocus={autoFocus && i === (value.length ? options.findIndex((x) => value.includes(x.id)) : firstFocusable)}
              onChange={() => onToggle(o.id)}
              className="absolute inset-0 m-0 size-full cursor-[inherit] appearance-none rounded-xl opacity-0"
            />
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 grid size-4 shrink-0 place-items-center border transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                multi ? "rounded-[5px]" : "rounded-full",
                on ? "border-primary bg-primary text-primary-foreground" : o.disabled || locked ? "border-foreground/15 bg-muted" : "border-foreground/25 bg-background",
              )}
            >
              {on ? multi ? <CheckGlyph className="size-3" /> : <span className="size-1.5 rounded-full bg-current" /> : null}
            </span>
            {o.icon ? <span className="mt-px grid size-[18px] shrink-0 place-items-center text-muted-foreground [&>svg]:size-4">{o.icon}</span> : null}
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className={cn("leading-snug break-words", o.disabled || (full && !on) || (locked && !on) ? "text-muted-foreground" : "text-foreground")}>{o.label}</span>
              {o.description ? <span className="text-[12.5px] leading-snug break-words text-muted-foreground">{o.description}</span> : null}
            </span>
            {showKeys && i < 9 ? (
              <span aria-hidden="true" className={cn("mt-px hidden h-5 min-w-5 shrink-0 place-items-center rounded-[5px] border bg-muted/50 px-1 font-mono text-[11px] text-muted-foreground @sm/answer:grid", off && "invisible")}>
                {i + 1}
              </span>
            ) : null}
          </label>
        );
      })}
    </fieldset>
  );
}

/** The chosen options, read only: what a receipt shows. */
export function ChosenRows({ options, value, empty = "Nothing picked" }: { options: AnswerOption[]; value: readonly string[]; empty?: ReactNode }) {
  const chosen = options.filter((o) => value.includes(o.id));
  if (!chosen.length) return <p className="px-1 text-[13px] text-muted-foreground">{empty}</p>;
  return (
    <ul className="grid gap-1.5" aria-label="Your answer">
      {chosen.map((o) => (
        <li key={o.id} className="flex items-start gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
          <CheckGlyph className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          {o.icon ? <span className="mt-px grid size-[18px] shrink-0 place-items-center text-muted-foreground [&>svg]:size-4">{o.icon}</span> : null}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="leading-snug break-words">{o.label}</span>
            {o.description ? <span className="text-[12.5px] leading-snug break-words text-muted-foreground">{o.description}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The bounds of a selection: single is exactly one; multiple is minSelections (default 1) to maxSelections (default all). */
export function selectionBounds(mode: "single" | "multiple", count: number, minSelections?: number, maxSelections?: number) {
  if (mode === "single") return { min: 1, max: 1 };
  const max = Math.max(1, Math.min(count, Math.floor(maxSelections ?? count)));
  const min = Math.max(0, Math.min(max, Math.floor(minSelections ?? 1)));
  return { min, max };
}

/** Next value after a pick: single replaces, multiple adds or removes and never goes past `max`. */
export function togglePick(value: readonly string[], id: string, mode: "single" | "multiple", max: number): string[] {
  if (mode === "single") return [id];
  if (value.includes(id)) return value.filter((v) => v !== id);
  return value.length >= max ? [...value] : [...value, id];
}

/** Keys 1 to 9 on the card pick the option with that number. Returns the option id, or null. */
export function optionForKey(e: KeyboardEvent<HTMLElement>, options: AnswerOption[]): string | null {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !/^[1-9]$/.test(e.key)) return null;
  const t = e.target;
  if (t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && t.type !== "radio" && t.type !== "checkbox") || (t instanceof HTMLElement && t.isContentEditable)) return null;
  const o = options[Number(e.key) - 1];
  return o && !o.disabled ? o.id : null;
}

export interface OptionListProps {
  options: AnswerOption[];
  title?: ReactNode;
  description?: ReactNode;
  /** One answer or several. Default "single". */
  selectionMode?: "single" | "multiple";
  /** Fewest picks that can be sent in multiple mode. Default 1. */
  minSelections?: number;
  /** Most picks in multiple mode. Default every option. */
  maxSelections?: number;
  /** Picked option ids. Controlled. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** The answer was sent: the card shows the receipt and takes no input. Controlled. */
  submitted?: boolean;
  defaultSubmitted?: boolean;
  /** Sends the answer. Return a promise to show a pending state; a rejection shows its message and keeps the card open. */
  onSubmit?: (value: string[]) => void | Promise<unknown>;
  /** Default "Confirm". */
  submitLabel?: string;
  /** Receipt text before the picked labels. Default "Sent". */
  submittedLabel?: string;
  /** Read only, with no actions: the conversation moved on without an answer. */
  disabled?: boolean;
  /** Footer text while disabled. Default "No longer taking answers". */
  disabledNote?: ReactNode;
  /** Show the 1 to 9 key on each option (from 384px of card width). Default true. */
  showKeys?: boolean;
  /** Focus the picked option, or the first one, on mount. */
  autoFocus?: boolean;
  className?: string;
}

/**
 * A list of options an agent offers in its reply. Pick one (radio buttons) or several (checkboxes), then Confirm or
 * press Enter; keys 1 to 9 pick from anywhere in the card. In multiple mode the count and the limits sit in the
 * footer, and the unpicked boxes lock once the maximum is reached. After sending, the card shows only what was
 * picked, with a check, and a polite live region reads it.
 */
export function OptionList({
  options,
  title,
  description,
  selectionMode = "single",
  minSelections,
  maxSelections,
  value,
  defaultValue,
  onValueChange,
  submitted,
  defaultSubmitted,
  onSubmit,
  submitLabel = "Confirm",
  submittedLabel = "Sent",
  disabled = false,
  disabledNote = "No longer taking answers",
  showKeys = true,
  autoFocus,
  className,
}: OptionListProps) {
  const uid = useId();
  const [own, setOwn] = useState<string[]>(() => (defaultValue ?? []).filter((id) => options.some((o) => o.id === id)));
  const raw = value ?? own;
  const picked = raw.filter((id) => options.some((o) => o.id === id));
  const { min, max } = selectionBounds(selectionMode, options.length, minSelections, maxSelections);
  const { done, pending, error, submit, clearError } = useAnswerSubmit<[string[]]>({ submitted, defaultSubmitted, onSubmit, disabled });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const locked = done || pending || disabled;
  const canSubmit = !locked && picked.length >= Math.max(min, 1) && picked.length <= max;
  const ordered = options.filter((o) => picked.includes(o.id)).map((o) => o.id);

  const set = useCallback(
    (next: string[]) => {
      if (value === undefined) setOwn(next);
      onValueChange?.(next);
    },
    [value, onValueChange],
  );
  const toggle = (id: string) => {
    if (locked) return;
    clearError();
    set(togglePick(picked, id, selectionMode, max));
  };
  const send = () => {
    if (canSubmit) void submit(ordered);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (locked) return;
    if (e.key === "Enter" && e.target instanceof HTMLInputElement && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      send();
      return;
    }
    const id = optionForKey(e, options);
    if (!id) return;
    const o = options.find((x) => x.id === id);
    if (selectionMode === "multiple" && !picked.includes(id) && picked.length >= max) return;
    e.preventDefault();
    toggle(id);
    if (o) ref.current?.querySelector<HTMLInputElement>(`input[data-option="${CSS.escape(o.id)}"]`)?.focus();
  };

  const labels = options.filter((o) => picked.includes(o.id)).map((o) => o.label);
  const multi = selectionMode === "multiple";
  const countNote = multi ? (picked.length < min ? `Pick at least ${min}` : max < options.length ? `${picked.length} of ${max} picked` : `${picked.length} picked`) : null;
  const keyHint = showKeys && options.length > 1 ? `Press 1 to ${Math.min(options.length, 9)}, then Enter` : null;

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      data-slot="option-list"
      data-state={done ? "submitted" : pending ? "pending" : disabled ? "disabled" : "idle"}
      aria-labelledby={title ? `${uid}-t` : undefined}
      aria-label={title ? undefined : "Options"}
      aria-busy={pending || undefined}
      onKeyDown={onKeyDown}
      className={cn(answerCardClass, "max-w-md", className)}
    >
      <AnswerCardHeader id={`${uid}-t`} title={title} description={description} />
      {done ? (
        <ChosenRows options={options} value={picked} />
      ) : (
        <OptionRows
          options={options}
          mode={selectionMode}
          value={picked}
          onToggle={toggle}
          locked={locked}
          max={max}
          name={`${uid}-o`}
          legend={typeof title === "string" ? title : multi ? "Pick the options" : "Pick an option"}
          showKeys={showKeys}
          autoFocus={autoFocus}
        />
      )}
      <SubmitError message={done || disabled ? null : error} />
      <AnswerCardFooter>
        {done ? (
          <ReceiptNote>
            {submittedLabel}
            {labels.length ? `: ${joinWords(labels)}` : ""}
          </ReceiptNote>
        ) : disabled ? (
          <FooterNote>{disabledNote}</FooterNote>
        ) : (
          <>
            <FooterNote>
              {countNote}
              {countNote && keyHint ? <span className="hidden @sm/answer:inline"> · </span> : null}
              {keyHint ? <span className="hidden @sm/answer:inline">{keyHint}</span> : null}
            </FooterNote>
            <Button size="md" onClick={send} disabled={!canSubmit && !pending} loading={pending}>
              {submitLabel}
            </Button>
          </>
        )}
      </AnswerCardFooter>
      <LiveNote>{done ? `${submittedLabel}${labels.length ? `: ${joinWords(labels)}` : ""}` : pending ? "Sending" : ""}</LiveNote>
    </section>
  );
}

export default OptionList;
