/**
 * Types and the sample catalog for Agent Gallery. App marks are neutral glyphs, not product logos.
 */

import type { ReactNode } from "react";
import { BadgeDollarSign, Calendar, FileSpreadsheet, FileText, FolderOpen, Inbox, LifeBuoy, Mail, MessagesSquare, Package, Star, Users, Wallet } from "lucide-react";

export interface AgentApp {
  name: string;
  /** 16px glyph; draw mono marks with currentColor. */
  mark?: ReactNode;
  /** What the app will be allowed to do, in everyday words, listed before anything connects. */
  scope: string;
}

export interface AgentTemplate {
  id: string;
  name: string;
  /** One sentence, about 60 characters. */
  job: string;
  category: string;
  apps: AgentApp[];
  model: { name: string; mark?: ReactNode };
  /** Out of 5. */
  rating: number;
  installs: number;
  /** Up to three steps of a sample run. */
  preview?: string[];
}

export interface AgentWorkspace {
  id: string;
  name: string;
  detail?: string;
}

const APP = {
  mail: { name: "Mail", mark: <Mail /> },
  calendar: { name: "Calendar", mark: <Calendar /> },
  chat: { name: "Team chat", mark: <MessagesSquare /> },
  sheets: { name: "Sheets", mark: <FileSpreadsheet /> },
  docs: { name: "Docs", mark: <FileText /> },
  drive: { name: "Files", mark: <FolderOpen /> },
  ats: { name: "Hiring board", mark: <Users /> },
  books: { name: "Accounting", mark: <Wallet /> },
  cards: { name: "Company cards", mark: <BadgeDollarSign /> },
  desk: { name: "Help desk", mark: <LifeBuoy /> },
  reviews: { name: "Reviews", mark: <Star /> },
  inbox: { name: "Shared inbox", mark: <Inbox /> },
  stock: { name: "Inventory", mark: <Package /> },
} as const;

const app = (k: keyof typeof APP, scope: string): AgentApp => ({ ...APP[k], scope });

export const sampleCategories = ["Recruiting", "Finance", "Customer care", "Facilities"];

export const sampleWorkspaces: AgentWorkspace[] = [
  { id: "harbor", name: "Harbor Studio", detail: "Team · 23 seats" },
  { id: "sandbox", name: "Sandbox", detail: "Only you, for trying things" },
];

