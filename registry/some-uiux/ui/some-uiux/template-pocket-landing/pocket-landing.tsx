"use client";
/** @registry name="template-pocket-landing" type="block" title="Phone app landing page" description="A landing page for a phone app that replaces the dashboard tabs you keep open: close a tab in the hero and it lands as a widget on the phone, a slide rail shows what stays in your pocket, an accordion opens each widget full screen, the lock screen shows only what you closed with quiet hours, a bedside stand dims to red and asks only what is over your limit, and the last browser tab closes on the price. Light and dark." */

/**
 * PocketLandingTemplate: the Lull landing. One concept: "close the dashboard". The page starts with a browser tab
 * left open above three phones; closing it lands it on the home screen as a widget. Every tab closed carries through
 * the page: the chips on the first slide, the notes on the lock screen, the count on the last browser window. The one
 * request over the limit (a refund) is the same request in the slide rail, the approvals widget, the lock screen and on
 * the night stand: answer it anywhere and it is answered everywhere. All copy and numbers live in CONFIG at the top.
 * Light and dark go through paletteCss; the night section is black in both. Nothing plays on first render; under
 * reduced motion and `?still=1` the slides do not advance on their own and every change is instant.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import type { Actor, Approval, ApprovalDecision } from "@/lib/some-uiux/types";
import { SiteHeader } from "@/components/ui/some-uiux/blocks/site/site-header";
import { wantsStill } from "@/components/ui/some-uiux/blocks/marketing/device-frame";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Switch } from "@/components/ui/some-uiux/switch";
import { listOf, notesFor, sparkPath, wakeCounts, type LockNote } from "./pocket-landing-utils";

/* ── Everything a buyer edits: brand, numbers and copy ── */

export const CONFIG = {
  brand: "Lull",
  nav: [
    { label: "In your pocket", href: "#pocket" },
    { label: "Open one up", href: "#open" },
    { label: "At night", href: "#night" },
    { label: "Price", href: "#price" },
  ],
  cta: "Get the app",
  hero: { title: ["Close the", "dashboard"], lead: "Your agents and revenue on one phone. Close a tab and watch where it lands.", see: "See it work" },
  /** Tabs still open in the hero, closed one by one. The first three are closed before the page starts. */
  tabs: [
    { id: "payouts", label: "Payouts" },
    { id: "errors", label: "Error log" },
  ],
  closedAtStart: [
    { id: "runs", label: "Agent runs" },
    { id: "revenue", label: "Revenue" },
    { id: "refunds", label: "Refunds" },
  ],
  revenue: { total: "$4,812", change: "+6.2% on last Tuesday", short: "+6.2% today", line: [12, 14, 13, 18, 17, 22, 21, 27, 26, 31, 34, 33, 39], split: [["Plans", "$3,140"], ["Add-ons", "$1,212"], ["One-off", "$460"]] as [string, string][] },
  runs: [
    { name: "Refund agent", note: "step 4 of 6", live: true },
    { name: "Invoice chaser", note: "12 of 40", live: true },
    { name: "Payout checker", note: "needs you", live: false },
  ],
  run: { name: "Refund agent", live: "live for 3m 12s", steps: ["Read the ticket", "Match the order", "Check payouts", "Draft $412 refund", "Ask you", "Reply"], at: 3 },
  refunds: {
    total: "$1,206",
    note: "9 sent, 1 waiting",
    rows: [["A-20931", "$412.00", "needs you"], ["A-20917", "$38.00", "sent"], ["A-20902", "$129.00", "sent"], ["A-20888", "$64.50", "sent"], ["A-20861", "$210.00", "sent"], ["A-20840", "$22.00", "sent"]] as [string, string, string][],
  },
  payout: { total: "$18,400", when: "Friday" },
  errors: { rate: "0.6%", note: "at checkout, under your 1% line" },
  ask: { agent: "Refund agent", title: "Refund $412.00 to order A-20931", detail: "Charged twice at 23:58.\nOver the $250 it may send alone." },
  earlier: [
    ["Payout $18,400 on Friday", "approved 14:02"],
    ["Refund $310 to A-20790", "approved 11:47"],
    ["Pause invoice chaser", "denied 09:15"],
  ] as [string, string][],
  pocket: {
    eyebrow: "In your pocket",
    title: "What stays in your pocket",
    slides: [
      { id: "widgets", title: "Every tab you close becomes a widget you can glance at.", text: "" },
      { id: "request", title: "A request finds you, not a tab.", text: "Over the limit you set, the agent asks. Under it, it does the work and tells you after." },
      { id: "run", title: "Tap a widget and the run opens, step by step.", text: "Each agent shows its step, how long it has run and the one thing it is waiting on." },
    ],
  },
  open: {
    eyebrow: "One widget, opened",
    title: "Open one up",
    items: [
      { id: "runs", label: "Agent runs", text: "Every agent with its step and how long it has run. The one that needs you sits on top.", big: "3 live", sub: "1 needs you", why: "Agent runs" },
      { id: "revenue", label: "Revenue", text: "Today against last Tuesday, by the hour, split into plans, add-ons and one-off sales.", big: "$4,812", sub: "+6.2% on last Tuesday", why: "Revenue" },
      { id: "refunds", label: "Refunds", text: "Every refund the agent drafts, with the order and the reason. Anything over $250 waits for you.", big: "$1,206", sub: "9 sent, 1 waiting", why: "Refunds queue" },
      { id: "approvals", label: "Approvals", text: "Anything over the limit you set waits here for one tap, with what the agent wants and why.", big: "1 waiting", sub: "$412.00 to order A-20931", why: "Approvals" },
    ],
    cards: [
      { id: "runs", strong: "Runs.", text: "Every agent, its step and its time, live." },
      { id: "revenue", strong: "Revenue.", text: "Today against last Tuesday, by the hour." },
      { id: "approvals", strong: "Approvals.", text: "Anything over your limit waits for one tap." },
    ],
  },
  lock: {
    eyebrow: "On the lock screen",
    title: ["Only what", "you closed"],
    lead: "Each tab you closed can send a note here, and nothing else can. Tap one to open it, or swipe it sideways.",
    quiet: "From 22:00 only what is over a limit lights the phone. The rest waits for the morning.",
    date: "Tuesday 1 December",
    notes: [
      { id: "n-rev", tab: "revenue", title: "Revenue", at: "18:12", text: "$4,812 so far, up 6.2% on last Tuesday." },
      { id: "n-err", tab: "errors", title: "Errors", at: "18:26", text: "0.6% at checkout, under your 1% line." },
      { id: "n-runs", tab: "runs", title: "Agent runs", at: "18:38", text: "Refund agent is on step 4 of 6." },
      { id: "n-pay", tab: "payouts", title: "Payouts", at: "18:41", text: "Bank details changed. $18,400 is held.", asks: true },
      { id: "n-ref", tab: "refunds", title: "Refund agent", at: "18:43", text: "Wants to refund $412.00 to order A-20931.", asks: true },
    ] as LockNote[],
  },
  night: {
    eyebrow: "At night",
    title: ["Quiet until", "it matters"],
    lead: "On its stand at night, Lull dims to red and stays dark. Only a request over your limit lights it.",
    day: { label: "By day.", text: "The clock and the last number you closed, big enough to read across the desk." },
    dark: { label: "By night.", text: "Red, dim, silent. The one request over your limit asks, and you answer it from the pillow." },
  },
  closing: { title: "Nothing left to keep open", text: ["Lull is $4 a month for one person and every agent they run.", "The first month is on us."], back: "Back to the tabs" },
  footer: { links: ["Privacy", "Terms", "Status", "Changelog"], note: "A phone app for your agents and revenue. Demo content." },
};

