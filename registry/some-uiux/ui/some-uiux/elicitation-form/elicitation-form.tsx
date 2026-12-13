"use client";
/** @registry name="elicitation-form" type="ui" title="Elicitation Form" description="A tool server asks the person for a few fields mid-run: the form is built from the server's schema, checked as they type, and answered with Send, Decline or Not now, then kept as a receipt." */
// Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/elicitation-form.tsx @ec26e44.

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { initials } from "@/lib/some-uiux/status";
import { Button } from "@/components/ui/some-uiux/button";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { Select } from "@/components/ui/some-uiux/select";
import { Switch } from "@/components/ui/some-uiux/switch";
import { AnswerCardFooter, CrossGlyph, FooterNote, LiveNote, ReceiptNote, SubmitError, answerCardClass, useAnswerSubmit, useKeepFocus } from "@/lib/some-uiux/answer-card";
import {
  draftProblems,
  fieldLabel,
  initialDraft,
  isEnum,
  optionLabel,
  toValues,
  valueText,
  type ElicitationDraft,
  type ElicitationProperty,
  type ElicitationSchema,
  type ElicitationStatus,
  type ElicitationValues,
} from "./elicitation-utils";

export * from "./elicitation-utils";

export interface ElicitationFormProps {
  /** The tool server that asks: its name, and a logo (initials otherwise). */
  server: { name: string; icon?: ReactNode };
  /** What it needs and why, in the server's words. */
  message: ReactNode;
  /** The `requestedSchema`: a flat object of string, number, integer, boolean and enum fields. */
  schema: ElicitationSchema;
  /** Starting values; schema defaults fill the rest. */
  defaultValues?: Partial<ElicitationValues>;
  /** Called on every change, with the values as they would be sent. */
  onValuesChange?: (values: ElicitationValues) => void;
  /** Send. A promise keeps the button busy; a rejection keeps the form open with the reason. */
  onAccept?: (values: ElicitationValues) => void | Promise<unknown>;
  /** Decline: the person says no; the server is told. */
  onDecline?: () => void | Promise<unknown>;
  /** Not now: dismissed without an answer (the protocol's cancel). Hidden without it. */
  onCancel?: () => void;
  /** Controlled outcome. Without it the card keeps its own. */
  status?: ElicitationStatus;
  defaultStatus?: ElicitationStatus;
  /** The values to show in the receipt when the status starts as accepted. */
  sentValues?: ElicitationValues;
  /** A line under the fields. Default: a reminder not to type passwords or keys. */
  note?: ReactNode;
  disabled?: boolean;
  className?: string;
}

const RADIO_MAX = 4;

function Logo({ server }: { server: ElicitationFormProps["server"] }) {
  return (
    <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg border bg-card text-[11px] font-semibold text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)] [&_svg]:size-[18px]">
      {server.icon ?? initials(server.name)}
    </span>
  );
}

const ShieldGlyph = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" className="mt-px size-3.5 shrink-0">
    <path d="M8 1.8l5 2v4c0 3-2.2 5.2-5 6.4C5.2 13 3 10.8 3 7.8v-4z" />
  </svg>
);

/**
 * An MCP elicitation request in the thread: the server's name and message, a form built from its schema, and
 * Send, Decline and Not now. Fields are checked as the person leaves them and again on Send; Send stays available
 * so a click points at what is missing. Once answered, the card becomes a receipt listing what was sent.
 */
