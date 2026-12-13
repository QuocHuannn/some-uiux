"use client";

/**
 * Adapted from tremorlabs/template-overview (MIT, © 2025 Tremor Labs, Inc.) src/components (ProgressCircle,
 * ui/TicketDrawer) and src/app/(dashboard)/retention @ee80d62.
 *
 * The pieces of the Support Ops template: KPI cards, the ring, the handler chip, the ticket drawer, the new ticket
 * sheet and the cohort table. SupportOpsTemplate in ./support-ops owns the state.
 */
import { useId, useState, type ReactNode } from "react";
import { Bot, Check, Hand, Send, Sparkles } from "lucide-react";
import { cn } from "@/lib/some-uiux/utils";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Select } from "@/components/ui/some-uiux/select";
import { Sheet } from "@/components/ui/some-uiux/sheet";
import { Switch } from "@/components/ui/some-uiux/switch";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { HANDLERS, PRIORITY_LABEL, STATUS_LABEL, duration, handlerOf, slaState, type Channel, type Cohort, type Priority, type Ticket, type TicketStatus } from "./support-ops-data";

export const STATUS_TONE: Record<TicketStatus, BadgeTone> = { ai: "accent", human: "info", escalated: "warning", resolved: "success" };
export const PRIORITY_DOT: Record<Priority, string> = { urgent: "bg-red-500", high: "bg-orange-500", medium: "bg-amber-400", low: "bg-emerald-500" };

const LABEL = "text-[12.5px] font-medium text-foreground/80";

