/**
 * The demo data of the CRM template and the stand-ins for every AI call. Replace each stand-in with a request to
 * your own endpoint; the shapes are what the blocks expect.
 */
import type { TimelineEvent } from "@/components/ui/some-uiux/blocks/crm/record-timeline";
import type { DraftRequest, DraftResult, EmailFact, EmailMessage, OutgoingEmail } from "../ai-email-draft/ai-email-draft";
import type { EnrichmentField } from "../enrichment-panel/enrichment-panel-utils";
import type { ExplainAnswer, ExplainContext, LeadSignal } from "../lead-score/lead-score-utils";

export interface CrmCompany {
  industry: string;
  employees: string;
  hq: string;
  website: string;
}

export interface CrmContact {
  id: string;
  name: string;
  role: string;
  company: string;
  email: string;
  phone?: string;
  /** Stage id of the pipeline. */
  stage: string;
  owner: string;
  tags: string[];
  /** "3 weeks ago": text you format. */
  lastTouch: string;
  /** Open deal amount (major units). */
  dealAmount: number;
  score: number;
  previousScore?: number;
  signals: LeadSignal[];
  /** What the record holds now about the company: the enrichment panel compares against it. */
  details: CrmCompany;
  events: TimelineEvent[];
  thread: EmailMessage[];
}

export interface CrmMember {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Member";
}

export type ScoreExplanation = ExplainAnswer;

export const STAGES = [
  { id: "lead", title: "Lead", probability: 0.1, tone: "neutral" as const },
  { id: "qualified", title: "Qualified", probability: 0.3, tone: "accent" as const },
  { id: "proposal", title: "Proposal", probability: 0.5, tone: "info" as const },
  { id: "negotiation", title: "Negotiation", probability: 0.75, tone: "warning" as const },
  { id: "won", title: "Won", probability: 1, tone: "success" as const },
];

export const MEMBERS: CrmMember[] = [
  { id: "noor", name: "Noor Haddad", email: "noor@fieldnotes.example.com", role: "Admin" },
  { id: "ivo", name: "Ivo Brandt", email: "ivo@fieldnotes.example.com", role: "Member" },
  { id: "mina", name: "Mina Okafor", email: "mina@fieldnotes.example.com", role: "Member" },
  { id: "jonas", name: "Jonas Weber", email: "jonas@fieldnotes.example.com", role: "Member" },
];

export const DEALS = [
  { id: "d1", stage: "lead", title: "Platform evaluation", company: "Tidewater Labs", amount: 14250, close: "2027-01-30", owner: "Ivo Brandt", lastTouch: "7d ago" },
  { id: "d2", stage: "lead", title: "Clinic scheduling", company: "Meridian Dental Group", amount: 5800, close: "2027-02-13", owner: "Ivo Brandt", lastTouch: "14d ago" },
  { id: "d3", stage: "qualified", title: "Kitchen ordering pilot", company: "Brightwell Kitchens", amount: 9600, close: "2026-12-19", owner: "Ivo Brandt", lastTouch: "4d ago" },
  { id: "d4", stage: "qualified", title: "Catalogue workflow", company: "Ostwind Press", amount: 7300, close: "2027-01-09", owner: "Noor Haddad", lastTouch: "5d ago" },
  { id: "d5", stage: "proposal", title: "Freight billing rollout", company: "Northgate Freight", amount: 32000, close: "2026-12-12", owner: "Noor Haddad", lastTouch: "Today" },
  { id: "d6", stage: "proposal", title: "Showroom point of sale", company: "Sunbeam Cycles", amount: 11900, close: "2026-12-05", owner: "Ivo Brandt", lastTouch: "1d ago" },
  { id: "d7", stage: "negotiation", title: "Studio operations suite", company: "Harbor Lane Studio", amount: 18400, close: "2026-11-28", owner: "Noor Haddad", lastTouch: "2d ago" },
  { id: "d8", stage: "won", title: "Procurement portal", company: "Cobalt Ridge Builders", amount: 41800, close: "2026-11-02", owner: "Noor Haddad", lastTouch: "3w ago" },
];

const SIGNALS: LeadSignal[] = [
  { id: "reply", label: "Replied to the last email", weight: 18, source: "Email thread", detail: "Answered within a day" },
  { id: "pricing", label: "Opened the pricing page", weight: 14, source: "Site visits", detail: "3 visits this month" },
  { id: "role", label: "Head of Operations", weight: 10, source: "Contact record" },
  { id: "size", label: "11-50 employees", weight: 6, source: "Company profile" },
  { id: "touch", label: "Last touch 2 days ago", weight: -4, source: "Timeline" },
];

const maya = (over: Partial<CrmContact>): CrmContact => ({
  id: "maya",
  name: "Maya Okafor",
  role: "Head of Operations",
  company: "Harbor Lane Studio",
  email: "maya@harborlane.example.com",
  phone: "+351 21 555 0142",
  stage: "negotiation",
  owner: "Noor Haddad",
  tags: ["Design", "Q4 push"],
  lastTouch: "2 days ago",
  dealAmount: 18400,
  score: 78,
  previousScore: 71,
  signals: SIGNALS,
  details: { industry: "Design", employees: "", hq: "Lisbon, Portugal", website: "" },
  thread: [{ from: "Maya Okafor", at: "2026-11-20T09:00:00Z", body: "Thanks, this helps. Can you confirm what the plan costs for the whole team?" }],
  events: [
    { id: "e1", kind: "stage", at: "2026-11-19T15:00:00Z", title: "Stage changed", author: "Noor Haddad", from: "Qualified", to: "Negotiation" },
    { id: "e2", kind: "email", at: "2026-11-18T09:00:00Z", title: "Re: pricing for the team plan", author: "Noor Haddad", detail: "Sent", body: "Thanks Maya, the numbers are attached. Happy to walk through the seat count on a call." },
    { id: "e3", kind: "call", at: "2026-11-15T14:00:00Z", title: "Discovery call", author: "Noor Haddad", detail: "32 min", body: "Two teams share one spreadsheet today. Wants approvals before anything is sent out." },
    { id: "e4", kind: "email", at: "2026-11-12T11:00:00Z", title: "Intro from Maya", author: "Maya Okafor", detail: "Received", body: "We are looking at tools for design teams." },
    { id: "e5", kind: "note", at: "2026-11-09T16:00:00Z", title: "Note", author: "Noor Haddad", body: "Harbor Lane Studio is on a quarterly budget cycle. Decision before the end of the year." },
  ],
  ...over,
});