export function ElicitationForm({
  server,
  message,
  schema,
  defaultValues,
  onValuesChange,
  onAccept,
  onDecline,
  onCancel,
  status,
  defaultStatus = "pending",
  sentValues,
  note = "Shared with this server only. Never type passwords or API keys into a request like this.",
  disabled = false,
  className,
}: ElicitationFormProps) {
  const uid = useId();
  const [draft, setDraft] = useState<ElicitationDraft>(() => initialDraft(schema, defaultValues));
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(false);
  const [ownStatus, setOwnStatus] = useState<ElicitationStatus>(defaultStatus);
  const [sent, setSent] = useState<ElicitationValues | undefined>(sentValues);
  const current = status ?? ownStatus;
  const answer = useAnswerSubmit<[ElicitationValues]>({ submitted: current === "accepted" ? true : undefined, onSubmit: onAccept, disabled });
  const decline = useAnswerSubmit<[]>({ submitted: current === "declined" ? true : undefined, onSubmit: onDecline, disabled });
  const { ref, focusProps } = useKeepFocus<HTMLElement>();
  const req = new Set(schema.required ?? []);
  const problems = draftProblems(schema, draft);
  const entries = Object.entries(schema.properties);
  const open = current === "pending" && !disabled;
  const busy = answer.pending || decline.pending;

  const set = (key: string, v: string | boolean) => {
    const next = { ...draft, [key]: v };
    setDraft(next);
    answer.clearError();
    onValuesChange?.(toValues(schema, next));
  };
  const send = async () => {
    setTried(true);
    if (Object.keys(problems).length) {
      const first = entries.find(([k]) => problems[k]);
      const el = first ? document.getElementById(`${uid}-${first[0]}`) : null;
      // A radio field's id is on its wrapper: focus the first radio inside instead.
      (el?.querySelector<HTMLElement>('[role="radio"]:not([disabled])') ?? el)?.focus();
      return;
    }
    const values = toValues(schema, draft);
    if (await answer.submit(values)) {
      setSent(values);
      if (status === undefined) setOwnStatus("accepted");
    }
  };
  const no = async () => {
    if (await decline.submit()) if (status === undefined) setOwnStatus("declined");
  };
  const later = () => {
    if (status === undefined) setOwnStatus("cancelled");
    onCancel?.();
  };

  const control = (key: string, p: ElicitationProperty, id: string, error: string | undefined) => {
    const v = draft[key];
    const lock = !open || busy;
    if (p.type === "boolean") return <Switch id={id} checked={v === true} onCheckedChange={(on) => set(key, on)} disabled={lock} aria-label={fieldLabel(key, p)} />;
    if (isEnum(p) && p.enum.length <= RADIO_MAX)
      return (
        <RadioGroup
          aria-label={fieldLabel(key, p)}
          orientation="horizontal"
          size="sm"
          value={typeof v === "string" && v ? v : undefined}
          onValueChange={(x) => {
            set(key, x);
            setTouched((t) => ({ ...t, [key]: true }));
          }}
          options={p.enum.map((value, i) => ({ value, label: optionLabel(p, i) }))}
          disabled={lock}
          className="flex-wrap gap-x-4 gap-y-2"
        />
      );
    if (isEnum(p))
      return (
        <Select
          id={id}
          placeholder="Choose…"
          value={typeof v === "string" ? v : ""}
          onChange={(e) => set(key, e.target.value)}
          onBlur={() => setTouched((t) => ({ ...t, [key]: true }))}
          invalid={!!error}
          disabled={lock}
          options={p.enum.map((value, i) => ({ value, label: optionLabel(p, i) }))}
        />
      );
    const num = p.type === "number" || p.type === "integer";
    const fmt = p.type === "string" && !isEnum(p) ? p.format : undefined;
    return (
      <Input
        id={id}
        type={num ? "text" : fmt === "email" ? "email" : fmt === "uri" ? "url" : fmt === "date" ? "date" : fmt === "date-time" ? "datetime-local" : "text"}
        inputMode={num ? (p.type === "integer" ? "numeric" : "decimal") : undefined}
        value={typeof v === "string" ? v : ""}
        onChange={(e) => set(key, e.target.value)}
        onBlur={() => setTouched((t) => ({ ...t, [key]: true }))}
        invalid={!!error}
        disabled={lock}
        maxLength={p.type === "string" && !isEnum(p) ? p.maxLength : undefined}
        autoComplete="off"
        className={cn(num && "tabular-nums")}
      />
    );
  };

  const hint = (p: ElicitationProperty) => {
    const bits: string[] = [];
    if (p.description) bits.push(p.description);
    if ((p.type === "number" || p.type === "integer") && (p.minimum !== undefined || p.maximum !== undefined)) bits.push(p.minimum !== undefined && p.maximum !== undefined ? `${p.minimum} to ${p.maximum}.` : p.minimum !== undefined ? `${p.minimum} or more.` : `Up to ${p.maximum}.`);
    return bits.join(" ") || undefined;
  };

  const shown = sent ?? sentValues;

  return (
    <section
      ref={ref}
      tabIndex={-1}
      {...focusProps}
      data-slot="elicitation-form"
      data-state={current}
      aria-labelledby={`${uid}-t`}
      aria-describedby={`${uid}-m`}
      aria-busy={busy || undefined}
      className={cn(answerCardClass, "max-w-md", className)}
    >
      <div className="flex items-start gap-3">
        <Logo server={server} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 id={`${uid}-t`} className="text-[14.5px] leading-snug font-semibold tracking-tight text-pretty">
            {current === "pending" ? `${server.name} needs a few details` : `${server.name} asked for details`}
          </h3>
          <p className="flex items-center gap-1.5 text-[12.5px] leading-snug text-muted-foreground">
            <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", current === "pending" ? (disabled ? "bg-muted-foreground/50" : "bg-amber-500") : current === "accepted" ? "bg-emerald-500" : "bg-muted-foreground/50")} />
            {current === "pending" ? (disabled ? "Closed" : "Waiting for you") : current === "accepted" ? "Answered" : current === "declined" ? "Declined" : "Dismissed"}
          </p>
        </div>
      </div>
      <div id={`${uid}-m`} className="mt-3 text-[13.5px] leading-relaxed text-pretty text-foreground/90">
        {message}
      </div>

      {current === "pending" ? (
        <form
          noValidate
          className="mt-4 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          {entries.map(([key, p]) => {
            const id = `${uid}-${key}`;
            const error = (tried || touched[key]) && open ? problems[key] : undefined;
            if (p.type === "boolean")
              return (
                <div key={key} className="flex items-start justify-between gap-4">
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <label htmlFor={id} className="text-[13px] font-medium">
                      {fieldLabel(key, p)}
                    </label>
                    {p.description ? <span className="text-xs text-muted-foreground">{p.description}</span> : null}
                  </span>
                  {control(key, p, id, error)}
                </div>
              );
            if (isEnum(p) && p.enum.length <= RADIO_MAX)
              return (
                <div key={key} role="group" aria-labelledby={`${id}-l`} aria-describedby={error ? `${id}-error` : p.description ? `${id}-d` : undefined} className="flex flex-col gap-2">
                  <span id={`${id}-l`} className="text-[13px] font-medium">
                    {fieldLabel(key, p)}
                    {req.has(key) ? (
                      <span aria-hidden="true" className="ml-0.5 text-red-600 dark:text-red-400">
                        *
                      </span>
                    ) : null}
                  </span>
                  {p.description ? (
                    <span id={`${id}-d`} className="-mt-1 text-xs text-muted-foreground">
                      {p.description}
                    </span>
                  ) : null}
                  <span id={id}>{control(key, p, id, error)}</span>
                  {error ? (
                    <p id={`${id}-error`} className="text-xs text-red-600 dark:text-red-400">
                      {error}
                    </p>
                  ) : null}
                </div>
              );
            return (
              <Field key={key} id={id} label={fieldLabel(key, p)} required={req.has(key)} hint={hint(p)} error={error}>
                {control(key, p, id, error)}
              </Field>
            );
          })}
          {note ? (
            <p className="flex items-start gap-1.5 text-[12px] leading-snug text-muted-foreground">
              <ShieldGlyph />
              <span>{note}</span>
            </p>
          ) : null}
          <button type="submit" hidden tabIndex={-1} aria-hidden="true" />
        </form>
      ) : current === "accepted" && shown ? (
        <dl className="mt-3 grid gap-x-4 gap-y-1.5 rounded-xl bg-muted/50 px-3 py-2.5 text-[13px] sm:grid-cols-[auto_minmax(0,1fr)]">
          {entries.map(([key, p]) => (
            <div key={key} className="contents">
              <dt className="text-muted-foreground">{fieldLabel(key, p)}</dt>
              <dd className="mb-1 min-w-0 break-words sm:mb-0">{valueText(p, shown[key])}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <SubmitError message={open ? (answer.error ?? decline.error) : null} />
      <AnswerCardFooter>
        {current === "accepted" ? (
          <ReceiptNote>Sent to {server.name}</ReceiptNote>
        ) : current === "declined" ? (
          <span className="mr-auto flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
            <CrossGlyph className="size-3.5" />
            Declined. {server.name} was told no.
          </span>
        ) : current === "cancelled" ? (
          <FooterNote>Dismissed without an answer</FooterNote>
        ) : disabled ? (
          <FooterNote>No longer taking answers</FooterNote>
        ) : (
          <>
            {onCancel ? (
              <Button variant="ghost" size="md" onClick={later} disabled={busy} className="mr-auto">
                Not now
              </Button>
            ) : null}
            <Button variant="secondary" size="md" loading={decline.pending} disabled={answer.pending} onClick={() => void no()}>
              Decline
            </Button>
            <Button size="md" loading={answer.pending} disabled={decline.pending} onClick={() => void send()}>
              Send
            </Button>
          </>
        )}
      </AnswerCardFooter>
      <LiveNote>
        {current === "accepted" ? `Sent to ${server.name}` : current === "declined" ? "Declined" : current === "cancelled" ? "Dismissed" : busy ? "Sending" : tried && Object.keys(problems).length ? Object.keys(problems).length === 1 ? "1 field needs attention" : `${Object.keys(problems).length} fields need attention` : ""}
      </LiveNote>
    </section>
  );
}

export default ElicitationForm;
