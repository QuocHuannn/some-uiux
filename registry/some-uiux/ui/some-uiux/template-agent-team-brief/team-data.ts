/** Types and the demo team of the Agent Team Brief: one made-up team after one night. */

export type BotState = "working" | "idle" | "cap";

export interface TeamBot {
  id: string;
  name: string;
  state: BotState;
  /** The line under the name. */
  note: string;
  /** Spent this period (USD). */
  spend: number;
  /** Face colour (hex). */
  hue: string;
  /** Agents on trial: read-only with a cap. */
  trial?: { day: number; of: number; cap: number };
}

export interface DecisionStat {
  label: string;
  value: string;
  sub?: string;
  /** A small warning line under the value. */
  flag?: string;
  /** Bars, oldest first; the last is drawn dark. */
  series?: number[];
  seriesLabel?: string;
}

export type Choice = "yes" | "no" | "later";

export interface Decision {
  id: string;
  /** Bot asking. */
  bot: string;
  title: string;
  tag?: { label: string; tone: "info" | "warning" };
  /** Who made or sent this bot, and when. */
  by?: { bot: string; note: string };
  body: string;
  stat?: DecisionStat;
  /** Labels of the two answers. */
  yes: string;
  no: string;
  /** The gap this decision unblocks, if any. */
  gap?: string;
}

export type Rung = "Reuse" | "Install" | "Build" | "Hire";
export type RungState = "skipped" | "active" | "needs" | "done" | "pending";

export interface Gap {
  id: string;
  title: string;
  /** The state line beside the ladder. */
  status: string;
  tone: "active" | "needs" | "done";
  rungs: { rung: Rung; state: RungState; text: string }[];
}

export const DEMO_BOTS: TeamBot[] = [
  { id: "steward", name: "Steward", state: "working", note: "Coordinator · built 2 bots this month", spend: 0.31, hue: "#dde3ee" },
  { id: "sorter", name: "Inbox Sorter", state: "idle", note: "Sorted 48 emails, 3 left for you", spend: 0.15, hue: "#cfeeea" },
  { id: "scout", name: "Research Scout", state: "cap", note: "2 briefs ready, 1 waiting on its cap", spend: 0.38, hue: "#e2dcf7" },
  { id: "clerk", name: "Receipt Clerk", state: "working", note: "Filed 9 receipts last night", spend: 0.41, hue: "#f6e3c8", trial: { day: 1, of: 7, cap: 2 } },
  { id: "scribe", name: "Standup Scribe", state: "idle", note: "Wrote Monday's standup", spend: 0.12, hue: "#f8d9e0", trial: { day: 4, of: 7, cap: 2 } },
];

export const DEMO_DECISIONS: Decision[] = [
  {
    id: "keep-clerk",
    bot: "clerk",
    title: "Hi, I'm Receipt Clerk",
    tag: { label: "New bot", tone: "info" },
    by: { bot: "steward", note: "built this bot 6 days ago" },
    body: "You forwarded 23 receipts to accounting in October, so Steward built me to file them every night. Last night I filed 9 and flagged one I could not read.",
    stat: { label: "Filed last night", value: "9 receipts", sub: "$2,318.40", flag: "1 flagged: photo too blurry to read", series: [3, 5, 4, 6, 2, 7, 9], seriesLabel: "Last 7 nights" },
    yes: "Keep me",
    no: "Retire me",
  },
  {
    id: "install-reader",
    bot: "scout",
    title: "Install a contract reader?",
    tag: { label: "Gap", tone: "warning" },
    by: { bot: "steward", note: "nothing on the team reads scans" },
    body: "Three contracts came in as scans this week. Contract Reader can read them; it wants read access to the Contracts folder and nothing else.",
    yes: "Install",
    no: "Not now",
    gap: "contracts",
  },
  {
    id: "reuse-scribe",
    bot: "scribe",
    title: "Let Standup Scribe post the weekly update?",
    tag: { label: "Gap", tone: "warning" },
    body: "Standup Scribe already writes Monday's standup. It can post the weekly update to #team too, under its own name.",
    yes: "Let it post",
    no: "I'll post it",
    gap: "update",
  },
  {
    id: "scout-cap",
    bot: "scout",
    title: "Raise my cap for tonight?",
    body: "One brief is waiting because I hit my $0.50 cap. Finishing it needs about $0.20 more.",
    yes: "Raise to $1",
    no: "Keep $0.50",
  },
];

export const DEMO_GAPS: Gap[] = [
  {
    id: "memos",
    title: "Turn voice memos into notes",
    status: "Building",
    tone: "active",
    rungs: [
      { rung: "Reuse", state: "skipped", text: "Nothing on the team does this yet" },
      { rung: "Install", state: "skipped", text: "Found one tool; it wanted your whole mic history" },
      { rung: "Build", state: "active", text: "Writing a transcriber in a sandbox · 2 of 3 tests pass" },
      { rung: "Hire", state: "pending", text: "Only if building fails" },
    ],
  },
  {
    id: "contracts",
    title: "Read scanned contracts",
    status: "Needs you",
    tone: "needs",
    rungs: [
      { rung: "Reuse", state: "skipped", text: "No bot on the team reads scans" },
      { rung: "Install", state: "needs", text: "Contract Reader wants read access to Contracts" },
      { rung: "Build", state: "pending", text: "Only if you say no to the install" },
      { rung: "Hire", state: "pending", text: "Only if building fails" },
    ],
  },
  {
    id: "update",
    title: "Post the weekly update",
    status: "Needs you",
    tone: "needs",
    rungs: [
      { rung: "Reuse", state: "needs", text: "Standup Scribe can post it to #team" },
      { rung: "Install", state: "pending", text: "Not needed if Scribe can post" },
      { rung: "Build", state: "pending", text: "Not needed yet" },
      { rung: "Hire", state: "pending", text: "Not needed yet" },
    ],
  },
  {
    id: "receipts",
    title: "File receipts to the ledger",
    status: "Hired a bot",
    tone: "done",
    rungs: [
      { rung: "Reuse", state: "skipped", text: "Inbox Sorter only moves emails" },
      { rung: "Install", state: "skipped", text: "Ledger apps wanted the bank login" },
      { rung: "Build", state: "skipped", text: "Too many receipt layouts for a script" },
      { rung: "Hire", state: "done", text: "Steward built Receipt Clerk, on trial for 7 days" },
    ],
  },
  {
    id: "threads",
    title: "Summarise long threads",
    status: "Reused a tool",
    tone: "done",
    rungs: [
      { rung: "Reuse", state: "done", text: "Research Scout already summarises; it now takes threads" },
      { rung: "Install", state: "pending", text: "Not needed" },
      { rung: "Build", state: "pending", text: "Not needed" },
      { rung: "Hire", state: "pending", text: "Not needed" },
    ],
  },
];