export const sampleAgents: AgentTemplate[] = [
  { id: "screener", name: "Résumé screener", job: "Sorts new applicants against the role's must-haves each morning.", category: "Recruiting", apps: [app("ats", "Read applications and add notes"), app("chat", "Post a daily shortlist")], model: { name: "Kestrel K2" }, rating: 4.6, installs: 7340, preview: ["Read 31 new applications for Product Designer", "Matched 9 against the portfolio and tools must-haves", "Posted the shortlist to #hiring-design"] },
  { id: "scheduler", name: "Interview scheduler", job: "Finds a slot that suits every interviewer and sends the invite.", category: "Recruiting", apps: [app("calendar", "See free and busy times, create events"), app("mail", "Send invites from your address"), app("ats", "Update the interview stage")], model: { name: "Corvid Mini" }, rating: 4.8, installs: 12900, preview: ["Checked 4 interviewers' calendars for next week", "Found Wednesday 14:00 to 15:30 for everyone", "Sent the invite and moved the candidate to Onsite"] },
  { id: "offers", name: "Offer letter drafter", job: "Drafts the offer from the approved band for you to review.", category: "Recruiting", apps: [app("docs", "Create documents from a template"), app("ats", "Read the approved offer details")], model: { name: "Lumen 4 Pro" }, rating: 4.4, installs: 2210, preview: ["Read the approved band and start date", "Filled the offer template in your voice", "Left the draft in Docs, nothing was sent"] },
  { id: "referrals", name: "Referral nudger", job: "Reminds the team about open roles their friends could fill.", category: "Recruiting", apps: [app("chat", "Post in channels you choose")], model: { name: "Corvid Mini" }, rating: 4.1, installs: 980 },
  { id: "followup", name: "Candidate follow-up", job: "Writes a kind, specific note to everyone who interviewed.", category: "Recruiting", apps: [app("mail", "Draft email for your review"), app("ats", "Read interview feedback")], model: { name: "Lumen 4" }, rating: 4.7, installs: 4580, preview: ["Read feedback for 6 finished interviews", "Drafted 6 notes, each naming one strength", "Queued the drafts for your review"] },
  { id: "receipts", name: "Receipt matcher", job: "Pairs card spend with receipts and chases the missing ones.", category: "Finance", apps: [app("cards", "Read card transactions"), app("mail", "Read receipts sent to the finance inbox"), app("books", "Attach receipts to transactions")], model: { name: "Nova 5" }, rating: 4.9, installs: 15400, preview: ["Read 212 card transactions from November", "Matched 197 to receipts in the finance inbox", "Asked 6 people for the last 15 receipts"] },
  { id: "chaser", name: "Invoice chaser", job: "Sends polite reminders on unpaid invoices at 7, 14 and 30 days.", category: "Finance", apps: [app("books", "Read invoices and payments"), app("mail", "Send reminders from billing@")], model: { name: "Kestrel K2" }, rating: 4.5, installs: 6120 },
  { id: "spend", name: "Spend watcher", job: "Flags subscriptions nobody has opened in two months.", category: "Finance", apps: [app("cards", "Read card transactions"), app("sheets", "Write a monthly report")], model: { name: "Corvid Mini" }, rating: 4.3, installs: 3075, preview: ["Grouped 48 recurring charges by vendor", "Found 5 tools with no sign-ins since September", "Wrote the list to Monthly spend, tab December"] },
  { id: "triage", name: "Ticket triager", job: "Tags, prioritises and routes new tickets to the right queue.", category: "Customer care", apps: [app("desk", "Read and tag tickets, change queues")], model: { name: "Nova 5" }, rating: 4.7, installs: 21800, preview: ["Read 64 tickets that came in overnight", "Tagged 11 as billing and 3 as urgent", "Moved the urgent ones to the on-call queue"] },
  { id: "refunds", name: "Refund helper", job: "Checks the policy and prepares refunds for an agent to approve.", category: "Customer care", apps: [app("desk", "Read tickets and add internal notes"), app("books", "Prepare refunds, never send them")], model: { name: "Lumen 4 Pro" }, rating: 4.6, installs: 8890 },
  { id: "reviewer", name: "Review responder", job: "Drafts replies to new public reviews in your brand's tone.", category: "Customer care", apps: [app("reviews", "Read reviews and draft replies")], model: { name: "Lumen 4" }, rating: 4.2, installs: 3360, preview: ["Read 12 new reviews from the last week", "Drafted replies to the 3 under four stars", "Left every draft unpublished for you"] },
  { id: "churn", name: "Churn listener", job: "Spots customers who sound ready to leave and tells their owner.", category: "Customer care", apps: [app("desk", "Read ticket history"), app("inbox", "Read the shared support inbox"), app("chat", "Message account owners")], model: { name: "Kestrel K2" }, rating: 4.4, installs: 5010 },
  { id: "desks", name: "Desk booker", job: "Books desks for people who say in chat they are coming in.", category: "Facilities", apps: [app("chat", "Read messages that mention the bot"), app("sheets", "Edit the desk plan")], model: { name: "Corvid Mini" }, rating: 4.0, installs: 1240, preview: ["Read 7 messages saying who is in on Thursday", "Booked 7 desks next to their teams", "Replied in the thread with the desk numbers"] },
  { id: "supplies", name: "Supply reorderer", job: "Reorders coffee, paper and snacks before they run out.", category: "Facilities", apps: [app("stock", "Read stock levels, place orders up to $200"), app("drive", "Save order confirmations")], model: { name: "Nova 5" }, rating: 4.5, installs: 2790 },
];
