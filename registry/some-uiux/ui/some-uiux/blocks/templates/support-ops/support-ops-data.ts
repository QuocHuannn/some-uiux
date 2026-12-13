/**
 * Adapted from tremorlabs/template-overview (MIT, © 2025 Tremor Labs, Inc.) src/data/{support,agents,retention} @ee80d62.
 *
 * The demo data of the Support Ops template: a support queue that AI agents and people share, the people and agents
 * on it, ticket volume by hour, and retention cohorts. Everything is made up and fixed, so the server and the client
 * render the same page. Replace the arrays with your own data.
 */

export type Channel = "Email" | "Chat" | "Phone" | "Web form";
export type Priority = "low" | "medium" | "high" | "urgent";
export type TicketStatus = "ai" | "human" | "escalated" | "resolved";

export interface Handler {
  id: string;
  name: string;
  kind: "agent" | "person";
  /** What the handler does: "Billing questions", "Tier 2". */
  role: string;
}

export interface TicketMessage {
  from: "customer" | "agent" | "person" | "note";
  /** Handler id for agent and person messages. */
  by?: string;
  /** Minutes before NOW. */
  ago: number;
  text: string;
}

export interface Ticket {
  id: string;
  subject: string;
  customer: { name: string; email: string; plan: "Starter" | "Team" | "Scale" };
  channel: Channel;
  priority: Priority;
  status: TicketStatus;
  /** Handler id. */
  handler: string;
  /** Minutes the ticket has been open. */
  age: number;
  /** Minutes the SLA allows for this priority. */
  sla: number;
  /** What the agent made of it, for the drawer. */
  summary: string;
  /** 0 to 1: how sure the agent is it can resolve the ticket on its own. */
  confidence: number;
  messages: TicketMessage[];
}

export const NOW_LABEL = "Wednesday, Nov 18";

export const HANDLERS: Handler[] = [
  { id: "ag-triage", name: "Triage agent", kind: "agent", role: "Sorts and answers first" },
  { id: "ag-billing", name: "Billing agent", kind: "agent", role: "Invoices, refunds, plans" },
  { id: "ag-tech", name: "Setup agent", kind: "agent", role: "Sign-in, imports, integrations" },
  { id: "p-noor", name: "Noor Haddad", kind: "person", role: "Support lead" },
  { id: "p-ivo", name: "Ivo Brandt", kind: "person", role: "Tier 2" },
  { id: "p-mina", name: "Mina Okafor", kind: "person", role: "Billing specialist" },
  { id: "p-jonas", name: "Jonas Weber", kind: "person", role: "Tier 1" },
];

/** The signed-in person: "Assign to me" uses it. */
export const ME = "p-noor";

export const SLA_MINUTES: Record<Priority, number> = { urgent: 60, high: 240, medium: 480, low: 1440 };

const t = (
  id: string,
  subject: string,
  customer: Ticket["customer"],
  channel: Channel,
  priority: Priority,
  status: TicketStatus,
  handler: string,
  age: number,
  summary: string,
  confidence: number,
  messages: TicketMessage[],
): Ticket => ({ id, subject, customer, channel, priority, status, handler, age, sla: SLA_MINUTES[priority], summary, confidence, messages });

const c = (name: string, plan: Ticket["customer"]["plan"]) => ({ name, email: `${name.toLowerCase().split(" ")[0]}@${name.toLowerCase().split(" ")[1]}.example.com`, plan });

