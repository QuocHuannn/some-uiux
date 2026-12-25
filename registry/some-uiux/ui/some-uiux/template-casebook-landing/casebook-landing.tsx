"use client";
/** @registry name="template-casebook-landing" type="block" title="Analyst archive landing page" description="A paper-and-ink landing page for an analyst agent that keeps the record: an open dossier answers why a metric moved with three exhibits and a rollback waiting for your signature, the investigation replays step by step over a dotted warehouse chart, every claim in the filed answer opens the query behind it, a signature policy reads itself back, and the price is a monthly statement for the cases you file. Pixel-frayed edges between the bands. Light and dark." */

/**
 * CasebookLandingTemplate: the Docket landing. One concept: "every number has a paper trail". The page is an archive:
 * paper sheets in the light, an ink-dark evidence vault, a red band to close. One case is open at a time; picking an
 * archival case in the hero reopens the dossier, the vault, the outcomes and the filed answer on it, and the signature
 * given on the dossier is the same one the vault's third step asks for. All copy, the cases and their exhibits live in
 * CONFIG at the top. Light and dark palettes go through paletteCss; the vault stays ink in both. Nothing plays on first
 * render; under reduced motion and `?still=1` every change is instant.
 */
import { useId, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import type { Actor, Approval, ApprovalDecision } from "@/lib/some-uiux/types";
import { Odometer } from "@/lib/some-uiux/motion";
import { SiteHeader } from "@/components/ui/some-uiux/blocks/site/site-header";
import { wantsStill } from "@/components/ui/some-uiux/blocks/marketing/device-frame";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Marquee } from "@/components/ui/some-uiux/marquee/marquee";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { Switch } from "@/components/ui/some-uiux/switch";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { ditherRows, matchCase, money, readback, statementFor, FREE_CASES, type Level } from "./casebook-landing-utils";

/* ── Everything a buyer edits: brand and copy ── */

interface ToolCall {
  tool: string;
  kind: "sql" | "flag";
  room: string;
  title: string;
  secs: number;
  args: Record<string, unknown>;
  result: Record<string, unknown>;
}

interface CaseFile {
  id: string;
  chip: string;
  tag: string;
  opened: string;
  question: string;
  stat: string;
  keys: string[];
  exhibits: { value: string; text: string; src: string }[];
  ask: { title: string; detail: string; slide: string };
  steps: { title: string; text: string; at: string }[];
  chart: { title: string; source: string; x: string[]; v: number[]; hot: number[]; max: number; unit: string; tiles: { label: string; value: string; hot?: boolean }[] };
  diff: string;
  calls: ToolCall[];
  outcomes: { value: string; label: string; note: string }[];
  answer: (string | number)[];
}

