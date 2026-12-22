"use client";
/** @registry part-of="template-job-board" */

/**
 * ApplyForm: an application that is never lost. Every change is kept as a draft on this device a moment after you stop
 * typing; sending checks the fields, takes you to the first one that is missing, and a failure keeps everything as it was.
 */
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { CheckboxGroup } from "@/components/ui/some-uiux/checkbox";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";
import { FileDrop, FileItem } from "@/components/ui/some-uiux/file-drop";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { PHONE_COUNTRIES, PhoneInput, isCompleteNumber, parsePhone } from "@/components/ui/some-uiux/phone-input/phone-input";
import { SaveState, type SaveStatus } from "@/components/ui/some-uiux/save-state/save-state";
import { Select } from "@/components/ui/some-uiux/select";
import type { Board, Job } from "./job-board-data";
import { DAY_NAMES, type Application } from "./job-board-utils";

export interface ApplyFormProps {
  board: Board;
  job: Job;
  draft: Application | undefined;
  /** Keeps the draft; false when the browser would not. */
  onDraft: (a: Application) => boolean;
  onDiscard: () => void;
  onSend: (a: Application, cv: File | null) => void;
  busy: boolean;
  failure: string | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  display: string;
}

const STARTS = ["This week", "In two weeks", "In a month", "Later, I will explain"];
/** A kept number is judged again: it may have been half typed. */
const complete = (phone: string) => {
  const p = parsePhone(phone, PHONE_COUNTRIES);
  return !!p && isCompleteNumber(p.national, p.country);
};
const LIMIT = 600;
const LEAST = 20;

