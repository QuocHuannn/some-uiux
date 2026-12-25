import type { DraftRequest, DraftResult, EmailFact } from "@/components/ui/some-uiux/blocks/crm/ai-email-draft/ai-email-draft";
import { dateText } from "@/lib/some-uiux/utils";

export type MailFolder = "inbox" | "drafts" | "sent" | "archive" | "junk" | "trash";
/** "starred" is a view over every folder but trash and junk, not a folder of its own. */
export type MailView = MailFolder | "starred";

export interface MailPerson {
  name: string;
  email: string;
}

export interface MailAccount extends MailPerson {
  id: string;
  /** "Work", "Personal": the switcher's second line. */
  label: string;
}

export interface MailLabel {
  id: string;
  name: string;
  /** A background class for the label's dot, e.g. "bg-chart-1". */
  dot: string;
}

export interface MailMessage {
  id: string;
  from: MailPerson;
  to: MailPerson[];
  /** ISO date-time. */
  at: string;
  /** Plain text; blank lines split paragraphs. */
  body: string;
}

export interface MailAttachment {
  name: string;
  size: string;
}

export interface MailThread {
  id: string;
  /** MailAccount id. */
  account: string;
  folder: MailFolder;
  subject: string;
  /** Oldest first. */
  messages: MailMessage[];
  read: boolean;
  starred: boolean;
  /** MailLabel ids. */
  labels: string[];
  attachments?: MailAttachment[];
  /** What the AI draft may use when replying: an order number, a date you already agreed on. */
  facts?: EmailFact[];
}

/*
 * Adapted from shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) features/mail @89c1565
 * and shadcn-ui/ui (MIT, © 2023 shadcn) apps/www/app/(app)/examples/mail @3261e79 (tag shadcn@2.3.0).
 *
 * The demo mailbox of the Mail template, the pure helpers behind the list, and the stand-ins for the AI draft and
 * for sending. Every person, company and address is made up; every timestamp is fixed so the server and the client
 * render the same inbox. Replace the arrays and the stand-ins with your own data and requests.
 */

/** The clock of the demo: every date below is relative to it. */
export const NOW = Date.parse("2026-11-18T16:20:00Z");
const DAY = 86_400_000;
const at = (days: number, time: string) => {
  const [h, m] = time.split(":").map(Number);
  const d = new Date(NOW - days * DAY);
  d.setUTCHours(h!, m!, 0, 0);
  return d.toISOString();
};

export const ACCOUNTS: MailAccount[] = [
  { id: "work", label: "Work", name: "Noor Haddad", email: "noor@fernhill.example.com" },
  { id: "personal", label: "Personal", name: "Noor Haddad", email: "noor.haddad@example.com" },
];

export const LABELS: MailLabel[] = [
  { id: "clients", name: "Clients", dot: "bg-chart-1" },
  { id: "finance", name: "Finance", dot: "bg-chart-4" },
  { id: "product", name: "Product", dot: "bg-chart-3" },
  { id: "team", name: "Team", dot: "bg-chart-2" },
  { id: "travel", name: "Travel", dot: "bg-chart-5" },
];

const ME_WORK = { name: "Noor Haddad", email: "noor@fernhill.example.com" };
const ME_HOME = { name: "Noor Haddad", email: "noor.haddad@example.com" };
const p = (name: string, email: string): MailPerson => ({ name, email });

const INES = p("Ines Moreau", "ines.moreau@kestrel.example.com");
const TARIQ = p("Tariq Haddad", "tariq@fernhill.example.com");
const LENA = p("Lena Fischer", "lena@ostwindpress.example.com");
const JONAS = p("Jonas Berg", "jonas@fernhill.example.com");
const PRIYA = p("Priya Nair", "priya.nair@cobaltridge.example.com");
const MAYA = p("Maya Okafor", "maya@fernhill.example.com");
const THEO = p("Theo Lindqvist", "theo@northgate.example.com");
const SANA = p("Sana Whitfield", "sana@brightwell.example.com");
const BILLING = p("Billing", "billing@cloudhost.example.com");
const BOARD = p("Ana Costa", "ana.costa@example.com");
const TRAIN = p("Rail bookings", "tickets@rail.example.com");
const LEO = p("Leo Duarte", "leo.duarte@example.com");