export const CONFIG = {
  brand: "Docket",
  nav: [
    { label: "Evidence", href: "#evidence" },
    { label: "Exhibits", href: "#exhibits" },
    { label: "House rules", href: "#rules" },
    { label: "Pricing", href: "#pricing" },
  ],
  cta: "Open a case",
  hero: {
    eyebrow: "Docket · analyst agent · on the record",
    title: ["Every number", "has a", "paper trail."],
    lead: "An analyst agent that investigates metric swings across your warehouse, cites every SQL query it runs, and asks for your signature before rolling back a flag.",
    placeholder: "Ask why a metric moved…",
    next: "#0415",
    open: "Open case",
    archive: "Open archival cases",
    awaiting: "Action awaiting your signature",
  },
  trusted: { label: "Trusted by data teams at", names: ["Northwind", "Brightline", "Kestrel", "Juniper Labs", "Halyard", "Oakmont", "Tidewater", "Lantern"] },
  vault: { eyebrow: "01 / Evidence vault", title: ["Watch the", "investigation", "unfold."], side: "Step through the live warehouse trace, inspect the exact flag diff, and sign the rollback from the same record.", outcomes: "Recorded outcomes across sample cases" },
  record: { eyebrow: "02 / The record", title: "Every claim links to its exhibit.", lead: "The filed answer cites the exact warehouse queries and rollout logs behind every number. Click any citation to open its raw input and output." },
  rules: {
    eyebrow: "03 / House rules",
    title: "You decide what needs a signature.",
    lead: "Set each action once. Docket executes the first column autonomously, pauses for your signature on the second, and never touches the third.",
    actions: [
      { id: "read", label: "Read the warehouse", verb: "read the warehouse", level: "own" },
      { id: "chart", label: "Attach a chart to the case", verb: "attach a chart to the case", level: "own" },
      { id: "flag", label: "Change a feature flag", verb: "change a feature flag", level: "ask" },
      { id: "email", label: "Email affected customers", verb: "email affected customers", level: "ask" },
      { id: "delete", label: "Delete production data", verb: "delete production data", level: "never" },
    ] as { id: string; label: string; verb: string; level: Level }[],
  },
  price: {
    eyebrow: "04 / The ledger",
    title: "Pay for cases filed, not seats.",
    lead: `No seat licenses and no enterprise tiers. Your first ${FREE_CASES} cases every month are free; each filed investigation after that is one line on the receipt.`,
    addons: [
      { id: "archive", label: "Keep the archive 7 years", price: 40 },
      { id: "two", label: "Two signatures for rollbacks", price: 20 },
      { id: "region", label: "Dedicated warehouse region", price: 90 },
    ],
    cta: "Open your first case",
  },
  closing: { pill: `On the record · first ${FREE_CASES} cases free`, title: ["Put every decision", "on the record."], primary: "Open your first case" },
  footer: { links: ["Docs", "Security", "Changelog", "Terms"], note: "An analyst agent that keeps the record. Demo content." },
  cases: [
    {
      id: "0412",
      chip: "Why did checkout drop Tuesday?",
      tag: "Checkout conversion",
      opened: "Opened 09:12",
      question: "Why did checkout conversion drop on Tuesday?",
      stat: "−31% address step",
      keys: ["checkout", "conversion", "drop", "tuesday", "address", "cart", "funnel"],
      exhibits: [
        { value: "−31%", text: "Address step fell sharply while cart held at −1%", src: "warehouse.sql" },
        { value: "09:12", text: "new-address-form moved from 0% to 100% on Tuesday", src: "flags.history" },
        { value: "18%", text: "Valid UK and CA postcodes rejected by strict regex", src: "warehouse.sql" },
      ],
      ask: { title: "Roll back new-address-form to 0% traffic", detail: "$ flags rollout new-address-form --percent 0\nReason: rejects valid postcodes in 18% of checkout sessions since 09:12 Tue.", slide: "Slide to roll back new-address-form" },
      steps: [
        { title: "Query the warehouse", text: "Isolated the drop to the address step (−31%) across 1.4M checkout sessions.", at: "0:02 – 0:14" },
        { title: "Isolate the flag change", text: "Matched the 09:12 rollout of new-address-form to 4,182 postcode rejections.", at: "0:15 – 0:31" },
        { title: "Sign the rollback", text: "Prepared a zero-downtime flag rollback to 0%, awaiting your signature.", at: "0:34 – 0:52" },
      ],
      chart: { title: "Checkout conversion by day (%)", source: "prod.checkout_funnel_hourly · 1.4M rows · 142ms", x: ["Sat", "Sun", "Mon", "Tue", "Wed", "Now"], v: [3.5, 3.6, 3.4, 2.3, 2.4, 3.4], hot: [3, 4], max: 4, unit: "%", tiles: [{ label: "Baseline (Sat–Mon)", value: "3.5%" }, { label: "Tuesday drop", value: "2.3%", hot: true }, { label: "After rollback", value: "3.4%" }] },
      diff: "Rollout at 09:12 Tue lines up with the first postcode rejection at 09:13. Before it: 0 rejections in 7 days.",
      calls: [
        { tool: "warehouse.sql", kind: "sql", room: "Funnel", title: "Funnel conversion by step, Mon to Wed", secs: 7, args: { from: "2026-11-24", to: "2026-11-26", steps: ["cart", "address", "pay"] }, result: { address_step: "-31%", cart: "-1%", pay: "-2%" } },
        { tool: "flags.history", kind: "flag", room: "Flags", title: "Feature flags changed Tuesday morning", secs: 6, args: { since: "2026-11-25T00:00", env: "prod" }, result: { flag: "new-address-form", from: "0%", to: "100%", at: "09:12" } },
        { tool: "warehouse.sql", kind: "sql", room: "Errors", title: "Validation errors on new-address-form", secs: 8, args: { form: "new-address-form", field: "postcode" }, result: { rejected_sessions: "18%", top_countries: ["UK", "CA"] } },
        { tool: "flags.rollout", kind: "flag", room: "Flags", title: "Roll back new-address-form to 0%", secs: 5, args: { flag: "new-address-form", percent: 0 }, result: { status: "rolled_back", at: "0:52" } },
      ],
      outcomes: [
        { value: "3.4%", label: "Recovered conversion", note: "Restored within 40 minutes of rollback" },
        { value: "0:56", label: "Median root-cause time", note: "From first anomaly alert to signed fix" },
        { value: "100%", label: "Cited SQL exhibits", note: "Every claim backed by raw query output" },
      ],
      answer: ["The drop is the new address form. The address step fell 31% from Monday ", 1, ", immediately after ", "`new-address-form`", " moved from 0% to 100% at 09:12 Tuesday ", 2, ". It rejected valid postcodes in 18% of sessions ", 3, ". With your signature, the flag returned to 0% at 0:52 ", 4, " and conversion recovered to 3.4%."],
    },
    {
      id: "0413",
      chip: "Which plan churns most?",
      tag: "Plan retention",
      opened: "Opened Mon 14:40",
      question: "Which plan churns most after the first month?",
      stat: "14% starter churn",
      keys: ["plan", "churn", "cancel", "retention", "starter", "team", "seat"],
      exhibits: [
        { value: "14%", text: "Starter cancels within 90 days, over 3× the Team rate", src: "warehouse.sql" },
        { value: "62%", text: "Churned Starter accounts never invited a second teammate", src: "events.query" },
        { value: "4.0%", text: "Team accounts with 2+ seats hold steady past day 90", src: "warehouse.sql" },
      ],
      ask: { title: "Enable the day-3 teammate invite nudge for Starter", detail: "$ flags rollout starter-invite-day3 --percent 100\nReason: accounts inviting a teammate churn 3× less often in the first 90 days.", slide: "Slide to enable starter-invite-day3" },
      steps: [
        { title: "Query the warehouse", text: "Segmented 90-day cancellation cohorts across all 4 active billing plans.", at: "0:02 – 0:14" },
        { title: "Isolate the flag change", text: "Found Starter accounts lack the day-3 teammate invitation trigger.", at: "0:15 – 0:31" },
        { title: "Sign the rollout", text: "Prepared the starter-invite-day3 rollout for your approval.", at: "0:34 – 0:52" },
      ],
      chart: { title: "90-day churn by plan (%)", source: "prod.billing_cohorts · 38K accounts · 96ms", x: ["Free", "Starter", "Team", "Business", "Scale", "All"], v: [9.2, 14, 4, 3.1, 2.2, 7.4], hot: [1], max: 16, unit: "%", tiles: [{ label: "Team plan", value: "4.0%" }, { label: "Starter plan", value: "14%", hot: true }, { label: "All plans", value: "7.4%" }] },
      diff: "Retention split: Starter accounts that invite 1+ teammate by day 7 churn at 4.6% versus 18.2% for solo accounts.",
      calls: [
        { tool: "warehouse.sql", kind: "sql", room: "Billing", title: "90-day cancellations by plan", secs: 6, args: { window_days: 90, group_by: "plan" }, result: { starter: "14%", team: "4.0%", all: "7.4%" } },
        { tool: "warehouse.sql", kind: "sql", room: "Events", title: "Seat count among churned Starter accounts", secs: 8, args: { tier: "starter", status: "cancelled" }, result: { single_seat_share: "62%", multi_seat_churn: "4.6%" } },
        { tool: "flags.history", kind: "flag", room: "Flags", title: "Lifecycle invite flags on Starter", secs: 5, args: { area: "lifecycle" }, result: { "starter-invite-day3": "off", "team-invite-day3": "100%" } },
        { tool: "flags.rollout", kind: "flag", room: "Flags", title: "Enable starter-invite-day3 at 100%", secs: 4, args: { flag: "starter-invite-day3", percent: 100 }, result: { status: "enabled", at: "0:52" } },
      ],
      outcomes: [
        { value: "3.1×", label: "Churn gap, Starter vs Team", note: "Measured on 90-day cohorts since June" },
        { value: "0:41", label: "Median root-cause time", note: "From the question to a signed rollout" },
        { value: "4", label: "Cited SQL exhibits", note: "Each one opens its raw rows" },
      ],
      answer: ["Starter churns most: 14% of accounts cancel within 90 days ", 1, ", and most of them never had a second seat ", 2, ". Team has the invite nudge on day 3; Starter does not ", 3, ". With your signature, ", "`starter-invite-day3`", " goes to 100% ", 4, " and we re-check the cohort in 30 days."],
    },
    {
      id: "0414",
      chip: "Is onboarding v2 faster?",
      tag: "Onboarding",
      opened: "Opened Wed 10:05",
      question: "Is onboarding v2 faster to first value than v1?",
      stat: "−38% time to value",
      keys: ["onboarding", "faster", "v2", "signup", "activation", "time", "value"],
      exhibits: [
        { value: "−38%", text: "Median time to first report fell from 21 to 13 minutes", src: "warehouse.sql" },
        { value: "50/50", text: "onboarding-v2 split traffic evenly for 14 days", src: "flags.history" },
        { value: "+6.1%", text: "Day-7 activation is up, inside a ±1.2% interval", src: "warehouse.sql" },
      ],
      ask: { title: "Ship onboarding-v2 to 100% of new signups", detail: "$ flags rollout onboarding-v2 --percent 100\nReason: 38% faster to first report and +6.1% day-7 activation over 14 days.", slide: "Slide to ship onboarding-v2" },
      steps: [
        { title: "Query the warehouse", text: "Compared time to first report for 22,400 signups across both variants.", at: "0:02 – 0:14" },
        { title: "Isolate the flag change", text: "Confirmed the 50/50 split held and no other flag changed in the window.", at: "0:15 – 0:31" },
        { title: "Sign the rollout", text: "Prepared onboarding-v2 at 100% of new signups for your signature.", at: "0:34 – 0:52" },
      ],
      chart: { title: "Minutes to first report, by week", source: "prod.onboarding_events · 22.4K signups · 118ms", x: ["W1 v1", "W2 v1", "W1 v2", "W2 v2", "Now v1", "Now v2"], v: [21, 20, 14, 13, 21, 13], hot: [2, 3, 5], max: 24, unit: "m", tiles: [{ label: "v1 median", value: "21m" }, { label: "v2 median", value: "13m", hot: true }, { label: "Day-7 activation", value: "+6.1%" }] },
      diff: "Only onboarding-v2 changed between Nov 10 and Nov 24. The split held at 50.2% / 49.8%.",
      calls: [
        { tool: "warehouse.sql", kind: "sql", room: "Funnel", title: "Median minutes to first report by variant", secs: 7, args: { variant: ["v1", "v2"], window_days: 14 }, result: { v1: "21m", v2: "13m", change: "-38%" } },
        { tool: "flags.history", kind: "flag", room: "Flags", title: "Flags changed in the test window", secs: 5, args: { from: "2026-11-10", to: "2026-11-24" }, result: { changed: ["onboarding-v2"], split: "50.2/49.8" } },
        { tool: "warehouse.sql", kind: "sql", room: "Cohorts", title: "Day-7 activation by variant", secs: 9, args: { metric: "activated_d7" }, result: { lift: "+6.1%", interval: "±1.2%" } },
        { tool: "flags.rollout", kind: "flag", room: "Flags", title: "Ship onboarding-v2 to 100%", secs: 4, args: { flag: "onboarding-v2", percent: 100 }, result: { status: "shipped", at: "0:52" } },
      ],
      outcomes: [
        { value: "−38%", label: "Time to first report", note: "13 minutes against 21 on the old flow" },
        { value: "0:52", label: "Median root-cause time", note: "From the question to a signed rollout" },
        { value: "+6.1%", label: "Day-7 activation", note: "Inside a ±1.2% interval, 14 days" },
      ],
      answer: ["Yes. New signups on v2 reach their first report in 13 minutes against 21 ", 1, ". The split held 50/50 and nothing else changed in the window ", 2, ", and day-7 activation is up 6.1% ", 3, ". With your signature, ", "`onboarding-v2`", " ships to everyone ", 4, "."],
    },
  ] as CaseFile[],
};