export const TICKETS: Ticket[] = [
  t("SUP-4821", "Charged twice for November", c("Theo Lindqvist", "Team"), "Email", "high", "escalated", "p-mina", 312, "Two charges of $480 on Nov 1; the second is still pending after five days. The billing agent cannot reverse a settled charge, so it handed the ticket to billing.", 0.42, [
    { from: "customer", ago: 312, text: "I was charged twice for November and the second invoice says pending. Can you fix it?" },
    { from: "agent", by: "ag-billing", ago: 311, text: "Sorry about that. A pending charge usually drops off within three working days. I have checked your account: both charges are real, so I am passing this to a billing specialist who can refund one." },
    { from: "note", by: "ag-billing", ago: 311, text: "Handed off: refund over $200 needs a person." },
  ]),
  t("SUP-4820", "SSO login loops back to the sign-in page", c("Priya Nair", "Scale"), "Chat", "urgent", "human", "p-ivo", 41, "Single sign-on redirects back to the sign-in page for every user since the identity provider certificate was rotated this morning.", 0.31, [
    { from: "customer", ago: 41, text: "Nobody on our team can sign in with SSO. It just sends us back to the login page." },
    { from: "agent", by: "ag-tech", ago: 40, text: "I can see the sign-in attempts failing on a certificate check. This needs an engineer, so I have brought in Ivo from tier 2." },
    { from: "person", by: "p-ivo", ago: 33, text: "Hi Priya, I am on it. Could you send the new certificate fingerprint from your identity provider?" },
  ]),
  t("SUP-4819", "How do I export invoices as CSV?", c("Lena Fischer", "Starter"), "Web form", "low", "ai", "ag-billing", 18, "Wants every invoice of 2026 in one CSV for the accountant. The answer is in Billing, Invoices, Export.", 0.94, [
    { from: "customer", ago: 18, text: "Our accountant needs all invoices from this year in one spreadsheet. Is there a way?" },
    { from: "agent", by: "ag-billing", ago: 17, text: "Yes: open Billing, then Invoices, pick This year and choose Export as CSV. Want me to send the file to you now?" },
  ]),
  t("SUP-4818", "Import stuck at 62%", c("Sana Whitfield", "Team"), "Email", "medium", "ai", "ag-tech", 95, "A contacts import of 18,400 rows stalled at 62%. Row 11,408 has a malformed date; the agent proposed skipping it and resuming.", 0.81, [
    { from: "customer", ago: 95, text: "Our contacts import has been stuck at 62% for an hour." },
    { from: "agent", by: "ag-tech", ago: 94, text: "Row 11,408 has a date the importer cannot read (31/02/2026). I can skip that row and resume, or you can fix it and upload again. Which do you prefer?" },
  ]),
  t("SUP-4817", "Add 15 seats before renewal", c("Ines Moreau", "Team"), "Email", "medium", "human", "p-noor", 186, "Wants to add 15 seats and move to annual invoicing ahead of the January renewal. Sales-adjacent: needs a quote.", 0.38, [
    { from: "customer", ago: 186, text: "We would like to add 15 seats and switch to annual invoicing before our renewal. Can you send a quote?" },
    { from: "agent", by: "ag-triage", ago: 185, text: "Thanks Ines. A quote needs a person on our team; Noor will reply today." },
  ]),
  t("SUP-4816", "Reset two-factor for a former admin", c("Jonas Berg", "Scale"), "Phone", "high", "human", "p-jonas", 64, "An admin left the company and the workspace owner needs their two-factor reset. Identity check required.", 0.12, [
    { from: "customer", ago: 64, text: "Our previous admin left and we need to reset their two-factor so we can move ownership." },
    { from: "agent", by: "ag-triage", ago: 63, text: "For security, a person has to verify the owner before we reset two-factor. Jonas will call you back within the hour." },
  ]),
  t("SUP-4815", "Webhook deliveries failing with 410", c("Maya Okafor", "Team"), "Web form", "medium", "ai", "ag-tech", 27, "Webhook endpoint returns 410 Gone since the customer moved servers. The agent suggested updating the URL and replaying the failed events.", 0.88, [
    { from: "customer", ago: 27, text: "Our webhooks stopped arriving yesterday." },
    { from: "agent", by: "ag-tech", ago: 26, text: "Your endpoint answers 410 Gone since 14:02 yesterday. If you moved servers, update the URL in Settings, Webhooks; I can then replay the 214 events that failed." },
  ]),
  t("SUP-4814", "Refund for an unused annual plan", c("Leo Duarte", "Starter"), "Email", "medium", "escalated", "p-mina", 520, "Bought the annual Starter plan by mistake two days ago and asks for a refund. Within the 14-day window, but over the agent's refund limit.", 0.55, [
    { from: "customer", ago: 520, text: "I meant to buy the monthly plan. Can I get a refund for the annual one?" },
    { from: "agent", by: "ag-billing", ago: 519, text: "You are inside the 14-day window, so yes. The amount is over what I can refund on my own, so Mina from billing will finish it." },
  ]),
  t("SUP-4813", "Where is the dark mode setting?", c("Ana Costa", "Starter"), "Chat", "low", "resolved", "ag-triage", 210, "Asked where to switch to dark mode. Answered with the path; the customer confirmed.", 0.97, [
    { from: "customer", ago: 210, text: "Is there a dark mode?" },
    { from: "agent", by: "ag-triage", ago: 210, text: "There is: open your avatar menu, then Appearance, and pick Dark or System." },
    { from: "customer", ago: 208, text: "Found it, thanks!" },
  ]),
  t("SUP-4812", "API rate limit raised for the launch", c("Rafael Ortiz", "Scale"), "Email", "high", "resolved", "p-ivo", 1320, "Asked for a temporary rate limit increase for a product launch. Approved for 72 hours.", 0.2, [
    { from: "customer", ago: 1320, text: "We launch on Friday; can you raise our API rate limit for the weekend?" },
    { from: "person", by: "p-ivo", ago: 1200, text: "Done: 3x your normal limit until Monday 09:00 UTC. Good luck with the launch." },
  ]),
  t("SUP-4811", "Calendar sync shows events twice", c("Mina Sato", "Team"), "Web form", "medium", "ai", "ag-tech", 8, "Events appear twice after connecting a second calendar account that mirrors the first.", 0.76, [
    { from: "customer", ago: 8, text: "Every meeting shows up twice in the calendar view." },
    { from: "agent", by: "ag-tech", ago: 7, text: "You have two connected calendars that mirror each other. Turning off sync for one of them removes the duplicates; want me to switch off the second one?" },
  ]),
  t("SUP-4810", "Invoice needs our VAT number", c("Chen Ng", "Team"), "Email", "low", "resolved", "ag-billing", 2600, "Asked to add a VAT number to past invoices. The agent updated the billing profile and reissued three invoices.", 0.95, [
    { from: "customer", ago: 2600, text: "Please add our VAT number to the October invoices." },
    { from: "agent", by: "ag-billing", ago: 2598, text: "Done: your VAT number is on the billing profile and I reissued the three October invoices. They are in Billing, Invoices." },
  ]),
];

