"use client";
/**
 * Adapted from shadcnblocks/kibo (MIT, © 2023 shadcnblocks) apps/docs/examples/careers.tsx @3d63cdb.
 *
 * Careers for a marketing site. `Careers` lists the open roles grouped by team, with team, location and type filters
 * (the count is announced and an empty result offers a reset), and can add what you value, the benefits and the steps of
 * the hiring process. `JobPost` is one role's page: the facts, the description in sections, and an apply form.
 */
import { useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SectionHeading } from "../blocks/marketing/section-heading";
import type { MarketingAction } from "../blocks/marketing/marketing-utils";
import { Button } from "../button";
import { Field, Input } from "../input";
import { Select } from "../select";
import { Textarea } from "../textarea";

export interface JobRole {
  /** Unique; keys the list. */
  id: string;
  title: string;
  /** "Engineering", "Research", "Go to market". Roles are grouped by it. */
  team: string;
  /** "Remote (EU)", "London", "New York". */
  location: string;
  /** "Full-time", "Part-time", "Contract", "Internship". */
  type: string;
  /** "€95k – €120k" or "$160k – $210k + equity". */
  salary?: string;
  /** The role's page. */
  href?: string;
}

export interface CareersValue {
  title: string;
  description: ReactNode;
}

export interface HiringStep {
  title: string;
  /** "30 min", "Take-home, about 3 hours". */
  duration?: string;
  description?: ReactNode;
}

export interface CareersProps {
  eyebrow?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  roles: JobRole[];
  /** Show the team, location and type filters. Default true when there are more than four roles. */
  filters?: boolean;
  /** "What we value", as cards above the roles. */
  values?: CareersValue[];
  valuesTitle?: ReactNode;
  /** Benefits as a checked list beside the values. */
  benefits?: string[];
  benefitsTitle?: ReactNode;
  /** The hiring process, as numbered steps under the roles. */
  process?: HiringStep[];
  processTitle?: ReactNode;
  /** Shown when there are no open roles at all, e.g. a link to send an open application. */
  emptyAction?: MarketingAction;
  className?: string;
}

const ANY = "";

