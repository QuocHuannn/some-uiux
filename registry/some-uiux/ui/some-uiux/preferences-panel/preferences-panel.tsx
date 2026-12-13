"use client";
/** @registry name="preferences-panel" type="ui" title="Preferences Panel" description="Settings an agent proposes in its reply, grouped in sections: switches, two to four choices and longer lists. What differs from today is marked, the footer counts the changes, Reset returns to the proposal and Save sends the settings and leaves a receipt." */
// Adapted from assistant-ui/tool-ui (MIT, © 2025 AgentbaseAI Inc.) apps/www/components/tool-ui/preferences-panel/preferences-panel.tsx @49a8702.

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Switch } from "@/components/ui/some-uiux/switch";
import { cn } from "@/lib/some-uiux/utils";
import { AnswerCardFooter, AnswerCardHeader, FooterNote, LiveNote, ReceiptNote, ResetGlyph, SubmitError, answerCardClass, useAnswerSubmit, useKeepFocus } from "@/lib/some-uiux/answer-card";

interface PreferenceBase {
  id: string;
  label: string;
  description?: string;
  disabled?: boolean;
}
export interface PreferenceSwitch extends PreferenceBase {
  type: "switch";
  /** What the agent proposes. */
  value: boolean;
  /** The setting as it is today. A different `value` is marked as a change. */
  current?: boolean;
}
export interface PreferenceChoice extends PreferenceBase {
  /** "choice": two to four options side by side. "select": a list. */
  type: "choice" | "select";
  options: { value: string; label: string }[];
  value: string;
  current?: string;
}
export type PreferenceItem = PreferenceSwitch | PreferenceChoice;
export interface PreferenceSection {
  heading?: string;
  items: PreferenceItem[];
}
export type PreferenceValues = Record<string, string | boolean>;

/** A setting's value as words: On or Off, or the option's label. */
export function preferenceText(item: PreferenceItem, v: string | boolean | undefined): string {
  if (item.type === "switch") return v ? "On" : "Off";
  return item.options.find((o) => o.value === v)?.label ?? String(v ?? "");
}

/** The proposed values of every setting. */
export function proposedPreferences(sections: PreferenceSection[]): PreferenceValues {
  return Object.fromEntries(sections.flatMap((s) => s.items.map((i) => [i.id, i.value])));
}

export interface PreferencesPanelProps {
  sections: PreferenceSection[];
  title?: ReactNode;
  description?: ReactNode;
  /** Values by setting id. Controlled. A missing id uses the proposal. */
  value?: PreferenceValues;
  defaultValue?: PreferenceValues;
  onValueChange?: (value: PreferenceValues) => void;
  submitted?: boolean;
  defaultSubmitted?: boolean;
  /** Sends every setting. A promise shows a pending state; a rejection keeps the card open with the reason. */
  onSubmit?: (value: PreferenceValues) => void | Promise<unknown>;
  /** Default "Save". */
  submitLabel?: string;
  /** Default "Saved". */
  submittedLabel?: string;
  disabled?: boolean;
  /** Default "No longer taking changes". */
  disabledNote?: ReactNode;
  className?: string;
}

const ChangedTag = () => (
  <span className="inline-flex h-[18px] items-center rounded-[5px] bg-[color-mix(in_srgb,var(--su-accent,var(--primary))_10%,transparent)] px-1.5 text-[11px] font-medium text-foreground">Changed</span>
);

/**
 * Settings in sections, each with its label, an optional line of help and its control: a switch, a segmented choice
 * for two to four options, a list for more. Where the proposal differs from today the row says Changed, and the
 * footer counts the changes. Reset returns to the proposal; Save sends every setting and the card lists them.
 */