/* ── Palette: paper white, mint-grey screens and one teal; dark = graphite ── */

const LIGHT: PaletteVars = {
  "--background": "#f3f3ef",
  "--foreground": "#141514",
  "--card": "#ffffff",
  "--card-foreground": "#141514",
  "--popover": "#ffffff",
  "--popover-foreground": "#141514",
  "--muted": "#e5e8e3",
  "--muted-foreground": "#575b56",
  "--border": "rgb(20 21 20 / 0.1)",
  "--input": "rgb(20 21 20 / 0.16)",
  "--secondary": "#e5e8e3",
  "--secondary-foreground": "#141514",
  "--accent": "#e5e8e3",
  "--accent-foreground": "#141514",
  "--primary": "#141514",
  "--primary-foreground": "#ffffff",
  "--ring": "#0b7568",
  "--lu-teal": "#0b7568",
  "--lu-slide": "#0f6b5e",
  "--lu-screen": "#e1e5e0",
  "--lu-panel": "#e3e6e1",
  "--lu-white": "#ffffff",
};
const DARK: PaletteVars = {
  "--background": "#121413",
  "--foreground": "#f0f1ee",
  "--card": "#1b1e1d",
  "--card-foreground": "#f0f1ee",
  "--popover": "#202322",
  "--popover-foreground": "#f0f1ee",
  "--muted": "#252928",
  "--muted-foreground": "#9fa5a1",
  "--border": "rgb(255 255 255 / 0.09)",
  "--input": "rgb(255 255 255 / 0.15)",
  "--secondary": "#252928",
  "--secondary-foreground": "#f0f1ee",
  "--accent": "#252928",
  "--accent-foreground": "#f0f1ee",
  "--primary": "#f0f1ee",
  "--primary-foreground": "#121413",
  "--ring": "#2dd4b8",
  "--lu-teal": "#2dd4b8",
  "--lu-slide": "#0d6a5d",
  "--lu-screen": "#191c1b",
  "--lu-panel": "#1c1f1e",
  "--lu-white": "#262a29",
};
const PALETTE_CSS = paletteCss("pocket-landing", LIGHT, DARK);

