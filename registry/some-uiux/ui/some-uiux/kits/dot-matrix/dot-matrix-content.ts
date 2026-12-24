import type { FaqItem } from "../../blocks/marketing/faq-section";
import type { Feature } from "../../blocks/marketing/feature-grid";
import type { FooterLinkColumn } from "../../blocks/marketing/footer-parts";
import type { PricingPlan } from "../../blocks/marketing/pricing-plans-utils";
import type { NavEntry } from "../../blocks/site/site-header";
import type { QuickstartCommand, QuickstartSnippet } from "../../sdk-quickstart/sdk-quickstart";
import type { TerminalCommand } from "../../typewriter-terminal/typewriter-terminal-script";

/** The words and numbers of the Dot Matrix page, for a made-up scheduling API. Replace them with yours. */

export const NAV: NavEntry[] = [
  { label: "Quickstart", href: "#quickstart" },
  { label: "Load", href: "#load" },
  { label: "Pricing", href: "#pricing" },
  { label: "Limits", href: "#limits" },
];

/** What the board in the headline turns through. */
export const TIMES = ["EVERY HOUR", "MON 09:00", "1ST, NOON", "IN 5 MIN"];

export const INSTALL: QuickstartCommand[] = [
  { label: "npm", command: "npm install halfpast" },
  { label: "pnpm", command: "pnpm add halfpast" },
  { label: "pip", command: "pip install halfpast" },
];

/** On a line of its own, so no tool takes the sample for an import of this file. */
const TS_IMPORT = 'import { halfpast } from "halfpast";';

export const SNIPPETS: QuickstartSnippet[] = [
  {
    label: "TypeScript",
    language: "ts",
    code: `${TS_IMPORT}

await halfpast.schedule({
  name: "invoices",
  at: "Mon 09:00",
  zone: "Europe/Oslo",
  post: "https://shop.example/bill",
});`,
    output: `invoices  scheduled
next run  Mon 28 Dec, 09:00 Oslo`,
  },
  {
    label: "Python",
    language: "python",
    code: `import halfpast

halfpast.schedule(
    name="invoices",
    at="Mon 09:00",
    zone="Europe/Oslo",
    post="https://shop.example/bill",
)`,
    output: `invoices  scheduled
next run  Mon 28 Dec, 09:00 Oslo`,
  },
];

export const AGENT_PROMPT = `Add Halfpast to this project.
1. Install the halfpast package.
2. Find every cron job and timer.
3. Move each one to halfpast.schedule, with its time zone.
4. Run "halfpast next" and show me the list.`;

/* ── Load ── */

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`);

/** Runs an hour, in thousands: busy at midnight and at the start of the working day, quiet at weekends. */
const HOUR_LOAD = [25, 6, 7, 5, 4, 6, 11, 13, 17, 20, 12, 9, 15, 10, 8, 9, 8, 11, 9, 6, 5, 4, 5, 8];
const DAY_SHARE = [1, 0.94, 0.9, 0.93, 0.88, 0.42, 0.36];
export const LOAD = DAY_SHARE.map((share, d) => HOUR_LOAD.map((n, h) => Math.round((h === 0 ? n * Math.max(share, 0.8) : n * share) + ((d * 5 + h * 3) % 4) * share) * 1000));

/** The same week for a phone: the busier hour of every two, so midnight stays the peak it is. */
export const HOURS_BY_TWO = HOURS.filter((_, h) => h % 2 === 0);
export const LOAD_BY_TWO = LOAD.map((day) => HOURS_BY_TWO.map((_, i) => Math.max(day[2 * i] ?? 0, day[2 * i + 1] ?? 0)));

/* ── A failed run ── */

export const SESSION: TerminalCommand[] = [
  { input: "halfpast next", output: ["invoices     Mon 09:00  Oslo", "backup       every hour :30", "clean-carts  daily 02:00"], rest: 0.9 },
  { input: "halfpast runs backup --last 3", output: ["16:30  200  1.2 s", "15:30  200  1.1 s, second try", "14:30  200  1.3 s"], rest: 0.9 },
  { input: "halfpast pause clean-carts", output: ["clean-carts is paused. Nothing is queued."] },
];

export const EVENT = `{
  "event": "job.failed",
  "job": "backup",
  "due": "2026-12-23T15:30:00Z",
  "started": "2026-12-23T15:30:00Z",
  "region": "Frankfurt",
  "answered": 503,
  "tookMs": 812,
  "try": 1,
  "of": 5,
  "nextTry": "2026-12-23T15:30:30Z"
}`;

/* ── The rest ── */

export const FEATURES: Feature[] = [
  { title: "Time zones, done right", text: "09:00 in Oslo stays 09:00 when the clocks change, and never runs twice." },
  { title: "Five tries, then a call", text: "A failed run waits 30 seconds, then longer each time. After five you hear from us." },
  { title: "Nothing to host", text: "We call your URL. No worker, no queue and no server that must stay awake." },
  { title: "Signed requests", text: "Each call carries a signature, so your endpoint knows who is knocking." },
  { title: "Catch-up, if you want it", text: "Your site was down at 02:00? Choose whether the run is skipped or made up." },
  { title: "Every run on record", text: "When it was due, when it started, and what your server answered. Kept for up to 90 days." },
];

export const PLANS: PricingPlan[] = [
  { id: "hobby", name: "Hobby", description: "For a side project", price: { amount: "$0", per: "a month" }, cta: { label: "Get an API key", href: "#start", variant: "secondary" }, features: [{ label: "10,000 runs" }, { label: "Once a minute at most" }, { label: "7 days of history" }] },
  { id: "team", name: "Team", description: "For a product with customers", badge: "Most teams", featured: true, price: { amount: "$19", per: "a month" }, cta: { label: "Get an API key", href: "#start" }, features: [{ label: "1 million runs" }, { label: "Once a second at most" }, { label: "90 days of history" }, { label: "Calls when a job fails" }] },
  { id: "volume", name: "Volume", description: "For a lot of schedules", price: { amount: "$8", per: "per extra million runs" }, cta: { label: "Talk to us", href: "#talk", variant: "secondary" }, features: [{ label: "Everything in Team" }, { label: "Your own region" }, { label: "Up to 4,000 runs a second" }] },
];

export const QUESTIONS: FaqItem[] = [
  { question: "How late can a run start?", answer: "Half of them start within 40 ms of their time and 99% within 400 ms. The dashboard shows it for every run." },
  { question: "What if my endpoint is slow?", answer: "A run may take up to 15 minutes. Answer 202 if you need longer, and tell us when you are done." },
  { question: "Which regions do you call from?", answer: "Frankfurt, Virginia and Singapore. You choose one per job; the other two take over if it fails." },
  { question: "What do you keep?", answer: "The time, the status and the first 4 KB of the answer. Never the body you send us." },
];

export const FOOTER: FooterLinkColumn[] = [
  { title: "Build", links: [{ label: "Quickstart", href: "#quickstart" }, { label: "API", href: "#api" }, { label: "Libraries", href: "#libraries" }] },
  { title: "Know", links: [{ label: "Pricing", href: "#pricing" }, { label: "Limits", href: "#limits" }, { label: "Changes", href: "#changes" }] },
];