/* ── Palette: archive paper and ink; dark = ink with a warmer red ── */

const LIGHT: PaletteVars = {
  "--background": "#f6f2eb",
  "--foreground": "#1d1815",
  "--card": "#fffdf9",
  "--card-foreground": "#1d1815",
  "--popover": "#fffdf9",
  "--popover-foreground": "#1d1815",
  "--muted": "#ece5da",
  "--muted-foreground": "#6b6259",
  "--border": "rgb(29 24 21 / 0.12)",
  "--input": "rgb(29 24 21 / 0.18)",
  "--secondary": "#ece5da",
  "--secondary-foreground": "#1d1815",
  "--accent": "#ece5da",
  "--accent-foreground": "#1d1815",
  "--primary": "#9f2a21",
  "--primary-foreground": "#ffffff",
  "--ring": "#9f2a21",
  "--cb-red": "#9f2a21",
  "--cb-sheet": "#efe8dc",
  "--cb-str": "#22643f",
};
const DARK: PaletteVars = {
  "--background": "#171311",
  "--foreground": "#f2ece4",
  "--card": "#1f1a17",
  "--card-foreground": "#f2ece4",
  "--popover": "#241e1b",
  "--popover-foreground": "#f2ece4",
  "--muted": "#2a2320",
  "--muted-foreground": "#a69c92",
  "--border": "rgb(255 245 235 / 0.1)",
  "--input": "rgb(255 245 235 / 0.16)",
  "--secondary": "#2a2320",
  "--secondary-foreground": "#f2ece4",
  "--accent": "#2a2320",
  "--accent-foreground": "#f2ece4",
  "--primary": "#e2665b",
  "--primary-foreground": "#1d1815",
  "--ring": "#e2665b",
  "--cb-red": "#e2665b",
  "--cb-sheet": "#231d1a",
  "--cb-str": "#7fcf9a",
};
const PALETTE_CSS = paletteCss("casebook-landing", LIGHT, DARK);

/** The vault is ink in both themes: its own dark tokens. */
const VAULT = "bg-(--cb-ink) text-[#f2ece4] [--cb-str:#7fcf9a] [--foreground:#f2ece4] [--muted-foreground:#a69c92] [--border:rgb(255_245_235/0.1)] [--card:#211b18] [--muted:#2a2320] [--primary:#e2665b] [--primary-foreground:#1d1815] [--su-accent:#e2665b] [--ring:#e2665b] [--popover:#241e1b] [--popover-foreground:#f2ece4] [--secondary:#2a2320] [--secondary-foreground:#f2ece4] [--accent:#2a2320] [--accent-foreground:#f2ece4] [--input:rgb(255_245_235/0.16)] [--card-foreground:#f2ece4]";
const SERIF = "font-[family-name:var(--cb-serif)]";
const MONO = "font-mono text-[11px] tracking-[0.14em] uppercase";
const SHEET = "rounded-[14px] border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_24px_48px_-24px_rgb(40_20_10/0.22)]";

const CSS = `@keyframes su-cb-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.su-cb-in { animation: su-cb-in var(--su-dur-slow, 280ms) var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)) both; }
@keyframes su-cb-grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
.su-cb-grow { transform-box: fill-box; transform-origin: bottom; animation: su-cb-grow 520ms var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)) both; }
@keyframes su-cb-stamp { 0% { opacity: 0; transform: scale(1.3) rotate(-8deg); } 100% { opacity: 1; transform: scale(1) rotate(-8deg); } }
.su-cb-stamp { animation: su-cb-stamp 260ms var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)) both; }
@keyframes su-cb-scan { 0%, 100% { opacity: .35; } 50% { opacity: 1; } }
.su-cb-scan { animation: su-cb-scan 1.6s ease-in-out infinite; }
[data-still] .su-cb-in, [data-still] .su-cb-grow, [data-still] .su-cb-stamp, [data-still] .su-cb-scan { animation: none; }
@media (prefers-reduced-motion: reduce) { .su-cb-in, .su-cb-grow, .su-cb-stamp, .su-cb-scan { animation: none; } }`;

const ANALYST: Actor[] = [{ id: "docket", type: "agent", label: "Docket Analyst" } as Actor];
const ASKED = Date.UTC(2026, 10, 25, 9, 40);

/* ── Small parts ── */

function Eyebrow({ children, className, tone = "red" }: { children: ReactNode; className?: string; tone?: "red" | "muted" }) {
  return <p className={cn(MONO, tone === "red" ? "text-(--cb-red)" : "text-muted-foreground", className)}>{children}</p>;
}

function Mark({ name }: { name: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-[22px] leading-none tracking-[-0.01em]", SERIF)}>
      <span aria-hidden className="size-2.5 bg-(--cb-red)" />
      {name}
    </span>
  );
}