const msg = (id: string, from: MailPerson, to: MailPerson[], when: string, body: string): MailMessage => ({ id, from, to, at: when, body });

export const THREADS: MailThread[] = [
  {
    id: "t01",
    account: "work",
    folder: "inbox",
    subject: "Renewal: moving our 40 seats to the Scale plan",
    read: false,
    starred: true,
    labels: ["clients", "finance"],
    messages: [
      msg("t01a", ME_WORK, [INES], at(6, "09:12"), "Hi Ines,\n\nYour renewal comes up on January 1. Happy to walk through the options whenever suits you.\n\nBest,\nNoor"),
      msg(
        "t01b",
        INES,
        [ME_WORK],
        at(0, "11:36"),
        "Hi Noor,\n\nWe have been on Team since last spring and the whole operations group now lives in the weekly reports. Ahead of the renewal we would like to move all 40 seats to Scale, mostly for single sign-on and the longer data retention.\n\nTwo questions before I take it to finance: can we switch to annual invoicing at the same time, and would the seat price hold if we add another 15 seats in the first quarter?\n\nIf it is easier to talk it through, I am free Thursday afternoon.\n\nThanks,\nInes",
      ),
    ],
    facts: [
      { id: "plan", label: "Current plan", value: "Team, 40 seats", source: "Billing" },
      { id: "renewal", label: "Renewal date", value: "January 1", source: "Contract" },
      { id: "annual", label: "Annual invoicing", value: "Available from the next term", source: "Pricing" },
      { id: "seatprice", label: "Seat price hold", value: "Held for 12 months on Scale", source: "Pricing" },
      { id: "slot", label: "Your calendar", value: "Free Thursday 2-4 PM", source: "Calendar" },
    ],
  },
  {
    id: "t02",
    account: "work",
    folder: "inbox",
    subject: "Payment retries recovered $4,120 overnight",
    read: false,
    starred: false,
    labels: ["finance"],
    messages: [
      msg(
        "t02a",
        TARIQ,
        [ME_WORK],
        at(0, "08:05"),
        "Morning,\n\nThe new retry schedule went live yesterday at 18:00. Overnight it recovered 31 failed card payments worth $4,120, against about $1,300 on a normal night.\n\nTwo customers were charged twice because their bank answered late; I refunded both and added a guard so it cannot happen again.\n\nI will send the full week on Monday.\n\nTariq",
      ),
    ],
    facts: [
      { id: "recovered", label: "Recovered overnight", value: "$4,120 from 31 payments", source: "Billing" },
      { id: "refunds", label: "Double charges", value: "2, both refunded", source: "Billing" },
    ],
  },
  {
    id: "t03",
    account: "work",
    folder: "inbox",
    subject: "Catalogue proofs for the spring edition",
    read: false,
    starred: false,
    labels: ["clients"],
    attachments: [
      { name: "spring-catalogue-proof-v3.pdf", size: "8.4 MB" },
      { name: "cover-options.png", size: "1.2 MB" },
    ],
    messages: [
      msg(
        "t03a",
        LENA,
        [ME_WORK],
        at(0, "09:48"),
        "Hello Noor,\n\nAttached are the third proofs of the spring catalogue and two cover options. The printer needs our sign-off by Friday noon to hold the press slot.\n\nPages 14 to 19 still show last season's prices; I have flagged them in the margin.\n\nWarm regards,\nLena",
      ),
    ],
    facts: [
      { id: "deadline", label: "Print sign-off", value: "Friday 12:00", source: "Printer" },
      { id: "pages", label: "Pages to fix", value: "14 to 19, old prices", source: "Proof v3" },
    ],
  },
  {
    id: "t04",
    account: "work",
    folder: "inbox",
    subject: "Design review moved to Thursday",
    read: true,
    starred: false,
    labels: ["team", "product"],
    messages: [
      msg("t04a", JONAS, [ME_WORK, MAYA], at(1, "16:40"), "Hi both,\n\nThe design review for the order timeline moves from Wednesday to Thursday at 10:00, same room. Maya's usability notes will be ready by then.\n\nJonas"),
      msg("t04b", MAYA, [JONAS, ME_WORK], at(1, "17:02"), "Works for me. I will share the notes in the channel on Wednesday evening so everyone can read them first.\n\nMaya"),
    ],
    facts: [{ id: "time", label: "New time", value: "Thursday 10:00", source: "Calendar" }],
  },
  {
    id: "t05",
    account: "work",
    folder: "inbox",
    subject: "Procurement portal: security questionnaire before we sign the order form for the second phase of the rollout",
    read: true,
    starred: true,
    labels: ["clients"],
    attachments: [{ name: "vendor-security-questionnaire.xlsx", size: "214 KB" }],
    messages: [
      msg(
        "t05a",
        PRIYA,
        [ME_WORK],
        at(2, "13:15"),
        "Dear Noor,\n\nOur security team needs the attached questionnaire completed before we can sign the order form for phase two. Most of it repeats what you answered last year; the new section is about subprocessors and where backups are stored.\n\nCould you send it back by the 25th?\n\nKind regards,\nPriya Nair\nProcurement Manager",
      ),
    ],
    facts: [
      { id: "due", label: "Due", value: "November 25", source: "Email" },
      { id: "backups", label: "Backup region", value: "EU, two zones", source: "Security docs" },
      { id: "last", label: "Last year's answers", value: "On file, 2025 questionnaire", source: "Drive" },
    ],
  },
  {
    id: "t06",
    account: "work",
    folder: "inbox",
    subject: "Freight billing rollout: go-live checklist",
    read: true,
    starred: false,
    labels: ["clients", "product"],
    messages: [
      msg(
        "t06a",
        THEO,
        [ME_WORK],
        at(3, "10:20"),
        "Hi Noor,\n\nWe ran the pilot depots for two weeks and the invoices match our old system to the cent. Before the full go-live on December 12 we need the export to include the depot code and a test of the credit-note flow.\n\nCan your team confirm both by next Wednesday?\n\nTheo",
      ),
    ],
    facts: [
      { id: "golive", label: "Go-live", value: "December 12", source: "Plan" },
      { id: "export", label: "Depot code in export", value: "Shipping in the next release", source: "Roadmap" },
    ],
  },
  {
    id: "t07",
    account: "work",
    folder: "inbox",
    subject: "Kitchen ordering pilot: thank you",
    read: true,
    starred: false,
    labels: ["clients"],
    messages: [
      msg("t07a", SANA, [ME_WORK], at(5, "15:55"), "Noor,\n\nThe kitchen team asked me to pass on a thank-you: the pilot cut our morning ordering from 40 minutes to about 10. We would like to talk about the other two sites in January.\n\nSana"),
    ],
    facts: [{ id: "result", label: "Pilot result", value: "Ordering from 40 to 10 minutes", source: "Pilot report" }],
  },
  {
    id: "t08",
    account: "work",
    folder: "inbox",
    subject: "Your invoice for October is ready",
    read: true,
    starred: false,
    labels: ["finance"],
    attachments: [{ name: "invoice-2026-10.pdf", size: "96 KB" }],
    messages: [msg("t08a", BILLING, [ME_WORK], at(12, "06:00"), "Hello,\n\nYour invoice for October is attached. The total of $1,842.00 will be charged to the card ending 4242 on November 20.\n\nThank you for your business.")],
  },
  {
    id: "t09",
    account: "work",
    folder: "drafts",
    subject: "Quarterly update for the board",
    read: true,
    starred: false,
    labels: ["team"],
    messages: [msg("t09a", ME_WORK, [JONAS], at(1, "19:10"), "Hi Jonas,\n\nHere is a first pass at the quarterly update. Revenue grew 18% on the quarter and churn stayed under 2%.\n\nStill to add: the hiring plan and the")],
  },
  {
    id: "t10",
    account: "work",
    folder: "sent",
    subject: "Re: Showroom point of sale",
    read: true,
    starred: false,
    labels: ["clients"],
    messages: [msg("t10a", ME_WORK, [p("Leo Duarte", "leo@sunbeamcycles.example.com")], at(1, "11:00"), "Hi Leo,\n\nThanks for the call this morning. I have sent the revised quote with the extra two tills; it holds until the end of the month.\n\nBest,\nNoor")],
  },
  {
    id: "t11",
    account: "work",
    folder: "archive",
    subject: "Offsite venue confirmed",
    read: true,
    starred: false,
    labels: ["team", "travel"],
    messages: [msg("t11a", MAYA, [ME_WORK], at(20, "12:30"), "The venue for the January offsite is confirmed for 24 people, with the large room on both days.\n\nMaya")],
  },
  {
    id: "t12",
    account: "work",
    folder: "junk",
    subject: "You have won a free cruise",
    read: false,
    starred: false,
    labels: [],
    messages: [msg("t12a", p("Prize desk", "winner@prizes.example.com"), [ME_WORK], at(2, "03:14"), "Claim your free cruise today by replying with your card details.")],
  },
  {
    id: "t13",
    account: "work",
    folder: "trash",
    subject: "Webinar recording",
    read: true,
    starred: false,
    labels: [],
    messages: [msg("t13a", p("Events", "events@fernhill.example.com"), [ME_WORK], at(9, "17:00"), "The recording of last week's webinar is now available.")],
  },
  {
    id: "t20",
    account: "personal",
    folder: "inbox",
    subject: "Book club: next pick",
    read: false,
    starred: false,
    labels: [],
    messages: [msg("t20a", BOARD, [ME_HOME], at(0, "07:45"), "Hi Noor!\n\nWe are choosing the December book on Sunday. Send me your two picks before then and I will put them in the vote.\n\nAna")],
    facts: [{ id: "date", label: "Vote", value: "Sunday", source: "Email" }],
  },
  {
    id: "t21",
    account: "personal",
    folder: "inbox",
    subject: "Your tickets for December 20",
    read: true,
    starred: true,
    labels: ["travel"],
    attachments: [{ name: "tickets-dec-20.pdf", size: "180 KB" }],
    messages: [msg("t21a", TRAIN, [ME_HOME], at(4, "10:02"), "Your booking is confirmed: 2 adults, December 20, departing 08:14, coach 6, seats 41 and 42.\n\nShow the attached tickets on board.")],
  },
  {
    id: "t22",
    account: "personal",
    folder: "inbox",
    subject: "Climbing on Saturday?",
    read: true,
    starred: false,
    labels: [],
    messages: [msg("t22a", LEO, [ME_HOME], at(1, "20:15"), "Hey, a few of us are going to the climbing hall on Saturday at 10. Want to come? I can bring spare shoes.\n\nLeo")],
    facts: [{ id: "when", label: "When", value: "Saturday 10:00", source: "Email" }],
  },
];