export const STATUS_LABEL: Record<TicketStatus, string> = { ai: "AI handling", human: "With a person", escalated: "Escalated", resolved: "Resolved" };
export const PRIORITY_LABEL: Record<Priority, string> = { urgent: "Urgent", high: "High", medium: "Medium", low: "Low" };

/** Tickets opened per hour today and yesterday, 06:00 to 18:00. */
export const VOLUME = [
  { h: "06:00", Today: 12, Yesterday: 9 },
  { h: "07:00", Today: 21, Yesterday: 17 },
  { h: "08:00", Today: 38, Yesterday: 31 },
  { h: "09:00", Today: 54, Yesterday: 47 },
  { h: "10:00", Today: 61, Yesterday: 52 },
  { h: "11:00", Today: 58, Yesterday: 55 },
  { h: "12:00", Today: 44, Yesterday: 41 },
  { h: "13:00", Today: 49, Yesterday: 45 },
  { h: "14:00", Today: 63, Yesterday: 50 },
  { h: "15:00", Today: 57, Yesterday: 48 },
  { h: "16:00", Today: 46, Yesterday: 39 },
];

/** How each handler did this week. */
export interface HandlerStats {
  id: string;
  tickets: number;
  /** Closed without passing it on, 0 to 1. */
  resolved: number;
  /** Median minutes from first reply to closed. */
  handleMin: number;
  /** Average satisfaction, 1 to 5. */
  csat: number;
  /** Agents: share handed to a person, 0 to 1. People: share escalated to tier 2. */
  handoff: number;
  /** Taking new tickets. */
  active: boolean;
}

