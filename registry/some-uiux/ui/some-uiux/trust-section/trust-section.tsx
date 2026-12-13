"use client";
/**
 * Adapted from shadcnblocks/kibo (MIT, © 2023 shadcnblocks) apps/docs/examples/compliance.tsx @3d63cdb.
 *
 * Security and compliance proof for a marketing site. `TrustSection` is the homepage strip: the standards you meet as
 * plain text chips (no certification marks, which their owners license), beside a card of what you do about it.
 * `TrustCenter` is the trust page: the same chips with their status, controls grouped by area, where data lives,
 * the subprocessors you use, and a form to request the audit report.
 */
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { ActionButton, SectionHeading } from "../blocks/marketing/section-heading";
import type { MarketingAction } from "../blocks/marketing/marketing-utils";
import { Button } from "../button";
import { Field, Input } from "../input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../tabs";

export type ComplianceStatus = "compliant" | "in-progress" | "planned";

export interface ComplianceStandard {
  /** As the standard is written: "SOC 2 Type II", "ISO 27001", "GDPR". Text only, never a certification mark. */
  name: string;
  /** Default "compliant". */
  status?: ComplianceStatus;
  /** A muted line in the trust center: "Audited yearly, last in March 2026". */
  detail?: ReactNode;
}

export interface TrustPoint {
  title: string;
  description: ReactNode;
}

const STATUS_TEXT: Record<ComplianceStatus, string> = { compliant: "Compliant", "in-progress": "In progress", planned: "Planned" };

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ShieldGlyph = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-3.5", className)}>
    <path d="M8 1.75 13 3.5v4.1c0 3.1-2.1 5.6-5 6.65-2.9-1.05-5-3.55-5-6.65V3.5z" />
    <path d="m5.75 8 1.5 1.5 3-3" />
  </svg>
);
const ClockGlyph = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-3.5", className)}>
    <circle cx="8" cy="8" r="5.75" />
    <path d="M8 5v3.25l2 1.25" />
  </svg>
);
const CheckGlyph = ({ className }: { className?: string }) => (
  <svg {...svg} className={cn("size-4", className)}>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

/** A standard as a neutral text chip: a shield for compliant, a clock for in progress or planned; the status is in the name. */
export function ComplianceChip({ standard, size = "md", className }: { standard: ComplianceStandard; size?: "sm" | "md"; className?: string }) {
  const status = standard.status ?? "compliant";
  const done = status === "compliant";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border bg-background font-semibold whitespace-nowrap shadow-xs",
        size === "sm" ? "h-7 px-2.5 text-[12px]" : "h-9 px-3.5 text-[13px]",
        done ? "text-foreground" : "border-dashed text-muted-foreground",
        className,
      )}
    >
      {done ? <ShieldGlyph /> : <ClockGlyph />}
      {standard.name}
      {!done && <span className="font-medium">· {STATUS_TEXT[status]}</span>}
    </span>
  );
}

export interface TrustSectionProps {
  eyebrow?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  standards: ComplianceStandard[];
  /** What you do about it: audit trails, encryption, access reviews. Two to four reads best. */
  points?: TrustPoint[];
  /** "Visit the trust center". */
  action?: MarketingAction;
  /** "split": heading and chips beside the points card. "strip": one centred row of chips under a short heading. Default "split". */
  variant?: "split" | "strip";
  spacing?: "default" | "tight";
  className?: string;
}