export function KpiCard({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section aria-label={title} className={cn("flex min-w-0 flex-col rounded-2xl border bg-card p-4 shadow-[0_1px_2px_rgb(0_0_0/0.03)]", className)}>
      <h2 className="text-[13.5px] text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

/** A progress ring with the value in the middle. */
export function Ring({ value, label, size = 76, stroke = 7 }: { value: number; label: string; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  return (
    <div role="img" aria-label={label} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-[color-mix(in_srgb,var(--foreground)_9%,transparent)]" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - value)} className="stroke-[color:var(--su-accent,var(--chart-1))]" />
      </svg>
      <span aria-hidden="true" className="text-[15px] font-semibold tabular-nums">
        {Math.round(value * 100)}%
      </span>
    </div>
  );
}

/** A handler's avatar, name and an AI mark for agents. */
export function HandlerChip({ id, compact }: { id: string; compact?: boolean }) {
  const h = handlerOf(id);
  if (!h) return <span className="text-muted-foreground">Unassigned</span>;
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {h.kind === "agent" ? (
        <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-md bg-[color-mix(in_srgb,var(--chart-1)_14%,transparent)] text-[color:var(--chart-1)]">
          <Bot className="size-3.5" />
        </span>
      ) : (
        <Avatar label={h.name} size="sm" shape="circle" decorative />
      )}
      <span className="truncate">{h.name}</span>
      {h.kind === "agent" && !compact && (
        <Badge size="sm" tone="accent">
          AI
        </Badge>
      )}
    </span>
  );
}

export function SlaText({ ticket }: { ticket: Ticket }) {
  const s = slaState(ticket);
  if (ticket.status === "resolved") return <span className="text-muted-foreground">Closed</span>;
  const left = ticket.sla - ticket.age;
  return (
    <span className={cn("tabular-nums", s === "breached" ? "font-medium text-red-600 dark:text-red-400" : s === "close" ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>
      {s === "breached" ? `Breached ${duration(-left)} ago` : `${duration(left)} left`}
    </span>
  );
}

/* ── Ticket drawer ── */

export interface TicketDrawerProps {
  ticket: Ticket | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onUpdate: (id: string, patch: Partial<Ticket>, note?: string) => void;
  onReply: (id: string, text: string) => void;
  me: string;
}

export function TicketDrawer({ ticket, open, onOpenChange, onUpdate, onReply, me }: TicketDrawerProps) {
  const ids = useId();
  const [draft, setDraft] = useState("");
  const [seen, setSeen] = useState(ticket?.id);
  if (ticket?.id !== seen) {
    setSeen(ticket?.id);
    setDraft("");
  }
  const handler = ticket ? handlerOf(ticket.handler) : undefined;
  const byAgent = handler?.kind === "agent";

  return (
    <Sheet open={open} onOpenChange={onOpenChange} size="lg" title={ticket ? ticket.subject : "Ticket"} description={ticket ? `${ticket.id} · ${ticket.customer.name} · ${ticket.channel}` : undefined} bodyClassName="px-5 py-4">
      {ticket && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={STATUS_TONE[ticket.status]} dot>
              {STATUS_LABEL[ticket.status]}
            </Badge>
            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
              <span aria-hidden="true" className={cn("size-2 rounded-full", PRIORITY_DOT[ticket.priority])} />
              {PRIORITY_LABEL[ticket.priority]} priority
            </span>
            <span className="text-[12.5px]">
              <SlaText ticket={ticket} />
            </span>
          </div>

          <dl className="grid grid-cols-1 gap-x-4 gap-y-3 rounded-xl border p-3.5 text-[13px] min-[440px]:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1">
              <dt className="text-[12px] text-muted-foreground">Customer</dt>
              <dd className="truncate">
                {ticket.customer.name} <span className="text-muted-foreground">· {ticket.customer.plan}</span>
              </dd>
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <dt className="text-[12px] text-muted-foreground">Open for</dt>
              <dd className="tabular-nums">{duration(ticket.age)}</dd>
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <dt>
                <label htmlFor={`${ids}-handler`} className="text-[12px] text-muted-foreground">
                  Handler
                </label>
              </dt>
              <dd>
                <Select
                  id={`${ids}-handler`}
                  size="sm"
                  value={ticket.handler}
                  disabled={ticket.status === "resolved"}
                  onChange={(e) => {
                    const h = handlerOf(e.target.value);
                    onUpdate(ticket.id, { handler: e.target.value, status: h?.kind === "agent" ? "ai" : ticket.status === "escalated" ? "escalated" : "human" }, `Assigned to ${h?.name}`);
                  }}
                  options={HANDLERS.map((h) => ({ value: h.id, label: h.kind === "agent" ? `${h.name} (AI)` : h.name }))}
                  className="w-full"
                />
              </dd>
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <dt>
                <label htmlFor={`${ids}-priority`} className="text-[12px] text-muted-foreground">
                  Priority
                </label>
              </dt>
              <dd>
                <Select
                  id={`${ids}-priority`}
                  size="sm"
                  value={ticket.priority}
                  disabled={ticket.status === "resolved"}
                  onChange={(e) => onUpdate(ticket.id, { priority: e.target.value as Priority }, `Priority set to ${PRIORITY_LABEL[e.target.value as Priority]}`)}
                  options={(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))}
                  className="w-full"
                />
              </dd>
            </div>
          </dl>

          <section aria-label="What the agent found" className="flex flex-col gap-2 rounded-xl bg-[color-mix(in_srgb,var(--chart-1)_7%,transparent)] p-3.5">
            <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-foreground/80">
              <Sparkles aria-hidden="true" className="size-3.5 text-[color:var(--chart-1)]" />
              Agent summary
            </p>
            <p className="text-[13.5px] leading-[21px]">{ticket.summary}</p>
            <p className="text-[12.5px] tabular-nums text-muted-foreground">{ticket.confidence > 0 ? `The agent is ${Math.round(ticket.confidence * 100)}% sure it can resolve this alone.` : "No agent has looked at this ticket yet."}</p>
          </section>

          <section aria-labelledby={`${ids}-conv`} className="flex flex-col gap-3">
            <h3 id={`${ids}-conv`} className={LABEL}>
              Conversation
            </h3>
            <ol className="flex flex-col gap-3">
              {ticket.messages.map((m, i) => {
                const who = m.by ? handlerOf(m.by) : undefined;
                if (m.from === "note")
                  return (
                    <li key={i} className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
                      <span aria-hidden="true" className="h-px flex-1 bg-border" />
                      <span className="max-w-[80%] text-center">{m.text}</span>
                      <span aria-hidden="true" className="h-px flex-1 bg-border" />
                    </li>
                  );
                const customer = m.from === "customer";
                return (
                  <li key={i} className={cn("flex max-w-[92%] flex-col gap-1", !customer && "self-end items-end")}>
                    <span className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                      {customer ? ticket.customer.name : who?.name}
                      {m.from === "agent" && (
                        <Badge size="sm" tone="accent">
                          AI
                        </Badge>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{duration(m.ago)} ago</span>
                    </span>
                    <p className={cn("whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-[21px]", customer ? "rounded-tl-md bg-muted" : m.from === "agent" ? "rounded-tr-md bg-[color-mix(in_srgb,var(--chart-1)_12%,transparent)]" : "rounded-tr-md bg-foreground text-background")}>{m.text}</p>
                  </li>
                );
              })}
            </ol>
          </section>

          {ticket.status !== "resolved" && (
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                onReply(ticket.id, draft.trim());
                setDraft("");
              }}
            >
              <label htmlFor={`${ids}-reply`} className={LABEL}>
                Reply to {ticket.customer.name.split(" ")[0]}
              </label>
              <Textarea
                id={`${ids}-reply`}
                autosize
                minRows={3}
                maxRows={8}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={byAgent ? "Replying takes the ticket over from the agent." : "Write a reply"}
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" variant="primary" size="sm" iconRight={<Send />} disabled={!draft.trim()}>
                  Send reply
                </Button>
                {byAgent ? (
                  <Button variant="secondary" size="sm" icon={<Hand />} onClick={() => onUpdate(ticket.id, { handler: me, status: "human" }, "You took the ticket over from the agent")}>
                    Take over
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" icon={<Bot />} onClick={() => onUpdate(ticket.id, { handler: "ag-triage", status: "ai" }, "Handed back to the Triage agent")}>
                    Hand to an agent
                  </Button>
                )}
                <Button variant="ghost" size="sm" icon={<Check />} onClick={() => onUpdate(ticket.id, { status: "resolved" }, "Marked as resolved")} className="ml-auto">
                  Resolve
                </Button>
              </div>
            </form>
          )}
          {ticket.status === "resolved" && (
            <div className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-[13px]">
              <span className="text-muted-foreground">Resolved by {handler?.name ?? "the team"}.</span>
              <Button variant="secondary" size="sm" onClick={() => onUpdate(ticket.id, { status: byAgent ? "ai" : "human" }, "Reopened")}>
                Reopen
              </Button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}

/* ── New ticket ── */

export interface NewTicket {
  subject: string;
  name: string;
  email: string;
  channel: Channel;
  priority: Priority;
  body: string;
  aiFirst: boolean;
}

export function NewTicketSheet({ open, onOpenChange, onCreate }: { open: boolean; onOpenChange: (o: boolean) => void; onCreate: (t: NewTicket) => void }) {
  const ids = useId();
  const [v, setV] = useState<NewTicket>({ subject: "", name: "", email: "", channel: "Email", priority: "medium", body: "", aiFirst: true });
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<NewTicket>) => setV((x) => ({ ...x, ...patch }));
  const errors = {
    subject: !v.subject.trim() ? "Add a subject." : null,
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()) ? "Enter the customer's email, such as ana@company.example.com." : null,
  };
  const submit = () => {
    setTried(true);
    if (errors.subject || errors.email) return;
    onCreate({ ...v, subject: v.subject.trim(), email: v.email.trim(), name: v.name.trim() || v.email.trim().split("@")[0]! });
  };
  const err = (key: keyof typeof errors) =>
    tried && errors[key] ? (
      <p id={`${ids}-${key}-err`} className="text-[12.5px] text-red-600 dark:text-red-400">
        {errors[key]}
      </p>
    ) : null;

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="New ticket"
      description="Log a ticket for a customer. An agent can try it first and hand it to a person when it gets stuck."
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit}>
            Create ticket
          </Button>
        </>
      }
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex flex-col gap-4 py-1"
      >
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${ids}-subject`} className={LABEL}>
            Subject
          </label>
          <Input id={`${ids}-subject`} data-autofocus="" value={v.subject} onChange={(e) => set({ subject: e.target.value })} invalid={tried && !!errors.subject} aria-describedby={tried && errors.subject ? `${ids}-subject-err` : undefined} placeholder="What does the customer need?" />
          {err("subject")}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${ids}-name`} className={LABEL}>
              Customer name <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input id={`${ids}-name`} value={v.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${ids}-email`} className={LABEL}>
              Customer email
            </label>
            <Input id={`${ids}-email`} type="email" value={v.email} onChange={(e) => set({ email: e.target.value })} invalid={tried && !!errors.email} aria-describedby={tried && errors.email ? `${ids}-email-err` : undefined} autoComplete="off" />
            {err("email")}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${ids}-channel`} className={LABEL}>
              Channel
            </label>
            <Select id={`${ids}-channel`} value={v.channel} onChange={(e) => set({ channel: e.target.value as Channel })} options={["Email", "Chat", "Phone", "Web form"]} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className={LABEL}>Priority</span>
            <SegmentedControl aria-label="Priority" size="sm" value={v.priority} onValueChange={(p) => set({ priority: p as Priority })} options={(["low", "medium", "high", "urgent"] as Priority[]).map((p) => ({ value: p, label: PRIORITY_LABEL[p] }))} className="w-full [&>*]:flex-1" />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${ids}-body`} className={LABEL}>
            Details
          </label>
          <Textarea id={`${ids}-body`} autosize minRows={4} maxRows={10} value={v.body} onChange={(e) => set({ body: e.target.value })} placeholder="What happened, what they tried, links or order numbers." />
        </div>
        <div className="flex items-start justify-between gap-4 rounded-xl border p-3.5">
          <div className="flex flex-col gap-0.5">
            <span className="text-[13.5px] font-medium">Let an agent try first</span>
            <span className="text-[12.5px] leading-[18px] text-muted-foreground">The Triage agent answers and hands the ticket to a person if it cannot resolve it.</span>
          </div>
          <Switch checked={v.aiFirst} onCheckedChange={(aiFirst) => set({ aiFirst })} aria-label="Let an agent try first" />
        </div>
      </form>
    </Sheet>
  );
}

/* ── Retention ── */

/** Cells shade from the card to 70% of the first chart colour, so the foreground text keeps 4.5:1 in light and dark. */
export function CohortTable({ cohorts, show, selected, onSelect }: { cohorts: Cohort[]; show: "percent" | "customers"; selected: string | null; onSelect: (month: string) => void }) {
  const months = Math.max(...cohorts.map((c) => c.retained.length));
  return (
    <div className="su-scroll overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full min-w-[640px] border-separate border-spacing-1 p-2 text-[13px]">
        <caption className="sr-only">Share of each month&apos;s new support customers still active in the months after their first ticket. Pick a cohort to see it in detail.</caption>
        <thead>
          <tr className="text-[12px] text-muted-foreground">
            <th scope="col" className="px-2 py-1.5 text-left font-medium">
              Cohort
            </th>
            <th scope="col" className="px-2 py-1.5 text-right font-medium">
              Customers
            </th>
            {Array.from({ length: months }, (_, i) => (
              <th key={i} scope="col" className="px-2 py-1.5 text-center font-medium">
                Month {i}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cohorts.map((c) => (
            <tr key={c.month}>
              <th scope="row" className="p-0 text-left font-normal">
                <button
                  type="button"
                  aria-pressed={selected === c.month}
                  onClick={() => onSelect(c.month)}
                  className={cn("w-full whitespace-nowrap rounded-lg px-2 py-2 text-left font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50", selected === c.month && "bg-muted")}
                >
                  {c.month}
                </button>
              </th>
              <td className="px-2 py-2 text-right tabular-nums text-muted-foreground">{c.customers.toLocaleString("en-US")}</td>
              {Array.from({ length: months }, (_, i) => {
                const v = c.retained[i];
                if (v === undefined)
                  return (
                    <td key={i} className="rounded-lg">
                      <span className="sr-only">No data yet</span>
                    </td>
                  );
                // 60% to 100% retained spans the scale; month 0 is the full cohort.
                const t = Math.max(0, Math.min(1, (v - 0.6) / 0.4));
                return (
                  <td
                    key={i}
                    className={cn("rounded-lg px-2 py-2 text-center tabular-nums text-foreground", t > 0.55 && "font-medium", selected === c.month && "ring-2 ring-ring/40")}
                    style={{ background: `color-mix(in srgb, var(--chart-1) ${Math.round(8 + t * 62)}%, var(--card))` }}
                  >
                    {show === "percent" ? `${Math.round(v * 100)}%` : Math.round(v * c.customers).toLocaleString("en-US")}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