const plain = (id: string, name: string, role: string, company: string, stage: string, owner: string, lastTouch: string, dealAmount: number): CrmContact =>
  maya({
    id,
    name,
    role,
    company,
    email: `${name.split(" ")[0]!.toLowerCase()}@${company.toLowerCase().replace(/[^a-z]+/g, "")}.example.com`,
    stage,
    owner,
    lastTouch,
    dealAmount,
    tags: [],
    score: 54,
    previousScore: undefined,
    details: { industry: "", employees: "", hq: "", website: "" },
    thread: [],
    events: [{ id: `${id}-e1`, kind: "note", at: "2026-11-10T10:00:00Z", title: "Note", author: owner, body: `First call with ${name.split(" ")[0]} booked.` }],
  });

export const CONTACTS: CrmContact[] = [
  plain("priya", "Priya Nair", "Procurement Manager", "Cobalt Ridge Builders", "won", "Noor Haddad", "3 weeks ago", 41800),
  plain("theo", "Theo Lindqvist", "Finance Lead", "Northgate Freight", "proposal", "Noor Haddad", "Today", 32000),
  maya({}),
  plain("jonas", "Jonas Berg", "Head of Product", "Tidewater Labs", "lead", "Ivo Brandt", "1 week ago", 14250),
  plain("leo", "Leo Duarte", "Operations Director", "Sunbeam Cycles", "proposal", "Ivo Brandt", "Yesterday", 11900),
  plain("sana", "Sana Whitfield", "Founder", "Brightwell Kitchens", "qualified", "Ivo Brandt", "4 days ago", 9600),
  plain("lena", "Lena Fischer", "Managing Director", "Ostwind Press", "qualified", "Noor Haddad", "5 days ago", 7300),
  plain("ana", "Ana Costa", "Customer Success Lead", "Meridian Dental Group", "lead", "Ivo Brandt", "2 weeks ago", 5800),
];

export const TODAY = "2026-11-22";

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

/** Stand-in: asks a model why a lead scores what it does. */
export async function demoExplainScore(_contact: CrmContact, ctx: ExplainContext, signal?: AbortSignal): Promise<ScoreExplanation> {
  await wait(900, signal);
  return {
    summary: `The score moved from ${ctx.from ?? ctx.to} to ${ctx.to}, mostly because of the reply to the last email and the visits to the pricing page.`,
    changes: ctx.signals.slice(0, 3).map((s) => ({ label: s.label, delta: Math.round(s.weight / 3), source: s.source })),
  };
}

/** Stand-in: writes the reply. */
export async function demoDraftEmail(contact: CrmContact, req: DraftRequest, signal: AbortSignal): Promise<DraftResult> {
  await wait(1400, signal);
  const first = contact.name.split(" ")[0]!;
  const greet = req.tone === "formal" ? `Dear ${first},` : req.tone === "direct" ? `${first},` : `Hi ${first},`;
  const body = [
    greet,
    "The Team plan for your whole group is $18,400 a year for 24 seats, billed annually.",
    req.instruction ? `${req.instruction.replace(/[.\s]+$/, "")}.` : "I am happy to walk through the seat count on a call.",
    req.tone === "formal" ? "Kind regards,\nNoor Haddad" : "Best,\nNoor",
  ].join("\n\n");
  return { body, factIds: ["deal", "stage"] };
}

/** Stand-in: sends the email once the person approves. */
export async function demoSendEmail(contact: CrmContact, email: OutgoingEmail): Promise<void> {
  void contact;
  void email;
  await wait(700);
}

/** Stand-in: asks an agent about the company of a record. */
export async function demoEnrich(contact: CrmContact, signal: AbortSignal): Promise<EnrichmentField[]> {
  await wait(1800, signal);
  const d = contact.details;
  return [
    { key: "industry", label: "Industry", current: d.industry || undefined, proposed: "Brand and packaging design", source: { label: "Company website" }, confidence: 0.93 },
    { key: "employees", label: "Employees", current: d.employees || undefined, proposed: "11-50", source: { label: "Company profile" }, confidence: 0.82 },
    { key: "hq", label: "HQ", current: d.hq || undefined, proposed: "Lisbon, Portugal", source: { label: "Company website" }, confidence: 0.97 },
    { key: "website", label: "Website", current: d.website || undefined, proposed: `https://${contact.company.toLowerCase().replace(/[^a-z]+/g, "")}.example.com`, source: { label: "Search result" }, confidence: 0.4, note: "Several sites match this name." },
  ];
}

export const emailFacts = (c: CrmContact): EmailFact[] => [
  { id: "stage", label: "Stage", value: STAGES.find((s) => s.id === c.stage)?.title ?? c.stage },
  { id: "deal", label: "Open deal", value: `$${c.dealAmount.toLocaleString("en-US")}` },
  { id: "touch", label: "Last touch", value: c.lastTouch },
  { id: "industry", label: "Industry", value: c.details.industry || "Unknown" },
];