export function PreferencesPanel({
  sections,
  title,
  description,
  value,
  defaultValue,
  onValueChange,
  submitted,
  defaultSubmitted,
  onSubmit,
  submitLabel = "Save",
  submittedLabel = "Saved",
  disabled = false,
  disabledNote = "No longer taking changes",
  className,
}: PreferencesPanelProps) {
  const uid = useId();
  const proposed = proposedPreferences(sections);
  const [own, setOwn] = useState<PreferenceValues>(() => ({ ...proposed, ...(defaultValue ?? {}) }));
  const values: PreferenceValues = { ...proposed, ...(value ?? own) };
  const { done, pending, error, submit, clearError } = useAnswerSubmit<[PreferenceValues]>({ submitted, defaultSubmitted, onSubmit, disabled });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const locked = done || pending || disabled;
  const items = sections.flatMap((s) => s.items);
  const differs = (i: PreferenceItem) => i.current !== undefined && values[i.id] !== i.current;
  const changes = items.filter(differs).length;
  const edits = items.filter((i) => values[i.id] !== proposed[i.id]).length;
  const edited = edits > 0;
  // Without any `current`, there is no "today" to compare with: count edits against the proposal instead.
  const knowsToday = items.some((i) => i.current !== undefined);

  const set = (id: string, v: string | boolean) => {
    clearError();
    const next = { ...values, [id]: v };
    if (value === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const reset = () => {
    if (value === undefined) setOwn({ ...proposed });
    onValueChange?.({ ...proposed });
    ref.current?.querySelector<HTMLElement>("[data-pref] button:not(:disabled), [data-pref] select:not(:disabled)")?.focus();
  };

  const control = (item: PreferenceItem, labelId: string, descId: string | undefined) => {
    const off = locked || !!item.disabled;
    if (item.type === "switch")
      // Switch and SegmentedControl take only aria-label, so the help line rides in the name.
      return <Switch aria-label={item.description ? `${item.label}. ${item.description}` : item.label} checked={values[item.id] === true} onCheckedChange={(v) => set(item.id, v)} disabled={off} />;
    if (item.type === "choice")
      return (
        <SegmentedControl
          aria-label={item.description ? `${item.label}. ${item.description}` : item.label}
          size="sm"
          value={String(values[item.id])}
          onValueChange={(v) => set(item.id, v)}
          options={item.options}
          disabled={off}
          className="max-w-full"
        />
      );
    return (
      <Select
        size="sm"
        aria-labelledby={labelId}
        aria-describedby={descId}
        value={String(values[item.id])}
        onChange={(e) => set(item.id, e.target.value)}
        options={item.options}
        disabled={off}
        className="w-44 max-w-full"
      />
    );
  };

  const summary = items.map((i) => `${i.label} ${preferenceText(i, values[i.id])}`).join(", ");

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      data-slot="preferences-panel"
      data-state={done ? "submitted" : pending ? "pending" : disabled ? "disabled" : "idle"}
      aria-labelledby={title ? `${uid}-t` : undefined}
      aria-label={title ? undefined : "Settings"}
      aria-busy={pending || undefined}
      className={cn(answerCardClass, "max-w-lg", className)}
    >
      <AnswerCardHeader id={`${uid}-t`} title={title} description={description} />
      <div className="grid gap-4">
        {sections.map((section, si) => (
          <div key={section.heading ?? si} role="group" aria-labelledby={section.heading ? `${uid}-s${si}` : undefined} className="grid gap-1">
            {section.heading ? (
              <h4 id={`${uid}-s${si}`} className="mb-1 text-[11.5px] font-medium tracking-wide text-muted-foreground uppercase">
                {section.heading}
              </h4>
            ) : null}
            <div className="divide-y rounded-xl border">
              {section.items.map((item) => {
                const labelId = `${uid}-${item.id}`;
                const descId = item.description ? `${labelId}-d` : undefined;
                const changed = differs(item);
                return (
                  <div
                    key={item.id}
                    data-pref={item.id}
                    className={cn("flex gap-x-4 gap-y-2.5 px-3 py-2.5", item.type === "switch" ? "items-center" : "flex-col @sm/answer:flex-row @sm/answer:items-center")}
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span id={labelId} className={cn("text-[13.5px] leading-snug font-medium", item.disabled && "text-muted-foreground")}>
                          {item.label}
                        </span>
                        {changed ? <ChangedTag /> : null}
                      </span>
                      {item.description ? (
                        <span id={descId} className="text-[12.5px] leading-snug text-pretty text-muted-foreground">
                          {item.description}
                        </span>
                      ) : null}
                      {changed && done ? (
                        <span className="text-[12px] text-muted-foreground">Was {preferenceText(item, item.current)}</span>
                      ) : null}
                    </div>
                    <div className="flex min-w-0 shrink-0 items-center">
                      {done ? <span className="text-[13.5px] font-medium tabular-nums">{preferenceText(item, values[item.id])}</span> : control(item, labelId, descId)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <SubmitError message={done || disabled ? null : error} />
      <AnswerCardFooter>
        {done ? (
          <ReceiptNote>
            {submittedLabel}
            {changes ? `, ${changes} ${changes === 1 ? "change" : "changes"}` : ", nothing changed"}
          </ReceiptNote>
        ) : disabled ? (
          <FooterNote>{disabledNote}</FooterNote>
        ) : (
          <>
            <FooterNote>
              {knowsToday
                ? changes
                  ? `${changes} ${changes === 1 ? "change" : "changes"} from today`
                  : "Same as today"
                : edits
                  ? `${edits} changed from the proposal`
                  : "As proposed"}
            </FooterNote>
            <Button variant="ghost" size="md" icon={<ResetGlyph />} disabled={!edited || pending} onClick={reset}>
              Reset
            </Button>
            <Button size="md" onClick={() => void submit({ ...values })} loading={pending}>
              {submitLabel}
            </Button>
          </>
        )}
      </AnswerCardFooter>
      <LiveNote>{done ? `${submittedLabel}: ${summary}` : pending ? "Sending" : ""}</LiveNote>
    </section>
  );
}

export default PreferencesPanel;