/** The distinct values of one field, sorted, for a filter's options. */
export function optionsOf(roles: JobRole[], key: "team" | "location" | "type"): string[] {
  return [...new Set(roles.map((r) => r[key]))].sort((a, b) => a.localeCompare(b));
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const PinGlyph = () => (
  <svg {...svg} className="size-3.5 flex-none">
    <path d="M8 14s4.5-4.1 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.9 8 14 8 14z" />
    <circle cx="8" cy="6.5" r="1.5" />
  </svg>
);
const CheckGlyph = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-4 flex-none", className)}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

/** Open roles grouped by team, with filters; optional values, benefits and hiring steps. */
export function Careers({
  eyebrow,
  title,
  lead,
  roles,
  filters,
  values,
  valuesTitle = "How we work",
  benefits,
  benefitsTitle = "Benefits",
  process,
  processTitle = "How hiring works",
  emptyAction,
  className,
}: CareersProps) {
  const [team, setTeam] = useState(ANY);
  const [location, setLocation] = useState(ANY);
  const [type, setType] = useState(ANY);
  const teams = useMemo(() => optionsOf(roles, "team"), [roles]);
  const locations = useMemo(() => optionsOf(roles, "location"), [roles]);
  const types = useMemo(() => optionsOf(roles, "type"), [roles]);
  const showFilters = filters ?? roles.length > 4;
  const shown = roles.filter((r) => (!team || r.team === team) && (!location || r.location === location) && (!type || r.type === type));
  // Groups follow the order teams first appear in `roles`, so you choose which team leads.
  const grouped = [...new Set(roles.map((r) => r.team))].map((t) => ({ team: t, roles: shown.filter((r) => r.team === t) })).filter((g) => g.roles.length > 0);
  const filtered = Boolean(team || location || type);
  const reset = () => {
    setTeam(ANY);
    setLocation(ANY);
    setType(ANY);
  };
  const ids = useId();

  return (
    <section data-slot="careers" className={cn("@container mx-auto flex w-full max-w-6xl flex-col gap-14 px-4 py-14 sm:px-6 sm:py-20", className)}>
      <SectionHeading eyebrow={eyebrow} title={title} lead={lead} />

      {Boolean(values?.length || benefits?.length) && (
        <div className={cn("grid gap-6", values?.length && benefits?.length && "@4xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]")}>
          {values && values.length > 0 && (
            <div className="flex flex-col gap-4">
              <h2 className="text-[20px] leading-7 font-semibold">{valuesTitle}</h2>
              <ul className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
                {values.map((v) => (
                  <li key={v.title} className="flex flex-col gap-1.5 rounded-xl border bg-card p-5">
                    <h3 className="text-[15px] leading-6 font-semibold">{v.title}</h3>
                    <p className="text-[14px] leading-6 text-pretty text-muted-foreground">{v.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {benefits && benefits.length > 0 && (
            <div className="flex flex-col gap-4">
              <h2 className="text-[20px] leading-7 font-semibold">{benefitsTitle}</h2>
              <ul className="flex flex-col gap-3 rounded-xl border bg-muted/40 p-5">
                {benefits.map((b) => (
                  <li key={b} className="flex gap-2.5 text-[14px] leading-6">
                    <CheckGlyph className="mt-1" />
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-[20px] leading-7 font-semibold">Open roles</h2>
            <p role="status" className="text-[13px] text-muted-foreground tabular-nums">
              {roles.length === 0 ? "No open roles right now" : filtered ? `${shown.length} of ${roles.length} roles` : `${roles.length} ${roles.length === 1 ? "role" : "roles"}`}
            </p>
          </div>
          {showFilters && roles.length > 0 && (
            <div className="grid grid-cols-1 gap-2 @md:grid-cols-3 @3xl:w-[560px]">
              <label className="sr-only" htmlFor={`${ids}-team`}>
                Team
              </label>
              <Select id={`${ids}-team`} value={team} onChange={(e) => setTeam(e.target.value)} options={[{ value: ANY, label: "All teams" }, ...teams]} />
              <label className="sr-only" htmlFor={`${ids}-loc`}>
                Location
              </label>
              <Select id={`${ids}-loc`} value={location} onChange={(e) => setLocation(e.target.value)} options={[{ value: ANY, label: "All locations" }, ...locations]} />
              <label className="sr-only" htmlFor={`${ids}-type`}>
                Type
              </label>
              <Select id={`${ids}-type`} value={type} onChange={(e) => setType(e.target.value)} options={[{ value: ANY, label: "All types" }, ...types]} />
            </div>
          )}
        </div>

        {roles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center">
            <p className="text-[15px] font-semibold">No open roles right now</p>
            <p className="max-w-sm text-[14px] leading-6 text-muted-foreground">We hire a few times a year. Tell us what you&apos;d work on and we&apos;ll write when a role fits.</p>
            {emptyAction && (
              <a href={emptyAction.href} onClick={emptyAction.onClick} className={cn("rounded-sm text-[14px] font-semibold underline underline-offset-4", focusRing)}>
                {emptyAction.label}
              </a>
            )}
          </div>
        ) : grouped.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center">
            <p className="text-[15px] font-semibold">No roles match these filters</p>
            <Button variant="secondary" size="sm" onClick={reset}>
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {grouped.map((g) => (
              <div key={g.team} className="grid gap-3 @3xl:grid-cols-[200px_minmax(0,1fr)] @3xl:gap-8">
                <h3 className="text-[15px] leading-6 font-semibold @3xl:pt-4">
                  {g.team} <span className="font-normal text-muted-foreground tabular-nums">{g.roles.length}</span>
                </h3>
                <ul className="divide-y border-y">
                  {g.roles.map((r) => (
                    <li key={r.id} className="group/role relative flex items-center gap-4 py-4 has-[a:hover]:bg-muted/40 @3xl:px-3">
                      <div className="flex min-w-0 flex-1 flex-col gap-1 @2xl:flex-row @2xl:items-center @2xl:gap-6">
                        <span className="min-w-0 text-[15px] leading-6 font-semibold @2xl:flex-1">
                          {r.href ? (
                            <a href={r.href} className="rounded-sm outline-none after:absolute after:inset-0 focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring">
                              {r.title}
                            </a>
                          ) : (
                            r.title
                          )}
                        </span>
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground @2xl:flex-none">
                          <span className="inline-flex items-center gap-1">
                            <PinGlyph />
                            {r.location}
                          </span>
                          <span>{r.type}</span>
                          {r.salary && <span className="tabular-nums">{r.salary}</span>}
                        </span>
                      </div>
                      {r.href && (
                        <span aria-hidden="true" className="flex-none text-muted-foreground transition-transform duration-(--su-dur-fast) ease-(--su-ease-out) group-has-[a:hover]/role:translate-x-0.5 group-has-[a:hover]/role:text-foreground motion-reduce:transition-none">
                          →
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {process && process.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 className="text-[20px] leading-7 font-semibold">{processTitle}</h2>
          <ol className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-4">
            {process.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-2 rounded-xl border bg-card p-5">
                <span className="flex items-center justify-between gap-2">
                  <span aria-hidden="true" className="grid size-7 place-items-center rounded-full border bg-background text-[13px] font-semibold tabular-nums shadow-xs">
                    {i + 1}
                  </span>
                  {s.duration && <span className="text-[12px] text-muted-foreground">{s.duration}</span>}
                </span>
                <h3 className="text-[15px] leading-6 font-semibold">
                  <span className="sr-only">Step {i + 1}: </span>
                  {s.title}
                </h3>
                {s.description && <p className="text-[14px] leading-6 text-pretty text-muted-foreground">{s.description}</p>}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

/* ── One role ── */

export interface JobSection {
  /** "What you'll do", "What we look for", "Nice to have". */
  title: string;
  body: ReactNode;
}

export interface JobApplication {
  name: string;
  email: string;
  link: string;
  note: string;
}

export interface JobPostProps {
  role: JobRole;
  /** A paragraph under the title. */
  intro?: ReactNode;
  sections: JobSection[];
  /** Back to the roles. */
  back?: MarketingAction;
  /** Shows the apply form. Resolve to show the thanks; reject with an Error to show its message. */
  onApply?: (application: JobApplication) => Promise<void>;
  /** "We reply to every application within five working days." */
  applyNote?: ReactNode;
  className?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** One role's page: facts, description and an apply form. */
export function JobPost({ role, intro, sections, back, onApply, applyNote, className }: JobPostProps) {
  const facts = [
    { label: "Team", value: role.team },
    { label: "Location", value: role.location },
    { label: "Type", value: role.type },
    ...(role.salary ? [{ label: "Salary", value: role.salary }] : []),
  ];
  return (
    <article data-slot="job-post" className={cn("@container mx-auto w-full max-w-5xl px-4 py-14 sm:px-6 sm:py-20", className)}>
      <header className="flex flex-col gap-4">
        {back && (
          <a href={back.href} onClick={back.onClick} className={cn("inline-flex w-fit items-center gap-1 rounded-lg text-[14px] font-medium text-muted-foreground transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:text-foreground", focusRing)}>
            <span aria-hidden="true">←</span>
            {back.label}
          </a>
        )}
        <h1 className="text-[32px] leading-10 font-semibold text-balance sm:text-[40px] sm:leading-[48px]">{role.title}</h1>
        <dl className="flex flex-wrap gap-x-6 gap-y-2">
          {facts.map((f) => (
            <div key={f.label} className="flex items-baseline gap-1.5 text-[14px]">
              <dt className="text-muted-foreground">{f.label}</dt>
              <dd className="font-semibold">{f.value}</dd>
            </div>
          ))}
        </dl>
        {intro && <p className="max-w-3xl text-[16px] leading-7 text-pretty text-muted-foreground">{intro}</p>}
      </header>

      <div className="mt-10 grid gap-10 @4xl:grid-cols-[minmax(0,1fr)_340px] @4xl:gap-12">
        <div className="flex min-w-0 flex-col gap-8">
          {sections.map((s) => (
            <section key={s.title} className="flex flex-col gap-3">
              <h2 className="text-[20px] leading-7 font-semibold">{s.title}</h2>
              <div className="flex flex-col gap-3 text-[15px] leading-7 text-pretty text-muted-foreground [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">{s.body}</div>
            </section>
          ))}
        </div>
        {onApply && <ApplyForm roleTitle={role.title} onApply={onApply} note={applyNote} />}
      </div>
    </article>
  );
}

type Errors = Partial<Record<keyof JobApplication, string>>;

/** Field errors for an application: name and a valid email are required; the link, when given, must be a web address. */
export function validateApplication(a: JobApplication): Errors {
  const errors: Errors = {};
  if (!a.name.trim()) errors.name = "Enter your name.";
  if (!EMAIL.test(a.email.trim())) errors.email = "Enter an email, like name@example.com.";
  if (a.link.trim() && !/^https?:\/\/\S+\.\S+/.test(a.link.trim())) errors.link = "Use a full address starting with https://";
  return errors;
}

function ApplyForm({ roleTitle, onApply, note }: { roleTitle: string; onApply: (a: JobApplication) => Promise<void>; note?: ReactNode }) {
  const id = useId();
  const [form, setForm] = useState<JobApplication>({ name: "", email: "", link: "", note: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const set = (k: keyof JobApplication) => (value: string) => {
    setForm((f) => ({ ...f, [k]: value }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    const next = validateApplication(form);
    setErrors(next);
    setFailure(null);
    const first = (Object.keys(next) as (keyof JobApplication)[])[0];
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setState("sending");
    try {
      await onApply({ name: form.name.trim(), email: form.email.trim(), link: form.link.trim(), note: form.note.trim() });
      setState("sent");
    } catch (err) {
      setState("idle");
      setFailure(err instanceof Error && err.message ? err.message : "That didn't go through. Try again.");
    }
  };

  return (
    <aside aria-labelledby={`${id}-title`} className="h-fit rounded-xl border bg-card p-5 @4xl:sticky @4xl:top-6 sm:p-6">
      <h2 id={`${id}-title`} className="text-[18px] leading-7 font-semibold">
        Apply for this role
      </h2>
      <div aria-live="polite">
        {state === "sent" ? (
          <div className="mt-4 flex flex-col gap-2">
            <p className="flex items-start gap-2 text-[14px] leading-6">
              <CheckGlyph className="mt-1" />
              <span>
                Thanks, {form.name.trim().split(/\s+/)[0]}. Your application for {roleTitle} is in; we&apos;ll reply to <strong className="font-semibold break-all">{form.email.trim()}</strong>.
              </span>
            </p>
          </div>
        ) : (
          <form noValidate onSubmit={submit} className="mt-4 flex flex-col gap-4">
            <Field label="Full name" id={`${id}-name`} required error={errors.name}>
              <Input id={`${id}-name`} autoComplete="name" value={form.name} invalid={Boolean(errors.name)} onChange={(e) => set("name")(e.target.value)} />
            </Field>
            <Field label="Email" id={`${id}-email`} required error={errors.email}>
              <Input id={`${id}-email`} type="email" autoComplete="email" value={form.email} invalid={Boolean(errors.email)} onChange={(e) => set("email")(e.target.value)} />
            </Field>
            <Field label="Portfolio, profile or CV link" id={`${id}-link`} optional error={errors.link}>
              <Input id={`${id}-link`} type="url" inputMode="url" placeholder="https://" value={form.link} invalid={Boolean(errors.link)} onChange={(e) => set("link")(e.target.value)} />
            </Field>
            <Field label="Something you're proud of" id={`${id}-note`} optional>
              <Textarea id={`${id}-note`} minRows={4} count="characters" maxLength={1000} value={form.note} onChange={(e) => set("note")(e.target.value)} />
            </Field>
            {failure && (
              <p role="alert" className="text-[13px] leading-5 text-red-600 dark:text-red-400">
                {failure}
              </p>
            )}
            <Button type="submit" loading={state === "sending"} className="w-full">
              Send application
            </Button>
            {note && <p className="text-[12px] leading-5 text-muted-foreground">{note}</p>}
          </form>
        )}
      </div>
    </aside>
  );
}