/** The homepage proof: the standards you meet as text chips, and what you do to keep data safe. */
export function TrustSection({ eyebrow, title, lead, standards, points, action, variant = "split", spacing = "default", className }: TrustSectionProps) {
  const pad = spacing === "tight" ? "py-10 sm:py-14" : "py-14 sm:py-20";
  if (variant === "strip")
    return (
      <section data-slot="trust-section" className={cn("@container mx-auto w-full max-w-6xl px-4 sm:px-6", pad, className)}>
        <div className="flex flex-col items-center gap-6 text-center">
          {(eyebrow || title || lead) && <SectionHeading eyebrow={eyebrow} title={title} lead={lead} />}
          <ul aria-label="Standards" className="flex flex-wrap justify-center gap-2">
            {standards.map((s) => (
              <li key={s.name}>
                <ComplianceChip standard={s} />
              </li>
            ))}
          </ul>
          {action && <ActionButton action={action} variant="ghost" size="md" />}
        </div>
      </section>
    );

  return (
    <section data-slot="trust-section" className={cn("@container mx-auto w-full max-w-6xl px-4 sm:px-6", pad, className)}>
      <div className="grid gap-10 @4xl:grid-cols-2 @4xl:gap-16">
        <div className="flex flex-col gap-6">
          <SectionHeading eyebrow={eyebrow} title={title} lead={lead} align="start" />
          <ul aria-label="Standards" className="flex flex-wrap gap-2">
            {standards.map((s) => (
              <li key={s.name}>
                <ComplianceChip standard={s} />
              </li>
            ))}
          </ul>
          {action && (
            <div>
              <ActionButton action={action} variant="secondary" size="md" />
            </div>
          )}
        </div>
        {points && points.length > 0 && (
          <ul className="divide-y self-start rounded-xl border bg-card">
            {points.map((p) => (
              <li key={p.title} className="flex gap-4 p-5 sm:p-6">
                <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-[8px] border bg-background text-foreground shadow-xs">
                  <ShieldGlyph className="size-4" />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="text-[16px] leading-6 font-semibold">{p.title}</h3>
                  <p className="text-[14px] leading-6 text-pretty text-muted-foreground">{p.description}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/* ── Trust center ── */

export interface TrustControl {
  name: string;
  description?: ReactNode;
  /** Default true: in place. False reads "Planned". */
  inPlace?: boolean;
}

export interface TrustControlArea {
  /** "Data protection", "Access", "Infrastructure", "AI and models". */
  area: string;
  controls: TrustControl[];
}

export interface Subprocessor {
  name: string;
  /** What they do for you: "Cloud hosting". */
  purpose: string;
  /** Where they process data: "United States", "EU (Frankfurt)". */
  location: string;
}

export interface DataRegion {
  /** "European Union". */
  name: string;
  /** "Frankfurt and Dublin". */
  detail?: string;
  /** The default region, or the one a plan includes. */
  isDefault?: boolean;
}

export interface TrustCenterProps {
  eyebrow?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  standards: ComplianceStandard[];
  areas?: TrustControlArea[];
  regions?: DataRegion[];
  subprocessors?: Subprocessor[];
  /** A line under the subprocessors table: "We give 30 days' notice before adding one." */
  subprocessorNote?: ReactNode;
  /**
   * Shows "Request the report". Called with the work email; resolve to show the thanks, reject (with an Error) to show its
   * message. Leave out to hide the form.
   */
  onRequestReport?: (email: string) => Promise<void>;
  /** The report's name in the form, e.g. "SOC 2 Type II report". Default "audit report". */
  reportName?: string;
  /** A contact link under the form, e.g. "security@…". */
  contact?: MarketingAction;
  /** The line under the form title: how you send the report. Default "We send it under a short NDA, usually within one business day." */
  reportNote?: ReactNode;
  className?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** A trust page: standards with status, controls by area, data residency, subprocessors and a report request. */
export function TrustCenter({ eyebrow, title, lead, standards, areas, regions, subprocessors, subprocessorNote, onRequestReport, reportName = "audit report", reportNote = "We send it under a short NDA, usually within one business day.", contact, className }: TrustCenterProps) {
  const subId = useId();
  return (
    <section data-slot="trust-center" className={cn("@container mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-14 sm:px-6 sm:py-20", className)}>
      <SectionHeading eyebrow={eyebrow} title={title} lead={lead} align="start" as="h1" />

      <div className="flex flex-col gap-4">
        <h2 className="text-[20px] leading-7 font-semibold">Standards</h2>
        <ul className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">
          {standards.map((s) => {
            const status = s.status ?? "compliant";
            return (
              <li key={s.name} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[15px] font-semibold">{s.name}</span>
                  <span className={cn("inline-flex flex-none items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] font-medium", status === "compliant" ? "text-foreground" : "border-dashed text-muted-foreground")}>
                    {status === "compliant" ? <ShieldGlyph className="size-3" /> : <ClockGlyph className="size-3" />}
                    {STATUS_TEXT[status]}
                  </span>
                </div>
                {s.detail && <p className="text-[13px] leading-5 text-muted-foreground">{s.detail}</p>}
              </li>
            );
          })}
        </ul>
      </div>

      {areas && areas.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 className="text-[20px] leading-7 font-semibold">Controls</h2>
          <Tabs defaultValue="area-0" variant="pill" size="sm">
            <TabsList aria-label="Control areas" className="max-w-full">
              {areas.map((a, i) => (
                <TabsTrigger key={a.area} value={`area-${i}`} badge={a.controls.length}>
                  {a.area}
                </TabsTrigger>
              ))}
            </TabsList>
            {areas.map((a, i) => (
              <TabsContent key={a.area} value={`area-${i}`} className="pt-4">
                <ul className="grid grid-cols-1 gap-x-8 rounded-xl border bg-card px-5 @2xl:grid-cols-2">
                  {a.controls.map((c) => {
                    const on = c.inPlace !== false;
                    return (
                      <li key={c.name} className="flex gap-3 border-b py-4 last:border-b-0 @2xl:[&:nth-last-child(2):nth-child(odd)]:border-b-0">
                        <span aria-hidden="true" className={cn("mt-0.5 grid size-5 flex-none place-items-center rounded-full", on ? "bg-foreground text-background" : "border border-dashed text-muted-foreground")}>
                          {on ? <CheckGlyph className="size-3" /> : <ClockGlyph className="size-3" />}
                        </span>
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="text-[14px] leading-5 font-semibold">
                            {c.name}
                            <span className="sr-only">{on ? ", in place" : ", planned"}</span>
                            {!on && (
                              <span aria-hidden="true" className="ml-2 text-[12px] font-medium text-muted-foreground">
                                Planned
                              </span>
                            )}
                          </span>
                          {c.description && <span className="text-[13px] leading-5 text-pretty text-muted-foreground">{c.description}</span>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      )}

      {regions && regions.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 className="text-[20px] leading-7 font-semibold">Where your data lives</h2>
          <ul className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-4">
            {regions.map((r) => (
              <li key={r.name} className="flex flex-col gap-1 rounded-xl border bg-card p-4">
                <span className="flex items-center gap-2 text-[14px] font-semibold">
                  {r.name}
                  {r.isDefault && <span className="rounded-full border px-1.5 py-px text-[11px] leading-4 font-medium text-muted-foreground">Default</span>}
                </span>
                {r.detail && <span className="text-[13px] leading-5 text-muted-foreground">{r.detail}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {subprocessors && subprocessors.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 id={subId} className="text-[20px] leading-7 font-semibold">
            Subprocessors
          </h2>
          <div role="region" aria-labelledby={subId} tabIndex={0} className={cn("relative overflow-x-auto rounded-xl border bg-card", focusRing)}>
            <table className="w-full min-w-[480px] text-left text-[14px]">
              <thead className="border-b bg-muted/40 text-[12px] text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Name
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Purpose
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Location
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {subprocessors.map((s) => (
                  <tr key={s.name}>
                    <th scope="row" className="px-4 py-3 font-semibold">
                      {s.name}
                    </th>
                    <td className="px-4 py-3 text-muted-foreground">{s.purpose}</td>
                    <td className="px-4 py-3 text-muted-foreground">{s.location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {subprocessorNote && <p className="text-[13px] leading-5 text-muted-foreground">{subprocessorNote}</p>}
        </div>
      )}

      {onRequestReport && <ReportRequest onRequest={onRequestReport} reportName={reportName} note={reportNote} contact={contact} />}
    </section>
  );
}

function ReportRequest({ onRequest, reportName, note, contact }: { onRequest: (email: string) => Promise<void>; reportName: string; note: ReactNode; contact?: MarketingAction }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state === "sending") return;
    const v = email.trim();
    if (!EMAIL.test(v)) {
      setError("Enter a work email, like name@company.com.");
      return;
    }
    setError(null);
    setState("sending");
    try {
      await onRequest(v);
      setState("sent");
    } catch (err) {
      setState("idle");
      setError(err instanceof Error && err.message ? err.message : "That didn't go through. Try again.");
    }
  };

  return (
    <div className="grid gap-6 rounded-xl border bg-muted/40 p-6 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @3xl:items-center sm:p-8">
      <div className="flex flex-col gap-2">
        <h2 className="text-[20px] leading-7 font-semibold">Request the {reportName}</h2>
        {note && <p className="text-[14px] leading-6 text-pretty text-muted-foreground">{note}</p>}
        {contact && (
          <p className="text-[14px] leading-6 text-muted-foreground">
            Questions?{" "}
            <a href={contact.href} onClick={contact.onClick} className={cn("rounded-sm font-medium text-foreground underline underline-offset-4", focusRing)}>
              {contact.label}
            </a>
          </p>
        )}
      </div>
      <div aria-live="polite">
        {state === "sent" ? (
          <p className="flex items-start gap-2 text-[14px] leading-6">
            <CheckGlyph className="mt-1 flex-none" />
            <span>
              Request received. We&apos;ll email <strong className="font-semibold break-all">{email.trim()}</strong> with the report.
            </span>
          </p>
        ) : (
          <form noValidate onSubmit={submit} className="flex flex-col gap-3 @md:flex-row @md:items-start">
            <Field label="Work email" id={id} error={error ?? undefined} className="min-w-0 flex-1">
              <Input
                id={id}
                type="email"
                autoComplete="email"
                placeholder="name@company.com"
                value={email}
                invalid={Boolean(error)}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
              />
            </Field>
            <Button type="submit" loading={state === "sending"} className="@md:mt-[25px]">
              Request report
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