/** A pixel-frayed edge: `top` colour above, `bottom` colour climbing up in stray pixels. */
function Fray({ top, bottom, seed = 7, className }: { top: string; bottom: string; seed?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const rows = ditherRows(12, 120, seed);
  const cell = 4;
  return (
    <svg aria-hidden className={cn("block h-[48px] w-full", className)} preserveAspectRatio="none" style={{ background: top }}>
      <defs>
        {rows.map((r, i) => (
          <pattern key={i} id={`${id}-${i}`} width={120 * cell} height={cell} patternUnits="userSpaceOnUse" y={i * cell}>
            {r.map((c) => (
              <rect key={c} x={c * cell} y={0} width={cell} height={cell} fill={bottom} />
            ))}
          </pattern>
        ))}
      </defs>
      {rows.map((_, i) => (
        <rect key={i} x="0" y={i * cell} width="100%" height={cell} fill={`url(#${id}-${i})`} />
      ))}
    </svg>
  );
}

function ToolGlyph({ kind }: { kind: ToolCall["kind"] }) {
  return kind === "sql" ? (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 flex-none text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.3">
      <ellipse cx="8" cy="4" rx="5" ry="2" />
      <path d="M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4M3 8c0 1.1 2.2 2 5 2s5-.9 5-2" />
    </svg>
  ) : (
    <span aria-hidden className="grid size-4 flex-none place-items-center rounded-[4px] bg-muted font-mono text-[9px] text-muted-foreground">
      F
    </span>
  );
}

function Check() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 flex-none text-[#2f9e6a]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

/** JSON as lines, keys and strings tinted. */
function JsonBlock({ value }: { value: unknown }) {
  const text = JSON.stringify(value, null, 2);
  return (
    <pre className="overflow-x-auto font-mono text-[12px] leading-[1.6]">
      {text.split("\n").map((line, i) => {
        const m = line.match(/^(\s*)("[^"]+")(: )?(.*)$/);
        if (!m) return <span key={i} className="block">{line}</span>;
        const [, pad, head, colon, rest] = m;
        const isKey = Boolean(colon);
        return (
          <span key={i} className="block">
            {pad}
            <span className={isKey ? "text-foreground" : "text-(--cb-str)"}>{head}</span>
            {colon}
            <span className={/^"/.test(rest) ? "text-(--cb-str)" : "text-foreground"}>{rest}</span>
          </span>
        );
      })}
    </pre>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text);
        setDone(true);
        window.setTimeout(() => setDone(false), 1400);
      }}
      className="inline-flex min-h-6 items-center gap-1.5 rounded-[6px] px-1.5 py-0.5 text-[12px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
    >
      <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.3">
        <rect x="5" y="5" width="8" height="8" rx="1.5" />
        <path d="M3 10V4.5A1.5 1.5 0 0 1 4.5 3H10" />
      </svg>
      {done ? "Copied" : "Copy"}
    </button>
  );
}

/** One tool call: a row that opens to its arguments and result. */
function CallRow({ n, call, open, onToggle, hot, id }: { n: number; call: ToolCall; open: boolean; onToggle: () => void; hot?: boolean; id?: string }) {
  const panel = useId();
  return (
    <li id={id} className={cn("border-b border-border last:border-b-0", hot && "bg-[color-mix(in_srgb,var(--cb-red)_6%,transparent)]")}>
      <button type="button" aria-expanded={open} aria-controls={panel} onClick={onToggle} className="grid w-full grid-cols-[28px_auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 text-left text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        <span className="font-mono text-[11px] text-(--cb-red)">{String(n).padStart(2, "0")}</span>
        <span className="flex items-center gap-2 font-mono text-[12px] text-muted-foreground">
          <ToolGlyph kind={call.kind} />
          <span className="hidden sm:inline">{call.tool}</span>
        </span>
        <span className="truncate">{call.title}</span>
        <span className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground tabular-nums">
          {call.secs.toFixed(1)}s
          <Check />
        </span>
      </button>
      {open && (
        <div id={panel} className="su-cb-in grid gap-3 px-4 pb-4 sm:pl-[60px]">
          <CallIo call={call} />
        </div>
      )}
    </li>
  );
}

function CallIo({ call }: { call: ToolCall }) {
  return (
    <>
      <div>
        <div className="flex items-center justify-between text-[12px] text-muted-foreground">
          Arguments
          <CopyButton text={JSON.stringify(call.args, null, 2)} />
        </div>
        <JsonBlock value={call.args} />
      </div>
      <div>
        <div className="flex items-center justify-between text-[12px] text-muted-foreground">
          Result
          <CopyButton text={JSON.stringify(call.result, null, 2)} />
        </div>
        <JsonBlock value={call.result} />
      </div>
    </>
  );
}

/* ── 01 The hero: the open dossier ── */

function Dossier({ c, decision, onDecide, anim }: { c: CaseFile; decision?: ApprovalDecision; onDecide: (d: ApprovalDecision) => void; anim: boolean }) {
  const ask: Approval = { id: `ask-${c.id}`, actor: "docket", title: c.ask.title, detail: c.ask.detail, requestedAt: ASKED, decision };
  return (
    <div className="relative pt-5">
      <div aria-hidden className="absolute inset-x-8 top-0 h-6 rounded-t-[12px] border border-border bg-(--cb-sheet)" />
      <div aria-hidden className="absolute inset-x-4 top-2.5 h-6 rounded-t-[12px] border border-border bg-(--cb-sheet) brightness-[1.02]" />
      <article aria-label={`Case ${c.id}`} className={cn("relative overflow-hidden", SHEET)}>
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-(--cb-sheet) px-5 py-3 sm:px-6">
          <p className="font-mono text-[10.5px] tracking-[0.14em] text-muted-foreground uppercase">
            <span className="font-semibold text-foreground">Case {c.id}</span>
            <span className="hidden sm:inline"> · {c.tag} · {c.opened}</span>
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] uppercase">
            <span aria-hidden className={cn("size-1.5 rounded-full", decision === "approved" ? "bg-[#2f9e6a]" : decision === "denied" ? "bg-muted-foreground" : "bg-[#e0892b]")} />
            {decision === "approved" ? "Signed" : decision === "denied" ? "Denied" : "Awaiting signature"}
          </span>
        </header>
        <div key={c.id} className={cn("px-5 pt-5 pb-5 sm:px-6", anim && "su-cb-in")}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
            <h2 className={cn("text-[24px] leading-[1.12] tracking-[-0.01em] sm:text-[28px]", SERIF)}>{c.question}</h2>
            <p className="font-mono text-[11px] font-semibold tracking-[0.08em] whitespace-nowrap text-(--cb-red) uppercase sm:pt-2">{c.stat}</p>
          </div>
          <table className="mt-4 w-full border-y border-border text-[13px]">
            <caption className="sr-only">Exhibits for case {c.id}</caption>
            <tbody>
              {c.exhibits.map((e, i) => (
                <tr key={i} className="border-b border-border last:border-b-0">
                  <th scope="row" className="w-[58px] py-2.5 text-left font-mono text-[10.5px] font-normal tracking-[0.1em] text-muted-foreground uppercase">
                    Exh. {String(i + 1).padStart(2, "0")}
                  </th>
                  <td className="w-[56px] py-2.5 font-mono text-[12px] font-semibold text-(--cb-red)">{e.value}</td>
                  <td className="py-2.5 pr-3">{e.text}</td>
                  <td className="hidden py-2.5 text-right font-mono text-[11px] text-muted-foreground sm:table-cell">{e.src}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Eyebrow tone="muted" className="mt-5 mb-2.5 text-[10px]">{CONFIG.hero.awaiting}</Eyebrow>
          <ApprovalPrompt approvals={[ask]} actors={ANALYST} history={1} live={false} now={ASKED + 26_000} onDecision={(_, d) => onDecide(d)} className="[&_pre]:text-[11.5px]" />
        </div>
      </article>
    </div>
  );
}

function Hero({ cases, active, onPick, decisions, onDecide, anim, filed, onAsk }: { cases: CaseFile[]; active: CaseFile; onPick: (id: string) => void; decisions: Record<string, ApprovalDecision>; onDecide: (id: string, d: ApprovalDecision) => void; anim: boolean; filed: string | null; onAsk: (q: string) => void }) {
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) onAsk(q.trim());
  };
  return (
    <section aria-labelledby="cb-hero" className="relative">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(circle,rgb(120_90_70/0.16)_1px,transparent_1.2px)] bg-[length:14px_14px] [mask-image:radial-gradient(60%_60%_at_30%_45%,black,transparent)] dark:bg-[radial-gradient(circle,rgb(255_235_220/0.08)_1px,transparent_1.2px)]" />
      <div className="relative mx-auto grid max-w-[1260px] gap-12 px-5 pt-14 pb-12 sm:px-8 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)] lg:gap-14 lg:pt-[72px]">
        <div>
          <Eyebrow tone="muted" className="flex items-center gap-2 text-[10.5px]">
            <span aria-hidden className="size-2 bg-(--cb-red)" />
            {CONFIG.hero.eyebrow}
          </Eyebrow>
          <h1 id="cb-hero" className={cn("mt-6 text-[52px] leading-[0.98] tracking-[-0.025em] sm:text-[72px] lg:text-[76px]", SERIF)}>
            {CONFIG.hero.title[0]}
            <br />
            {CONFIG.hero.title[1]}
            <br />
            <em className="text-(--cb-red)">{CONFIG.hero.title[2]}</em>
          </h1>
          <p className="mt-6 max-w-[46ch] text-[16px] leading-[1.6] text-muted-foreground">{CONFIG.hero.lead}</p>
          <form onSubmit={submit} className="mt-7 flex items-center gap-2 rounded-[12px] border border-border bg-card p-1.5 shadow-[0_8px_24px_-12px_rgb(40_20_10/0.18)]">
            <span className="rounded-[7px] bg-muted px-2 py-1 font-mono text-[11px] text-muted-foreground">{CONFIG.hero.next}</span>
            <label className="sr-only" htmlFor="cb-ask">
              Ask why a metric moved
            </label>
            <input id="cb-ask" value={q} onChange={(e) => setQ(e.target.value)} placeholder={CONFIG.hero.placeholder} className="min-w-0 flex-1 bg-transparent px-1 text-[14px] outline-none placeholder:text-muted-foreground" />
            <button type="submit" className={buttonClass("primary", "lg", false, "rounded-[9px]")}>
              {CONFIG.hero.open}
            </button>
          </form>
          {filed && (
            <p role="status" className={cn("mt-2 text-[12.5px] text-muted-foreground", anim && "su-cb-in")}>
              {filed}
            </p>
          )}
          <Eyebrow tone="muted" className="mt-6 text-[10px]">{CONFIG.hero.archive}</Eyebrow>
          <div role="radiogroup" aria-label="Archival cases" className="mt-2.5 flex flex-wrap gap-2">
            {cases.map((c) => {
              const on = c.id === active.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => onPick(c.id)}
                  className={cn("inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] outline-none transition-colors duration-(--su-dur-fast) focus-visible:ring-2 focus-visible:ring-ring", on ? "border-(--cb-red) bg-card text-foreground" : "border-border bg-card/60 text-muted-foreground hover:text-foreground")}
                >
                  <span aria-hidden className={cn("size-1.5 rounded-full", on ? "bg-(--cb-red)" : "bg-muted-foreground/50")} />
                  {c.chip}
                  <span className="font-mono text-[10.5px] text-muted-foreground">#{c.id}</span>
                </button>
              );
            })}
          </div>
        </div>
        <Dossier c={active} decision={decisions[active.id]} onDecide={(d) => onDecide(active.id, d)} anim={anim} />
      </div>
      <div className="mx-auto max-w-[1260px] px-5 sm:px-8">
        <div className="flex flex-col gap-3 border-t border-border py-7 sm:flex-row sm:items-center sm:gap-8">
          <Eyebrow tone="muted" className="flex-none text-[10px]">{CONFIG.trusted.label}</Eyebrow>
          <Marquee label={CONFIG.trusted.label} speed="slow" gap={48} controls="end" className="min-w-0 flex-1">
            {CONFIG.trusted.names.map((n) => (
              <span key={n} className={cn("inline-flex items-center gap-3 text-[21px] whitespace-nowrap text-foreground/75", SERIF)}>
                <span aria-hidden className="size-1.5 bg-(--cb-red)/70" />
                {n}
              </span>
            ))}
          </Marquee>
        </div>
      </div>
    </section>
  );
}