export function ApplyForm({ board, job, draft, onDraft, onDiscard, onSend, busy, failure, headingRef, display }: ApplyFormProps) {
  const uid = useId();
  const fixed = "fixed" in job.days ? job.days.fixed.map((d) => DAY_NAMES[d] as string) : null;
  const [a, setA] = useState<Application>(() => draft ?? { name: "", phone: "", email: "", days: fixed ?? [], start: "", text: "" });
  const [phoneOk, setPhoneOk] = useState(() => complete(draft?.phone ?? ""));
  const [cv, setCv] = useState<File | null>(null);
  const [cvError, setCvError] = useState<string | null>(null);
  const [status, setStatus] = useState<SaveStatus>(draft ? "saved" : "idle");
  const [savedAt, setSavedAt] = useState<number | undefined>(undefined);
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const waiting = useRef<{ timer: number; value: Application } | null>(null);
  const keep = useRef(onDraft);
  useEffect(() => {
    keep.current = onDraft;
  });
  // Leaving the form before the pause is over still keeps the last letters.
  useEffect(
    () => () => {
      if (!waiting.current) return;
      clearTimeout(waiting.current.timer);
      keep.current(waiting.current.value);
      waiting.current = null;
    },
    [],
  );

  const change = (patch: Partial<Application>) => {
    // What is on its way stays as it was sent.
    if (busy) return;
    const value = { ...a, ...patch };
    setA(value);
    setStatus("saving");
    if (waiting.current) clearTimeout(waiting.current.timer);
    const timer = window.setTimeout(() => {
      waiting.current = null;
      setStatus(keep.current(value) ? "saved" : "failed");
      setSavedAt(Date.now());
    }, 600);
    waiting.current = { timer, value };
  };
  const settle = () => {
    if (waiting.current) clearTimeout(waiting.current.timer);
    waiting.current = null;
  };

  const text = a.text.trim();
  const errors = {
    name: a.name.trim() ? undefined : "Your name, as you want to be called.",
    phone: a.phone && phoneOk ? undefined : a.phone ? "That number looks too short." : "They need a number to reach you on.",
    email: !a.email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email.trim()) ? undefined : "That address is not complete.",
    days: fixed && !a.days.length ? `Tick at least one ${board.shift[0]}.` : undefined,
    start: a.start ? undefined : "Roughly is fine.",
    text: text.length < LEAST ? "Two sentences are enough." : text.length > LIMIT ? `Keep it under ${LIMIT} characters.` : undefined,
  };
  const missing = (Object.keys(errors) as (keyof typeof errors)[]).filter((k) => errors[k]);
  const show = <K extends keyof typeof errors>(k: K) => (tried ? errors[k] : undefined);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    if (missing.length) {
      form.current?.querySelector<HTMLElement>(`[data-field="${missing[0]}"] :is(input:not([type=hidden]), textarea, select)`)?.focus();
      return;
    }
    settle();
    setStatus(keep.current(a) ? "saved" : "failed");
    onSend({ ...a, name: a.name.trim(), email: a.email.trim(), text }, cv);
  };

  return (
    <form ref={form} noValidate onSubmit={submit} aria-labelledby={`${uid}-h`} className="grid gap-5">
      <div>
        <h2 ref={headingRef} id={`${uid}-h`} tabIndex={-1} className={cn(display, "rounded-[2px] text-[30px] leading-[1.05] text-balance outline-none")}>
          Apply to {job.employer}
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-pretty text-muted-foreground">
          {job.title}. {job.reader.name}: “{job.reader.says}”
        </p>
        <div className="mt-2 min-h-6">
          {status === "idle" ? <p className="text-[13px] text-muted-foreground">What you write is kept on this device until you send it.</p> : <SaveState state={status} lastSavedAt={savedAt} error="This browser does not let the page keep anything." onRetry={() => change({})} />}
        </div>
      </div>

      {tried && missing.length > 0 && (
        <p role="alert" className="border-l-4 border-destructive bg-card px-3 py-2 text-[14px]">
          {missing.length === 1 ? "One thing is missing." : `${missing.length} things are missing.`} They are marked below.
        </p>
      )}

      <div data-field="name">
        <FormField label="Your name" required error={show("name")}>
          <Input size="lg" autoComplete="name" value={a.name} onChange={(e) => change({ name: e.target.value })} />
        </FormField>
      </div>
      <div data-field="phone">
        <FormField label="Phone" required error={show("phone")} hint={board.phoneHint}>
          <PhoneInput
            size="lg"
            defaultCountry={board.phoneCountry}
            value={a.phone}
            onValueChange={(phone, info) => {
              setPhoneOk(info.complete);
              if (phone !== a.phone) change({ phone });
            }}
          />
        </FormField>
      </div>
      <div data-field="email">
        <EmailInput label="Email, if you like" size="lg" value={a.email} onValueChange={(email) => change({ email })} error={show("email")} />
      </div>
      {fixed && (
        <div data-field="days">
          <CheckboxGroup legend={`Which ${board.shift[1]} can you work?`} options={fixed.map((d) => ({ value: d, label: d }))} value={a.days} onValueChange={(days) => change({ days })} className="[&_label]:text-[14px]" />
          {show("days") && (
            <p role="alert" className="mt-1.5 text-[13px] text-destructive">
              {errors.days}
            </p>
          )}
        </div>
      )}
      <div data-field="start">
        <FormField label="When could you start?" required error={show("start")}>
          <Select size="lg" placeholder="Choose" value={a.start} onChange={(e) => change({ start: e.target.value })} options={STARTS} />
        </FormField>
      </div>
      <div data-field="text">
        <FormField label={`What have you done that is a bit like this?`} required error={show("text")} maxLength={LIMIT} count={a.text.length} hint={job.taught ? "Nothing yet is a fine answer here. Say why you want it." : "Where, and for how long."}>
          <Textarea rows={5} value={a.text} onChange={(e) => change({ text: e.target.value })} />
        </FormField>
      </div>
      <div className="grid gap-2">
        <p className="text-[13px] font-medium">
          CV <span className="font-normal text-muted-foreground">Optional, and the one thing the draft cannot keep</span>
        </p>
        {cv ? (
          <FileItem name={cv.name} size={cv.size} status="done" onRemove={() => setCv(null)} />
        ) : (
          <FileDrop
            accept=".pdf,.doc,.docx"
            maxSize={5 * 1024 * 1024}
            multiple={false}
            label="Drop a file, or choose one"
            onFiles={(f) => {
              setCv(f[0] ?? null);
              setCvError(null);
            }}
            onReject={() => setCvError("That file does not fit: PDF or Word, up to 5 MB.")}
          />
        )}
        {cvError && !cv && (
          <p role="alert" className="text-[13px] text-destructive">
            {cvError}
          </p>
        )}
      </div>

      {failure && !busy && (
        <p role="alert" className="border-l-4 border-destructive bg-card px-3 py-2 text-[14px] leading-relaxed">
          {failure}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" loading={busy} className="min-w-44 max-[24rem]:w-full">
          {busy ? "Sending" : failure ? "Try again" : "Send it"}
        </Button>
        {(draft || status !== "idle") && !busy && (
          <ConfirmPopover
            title="Throw the draft away?"
            description="What you wrote for this job is removed from this device."
            confirmLabel="Throw it away"
            cancelLabel="Keep it"
            doneLabel="Gone"
            resultDuration={400}
            onConfirm={() => settle()}
            onDone={onDiscard}
          >
            Throw away the draft
          </ConfirmPopover>
        )}
      </div>
    </form>
  );
}