const DISPLAY = "font-bold tracking-[-0.055em]";
const TILE = "rounded-[18px] bg-(--lu-white) p-3.5";
const PILL_DARK = "inline-flex h-10 items-center rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
const PILL_LIGHT = "inline-flex h-10 items-center rounded-full border border-border bg-card px-5 text-[14px] font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const CSS = `@keyframes su-lu-land { 0% { opacity: 0; transform: translateY(-14px) scale(.94); } 100% { opacity: 1; transform: none; } }
.su-lu-land { animation: su-lu-land var(--su-dur-slow, 320ms) var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)) both; }
@keyframes su-lu-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.su-lu-in { animation: su-lu-in var(--su-dur-slow, 280ms) var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)) both; }
@keyframes su-lu-pulse { 50% { opacity: .35; } }
.su-lu-pulse { animation: su-lu-pulse 1.8s ease-in-out infinite; }
[data-still] .su-lu-land, [data-still] .su-lu-in, [data-still] .su-lu-pulse { animation: none; }
@media (prefers-reduced-motion: reduce) { .su-lu-land, .su-lu-in, .su-lu-pulse { animation: none; } }`;

const AGENT: Actor[] = [{ id: "refund", type: "agent", label: CONFIG.ask.agent } as Actor];
const ASKED = Date.UTC(2026, 11, 1, 18, 43);

/* ── Small parts ── */

function Mark({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("text-[19px] font-bold tracking-[-0.04em]", className)}>
      {name}
      <span className="text-(--lu-teal)">.</span>
    </span>
  );
}

function Glyph({ kind, className }: { kind: string; className?: string }) {
  const d: Record<string, ReactNode> = {
    runs: <path d="M5 4l7 4-7 4z" fill="currentColor" stroke="none" />,
    revenue: <path d="M2.5 11l3.5-3.5 2.5 2 5-5.5M10 4h3.5v3.5" />,
    refunds: <path d="M5 4.5 2.5 7 5 9.5M2.5 7h7a3.5 3.5 0 0 1 0 7H8" />,
    payouts: <path d="M8 13V3M4 7l4-4 4 4" />,
    errors: <path d="M8 2.5 14 13H2zM8 7v2.5M8 11.2v.3" />,
    approvals: <path d="M3 8.5l3 3 7-7" />,
  };
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn("size-3.5", className)} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {d[kind]}
    </svg>
  );
}

function Spark({ values, className }: { values: readonly number[]; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 30" preserveAspectRatio="none" className={cn("h-7 w-full", className)}>
      <path d={sparkPath(values, 100, 30)} fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

/** A phone drawn in CSS: bezel, island and status bar. The screen scrolls nothing; it is cropped by its parent. */
function Phone({ time = "18:40", island, children, className, screenClassName }: { time?: string; island?: ReactNode; children: ReactNode; className?: string; screenClassName?: string }) {
  return (
    <div className={cn("relative rounded-[46px] bg-[#0c0d0c] p-[7px] shadow-[0_30px_60px_-24px_rgb(0_0_0/0.45),inset_0_0_0_1.5px_rgb(255_255_255/0.08)]", className)}>
      <div className={cn("relative h-full overflow-hidden rounded-[39px] bg-(--lu-screen) text-foreground", screenClassName)}>
        <div className="relative z-10 flex h-[46px] items-center justify-between px-6 pt-1 text-[12.5px] font-semibold tabular-nums">
          <span>{time}</span>
          {island ? (
            <span className="absolute top-2.5 left-1/2 flex h-[27px] w-[112px] -translate-x-1/2 items-center justify-between rounded-full bg-black px-2.5 text-[11px] font-medium text-white">
              <span aria-hidden className="size-2 rounded-full bg-(--lu-teal) su-lu-pulse" />
              {island}
            </span>
          ) : (
            <span aria-hidden className="absolute top-2.5 left-1/2 h-[25px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
          )}
          <span>82%</span>
        </div>
        <div className="px-3.5">{children}</div>
      </div>
    </div>
  );
}

/* ── Screens ── */

function RunsTile() {
  return (
    <div className={TILE}>
      <p className="flex items-center justify-between text-[11.5px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <Glyph kind="runs" />
          Agent runs
        </span>
        <span className="flex items-center gap-1 font-medium text-foreground">
          <span aria-hidden className="size-1.5 rounded-full bg-(--lu-teal)" />3 live
        </span>
      </p>
      <ul className="mt-2 flex flex-col gap-1.5 text-[12.5px]">
        {CONFIG.runs.map((r) => (
          <li key={r.name} className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span aria-hidden className={cn("size-1.5 rounded-full", r.live ? "bg-(--lu-teal)" : "ring-1 ring-foreground/60")} />
              {r.name}
            </span>
            <span className={r.live ? "text-muted-foreground" : "font-medium"}>{r.note}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Home({ closed, landed, anim }: { closed: string[]; landed: string | null; anim: boolean }) {
  const land = (id: string) => (anim && landed === id ? "su-lu-land" : undefined);
  return (
    <div className="flex flex-col gap-2">
      <RunsTile />
      <div className="grid grid-cols-2 gap-2">
        <div className={TILE}>
          <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <Glyph kind="revenue" />
            Revenue
          </p>
          <p className="mt-1.5 text-[19px] font-bold tracking-[-0.03em]">{CONFIG.revenue.total}</p>
          <p className="text-[10.5px] text-muted-foreground">{CONFIG.revenue.short}</p>
          <Spark values={CONFIG.revenue.line} className="mt-1" />
        </div>
        <div className={TILE}>
          <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <Glyph kind="refunds" />
            Refunds
          </p>
          <p className="mt-1.5 text-[19px] font-bold tracking-[-0.03em]">{CONFIG.refunds.total}</p>
          <p className="text-[10.5px] text-muted-foreground">9 today</p>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] font-medium">
            <span aria-hidden className="size-2 rounded-full ring-1 ring-foreground/70" />1 waiting
          </p>
        </div>
      </div>
      {closed.includes("payouts") ? (
        <div className={cn(TILE, land("payouts"))}>
          <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <Glyph kind="payouts" />
            Next payout
          </p>
          <p className="mt-1.5 flex items-end justify-between">
            <span className="text-[22px] font-bold tracking-[-0.03em]">{CONFIG.payout.total}</span>
            <span className="text-[12px]">{CONFIG.payout.when}</span>
          </p>
        </div>
      ) : (
        <div className="rounded-[18px] border border-dashed border-foreground/25 p-3.5 text-[11.5px] text-muted-foreground">
          <p className="flex items-center gap-1.5">
            <Glyph kind="payouts" />
            Next payout
          </p>
          <p className="mt-1">Close the tab to land it here</p>
        </div>
      )}
      {closed.includes("errors") ? (
        <div className={cn(TILE, "w-1/2", land("errors"))}>
          <p className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <Glyph kind="errors" />
            Errors
          </p>
          <p className="mt-1.5 text-[19px] font-bold tracking-[-0.03em]">{CONFIG.errors.rate}</p>
          <p className="text-[10.5px] text-muted-foreground">{CONFIG.errors.note}</p>
        </div>
      ) : (
        <div className="w-1/2 rounded-[18px] border border-dashed border-foreground/25 p-3.5 text-[11.5px] text-muted-foreground">
          <p className="flex items-center gap-1.5">
            <Glyph kind="errors" />
            Errors
          </p>
          <p className="mt-1">Close the tab to land it here</p>
        </div>
      )}
    </div>
  );
}

function RevenueScreen() {
  return (
    <div className="pt-2">
      <p className="text-[11px] text-muted-foreground">Revenue, today</p>
      <p className="mt-0.5 text-[30px] leading-none font-bold tracking-[-0.04em]">{CONFIG.revenue.total}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{CONFIG.revenue.change}</p>
      <div className={cn(TILE, "mt-3 text-foreground")}>
        <Spark values={CONFIG.revenue.line} className="h-[88px]" />
        <p className="mt-1 flex justify-between text-[9.5px] text-muted-foreground">
          <span>6am</span>
          <span>noon</span>
          <span>now</span>
        </p>
      </div>
      <ul className={cn(TILE, "mt-2 py-1 text-[12px]")}>
        {CONFIG.revenue.split.map(([k, v]) => (
          <li key={k} className="flex justify-between border-b border-border py-2.5 last:border-b-0">
            <span>{k}</span>
            <span className="font-semibold">{v}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RunScreen() {
  const r = CONFIG.run;
  return (
    <div className="pt-2">
      <p className="text-[10.5px] text-muted-foreground">‹ Home</p>
      <p className="mt-1 text-[22px] font-bold tracking-[-0.03em]">{r.name}</p>
      <p className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
        <span aria-hidden className="size-1.5 rounded-full bg-(--lu-teal)" />
        {r.live}
      </p>
      <ol className={cn(TILE, "mt-3 py-1.5 text-[12px]")}>
        {r.steps.map((s, i) => (
          <li key={s} className={cn("flex items-center gap-2.5 border-b border-border py-2 last:border-b-0", i > r.at && "text-muted-foreground")}>
            <span aria-hidden className={cn("grid size-4 flex-none place-items-center rounded-full", i < r.at ? "bg-foreground text-background" : i === r.at ? "ring-[1.5px] ring-(--lu-teal)" : "ring-1 ring-foreground/25")}>
              {i < r.at ? <Glyph kind="approvals" className="size-2.5" /> : i === r.at ? <span className="size-1.5 rounded-full bg-(--lu-teal)" /> : null}
            </span>
            {s}
            {i === r.at && <span className="sr-only">(now)</span>}
          </li>
        ))}
      </ol>
      <div className="mt-2.5 grid grid-cols-2 gap-2 text-[12px] font-medium">
        <span className="grid h-9 place-items-center rounded-[10px] bg-(--lu-white)">Pause</span>
        <span className="grid h-9 place-items-center rounded-[10px] bg-foreground text-background">Open run</span>
      </div>
    </div>
  );
}

function RefundsScreen() {
  return (
    <div className="pt-2">
      <p className="text-[11px] text-muted-foreground">Refunds, today</p>
      <p className="mt-0.5 text-[30px] leading-none font-bold tracking-[-0.04em]">{CONFIG.refunds.total}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">9 sent, 1 waiting for you</p>
      <ul className={cn(TILE, "mt-3 py-1 text-[12px]")}>
        {CONFIG.refunds.rows.map(([o, amt, st]) => (
          <li key={o} className="grid grid-cols-[1fr_auto_64px] items-center gap-2 border-b border-border py-2.5 last:border-b-0">
            <span className="flex items-center gap-2">
              <span aria-hidden className={cn("size-1.5 rounded-full", st === "sent" ? "bg-foreground" : "ring-1 ring-foreground")} />
              {o}
            </span>
            <span className="font-semibold tabular-nums">{amt}</span>
            <span className={cn("text-right text-[10.5px]", st === "sent" ? "text-muted-foreground" : "font-semibold")}>{st}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ApprovalsScreen({ decision, onDecide }: { decision?: ApprovalDecision; onDecide: (d: ApprovalDecision) => void }) {
  const ask: Approval = { id: "refund-412", actor: "refund", title: CONFIG.ask.title, detail: CONFIG.ask.detail, requestedAt: ASKED, decision };
  return (
    <div className="pt-1">
      <ApprovalPrompt approvals={[ask]} actors={AGENT} history={1} live={false} now={ASKED + 60_000} onDecision={(_, d) => onDecide(d)} className="[&_pre]:text-[11px] [&_pre]:whitespace-pre-wrap" />
      <p className="mt-4 mb-1.5 text-[10.5px] text-muted-foreground">Earlier today</p>
      <ul className="flex flex-col gap-1.5">
        {CONFIG.earlier.map(([t, n]) => (
          <li key={t} className={cn(TILE, "py-2.5")}>
            <p className="text-[12px] font-medium">{t}</p>
            <p className="text-[10px] text-muted-foreground">{n}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── 01 The hero: a tab still open over three phones ── */

function Hero({ closed, onClose, onReopen, landed, anim }: { closed: string[]; onClose: (id: string) => void; onReopen: () => void; landed: string | null; anim: boolean }) {
  const open = CONFIG.tabs.filter((t) => !closed.includes(t.id));
  const tab = open[0];
  return (
    <section aria-labelledby="lu-hero" className="relative overflow-hidden">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center px-5 pt-12 text-center sm:px-8 lg:pt-[88px]">
        <div aria-live="polite" className="flex h-11 items-center">
          {tab ? (
            <span key={tab.id} className={cn("inline-flex items-center gap-2 rounded-full border border-border bg-card py-1 pr-1 pl-1.5 shadow-[0_2px_10px_rgb(0_0_0/0.06)]", anim && "su-lu-in")}>
              <span aria-hidden className="grid size-6 place-items-center rounded-full bg-foreground text-background">
                <Glyph kind={tab.id} className="size-3" />
              </span>
              <span className="text-[13.5px] font-medium">{tab.label}</span>
              {open.length > 1 && <span className="text-[12px] text-muted-foreground">+{open.length - 1} tab</span>}
              <button type="button" aria-label={`Close the ${tab.label} tab`} onClick={() => onClose(tab.id)} className="grid size-7 place-items-center rounded-full bg-muted outline-none hover:bg-foreground/15 focus-visible:ring-2 focus-visible:ring-ring">
                <svg aria-hidden viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>
            </span>
          ) : (
            <span className={cn("inline-flex items-center gap-3 rounded-full border border-border bg-card py-1 pr-1 pl-4 text-[13.5px] font-medium", anim && "su-lu-in")}>
              Every tab is closed
              <button type="button" onClick={onReopen} className="h-8 rounded-full bg-muted px-3 text-[13px] outline-none hover:bg-foreground/15 focus-visible:ring-2 focus-visible:ring-ring">
                Open them again
              </button>
            </span>
          )}
        </div>
        <h1 id="lu-hero" className={cn("mt-4 text-[54px] leading-[0.94] sm:text-[88px] lg:text-[96px]", DISPLAY)}>
          {CONFIG.hero.title[0]}
          <br />
          {CONFIG.hero.title[1]}
          <span className="text-(--lu-teal)">.</span>
        </h1>
        <p className="mt-5 max-w-[48ch] text-[17px] leading-[1.5] text-muted-foreground sm:text-[18px]">{CONFIG.hero.lead}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a href="#price" className={PILL_DARK}>
            {CONFIG.cta}
          </a>
          <a href="#pocket" className={PILL_LIGHT}>
            {CONFIG.hero.see}
          </a>
        </div>
      </div>
      <div aria-label="The app on three phones" role="group" className="relative mx-auto mt-10 flex h-[420px] max-w-[1000px] items-start justify-center gap-6 sm:h-[470px] lg:gap-10">
        <Phone className="hidden h-[600px] w-[270px] translate-y-12 md:block" time="18:40">
          <RevenueScreen />
        </Phone>
        <Phone className="h-[640px] w-[300px] sm:w-[320px]" time="18:40" island="3 live">
          <Home closed={closed} landed={landed} anim={anim} />
        </Phone>
        <Phone className="hidden h-[600px] w-[270px] translate-y-12 md:block" time="18:41">
          <RunScreen />
        </Phone>
        <div aria-hidden className="pointer-events-none absolute inset-x-[-100vw] bottom-0 h-28 bg-[linear-gradient(to_bottom,transparent,var(--background))]" />
      </div>
      <div aria-hidden className="h-px bg-border" />
    </section>
  );
}

/* ── 02 What stays in your pocket: the slide rail ── */

function Pocket({ closed, decision, onDecide, still, anim }: { closed: string[]; decision?: ApprovalDecision; onDecide: (d: ApprovalDecision) => void; still: boolean; anim: boolean }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const slides = CONFIG.pocket.slides;
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (still || paused || !seen) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => window.clearTimeout(t);
  }, [still, paused, seen, index, slides.length]);
  const names = [...CONFIG.closedAtStart, ...CONFIG.tabs].filter((t) => closed.includes(t.id));
  return (
    <div ref={box} className="mt-10">
      <div className="overflow-hidden">
        <div id={`${id}-track`} aria-live={paused ? "polite" : "off"} className="flex gap-3 transition-transform duration-[600ms] ease-(--su-ease-inout) motion-reduce:transition-none" style={{ transform: `translateX(calc(${-index} * (min(78%, 1000px) + 12px)))` }}>
          {slides.map((s, i) => (
            <div key={s.id} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`} aria-hidden={i !== index} inert={i !== index} className={cn("relative h-[560px] w-[min(78%,1000px)] flex-none overflow-hidden rounded-[28px] sm:h-[540px]", i === 0 ? "bg-(--lu-slide) text-white" : "bg-(--lu-panel)")}>
              <div className="relative z-10 p-6 sm:p-10 lg:w-[46%]">
                <h3 className={cn("text-[26px] leading-[1.1] font-bold tracking-[-0.035em] sm:text-[34px]")}>{s.title}</h3>
                {s.text && <p className="mt-3 max-w-[40ch] text-[14.5px] leading-[1.5] text-muted-foreground">{s.text}</p>}
              </div>
              {i === 0 && (
                <div className="absolute bottom-6 left-6 z-10 hidden sm:bottom-10 sm:left-10 lg:block">
                  <p className="text-[13px] text-white/90">You closed {listOf(names.map((n) => n.label))}.</p>
                  <ul className="mt-3 flex max-w-[380px] flex-wrap gap-2">
                    {names.map((n) => (
                      <li key={n.id} className="inline-flex items-center gap-2 rounded-full bg-white/12 py-1 pr-3 pl-1 text-[12px]">
                        <span className="grid size-5 place-items-center rounded-full bg-white text-[#0f6b5e]">
                          <Glyph kind={n.id} className="size-3" />
                        </span>
                        {n.label}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="absolute right-1/2 bottom-[-120px] translate-x-1/2 lg:right-[24%] lg:translate-x-1/2">
                <Phone className="h-[560px] w-[290px] text-foreground" time={i === 1 ? "18:44" : i === 2 ? "18:41" : "18:40"} island={i === 0 ? "3 live" : undefined}>
                  {i === 0 ? <Home closed={closed} landed={null} anim={anim} /> : i === 1 ? <ApprovalsScreen decision={decision} onDecide={onDecide} /> : <RunScreen />}
                </Phone>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-6 flex items-center justify-center gap-2">
        <div className="flex h-11 items-center gap-1 rounded-full bg-muted px-3">
          {slides.map((s, i) => (
            <button key={s.id} type="button" aria-label={`Go to slide ${i + 1}`} aria-current={i === index ? "true" : undefined} aria-controls={`${id}-track`} onClick={() => setIndex(i)} className="grid h-8 place-items-center px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span className={cn("block h-1.5 rounded-full transition-[width,background-color] duration-(--su-dur) ease-(--su-ease-out)", i === index ? "w-6 bg-foreground" : "w-1.5 bg-foreground/30")} />
            </button>
          ))}
        </div>
        <button type="button" aria-label={paused ? "Play slides" : "Pause slides"} aria-pressed={paused} aria-controls={`${id}-track`} onClick={() => setPaused((p) => !p)} className="grid size-11 place-items-center rounded-full bg-muted outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring">
          {paused ? (
            <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
              <path d="M5 3.5l8 4.5-8 4.5z" />
            </svg>
          ) : (
            <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="currentColor">
              <rect x="4" y="3.5" width="2.6" height="9" rx="1" />
              <rect x="9.4" y="3.5" width="2.6" height="9" rx="1" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

/* ── 03 Open one up ── */

function OpenOne({ decision, onDecide, anim }: { decision?: ApprovalDecision; onDecide: (d: ApprovalDecision) => void; anim: boolean }) {
  const [open, setOpen] = useState("refunds");
  const id = useId();
  const item = CONFIG.open.items.find((i) => i.id === open) ?? CONFIG.open.items[2];
  const screen = (k: string) => (k === "runs" ? <RunScreen /> : k === "revenue" ? <RevenueScreen /> : k === "refunds" ? <RefundsScreen /> : <ApprovalsScreen decision={decision} onDecide={onDecide} />);
  return (
    <>
      <div className="mt-10 grid overflow-hidden rounded-[28px] bg-(--lu-panel) lg:h-[560px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex flex-col p-6 sm:p-10">
          <ul className="flex flex-col gap-1">
            {CONFIG.open.items.map((it) => {
              const on = it.id === open;
              return (
                <li key={it.id} className={cn("rounded-[18px] transition-colors duration-(--su-dur) ease-(--su-ease-out) lg:max-w-[420px]", on && "bg-card")}>
                  <h3>
                    <button type="button" aria-expanded={on} aria-controls={`${id}-${it.id}`} onClick={() => setOpen(it.id)} className="flex w-full items-center gap-3 rounded-[18px] px-3 py-3 text-left text-[16px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span aria-hidden className={cn("grid size-5 place-items-center rounded-full text-[13px] leading-none", on ? "bg-foreground text-background" : "bg-foreground/10")}>
                        {on ? "−" : "+"}
                      </span>
                      {it.label}
                    </button>
                  </h3>
                  <div id={`${id}-${it.id}`} hidden={!on} className={cn("px-3 pb-4 pl-11 text-[13.5px] leading-[1.55] text-muted-foreground", anim && on && "su-lu-in")}>
                    {it.text}
                  </div>
                </li>
              );
            })}
          </ul>
          <div key={item.id} className={cn("mt-8 border-t border-border pt-5 lg:mt-auto lg:max-w-[420px]", anim && "su-lu-in")}>
            <p className="text-[12px] text-muted-foreground">{item.label}, right now</p>
            <p className="mt-1 text-[36px] leading-none font-bold tracking-[-0.04em]">{item.id === "approvals" && decision ? (decision === "approved" ? "Approved" : "Denied") : item.big}</p>
            <p className="mt-1.5 text-[13px] text-muted-foreground">{item.sub}</p>
            <p className="mt-4 text-[11.5px] text-muted-foreground">On the list because you closed the {item.why} tab.</p>
          </div>
        </div>
        <div className="relative h-[480px] lg:h-auto">
          <div className="absolute top-8 left-1/2 -translate-x-1/2 lg:top-8">
            <Phone className="h-[620px] w-[300px]" time="18:42" island="3 live">
              <div key={open} className={anim ? "su-lu-in" : undefined}>
                {screen(open)}
              </div>
            </Phone>
          </div>
        </div>
      </div>
      <ul className="mt-3 grid gap-3 md:grid-cols-3">
        {CONFIG.open.cards.map((c) => (
          <li key={c.id}>
            <div className="relative h-[240px] overflow-hidden rounded-[24px] bg-(--lu-panel)">
              <div className="absolute top-6 left-1/2 -translate-x-1/2">
                <Phone className="h-[560px] w-[260px]" time={c.id === "approvals" ? "18:44" : "18:41"} island={c.id === "approvals" ? undefined : "3 live"}>
                  {screen(c.id === "runs" ? "runs" : c.id)}
                </Phone>
              </div>
            </div>
            <p className="mt-3 px-1 text-[14px] text-muted-foreground">
              <strong className="font-semibold text-foreground">{c.strong}</strong> {c.text}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

/* ── 04 The lock screen, held in a hand ── */

function Hand({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 420 520" className={className}>
      <defs>
        <linearGradient id="lu-skin" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#f2c9a8" />
          <stop offset="1" stopColor="#d9a17c" />
        </linearGradient>
        <linearGradient id="lu-skin-s" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#e7b48f" />
          <stop offset="1" stopColor="#c98d68" />
        </linearGradient>
      </defs>
      <path d="M118 300c-20 40-26 110-10 170l10 50h250l-6-60c-4-50 8-90 22-140 14-50 4-90-20-96-22-6-36 14-44 40l-22 70z" fill="url(#lu-skin)" />
      <path d="M298 230c6-34 40-44 56-20 14 22 6 64-6 100l-24 64-40-12z" fill="url(#lu-skin-s)" />
    </svg>
  );
}

function Fingers({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 400" className={className}>
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={i === 3 ? 26 : 10} y={40 + i * 82} width={i === 3 ? 88 : 104} height="64" rx="32" fill={i % 2 ? "#e2ab86" : "#eabb98"} />
      ))}
    </svg>
  );
}

function NoteRow({ n, onClear, quietDim, anim }: { n: LockNote; onClear: () => void; quietDim: boolean; anim: boolean }) {
  const [open, setOpen] = useState(false);
  const [dx, setDx] = useState(0);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    drag.current = { x: e.clientX, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return;
    const d = e.clientX - drag.current.x;
    if (Math.abs(d) > 6) drag.current.moved = true;
    setDx(d);
  };
  const up = () => {
    const moved = drag.current?.moved;
    drag.current = null;
    if (Math.abs(dx) > 90) onClear();
    else {
      setDx(0);
      if (!moved) setOpen((o) => !o);
    }
  };
  return (
    <li className={cn("group relative", anim && "su-lu-in")}>
      <button
        type="button"
        aria-expanded={open}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          drag.current = null;
          setDx(0);
        }}
        onClick={(e) => {
          if (e.detail === 0) setOpen((o) => !o);
        }}
        onKeyDown={(e) => {
          if (e.key === "Delete" || e.key === "Backspace") onClear();
        }}
        className={cn("flex w-full touch-pan-y items-start gap-2.5 rounded-[16px] bg-white/92 p-2.5 text-left text-[#141514] shadow-[0_2px_10px_rgb(0_0_0/0.08)] outline-none select-none focus-visible:ring-2 focus-visible:ring-(--lu-teal)", quietDim && "opacity-55")}
        style={{ transform: dx ? `translateX(${dx}px)` : undefined, opacity: dx ? Math.max(0.2, 1 - Math.abs(dx) / 200) : undefined }}
      >
        <span aria-hidden className="grid size-7 flex-none place-items-center rounded-[8px] bg-[#141514] text-white">
          <Glyph kind={n.tab} className="size-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex justify-between text-[12px] font-semibold">
            {n.title}
            <span className="font-normal text-[#4f544f]">{n.at}</span>
          </span>
          <span className={cn("block text-[11.5px] leading-snug", !open && "truncate")}>{n.text}</span>
          {open && <span className="mt-1 block text-[10.5px] text-[#0b7568]">{n.asks ? "Opens the request in the app" : "Opens the widget in the app"}</span>}
        </span>
      </button>
      <button type="button" aria-label={`Clear the ${n.title} note`} onClick={onClear} className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-[#141514] text-white opacity-0 outline-none group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-(--lu-teal)">
        <svg aria-hidden viewBox="0 0 16 16" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </li>
  );
}

function Lock({ closed, anim }: { closed: string[]; anim: boolean }) {
  const [quiet, setQuiet] = useState(true);
  const [cleared, setCleared] = useState<string[]>([]);
  const notes = notesFor(CONFIG.lock.notes, closed, cleared);
  const counts = wakeCounts(notes, quiet);
  const first = notes.find((n) => n.asks);
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-16">
      <div>
        <p className="text-[15px] font-medium text-(--lu-teal)">{CONFIG.lock.eyebrow}</p>
        <h2 id="lu-lock" className={cn("mt-3 text-[48px] leading-[0.98] sm:text-[64px]", DISPLAY)}>
          {CONFIG.lock.title[0]}
          <br />
          {CONFIG.lock.title[1]}
          <span className="text-(--lu-teal)">.</span>
        </h2>
        <p className="mt-5 max-w-[42ch] text-[16px] leading-[1.55] text-muted-foreground">{CONFIG.lock.lead}</p>
        <div className="mt-8 max-w-[520px] rounded-[22px] bg-(--lu-panel) p-5 sm:p-6">
          <Switch checked={quiet} onCheckedChange={setQuiet} label={<span className="text-[14px] font-semibold">Quiet hours</span>} tone="primary" />
          <p className="mt-3 text-[13px] leading-[1.5] text-muted-foreground">{quiet ? CONFIG.lock.quiet : "Off: every note you closed a tab for lights the phone, day and night."}</p>
          <dl className="mt-4 grid grid-cols-2 border-t border-border pt-4">
            <div>
              <dt className="text-[11.5px] text-muted-foreground">Would wake you</dt>
              <dd className="mt-1 text-[26px] font-bold tracking-[-0.03em]">{counts.wake}</dd>
            </div>
            <div>
              <dt className="text-[11.5px] text-muted-foreground">Kept quiet</dt>
              <dd className="mt-1 text-[26px] font-bold tracking-[-0.03em]">{counts.quiet}</dd>
            </div>
          </dl>
        </div>
        <p className="mt-4 text-[12.5px] text-muted-foreground">{first ? `The note you open is the one that asks first tonight: ${first.title}.` : "Nothing asks tonight. Swipe a note back by closing its tab again."}</p>
      </div>
      <div className="relative h-[620px] overflow-hidden rounded-[28px] bg-[radial-gradient(120%_90%_at_40%_20%,#e6e7e3,#c9cbc6)] sm:h-[700px] dark:bg-[radial-gradient(120%_90%_at_40%_20%,#3a3d3b,#1f2120)]">
        <div className="absolute top-[70px] left-1/2 w-[300px] -translate-x-1/2 sm:w-[320px]">
          <Hand className="pointer-events-none absolute top-[260px] left-[-44px] w-[420px]" />
          <Phone className="relative h-[620px] w-full" time="18:44" island={`${notes.length} new`} screenClassName="bg-[linear-gradient(180deg,#d9ddd8,#c8cdc7)] text-[#141514]">
            <p className="mt-2 text-center text-[13px] font-medium text-[#3b3f3c]">{CONFIG.lock.date}</p>
            <p className="text-center text-[64px] leading-[1.05] font-bold tracking-[-0.05em] tabular-nums">18:44</p>
            <ul aria-label="Notes on the lock screen" className="mt-4 flex flex-col gap-2">
              {notes.map((n) => (
                <NoteRow key={n.id} n={n} anim={anim} quietDim={quiet && !n.asks} onClear={() => setCleared((c) => [...c, n.id])} />
              ))}
              {notes.length === 0 && <li className="py-6 text-center text-[12px] text-[#3b3f3c]">No notes. Nothing you closed has news.</li>}
            </ul>
          </Phone>
          <Fingers className="pointer-events-none absolute top-[300px] left-[-38px] w-[52px]" />
          <svg aria-hidden viewBox="0 0 80 150" className="pointer-events-none absolute top-[330px] right-[-30px] w-[64px]">
            <path d="M14 10c26-8 52 6 56 40 4 34-6 70-26 96L6 120c14-20 20-44 16-70-2-16-6-30-8-40z" fill="#e6b28d" />
            <ellipse cx="30" cy="34" rx="12" ry="16" fill="#f3d4bd" opacity=".7" />
          </svg>
        </div>
      </div>
    </div>
  );
}

/* ── 05 At night: two stands ── */

function Stand({ children, night }: { children: ReactNode; night?: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-[560px] pb-6">
      <div className={cn("relative aspect-[2.1/1] rounded-[34px] p-[7px] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.8)]", night ? "bg-[#151515] ring-1 ring-white/8" : "bg-[#0c0d0c] ring-1 ring-white/10")}>
        <div className={cn("relative h-full overflow-hidden rounded-[27px]", night ? "bg-[#070707]" : "bg-[#e8ebe6] text-[#141514]")}>{children}</div>
      </div>
      <div aria-hidden className="absolute bottom-0 left-1/2 h-[30px] w-[58%] -translate-x-1/2 rounded-[10px] bg-[linear-gradient(#3a3b3a,#1f201f)]" />
    </div>
  );
}

function Night({ decision, onDecide }: { decision?: ApprovalDecision; onDecide: (d: ApprovalDecision) => void }) {
  return (
    <div className="mt-14 grid gap-12 md:grid-cols-2 md:gap-10">
      <figure>
        <Stand>
          <div className="flex h-full items-center gap-4 p-[5%]">
            <div className="flex-1 pl-[3%]">
              <p className="text-[12px] text-[#4f544f] sm:text-[13px]">Tuesday</p>
              <p className="text-[52px] leading-none font-bold tracking-[-0.05em] tabular-nums sm:text-[76px]">18:40</p>
            </div>
            <div className="flex h-full w-[44%] flex-col rounded-[18px] bg-white p-3 sm:p-4">
              <p className="flex items-center gap-1.5 text-[11px] text-[#4f544f]">
                <Glyph kind="refunds" />
                Refunds
              </p>
              <p className="mt-1 text-[22px] font-bold tracking-[-0.03em] sm:text-[28px]">{CONFIG.refunds.total}</p>
              <p className="text-[10.5px] text-[#4f544f]">{CONFIG.refunds.note}</p>
              <Spark values={CONFIG.revenue.line} className="mt-auto" />
            </div>
          </div>
        </Stand>
        <figcaption className="mt-6 max-w-[48ch] text-[14px] text-white/60">
          <strong className="font-semibold text-white">{CONFIG.night.day.label}</strong> {CONFIG.night.day.text}
        </figcaption>
      </figure>
      <figure>
        <Stand night>
          <div className="flex h-full items-center gap-4 p-[5%] text-[#e5484d]">
            <div className="flex-1 pl-[3%]">
              <p className="text-[12px] sm:text-[13px]">Wednesday</p>
              <p className="text-[52px] leading-none font-bold tracking-[-0.05em] tabular-nums sm:text-[76px]">02:14</p>
              <p className="mt-2 text-[10.5px]">3 kept quiet tonight</p>
            </div>
            <div className="flex h-full w-[44%] flex-col rounded-[18px] border border-[#e5484d]/35 p-3 sm:p-4">
              <p className="text-[10.5px]">{CONFIG.ask.agent} asks</p>
              <p className="mt-1 text-[14px] leading-tight font-semibold sm:text-[17px]">$412.00 to order A-20931</p>
              <div className="mt-auto flex gap-1.5" aria-live="polite">
                {decision ? (
                  <p className="text-[12px] font-medium">{decision === "approved" ? "Approved. Back to sleep." : "Denied. Back to sleep."}</p>
                ) : (
                  <>
                    <button type="button" onClick={() => onDecide("denied")} className="h-7 rounded-full border border-[#e5484d]/50 px-3 text-[11.5px] outline-none focus-visible:ring-2 focus-visible:ring-[#e5484d]">
                      Deny
                    </button>
                    <button type="button" onClick={() => onDecide("approved")} className="h-7 rounded-full bg-[#e5484d] px-3 text-[11.5px] font-medium text-black outline-none focus-visible:ring-2 focus-visible:ring-[#e5484d] focus-visible:ring-offset-2 focus-visible:ring-offset-black">
                      Approve
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </Stand>
        <figcaption className="mt-6 max-w-[48ch] text-[14px] text-white/60">
          <strong className="font-semibold text-white">{CONFIG.night.dark.label}</strong> {CONFIG.night.dark.text}
        </figcaption>
      </figure>
    </div>
  );
}

/* ── The page ── */

const onMotionChange = (cb: () => void) => {
  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
};
/** Still for shots and reduced motion: `?still=1` or prefers-reduced-motion. False on the server and while hydrating, so the HTML matches. */
const useStill = () => useSyncExternalStore(onMotionChange, wantsStill, () => false);

export interface PocketLandingTemplateProps {
  /** Product name in the header, the copy and the giant footer word. Default CONFIG.brand ("Lull"). */
  brand?: string;
  /** "auto" (default) follows the host page's theme; "light" or "dark" keeps one. The night section is black in both. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

export function PocketLandingTemplate({ brand = CONFIG.brand, theme = "auto", className }: PocketLandingTemplateProps) {
  const start = CONFIG.closedAtStart.map((t) => t.id);
  const [closed, setClosed] = useState<string[]>(start);
  const [landed, setLanded] = useState<string | null>(null);
  const [decision, setDecision] = useState<ApprovalDecision | undefined>();
  const [moved, setMoved] = useState(false);
  const still = useStill();
  const anim = moved && !still;
  const close = (id: string) => {
    setMoved(true);
    setLanded(id);
    setClosed((c) => [...c, id]);
  };
  const reopen = () => {
    setMoved(true);
    setLanded(null);
    setClosed(start);
  };
  const decide = (d: ApprovalDecision) => {
    setMoved(true);
    setDecision(d);
  };
  const tabsClosed = closed.length;
  return (
    <div
      id="top-lu"
      data-palette="pocket-landing"
      data-theme={theme === "auto" ? undefined : theme}
      data-still={still || undefined}
      className={cn("relative isolate w-full overflow-x-clip bg-background font-[family-name:var(--lu-font)] text-foreground", theme === "dark" && "dark", className)}
      style={{ "--lu-font": "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif", "--su-accent": "var(--primary)" } as CSSProperties}
    >
      <style href="su-palette-pocket-landing" precedence="default">{PALETTE_CSS}</style>
      <style>{CSS}</style>
      <SiteHeader brand={<Mark name={brand} />} brandLabel={brand} nav={CONFIG.nav} signIn={{ label: "Sign in", href: "#" }} cta={{ label: CONFIG.cta, href: "#price" }} />
      <main>
        <Hero closed={closed} onClose={close} onReopen={reopen} landed={landed} anim={anim} />

        <section id="pocket" aria-labelledby="lu-pocket" className="mx-auto max-w-[1440px] px-5 pt-20 pb-16 sm:px-8 lg:px-16 lg:pt-28">
          <p className="text-[15px] font-medium text-(--lu-teal)">{CONFIG.pocket.eyebrow}</p>
          <h2 id="lu-pocket" className={cn("mt-2 text-[44px] leading-[1] sm:text-[64px]", DISPLAY)}>
            {CONFIG.pocket.title}
            <span className="text-(--lu-teal)">.</span>
          </h2>
          <Pocket closed={closed} decision={decision} onDecide={decide} still={still} anim={anim} />
        </section>

        <section id="open" aria-labelledby="lu-open" className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-16 lg:py-20">
          <p className="text-[15px] font-medium text-(--lu-teal)">{CONFIG.open.eyebrow}</p>
          <h2 id="lu-open" className={cn("mt-2 text-[44px] leading-[1] sm:text-[64px]", DISPLAY)}>
            {CONFIG.open.title}
            <span className="text-(--lu-teal)">.</span>
          </h2>
          <OpenOne decision={decision} onDecide={decide} anim={anim} />
        </section>

        <section aria-labelledby="lu-lock" className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-16 lg:py-24">
          <Lock closed={closed} anim={anim} />
        </section>

        <section id="night" aria-labelledby="lu-night" className="bg-black text-white">
          <div className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-16 lg:py-28">
            <p className="text-[15px] font-medium text-[#2dd4b8]">{CONFIG.night.eyebrow}</p>
            <h2 id="lu-night" className={cn("mt-3 text-[48px] leading-[0.98] sm:text-[64px]", DISPLAY)}>
              {CONFIG.night.title[0]}
              <br />
              {CONFIG.night.title[1]}
              <span className="text-[#2dd4b8]">.</span>
            </h2>
            <p className="mt-5 max-w-[46ch] text-[16px] leading-[1.55] text-white/65">{CONFIG.night.lead.replace("Lull", brand)}</p>
            <Night decision={decision} onDecide={decide} />
          </div>
        </section>

        <section id="price" aria-labelledby="lu-price" className="relative overflow-hidden px-5 pt-16 sm:px-8 lg:pt-24">
          <div className="mx-auto max-w-[1040px] overflow-hidden rounded-[22px] border border-border bg-card shadow-[0_40px_80px_-40px_rgb(0_0_0/0.35)]">
            <div className="flex items-center gap-3 border-b border-border bg-(--lu-panel) px-3 py-2">
              <span aria-hidden className="flex gap-1.5">
                <span className="size-2.5 rounded-full bg-foreground/20" />
                <span className="size-2.5 rounded-full bg-foreground/20" />
                <span className="size-2.5 rounded-full bg-foreground/20" />
              </span>
              <span className="rounded-[8px] bg-card px-3 py-1 text-[12px] font-medium">New tab</span>
              <span className="text-[12px] text-muted-foreground">
                {tabsClosed} tab{tabsClosed === 1 ? "" : "s"} closed
              </span>
            </div>
            <div className="px-6 py-14 text-center sm:py-20">
              <h2 id="lu-price" className={cn("text-[36px] leading-[1.02] sm:text-[60px]", DISPLAY)}>
                {CONFIG.closing.title}
                <span className="text-(--lu-teal)">.</span>
              </h2>
              <p className="mx-auto mt-5 max-w-[46ch] text-[16px] leading-[1.6] text-muted-foreground">
                {CONFIG.closing.text[0].replace("Lull", brand)}
                <br />
                {CONFIG.closing.text[1]}
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <a href="#top-lu" className={PILL_DARK}>
                  {CONFIG.cta}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    reopen();
                    window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
                  }}
                  className={cn(PILL_LIGHT, "border-transparent bg-muted")}
                >
                  {CONFIG.closing.back}
                </button>
              </div>
            </div>
          </div>
          <p aria-hidden className={cn("-mb-[0.26em] mt-10 text-center text-[34vw] leading-[0.8] select-none sm:text-[26vw] lg:text-[clamp(200px,24vw,380px)]", DISPLAY)}>
            {brand}
            <span className="text-(--lu-teal)">.</span>
          </p>
        </section>
      </main>
      <footer className="relative border-t border-border bg-background">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-6 text-[13px] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-16">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Mark name={brand} className="text-[16px]" />
            {CONFIG.footer.links.map((l) => (
              <a key={l} href="#" className="text-muted-foreground hover:text-foreground">
                {l}
              </a>
            ))}
          </div>
          <p className="text-muted-foreground">{CONFIG.footer.note}</p>
        </div>
      </footer>
    </div>
  );
}

export default PocketLandingTemplate;