/* ── 02 The evidence vault ── */

/** The day bars as columns of dots, the flagged ones in red. */
function DotChart({ chart, anim }: { chart: CaseFile["chart"]; anim: boolean }) {
  const W = 560;
  const H = 230;
  const pad = { l: 34, r: 8, t: 10, b: 26 };
  const cw = (W - pad.l - pad.r) / chart.x.length;
  const ph = H - pad.t - pad.b;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * chart.max);
  const dot = 5.2;
  const cols = 8;
  const rowsMax = Math.floor(ph / dot);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${chart.title}: ${chart.x.map((x, i) => `${x} ${chart.v[i]}${chart.unit}`).join(", ")}`} className="h-auto w-full">
      {ticks.map((t) => {
        const y = pad.t + ph - (t / chart.max) * ph;
        return (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="rgb(255 245 235 / 0.1)" strokeDasharray="2 4" />
            <text x={pad.l - 8} y={y + 3} textAnchor="end" className="fill-[#a69c92] font-mono text-[9px]">
              {Math.round(t * 10) / 10}
              {chart.unit}
            </text>
          </g>
        );
      })}
      {chart.x.map((x, i) => {
        const hot = chart.hot.includes(i);
        const rows = Math.round((chart.v[i] / chart.max) * rowsMax);
        const x0 = pad.l + i * cw + (cw - cols * dot) / 2;
        return (
          <g key={`${x}-${i}`}>
            <g className={anim ? "su-cb-grow" : undefined} style={anim ? { animationDelay: `${i * 50}ms` } : undefined}>
              {Array.from({ length: rowsMax }, (_, r) =>
                Array.from({ length: cols }, (_, c) => {
                  const on = r < rows;
                  if (!on && !hot) return null;
                  return <circle key={`${r}-${c}`} cx={x0 + c * dot + dot / 2} cy={pad.t + ph - r * dot - dot / 2} r={on ? 1.6 : 1} fill={on ? (hot ? "#e2665b" : "#e8e1d8") : "rgb(226 102 91 / 0.14)"} />;
                }),
              )}
            </g>
            <text x={x0 + (cols * dot) / 2} y={H - 8} textAnchor="middle" className="fill-[#a69c92] text-[10px]">
              {x}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function SlideToCommit({ label, done, onCommit }: { label: string; done: boolean; onCommit: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);
  const drag = useRef<{ start: number; max: number } | null>(null);
  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (done || !track.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { start: e.clientX - x, max: track.current.clientWidth - 44 };
  };
  const move = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return;
    setX(Math.max(0, Math.min(drag.current.max, e.clientX - drag.current.start)));
  };
  const up = () => {
    if (!drag.current) return;
    const { max } = drag.current;
    drag.current = null;
    if (x > max * 0.86) {
      setX(max);
      onCommit();
    } else setX(0);
  };
  return (
    <div ref={track} className="relative flex h-11 w-full max-w-[440px] items-center overflow-hidden rounded-full border border-border bg-[#1a1513]">
      <span aria-hidden className="absolute inset-y-0 left-0 rounded-full bg-[#e2665b]/14" style={{ width: done ? "100%" : x + 44 }} />
      <span className="pointer-events-none relative w-full pl-12 text-center text-[13.5px] text-[#d8cfc5]">{done ? "Signed and stamped" : label}</span>
      <button
        type="button"
        aria-label={done ? "Signed" : `${label}. Press Enter to sign.`}
        disabled={done}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          drag.current = null;
          setX(0);
        }}
        onClick={(e) => {
          if (e.detail === 0) onCommit();
        }}
        className="absolute top-1 left-1 grid size-9 touch-none place-items-center rounded-full border border-border bg-[#2a2320] text-[#e2665b] outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default"
        // Signed, it rests at the end of the track: its own 36px and a 4px gap from the right edge.
        style={done ? { left: "calc(100% - 40px)" } : { transform: `translateX(${x}px)` }}
      >
        {done ? <Check /> : <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg>}
      </button>
    </div>
  );
}

function Vault({ c, step, onStep, decision, onDecide, anim, outcome, onOutcome, cases }: { c: CaseFile; step: number; onStep: (s: number) => void; decision?: ApprovalDecision; onDecide: (d: ApprovalDecision) => void; anim: boolean; outcome: string; onOutcome: (id: string) => void; cases: CaseFile[] }) {
  const [openCall, setOpenCall] = useState(1);
  const ask: Approval = { id: `ask-${c.id}`, actor: "docket", title: c.ask.title, detail: c.ask.detail, requestedAt: ASKED, decision };
  const status = ["Scanning warehouse partitions", "Cross-referencing flag commits", decision === "approved" ? "Signed by you" : "Awaiting operator signature"][step];
  const shown = cases.find((x) => x.id === outcome) ?? c;
  const panel = useId();
  return (
    <div className="mx-auto max-w-[1260px] px-5 sm:px-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
        <div>
          <Eyebrow className="text-[#e2665b]">{CONFIG.vault.eyebrow}</Eyebrow>
          <h2 id="cb-vault" className={cn("mt-5 text-[46px] leading-[1.0] tracking-[-0.02em] sm:text-[64px] lg:text-[68px]", SERIF)}>
            {CONFIG.vault.title[0]}
            <br />
            {CONFIG.vault.title[1]} <em className="text-[#e2665b]">{CONFIG.vault.title[2]}</em>
          </h2>
        </div>
        <div className="lg:pl-16">
          <Eyebrow tone="muted" className="text-[10px]">Active dossier · Case {c.id} · {c.tag}</Eyebrow>
          <p className="mt-3 max-w-[44ch] text-[15px] leading-[1.6] text-muted-foreground">{CONFIG.vault.side}</p>
        </div>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-[350px_minmax(0,1fr)] lg:gap-12">
        <div className="flex flex-col gap-3">
          <div role="tablist" aria-label="Investigation steps" aria-orientation="vertical" className="flex flex-col gap-3">
            {c.steps.map((s, i) => {
              const on = i === step;
              return (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  id={`${panel}-t${i}`}
                  aria-selected={on}
                  aria-controls={panel}
                  onClick={() => onStep(i)}
                  className={cn("relative rounded-[12px] border p-5 text-left outline-none transition-colors duration-(--su-dur-fast) focus-visible:ring-2 focus-visible:ring-ring", on ? "border-[#e2665b]/45 bg-[#2a201d]" : "border-border bg-[#1f1a17] hover:bg-[#241e1b]")}
                >
                  {on && <span aria-hidden className="absolute inset-y-3 left-0 w-[3px] rounded-r bg-[#e2665b]" />}
                  <span className="flex items-center justify-between font-mono text-[10.5px] tracking-[0.12em] uppercase">
                    <span className={on ? "text-[#e2665b]" : "text-muted-foreground"}>Step {String(i + 1).padStart(2, "0")}</span>
                    <span className="text-muted-foreground normal-case">{s.at}</span>
                  </span>
                  <span className="mt-2.5 block text-[16px] font-medium">{s.title}</span>
                  <span className="mt-1.5 block text-[13.5px] leading-[1.55] text-muted-foreground">{s.text}</span>
                </button>
              );
            })}
          </div>
          <p className="flex justify-between rounded-[12px] border border-border px-4 py-3 font-mono text-[10.5px] tracking-[0.14em] uppercase">
            <span className="text-muted-foreground">Run clock 0:56</span>
            <span className="text-[#e2665b]">{c.calls.length} verified exhibits</span>
          </p>
        </div>

        <div id={panel} role="tabpanel" aria-labelledby={`${panel}-t${step}`} className="min-w-0 overflow-hidden rounded-[16px] border border-border bg-[#1d1816] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)]">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5 sm:px-7">
            <p className="font-mono text-[10.5px] font-semibold tracking-[0.14em] text-[#e2665b] uppercase">
              {String(step + 1).padStart(2, "0")} · {c.steps[step].title}
            </p>
            <span className="inline-flex items-center gap-2.5 rounded-full border border-border bg-[#171311] py-1.5 pr-3.5 pl-2 text-[12.5px] text-[#d8cfc5]">
              <span aria-hidden className={cn("grid size-4 grid-cols-3 gap-px", step < 2 && decision !== "approved" && "su-cb-scan")}>
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className={cn("rounded-[1px]", i % 2 ? "bg-[#e2665b]/40" : "bg-[#e2665b]")} />
                ))}
              </span>
              {status}
            </span>
          </header>
          <div key={`${c.id}-${step}`} className={cn("p-5 sm:p-7", anim && "su-cb-in")}>
            {step === 0 && (
              <>
                <div className="rounded-[12px] border border-border bg-[#171311] p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[15px] font-medium">{c.chart.title}</h3>
                      <p className="mt-1 font-mono text-[11px] text-muted-foreground">{c.chart.source}</p>
                    </div>
                    <span className="rounded-full border border-[#e2665b]/40 bg-[#e2665b]/10 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] text-[#e2665b] uppercase">{c.stat}</span>
                  </div>
                  <div className="mt-4">
                    <DotChart chart={c.chart} anim={anim} />
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-3">
                  {c.chart.tiles.map((t) => (
                    <div key={t.label} className="rounded-[10px] border border-border bg-[#171311] px-3 py-3 sm:px-4">
                      <dt className="font-mono text-[9.5px] tracking-[0.12em] text-muted-foreground uppercase">{t.label}</dt>
                      <dd className={cn("mt-1.5 font-mono text-[17px] sm:text-[20px]", t.hot && "text-[#e2665b]")}>{t.value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
            {step === 1 && (
              <div className="flex flex-col gap-4">
                <p className="rounded-[12px] border border-[#e2665b]/35 bg-[#e2665b]/8 px-4 py-3.5 text-[14px] leading-[1.55]">
                  <span className="mr-2 font-mono text-[10.5px] font-semibold tracking-[0.12em] text-[#e2665b] uppercase">Diff match</span>
                  {c.diff}
                </p>
                {c.calls.slice(1, 3).map((call, i) => (
                  <div key={i} className="overflow-hidden rounded-[12px] border border-border bg-[#171311]">
                    <button type="button" aria-expanded={openCall === i + 1} onClick={() => setOpenCall(openCall === i + 1 ? -1 : i + 1)} className="flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 text-[14px]">
                          <span aria-hidden className="text-[#e2665b]">✳</span>
                          {call.room}
                          <span aria-hidden className="text-muted-foreground">→</span>
                          <ToolGlyph kind={call.kind} />
                          {call.tool}
                        </span>
                        <span className="mt-1 block text-[13px] text-muted-foreground">{call.title}</span>
                      </span>
                      <span className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                        {call.secs.toFixed(1)}s
                        <Check />
                      </span>
                    </button>
                    {openCall === i + 1 && (
                      <div className={cn("grid gap-3 border-t border-border px-4 py-3.5", anim && "su-cb-in")}>
                        <CallIo call={call} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {step === 2 && (
              <div className="flex flex-col gap-6">
                <div>
                  <Eyebrow tone="muted" className="mb-3 text-[10px]">Operator sign-off (synced with dossier above)</Eyebrow>
                  <ApprovalPrompt approvals={[ask]} actors={ANALYST} history={1} live={false} now={ASKED + 26_000} onDecision={(_, d) => onDecide(d)} />
                </div>
                <div className="rounded-[12px] border border-border bg-[#171311] p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <Eyebrow tone="muted" className="text-[10px]">Direct execution dispatch</Eyebrow>
                    <span className="font-mono text-[10.5px] tracking-[0.12em] text-[#e2665b] uppercase">Case {c.id}</span>
                  </div>
                  <div className="mt-3">
                    <SlideToCommit key={c.id} label={c.ask.slide} done={decision === "approved"} onCommit={() => onDecide("approved")} />
                  </div>
                  <p className="mt-2.5 text-[12.5px] text-muted-foreground">{decision === "approved" ? "Committed. The case is stamped approved on the record." : decision === "denied" ? "You denied it on the dossier. Slide to sign it after all." : "Slide to commit and stamp this case approved."}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-20 border-t border-border pt-9">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Eyebrow tone="muted" className="text-[10px]">{CONFIG.vault.outcomes}</Eyebrow>
          <div role="radiogroup" aria-label="Sample cases" className="flex flex-wrap gap-2">
            {cases.map((x) => (
              <button key={x.id} type="button" role="radio" aria-checked={x.id === shown.id} onClick={() => onOutcome(x.id)} className={cn("rounded-full border px-3 py-1.5 font-mono text-[10.5px] tracking-[0.12em] uppercase outline-none focus-visible:ring-2 focus-visible:ring-ring", x.id === shown.id ? "border-[#e2665b]/60 bg-[#e2665b]/12 text-[#f2ece4]" : "border-border text-muted-foreground hover:text-[#f2ece4]")}>
                Case {x.id} · {x.tag.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>
        <dl key={shown.id} className={cn("mt-8 grid gap-8 sm:grid-cols-3", anim && "su-cb-in")}>
          {shown.outcomes.map((o) => (
            <div key={o.label} className="border-l border-border pl-5 sm:pl-6">
              <dd className={cn("text-[48px] leading-none tracking-[-0.02em] sm:text-[56px]", SERIF)}>{o.value}</dd>
              <dt className="mt-3 text-[14px] font-medium">{o.label}</dt>
              <dd className="mt-1 text-[13px] text-muted-foreground">{o.note}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

/* ── 03 The record: the filed answer and its exhibits ── */

function Record({ c, anim }: { c: CaseFile; anim: boolean }) {
  const [open, setOpen] = useState(0);
  const listId = useId();
  const cite = (n: number) => {
    setOpen(n - 1);
    document.getElementById(`${listId}-${n - 1}`)?.scrollIntoView({ block: "nearest", behavior: wantsStill() ? "auto" : "smooth" });
  };
  const plain = c.answer.map((p) => (typeof p === "number" ? `[${p}]` : p.replace(/`/g, ""))).join("");
  return (
    <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
      <article aria-label={`Case ${c.id} filed answer`} className={cn("p-5 sm:p-6", SHEET)}>
        <div className="flex items-center justify-between">
          <Eyebrow tone="muted" className="text-[10px]">Case {c.id} · Filed answer</Eyebrow>
          <Eyebrow className="text-[10px]">{c.calls.length} exhibits</Eyebrow>
        </div>
        <h3 className="mt-6 text-[17px] font-semibold">{c.question}</h3>
        <p className="mt-3 text-[12.5px] text-muted-foreground">{c.calls.length} sources</p>
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {c.calls.slice(0, 3).map((call, i) => (
            <li key={i}>
              <button type="button" onClick={() => cite(i + 1)} className="h-full w-full rounded-[10px] border border-border p-3 text-left outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring">
                <span className="flex justify-between text-[11.5px] text-muted-foreground">
                  {call.tool}
                  <span>{i + 1}</span>
                </span>
                <span className="mt-1 block text-[13px] leading-snug font-medium">{call.title}</span>
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => cite(4)} className="flex h-full w-full items-end rounded-[10px] border border-border p-3 text-left text-[13px] outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring">
              +{c.calls.length - 3} more
            </button>
          </li>
        </ul>
        <p className="mt-5 text-[14.5px] leading-[1.75]">
          {c.answer.map((p, i) =>
            typeof p === "number" ? (
              <button key={i} type="button" aria-label={`Exhibit ${p}: ${c.calls[p - 1].title}`} aria-pressed={open === p - 1} onClick={() => cite(p)} className={cn("mx-0.5 inline-grid h-[18px] min-w-[18px] place-items-center rounded-[5px] px-1 align-[1px] font-mono text-[10.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring", open === p - 1 ? "bg-(--cb-red) text-primary-foreground" : "bg-muted text-foreground hover:bg-(--cb-red)/20")}>
                {p}
              </button>
            ) : p.startsWith("`") ? (
              <code key={i} className="rounded-[4px] bg-[#f6e7a8] px-1 font-mono text-[12.5px] text-[#3b2f05] dark:bg-[#4a3f17] dark:text-[#f6e7a8]">
                {p.slice(1, -1)}
              </code>
            ) : (
              <span key={i}>{p}</span>
            ),
          )}
        </p>
        <div className="mt-5 border-t border-border pt-3">
          <CopyButton text={plain} />
        </div>
      </article>
      <div>
        <Eyebrow tone="muted" className="mb-3 text-[10px]">Exhibits · click any citation [1]–[{c.calls.length}]</Eyebrow>
        <ol key={c.id} className={cn("overflow-hidden", SHEET, anim && "su-cb-in")}>
          {c.calls.map((call, i) => (
            <CallRow key={i} id={`${listId}-${i}`} n={i + 1} call={call} open={open === i} hot={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ── 04 House rules ── */

function Rules() {
  const [levels, setLevels] = useState<Record<string, Level>>(() => Object.fromEntries(CONFIG.rules.actions.map((a) => [a.id, a.level])));
  const asks = Object.values(levels).filter((l) => l === "ask").length;
  const opts = [
    { value: "own", label: "On its own" },
    { value: "ask", label: "Ask first" },
    { value: "never", label: "Never" },
  ];
  return (
    <div className={cn("mx-auto mt-12 max-w-[960px] overflow-hidden", SHEET)}>
      <div className="flex items-center justify-between border-b border-border px-5 py-3 sm:px-6">
        <Eyebrow tone="muted" className="text-[10px]">Signature policy · analyst agent</Eyebrow>
        <span className="rounded-full border border-(--cb-red)/40 px-2.5 py-0.5 font-mono text-[10.5px] text-(--cb-red)">
          {asks} action{asks === 1 ? "" : "s"} ask first
        </span>
      </div>
      <ul>
        {CONFIG.rules.actions.map((a) => (
          <li key={a.id} className="flex flex-col gap-2 border-b border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span className="text-[14px]">{a.label}</span>
            <SegmentedControl size="sm" aria-label={a.label} options={opts} value={levels[a.id]} onValueChange={(v) => setLevels((s) => ({ ...s, [a.id]: v as Level }))} className="self-start sm:self-auto" />
          </li>
        ))}
      </ul>
      <div className="bg-(--cb-sheet) px-5 py-4 sm:px-6">
        <Eyebrow tone="muted" className="text-[10px]">Live policy readback</Eyebrow>
        <p aria-live="polite" className="mt-2 text-[14px] leading-[1.6]">
          {readback(CONFIG.rules.actions, levels)}
        </p>
      </div>
    </div>
  );
}

/* ── 05 The ledger ── */

function Ledger() {
  const [cases, setCases] = useState(140);
  const [on, setOn] = useState<Record<string, boolean>>({ archive: true });
  const addons = CONFIG.price.addons.map((a) => ({ ...a, on: Boolean(on[a.id]) }));
  const { lines, total } = statementFor(cases, addons);
  return (
    <div className={cn("mx-auto mt-12 grid max-w-[900px] overflow-hidden md:grid-cols-2", SHEET)}>
      <div className="p-5 sm:p-7">
        <Slider
          label="Cases filed a month"
          min={0}
          max={400}
          step={10}
          value={cases}
          onValueChange={setCases}
          marks={[100, 200, 300]}
          formatValue={(v) => `${v} cases`}
          className="[&_output]:font-mono [&_output]:text-(--cb-red)"
        />
        <Eyebrow tone="muted" className="mt-8 border-b border-border pb-2.5 text-[10px]">Archive add-ons</Eyebrow>
        <ul>
          {addons.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-4 border-b border-border py-3.5">
              <span>
                <span className="block text-[14px]">{a.label}</span>
                <span className="font-mono text-[11px] text-muted-foreground">+${a.price} / month</span>
              </span>
              <Switch checked={a.on} onCheckedChange={(v) => setOn((s) => ({ ...s, [a.id]: v }))} aria-label={a.label} />
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col border-t border-border bg-(--cb-sheet) p-5 sm:p-7 md:border-t-0 md:border-l">
        <div className="flex items-center justify-between border-b-2 border-(--cb-red)/60 pb-2.5">
          <Eyebrow tone="muted" className="text-[10px] text-foreground">Monthly statement</Eyebrow>
          <Eyebrow className="text-[10px]">Ledger</Eyebrow>
        </div>
        <ul className="text-[13.5px]">
          {lines.map((l) => (
            <li key={l.label} className="flex justify-between border-b border-border py-3">
              <span>{l.label}</span>
              <span className="font-mono">{money(l.amount)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-8">
          <Eyebrow tone="muted" className="text-[10px]">Estimated monthly total</Eyebrow>
          <p className="mt-2 flex items-end justify-between">
            <span className={cn("text-[46px] leading-none tracking-[-0.02em]", SERIF)} aria-live="polite">
              $<Odometer value={total} format={(n) => Math.round(n).toLocaleString("en-US")} />
            </span>
            <span className="font-mono text-[10.5px] tracking-[0.1em] text-muted-foreground">USD / MO</span>
          </p>
          <p className="mt-2 text-[12.5px] text-muted-foreground">No seats. First {FREE_CASES} cases free every month.</p>
          <a href="#top" className={buttonClass("primary", "lg", false, "mt-5 w-full rounded-[9px]")}>
            {CONFIG.price.cta}
          </a>
        </div>
      </div>
    </div>
  );
}

/* ── The page ── */

function Head({ eyebrow, title, lead, id, center }: { eyebrow: string; title: string; lead: string; id: string; center?: boolean }) {
  return (
    <div className={cn(center && "mx-auto max-w-[760px] text-center")}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className={cn("mt-5 text-[40px] leading-[1.04] tracking-[-0.02em] sm:text-[56px]", SERIF, !center && "max-w-[17ch]")}>
        {title}
      </h2>
      <p className={cn("mt-4 text-[15px] leading-[1.6] text-muted-foreground", center ? "mx-auto max-w-[52ch]" : "max-w-[60ch]")}>{lead}</p>
    </div>
  );
}

const onMotionChange = (cb: () => void) => {
  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
};
/** Still for shots and reduced motion: `?still=1` or prefers-reduced-motion. False on the server and while hydrating, so the HTML matches. */
const useStill = () => useSyncExternalStore(onMotionChange, wantsStill, () => false);

export interface CasebookLandingTemplateProps {
  /** Product name in the header, the dossier, the copy and the footer. Default CONFIG.brand ("Docket"). */
  brand?: string;
  /** "auto" (default) follows the host page's theme; "light" or "dark" keeps one. The vault is ink in both. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

export function CasebookLandingTemplate({ brand = CONFIG.brand, theme = "auto", className }: CasebookLandingTemplateProps) {
  const cases = CONFIG.cases;
  const [active, setActive] = useState(cases[0].id);
  const [step, setStep] = useState(0);
  const [outcome, setOutcome] = useState(cases[0].id);
  const [decisions, setDecisions] = useState<Record<string, ApprovalDecision>>({});
  const [filed, setFiled] = useState<string | null>(null);
  const [moved, setMoved] = useState(false);
  const still = useStill();
  const anim = moved && !still;
  const c = cases.find((x) => x.id === active) ?? cases[0];
  const touch = () => setMoved(true);
  const pick = (id: string) => {
    touch();
    setActive(id);
    setOutcome(id);
    setStep(0);
  };
  const decide = (id: string, d: ApprovalDecision) => {
    touch();
    setDecisions((s) => ({ ...s, [id]: d }));
  };
  const ask = (q: string) => {
    const hit = matchCase(q, cases);
    if (hit) {
      pick(hit);
      setFiled(`Filed as ${CONFIG.hero.next}. It matches case ${hit} on the record, reopened below.`);
    } else {
      touch();
      setFiled(`Filed as ${CONFIG.hero.next}. ${brand} picks it up next; until then, here is the case on the desk.`);
    }
  };
  const replay = () => {
    pick(active);
    setDecisions((s) => {
      const next = { ...s };
      delete next[active];
      return next;
    });
    document.getElementById("evidence")?.scrollIntoView({ behavior: still ? "auto" : "smooth" });
  };
  const decision = decisions[c.id];
  return (
    <div
      data-palette="casebook-landing"
      data-theme={theme === "auto" ? undefined : theme}
      data-still={still || undefined}
      id="top"
      className={cn("relative isolate w-full overflow-x-clip bg-background font-[family-name:var(--cb-sans)] text-foreground", theme === "dark" && "dark", className)}
      style={{ "--cb-serif": "'Iowan Old Style', 'Charter', 'Source Serif Pro', ui-serif, Georgia, 'Times New Roman', serif", "--cb-sans": "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif", "--cb-ink": "#1b1614", "--su-accent": "var(--primary)" } as CSSProperties}
    >
      <style href="su-palette-casebook-landing" precedence="default">{PALETTE_CSS}</style>
      <style>{CSS}</style>
      <SiteHeader brand={<Mark name={brand} />} brandLabel={brand} nav={CONFIG.nav} cta={{ label: CONFIG.cta, href: "#pricing" }} />
      <main>
        <Hero cases={cases} active={c} onPick={pick} decisions={decisions} onDecide={decide} anim={anim} filed={filed} onAsk={ask} />

        <Fray top="var(--background)" bottom="var(--cb-ink)" seed={11} className="mt-6" />
        <section id="evidence" aria-labelledby="cb-vault" className={cn("py-20 lg:py-24", VAULT)}>
          <Vault
            c={c}
            cases={cases}
            step={step}
            onStep={(s) => {
              touch();
              setStep(s);
            }}
            decision={decision}
            onDecide={(d) => decide(c.id, d)}
            anim={anim}
            outcome={outcome}
            onOutcome={(id) => {
              touch();
              setOutcome(id);
            }}
          />
        </section>
        <Fray top="var(--cb-ink)" bottom="var(--background)" seed={23} />

        <section id="exhibits" aria-labelledby="cb-record" className="mx-auto max-w-[1260px] px-5 py-20 sm:px-8 lg:py-28">
          <Head id="cb-record" {...CONFIG.record} />
          <Record key={c.id} c={c} anim={anim} />
        </section>

        <section id="rules" aria-labelledby="cb-rules" className="mx-auto max-w-[1260px] px-5 pb-20 sm:px-8 lg:pb-28">
          <Head id="cb-rules" center {...CONFIG.rules} />
          <Rules />
        </section>

        <section id="pricing" aria-labelledby="cb-price" className="mx-auto max-w-[1260px] px-5 pb-24 sm:px-8 lg:pb-32">
          <Head id="cb-price" center {...CONFIG.price} />
          <Ledger />
        </section>
      </main>

      <Fray top="var(--background)" bottom="#a12b21" seed={41} />
      <div className="bg-[#a12b21] bg-[radial-gradient(circle,rgb(255_255_255/0.06)_1px,transparent_1.2px)] bg-[length:6px_6px] text-white">
        <section aria-labelledby="cb-close" className="mx-auto max-w-[1260px] px-5 py-20 text-center sm:px-8 lg:py-28">
          <p className="inline-block rounded-full border border-white/30 bg-white/10 px-3 py-1 font-mono text-[10.5px] tracking-[0.14em] uppercase">{CONFIG.closing.pill}</p>
          <h2 id="cb-close" className={cn("mt-7 text-[48px] leading-[0.98] tracking-[-0.02em] sm:text-[80px]", SERIF)}>
            {CONFIG.closing.title[0]}
            <br />
            <em>{CONFIG.closing.title[1]}</em>
          </h2>
          <p className="mx-auto mt-6 max-w-[56ch] text-[15px] leading-[1.6] text-white/85">
            Active dossier: Case {c.id} ({c.question}){decision === "approved" ? ", signed by you." : "."} Sign any case above or open your own investigation in seconds.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="#top" className="inline-flex h-10 items-center rounded-[9px] bg-white px-5 text-[14px] font-medium text-[#1d1815] outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#a12b21]">
              {CONFIG.closing.primary}
            </a>
            <button type="button" onClick={replay} className="inline-flex h-10 items-center rounded-[9px] bg-[#1d1815] px-5 text-[14px] font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#a12b21]">
              Replay Case {c.id}
            </button>
          </div>
        </section>
        <footer className="mx-auto flex max-w-[1260px] flex-col gap-3 border-t border-white/15 px-5 py-7 text-[13px] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <span className={cn("inline-flex items-center gap-2 text-[20px]", SERIF)}>
              <span aria-hidden className="size-2 bg-white" />
              {brand}
            </span>
            {CONFIG.footer.links.map((l) => (
              <a key={l} href="#" className="text-white/75 hover:text-white">
                {l}
              </a>
            ))}
          </div>
          <p className="text-white/75">{CONFIG.footer.note}</p>
        </footer>
      </div>
    </div>
  );
}

export default CasebookLandingTemplate;