export const FOLDERS: { id: MailView; name: string }[] = [
  { id: "inbox", name: "Inbox" },
  { id: "starred", name: "Starred" },
  { id: "drafts", name: "Drafts" },
  { id: "sent", name: "Sent" },
  { id: "archive", name: "Archive" },
  { id: "junk", name: "Junk" },
  { id: "trash", name: "Trash" },
];

/* ── Pure helpers ── */

export interface MailQuery {
  account: string;
  view: MailView;
  label: string | null;
  unreadOnly: boolean;
  query: string;
}

const lastAt = (t: MailThread) => t.messages[t.messages.length - 1]?.at ?? "";

export function inView(t: MailThread, view: MailView): boolean {
  return view === "starred" ? t.starred && t.folder !== "trash" && t.folder !== "junk" : t.folder === view;
}

/** The threads the list shows, newest first. Search matches every word in the people, the subject and the bodies. */
export function visibleThreads(threads: MailThread[], q: MailQuery): MailThread[] {
  const words = q.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return threads
    .filter((t) => t.account === q.account && inView(t, q.view))
    .filter((t) => !q.label || t.labels.includes(q.label))
    .filter((t) => !q.unreadOnly || !t.read)
    .filter((t) => {
      if (!words.length) return true;
      const hay = `${t.subject} ${t.messages.map((m) => `${m.from.name} ${m.from.email} ${m.to.map((x) => x.name).join(" ")} ${m.body}`).join(" ")}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => lastAt(b).localeCompare(lastAt(a)));
}

/** Unread counts for Inbox and Junk, totals for Drafts; no number for the rest. */
export function folderCounts(threads: MailThread[], account: string): Partial<Record<MailView, number>> {
  const mine = threads.filter((t) => t.account === account);
  return {
    inbox: mine.filter((t) => t.folder === "inbox" && !t.read).length,
    drafts: mine.filter((t) => t.folder === "drafts").length,
    junk: mine.filter((t) => t.folder === "junk" && !t.read).length,
  };
}

/** Who a row names: the other side of the thread. Sent and draft threads name the recipient. */
export function counterpart(t: MailThread, me: string): string {
  const last = t.messages[t.messages.length - 1];
  if (!last) return "";
  if (last.from.email !== me) return last.from.name;
  const other = t.messages.find((m) => m.from.email !== me)?.from ?? last.to[0];
  return t.folder === "sent" || t.folder === "drafts" ? `To: ${other?.name ?? "nobody"}` : (other?.name ?? last.from.name);
}

/** Who a reply goes to: the last person in the thread who is not you, else whom you wrote to. */
export function replyTarget(t: MailThread, me: string): MailPerson | undefined {
  for (let i = t.messages.length - 1; i >= 0; i--) {
    const m = t.messages[i]!;
    if (m.from.email !== me) return m.from;
  }
  return t.messages[0]?.to[0];
}

/** One line of the newest message for the row, without the greeting. */
export function snippet(t: MailThread): string {
  const body = t.messages[t.messages.length - 1]?.body ?? "";
  return body
    .split(/\n+/)
    .filter((line, i) => !(i === 0 && /^(hi|hello|hey|dear|morning)\b/i.test(line.trim())))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

const timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const weekdayFmt = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });
const fullFmt = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" });

/** "11:36 AM" today, "Mon" this week, "Nov 2" before that. UTC, so every visitor reads the same. */
export function shortTime(iso: string, now = NOW): string {
  const t = Date.parse(iso);
  const days = Math.floor(now / DAY) - Math.floor(t / DAY);
  if (days <= 0) return timeFmt.format(t);
  if (days < 7) return weekdayFmt.format(t);
  return dayFmt.format(t);
}

export const fullTime = (iso: string) => dateText(fullFmt, Date.parse(iso));

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** "Re: Subject", without stacking prefixes. */
export const reSubject = (s: string) => (/^re:/i.test(s) ? s : `Re: ${s}`);
export const fwdSubject = (s: string) => (/^fwd?:/i.test(s) ? s : `Fwd: ${s}`);

/** The facts every reply may use when a thread has none of its own. */
export const DEFAULT_FACTS: EmailFact[] = [{ id: "calendar", label: "Your calendar", value: "Free Thursday 2-4 PM and Friday morning", source: "Calendar" }];

/* ── Stand-ins: replace with requests to your own endpoint ── */

const wait = (ms: number, signal?: AbortSignal) => {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const id = setTimeout(resolve, ms);
  signal?.addEventListener("abort", () => {
    clearTimeout(id);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
};

/** Stand-in for the model call that drafts a reply. It writes from the thread's facts, the tone and the length. */
export async function demoDraft(thread: MailThread, to: MailPerson, req: DraftRequest, signal: AbortSignal): Promise<DraftResult> {
  await wait(1200, signal);
  const first = to.name.split(" ")[0] ?? to.name;
  const greet = req.tone === "formal" ? `Dear ${first},` : req.tone === "direct" ? `${first},` : `Hi ${first},`;
  const take = req.length === "short" ? 1 : req.length === "medium" ? 2 : 3;
  const used = req.facts.slice(0, take);
  const lines = used.map((f) => `${f.label}: ${f.value}.`);
  const thanks =
    req.tone === "direct" ? `Thanks for the note about "${thread.subject}".` : req.tone === "formal" ? `Thank you for your message regarding "${thread.subject}".` : `Thanks so much for writing about "${thread.subject}".`;
  const middle = req.length === "long" ? "I have gone through the details and here is where things stand:" : "Here is where things stand:";
  const ask = req.instruction ? `${req.instruction.replace(/[.\s]+$/, "")}.` : req.length === "short" ? "" : "Let me know if anything else would help.";
  const sign = req.tone === "formal" ? "Kind regards,\nNoor Haddad" : "Best,\nNoor";
  const body = [greet, thanks, lines.length ? `${middle}\n\n${lines.map((l) => `- ${l}`).join("\n")}` : "", ask, sign].filter(Boolean).join("\n\n");
  return { body, factIds: used.map((f) => f.id) };
}

/** Stand-in for sending: takes the OutgoingEmail and waits a moment. */
export async function demoSend(): Promise<void> {
  await wait(700);
}
