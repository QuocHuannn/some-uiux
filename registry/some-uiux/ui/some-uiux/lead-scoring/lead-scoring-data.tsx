/** @registry part-of="lead-scoring" */

/*
 * Types, sample leads and pure helpers for Lead Scoring: five inbound leads from invented companies, newest first,
 * each with signals and a weighted breakdown, plus the score and band rules and the sort.
 */

import type { ReactNode } from "react";
import { CalendarCheck, Eye, GitFork, Handshake, LifeBuoy, Mail, Receipt, ShieldCheck, Users } from "lucide-react";

export interface LeadFactor {
  id: string;
  label: string;
  /** 0 to 100. */
  value: number;
  /** Share of the score; weights should add up to 1. */
  weight: number;
}

export interface Lead {
  id: string;
  name: string;
  title: string;
  company: string;
  /** A 20px company mark. Defaults to the company's initials. */
  mark?: ReactNode;
  /** Already formatted, such as "4m ago". */
  arrived: string;
  /** One line from the model saying why. */
  reason: string;
  signals?: { icon?: ReactNode; label: string }[];
  breakdown?: LeadFactor[];
  /** 0 to 100. Overrides the breakdown. */
  score?: number;
  /** Waiting for a fresh score: the ring turns and the reason line shimmers. */
  pending?: boolean;
  /** Destination ids the lead was already sent to. */
  sentTo?: string[];
}

export interface LeadDestination {
  id: string;
  label: string;
  /** Button text, such as "Create deal". Default "Send to {label}". */
  action?: string;
  /** What the done line says, such as "Deal created". Default "Sent to {label}". */
  doneLabel?: string;
}

export type LeadSort = "score" | "newest";
export type LeadBand = "hot" | "warm" | "cold";

export const SAMPLE_DESTINATIONS: LeadDestination[] = [
  { id: "pipeline", label: "Pipeline", action: "Create deal", doneLabel: "Pipeline has a new deal" },
  { id: "nurture", label: "Nurture", action: "Add to sequence", doneLabel: "Joined the nurture sequence" },
];

const factors = (size: number, usage: number, budget: number, role: number): LeadFactor[] => [
  { id: "size", label: "Company size", value: size, weight: 0.3 },
  { id: "usage", label: "Product usage", value: usage, weight: 0.3 },
  { id: "budget", label: "Budget signal", value: budget, weight: 0.25 },
  { id: "role", label: "Contact role", value: role, weight: 0.15 },
];

export const SAMPLE_LEADS: Lead[] = [
  {
    id: "jonas",
    name: "Jonas Weber",
    title: "Head of IT",
    company: "Northbank Clinics",
    arrived: "4m ago",
    reason: "Hospital group replacing a tool they outgrew last year",
    signals: [
      { icon: <Eye />, label: "Watched the admin tour" },
      { icon: <ShieldCheck />, label: "Security review started" },
    ],
    breakdown: factors(88, 54, 77, 80),
  },
  {
    id: "hana",
    name: "Hana Sato",
    title: "Student",
    company: "Personal",
    arrived: "20m ago",
    reason: "Signed up with a university address for a class project",
    signals: [{ icon: <Mail />, label: "University email" }],
    breakdown: factors(5, 20, 0, 10),
  },
  {
    id: "ama",
    name: "Ama Owusu",
    title: "VP of Operations",
    company: "Tidewell Freight",
    arrived: "1h ago",
    reason: "Already on a team plan and asking to add the dispatch office",
    signals: [
      { icon: <LifeBuoy />, label: "Ticket about user limits" },
      { icon: <Users />, label: "Wants 30 more seats" },
      { icon: <Handshake />, label: "Referred by a customer" },
    ],
    breakdown: factors(70, 92, 81, 88),
  },
  {
    id: "tom",
    name: "Tom Reyes",
    title: "Software engineer",
    company: "Ferro Labs",
    arrived: "2h ago",
    reason: "Testing the API on a side project, no budget owner yet",
    signals: [{ icon: <GitFork />, label: "API keys created" }],
    breakdown: factors(40, 50, 10, 15),
  },
  {
    id: "lea",
    name: "Léa Moreau",
    title: "Chief Operating Officer",
    company: "Quillstone Legal",
    arrived: "yesterday",
    reason: "Twelve-person firm; a partner wants a quote by Friday",
    signals: [
      { icon: <Receipt />, label: "Quote requested" },
      { icon: <CalendarCheck />, label: "Deadline: Friday" },
    ],
    breakdown: factors(45, 38, 85, 90),
  },
];

/** The lead's score: `score` when set, else the weighted breakdown, rounded and clamped to 0..100. */
export function scoreOf(lead: Lead): number {
  if (typeof lead.score === "number" && Number.isFinite(lead.score)) return Math.round(Math.min(100, Math.max(0, lead.score)));
  const parts = lead.breakdown ?? [];
  const weight = parts.reduce((s, f) => s + Math.max(0, f.weight), 0);
  if (!parts.length || weight <= 0) return 0;
  return Math.round(Math.min(100, Math.max(0, parts.reduce((s, f) => s + f.value * Math.max(0, f.weight), 0) / weight)));
}

/** Same thresholds as Lead Score: 70 and up is hot, 40 and up warm, below that cold. */
export const bandOf = (score: number): LeadBand => (score >= 70 ? "hot" : score >= 40 ? "warm" : "cold");
export const BAND_LABEL: Record<LeadBand, string> = { hot: "Hot", warm: "Warm", cold: "Cold" };

/** Leads in display order: by score (ties keep arrival order) or as given, newest first. */
export function sortLeads(leads: Lead[], sort: LeadSort): Lead[] {
  if (sort === "newest") return leads;
  return leads
    .map((lead, i) => ({ lead, i, s: scoreOf(lead) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.lead);
}

/** The sample's rescore: small fixed nudges per lead, so a rescore visibly moves a few rings. */
export const RESCORE_NUDGE: Record<string, number> = { ama: -2, jonas: 5, lea: 9, tom: 3, hana: 0 };