export const STATS: HandlerStats[] = [
  { id: "ag-triage", tickets: 1284, resolved: 0.71, handleMin: 2, csat: 4.5, handoff: 0.29, active: true },
  { id: "ag-billing", tickets: 642, resolved: 0.64, handleMin: 4, csat: 4.3, handoff: 0.36, active: true },
  { id: "ag-tech", tickets: 518, resolved: 0.58, handleMin: 6, csat: 4.2, handoff: 0.42, active: true },
  { id: "p-noor", tickets: 96, resolved: 0.92, handleMin: 38, csat: 4.8, handoff: 0.04, active: true },
  { id: "p-ivo", tickets: 141, resolved: 0.89, handleMin: 52, csat: 4.6, handoff: 0.07, active: true },
  { id: "p-mina", tickets: 188, resolved: 0.94, handleMin: 24, csat: 4.7, handoff: 0.03, active: true },
  { id: "p-jonas", tickets: 233, resolved: 0.81, handleMin: 19, csat: 4.4, handoff: 0.15, active: false },
];

/** Customers who first contacted support in each month, and the share still active N months later. */
export interface Cohort {
  month: string;
  customers: number;
  /** Month 0 is always 1. Later months only exist up to today. */
  retained: number[];
  /** Share of the cohort whose first ticket an AI agent resolved. */
  aiFirst: number;
}

export const COHORTS: Cohort[] = [
  { month: "Jun 2026", customers: 412, retained: [1, 0.86, 0.79, 0.74, 0.71, 0.69], aiFirst: 0.48 },
  { month: "Jul 2026", customers: 455, retained: [1, 0.88, 0.81, 0.77, 0.73], aiFirst: 0.54 },
  { month: "Aug 2026", customers: 498, retained: [1, 0.87, 0.82, 0.78], aiFirst: 0.59 },
  { month: "Sep 2026", customers: 531, retained: [1, 0.9, 0.84], aiFirst: 0.63 },
  { month: "Oct 2026", customers: 587, retained: [1, 0.91], aiFirst: 0.66 },
  { month: "Nov 2026", customers: 344, retained: [1], aiFirst: 0.68 },
];

/** Average retention by month since first ticket, split by who resolved that first ticket. */
export const CURVE = [
  { m: "Month 0", "AI agent": 100, Person: 100 },
  { m: "Month 1", "AI agent": 90, Person: 87 },
  { m: "Month 2", "AI agent": 83, Person: 80 },
  { m: "Month 3", "AI agent": 78, Person: 75 },
  { m: "Month 4", "AI agent": 74, Person: 71 },
  { m: "Month 5", "AI agent": 71, Person: 68 },
];

/* ── Pure helpers ── */

export const handlerOf = (id: string) => HANDLERS.find((h) => h.id === id);

/** "8 min", "3 h 12 min", "2 d". */
export function duration(min: number): string {
  if (min < 60) return `${Math.max(1, Math.round(min))} min`;
  if (min < 1440) {
    const h = Math.floor(min / 60);
    const m = Math.round(min % 60);
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  return `${Math.round(min / 1440)} d`;
}

/** Where the ticket stands against its SLA: ok, close (under 25% left) or breached. Resolved tickets are ok. */
export function slaState(t: Pick<Ticket, "age" | "sla" | "status">): "ok" | "close" | "breached" {
  if (t.status === "resolved") return "ok";
  if (t.age >= t.sla) return "breached";
  return t.sla - t.age < t.sla * 0.25 ? "close" : "ok";
}

export function counts(tickets: Ticket[]): Record<TicketStatus | "all", number> {
  const r = { all: tickets.length, ai: 0, human: 0, escalated: 0, resolved: 0 };
  for (const x of tickets) r[x.status] += 1;
  return r;
}
