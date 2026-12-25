"use client";
/** @registry name="template-ninefive-landing" type="block" title="Agent office landing page" description="A landing page for a workspace where a team's agents keep office hours on one isometric floor: a departures board lists who is at their desk and walks you to them, the floor pins while the scroll walks room to room and each room asks one call that changes the next, the approval desk sorts requests by a limit you set, a sign-in sheet scrubs the morning's handoffs, desks are leased one by one, and a tour books at nine. Light and dark." */

/**
 * NinefiveLandingTemplate: the Ninebell landing. One concept: "your agents come in at nine". The page is an office
 * floor: the hero shows it live with a departures board beside it, the walk pins the same floor and moves a camera
 * room to room (Office Walkthrough), and the desk, the log and the lease are the rest of the building. One state runs
 * through: what you pick on the walk and decide at the desk shows on the board, the desk queue, the last line of the
 * sign-in sheet and the tour card. All copy, the agents, the rooms and the stops live in CONFIG at the top. Light and
 * dark go through paletteCss and the floor follows. Nothing plays on first render; under reduced motion and `?still=1`
 * the walk becomes the still floor with its stops as cards.
 */
import { useId, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { cn, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Odometer } from "@/lib/some-uiux/motion";
import { SiteHeader } from "@/components/ui/some-uiux/blocks/site/site-header";
import { wantsStill } from "@/components/ui/some-uiux/blocks/marketing/device-frame";
import { AgentOffice, type OfficeAgent, type OfficeRoom } from "@/components/ui/some-uiux/agent-office/agent-office";
import { OfficeWalkthrough, type WalkStop } from "@/components/ui/some-uiux/office-walkthrough/office-walkthrough";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { clock, handoffAt, leaseFor, sortDesk, DESK_PRICE, FREE_DESKS, type DeskRequest, type Handoff } from "./ninefive-landing-utils";

/* ── Everything a buyer edits: brand, agents, rooms and copy ── */

const REFUND = {
  title: "Refund $240.00 to order 4471",
  detail: "issue_refund(order: 4471, amount: 240.00)\nReason: damaged in transit\nOver the $200 auto-approve limit",
};

export const CONFIG = {
  brand: "Ninebell",
  nav: [
    { label: "The floor", href: "#floor" },
    { label: "The desk", href: "#desk" },
    { label: "The log", href: "#log" },
    { label: "Lease", href: "#lease" },
  ],
  cta: "Book a tour",
  hero: {
    eyebrow: "Floor 3 · opens at 09:00 · 4 departments",
    title: ["Your agents", "come in at nine."],
    lead: "One floor for your team's agents: who is at their desk, who is thinking at the board, and who is waiting at the Approval desk for you.",
    walk: "Walk the floor",
    board: { title: "Floor 3", time: "09:21", hint: "Tap a room to walk there" },
    floor: "ISO-3F · live office floor",
  },
  rooms: [
    { id: "support", label: "Support" },
    { id: "billing", label: "Billing" },
    { id: "intake", label: "Intake" },
    { id: "build", label: "Build" },
  ] as OfficeRoom[],
  agents: [
    { id: "sieve", name: "Sieve", room: "intake", state: "working", tool: "triage", say: "14 new tickets, 3 urgent", color: "#1d6fd1", hair: "cap" },
    { id: "lens", name: "Lens", room: "intake", state: "done", say: "Same bug, taking it to Wrench", handoffTo: "wrench", color: "#be123c", hair: "fringe" },
    { id: "wrench", name: "Wrench", room: "build", state: "idle", say: "Waiting for a repro", color: "#7c3aed", hair: "cap" },
    { id: "kindly", name: "Kindly", room: "support", state: "working", tool: "search_orders", say: "Order 4471 shipped damaged", color: "#0f9d63", hair: "cap", accessory: "headset" },
    { id: "abacus", name: "Abacus", room: "billing", state: "idle", say: "Books are closed for today", color: "#ea580c", hair: "long" },
  ] as OfficeAgent[],
  walk: { sign: "Rooms 1 to 4", title: "Walk the floor. Decide on the way.", lead: "Scroll walks room to room. Each room asks one thing, and what you pick changes the next room: merge the duplicate, ship behind a flag, refund or credit." },
  stops: [
    { title: "Monday, 9:14", text: "Five agents across four rooms. Each room will ask you one thing on the way through." },
    {
      focus: "intake",
      title: "Intake: two tickets, one bug",
      text: "Sieve sorted 14 tickets. Lens noticed two of them describe the same checkout bug.",
      agents: [{ id: "lens", state: "thinking", say: "Same bug as #2231?", handoffTo: undefined }],
      choice: {
        prompt: "What happens to the duplicate?",
        options: [
          { id: "merge", label: "Merge into one", result: "Lens folds #2240 into #2231 and sends one repro to Build.", agents: [{ id: "lens", state: "done", say: "Merged, repro to Wrench", handoffTo: "wrench" }] },
          { id: "keep", label: "Keep both open", result: "Both stay open, linked, so nobody fixes it twice.", agents: [{ id: "lens", state: "working", tool: "link_issues", say: "Linked #2240 to #2231" }] },
        ],
      },
    },
    {
      focus: "build",
      title: "Build: the fix is ready",
      text: "Wrench ran the failing test: 1 of 42 red. The fix turns it green.",
      agents: [{ id: "wrench", state: "working", tool: "run_tests", say: "Fix ready, 42 of 42 green" }],
      choice: {
        prompt: "How does the fix go out?",
        options: [
          { id: "flag", label: "Ship behind a flag", result: "It reaches 5% of checkouts first, then everyone by noon.", agents: [{ id: "wrench", tool: "deploy", say: "Live for 5% behind a flag" }] },
          { id: "review", label: "Wait for review", result: "Wrench opens a pull request and waits for a person.", agents: [{ id: "wrench", state: "idle", tool: undefined, say: "Waiting on a review" }] },
        ],
      },
    },
    {
      focus: "support",
      title: "Support: order 4471 arrived damaged",
      text: "Kindly has the photos. The customer wants it made right.",
      choice: {
        prompt: "What do you offer?",
        options: [
          { id: "refund", label: "Refund $240", result: "Over the $200 limit, so Billing has to sign it." },
          { id: "credit", label: "Store credit", result: "Credit needs no sign-off. Kindly sends a $260 code.", agents: [{ id: "kindly", tool: "issue_credit", say: "Sent a $260 credit code" }] },
        ],
      },
    },
    {
      focus: "abacus",
      title: "Billing needs a yes",
      text: "Kindly sent over a $240 refund. It is over the $200 auto-approve limit, so Abacus waits at the desk.",
      agents: [{ id: "abacus", state: "blocked", say: "Refund over the limit, need a yes", approval: REFUND }],
      when: {
        credit: { title: "Billing has nothing to sign", text: "Store credit stays under every limit, so Abacus keeps the books closed.", agents: [{ id: "abacus", state: "idle", say: "Nothing to sign today", approval: undefined }] },
        approved: { agents: [{ id: "abacus", state: "working", tool: "issue_refund", say: "Refunded $240.00 to order 4471", approval: undefined }] },
        denied: { agents: [{ id: "abacus", state: "idle", tool: undefined, say: "Refund held, back to Support", approval: undefined }] },
      },
    },
  ] as WalkStop[],
  desk: {
    sign: "The approval desk",
    title: "Only the big ones wait for you.",
    lead: "Set the limit once. Anything under it goes through and is logged; anything over it waits at the desk with the reason.",
    requests: [
      { id: "r4471", amount: 240, text: "Refund order 4471, damaged in transit", agent: "Abacus" },
      { id: "r4380", amount: 38, text: "Refund order 4380, late delivery", agent: "Abacus" },
      { id: "c2211", amount: 112, text: "Credit for a double charge", agent: "Kindly" },
      { id: "s0912", amount: 64, text: "Spend on a test runner for the hotfix", agent: "Wrench" },
      { id: "r4402", amount: 19, text: "Refund order 4402, wrong size", agent: "Abacus" },
      { id: "u0003", amount: 480, text: "Upgrade the support inbox seat", agent: "Sieve" },
    ] as DeskRequest[],
  },
  log: {
    sign: "Sign-in sheet",
    title: ["Every handoff,", "signed in at the desk."],
    lead: "Scrub the morning. Each line is one agent handing work to another, and the last one is whatever you decided on the walk.",
    day: "Monday · 9:00 to 10:00",
  },
  lease: {
    sign: "Lease",
    title: "Rent a desk per agent.",
    lead: "Every desk comes with the floor, the walk, the approval desk and the log. The first three are on us.",
    includes: ["The live floor and the walk", "The approval desk with your limits", "Every handoff in the log, kept a year"],
  },
  tour: {
    eyebrow: "Open at nine",
    title: "Book a tour",
    lead: ["Twenty minutes on your own floor with your own agents.", "Bring the person who signs the refunds."],
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    times: ["9:00", "9:30", "10:00"],
    note: "Twenty minutes. No slides.",
  },
  footer: { links: ["Docs", "Security", "Changelog", "Terms"], note: "An office floor for your agents. Demo content." },
};

/* ── Palette: plaster and pine green; dark = night shift ── */

const LIGHT: PaletteVars = {
  "--background": "#e9e6e1",
  "--foreground": "#1b1b19",
  "--card": "#f4f2ee",
  "--card-foreground": "#1b1b19",
  "--popover": "#f7f5f2",
  "--popover-foreground": "#1b1b19",
  "--muted": "#dfdbd4",
  "--muted-foreground": "#5e5c57",
  "--border": "rgb(27 27 25 / 0.1)",
  "--input": "rgb(27 27 25 / 0.16)",
  "--secondary": "#dfdbd4",
  "--secondary-foreground": "#1b1b19",
  "--accent": "#dfdbd4",
  "--accent-foreground": "#1b1b19",
  "--primary": "#1f7a4d",
  "--primary-foreground": "#ffffff",
  "--ring": "#1f7a4d",
  "--nf-green": "#1f7a4d",
  "--nf-ink": "#1f201e",
  "--nf-sign": "#1f201e",
};
const DARK: PaletteVars = {
  "--background": "#1b1b1a",
  "--foreground": "#f0eee9",
  "--card": "#242422",
  "--card-foreground": "#f0eee9",
  "--popover": "#2a2a28",
  "--popover-foreground": "#f0eee9",
  "--muted": "#2f2f2c",
  "--muted-foreground": "#a3a19b",
  "--border": "rgb(255 255 255 / 0.09)",
  "--input": "rgb(255 255 255 / 0.15)",
  "--secondary": "#2f2f2c",
  "--secondary-foreground": "#f0eee9",
  "--accent": "#2f2f2c",
  "--accent-foreground": "#f0eee9",
  "--primary": "#3fae72",
  "--primary-foreground": "#0f1a13",
  "--ring": "#3fae72",
  "--nf-green": "#3fae72",
  "--nf-ink": "#121211",
  "--nf-sign": "#121211",
};
const PALETTE_CSS = paletteCss("ninefive-landing", LIGHT, DARK);

/** Dark panels (the board, the desk card, the log card, the lobby) keep their ink in both themes. */
const INK = "bg-(--nf-ink) text-[#f0eee9] [--background:#1f201e] [--foreground:#f0eee9] [--muted-foreground:#a3a19b] [--border:rgb(255_255_255/0.1)] [--card:#2a2a28] [--muted:#33332f] [--input:rgb(255_255_255/0.15)] [--popover:#2a2a28] [--popover-foreground:#f0eee9] [--secondary:#33332f] [--secondary-foreground:#f0eee9] [--accent:#33332f] [--accent-foreground:#f0eee9] [--card-foreground:#f0eee9]";
const DISPLAY = "font-semibold tracking-[-0.055em]";
const MONO = "font-mono text-[11px] tracking-[0.14em] uppercase";
const CARD = "rounded-[16px] border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_20px_40px_-24px_rgb(0_0_0/0.25)]";

const CSS = `@keyframes su-nf-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
.su-nf-in { animation: su-nf-in var(--su-dur-slow, 280ms) var(--su-ease-out, cubic-bezier(0.22, 1, 0.36, 1)) both; }
@keyframes su-nf-blink { 50% { opacity: .35; } }
.su-nf-blink { animation: su-nf-blink 1.2s steps(1) infinite; }
[data-still] .su-nf-in, [data-still] .su-nf-blink { animation: none; }
@media (prefers-reduced-motion: reduce) { .su-nf-in, .su-nf-blink { animation: none; } }`;

const STATE_WORD: Record<OfficeAgent["state"], string> = { working: "Working", thinking: "Thinking", blocked: "At the desk", done: "Handed off", idle: "At desk" };
const STATE_DOT: Record<OfficeAgent["state"], string> = { working: "bg-sky-400", thinking: "bg-violet-400", blocked: "bg-amber-400", done: "bg-emerald-400", idle: "bg-zinc-400" };

/* ── Small parts ── */

function Mark({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[16px] font-semibold tracking-[-0.02em]">
      <svg aria-hidden viewBox="0 0 20 20" className="size-5">
        <path d="M10 2 18 6 10 10 2 6Z" fill="var(--nf-green)" />
        <path d="M2 9.5 10 13.5 18 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M2 13 10 17 18 13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" opacity=".55" />
      </svg>
      {name}
    </span>
  );
}

/** A dark plaque hung on two wires: the section signs. */
function Sign({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden className="flex flex-col items-center">
      <div className="flex h-14 w-[112px] justify-between px-4">
        <span className="w-px bg-foreground/30" />
        <span className="w-px bg-foreground/30" />
      </div>
      <span className={cn("rounded-[6px] bg-(--nf-sign) px-4 py-2.5 text-[#f0eee9] ring-1 ring-white/12 shadow-[0_6px_14px_rgb(0_0_0/0.18)]", MONO, "text-[11.5px] font-semibold")}>{children}</span>
    </div>
  );
}

function Head({ sign, title, lead, id }: { sign: string; title: ReactNode; lead: string; id: string }) {
  return (
    <div className="mx-auto max-w-[900px] text-center">
      <Sign>{sign}</Sign>
      <h2 id={id} className={cn("mt-7 text-[40px] leading-[1.02] sm:text-[60px]", DISPLAY)}>
        {title}
      </h2>
      <p className="mx-auto mt-5 max-w-[52ch] text-[16px] leading-[1.6] text-muted-foreground">{lead}</p>
    </div>
  );
}

/* ── 01 The hero: the departures board and the live floor ── */

function Board({ agents, waiting, onRoom, onWalk }: { agents: OfficeAgent[]; waiting: string | null; onRoom: (a: OfficeAgent) => void; onWalk: () => void }) {
  const rooms = Object.fromEntries(CONFIG.rooms.map((r) => [r.id, r.label]));
  return (
    <div className="rounded-[14px] bg-[linear-gradient(140deg,#c6a271,#9c7a4e)] p-[9px] shadow-[0_18px_40px_-16px_rgb(60_40_10/0.5)]">
      <div className={cn("rounded-[8px] p-5 font-mono", INK, "bg-[#1d1f1c] bg-[repeating-linear-gradient(0deg,transparent_0_3px,rgb(255_255_255/0.025)_3px_4px)]")}>
        <div className="flex items-center justify-between border-b border-white/15 pb-3 text-[13px] tracking-[0.18em] uppercase">
          <span className="font-semibold">
            {CONFIG.brand} · {CONFIG.hero.board.title}
          </span>
          <span className="text-[#4fd08a]">{CONFIG.hero.board.time}</span>
        </div>
        <ul aria-label="Who is where" className="mt-3 flex flex-col">
          {agents.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => onRoom(a)} className="grid w-full grid-cols-[70px_74px_1fr] items-center gap-2 rounded-[4px] px-1.5 py-[7px] text-left text-[11.5px] tracking-[0.12em] uppercase outline-none hover:bg-white/6 focus-visible:ring-2 focus-visible:ring-[#4fd08a]">
                <span className="font-semibold">{rooms[a.room]}</span>
                <span className="text-white/75">{a.name}</span>
                <span className="flex items-center gap-2 text-white/75">
                  <span aria-hidden className={cn("size-1.5 rounded-full", STATE_DOT[a.state], a.state === "blocked" && "su-nf-blink")} />
                  {STATE_WORD[a.state]}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 border-t border-white/15 pt-3 text-[10px] tracking-[0.16em] text-white/55 uppercase">{CONFIG.hero.board.hint}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={onWalk} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#1f7a4d] px-3.5 font-sans text-[12.5px] font-medium text-white outline-none hover:bg-[#23895a] focus-visible:ring-2 focus-visible:ring-[#4fd08a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1d1f1c]">
            {CONFIG.hero.walk} <span aria-hidden>→</span>
          </button>
          <span aria-live="polite" className={cn("text-[11.5px]", waiting ? "text-amber-300" : "text-white/60")}>
            {waiting ?? "Nothing waits on you"}
          </span>
        </div>
      </div>
    </div>
  );
}

function Hero({ agents, waiting, onRoom, onWalk, theme }: { agents: OfficeAgent[]; waiting: string | null; onRoom: (a: OfficeAgent) => void; onWalk: () => void; theme: "auto" | "light" | "dark" }) {
  const active = agents.filter((a) => a.state === "working").length;
  const blocked = agents.some((a) => a.state === "blocked");
  return (
    <section id="floor" aria-labelledby="nf-hero" className="mx-auto max-w-[1440px] px-5 pt-12 pb-16 sm:px-8 lg:px-16 lg:pt-[72px] lg:pb-20">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-end">
        <div>
          <p className={cn(MONO, "flex items-center gap-2 text-[10.5px] text-muted-foreground")}>
            <span aria-hidden className="size-1.5 rounded-full bg-(--nf-green)" />
            {CONFIG.hero.eyebrow}
          </p>
          <h1 id="nf-hero" className={cn("mt-6 text-[54px] leading-[0.95] sm:text-[84px] lg:text-[88px]", DISPLAY)}>
            {CONFIG.hero.title[0]}
            <br />
            {CONFIG.hero.title[1]}
          </h1>
        </div>
        <div className="lg:pb-2">
          <p className="text-[16px] leading-[1.6] text-muted-foreground">{CONFIG.hero.lead}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#tour" className={buttonClass("primary", "lg", false, "rounded-full px-5")}>
              {CONFIG.cta}
            </a>
            <button type="button" onClick={onWalk} className={buttonClass("secondary", "lg", false, "rounded-full border border-border bg-card px-5")}>
              {CONFIG.hero.walk} <span aria-hidden>→</span>
            </button>
          </div>
        </div>
      </div>
      <div className="mt-10 grid items-center gap-8 lg:mt-12 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-6">
        <Board agents={agents} waiting={waiting} onRoom={onRoom} onWalk={onWalk} />
        <div className={cn("overflow-hidden", CARD)}>
          <div className={cn(MONO, "flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5 text-[10px] text-muted-foreground")}>
            <span className="flex items-center gap-2 text-foreground">
              <span aria-hidden className="size-1.5 rounded-full bg-(--nf-green)" />
              {CONFIG.hero.floor}
            </span>
            <span>
              {agents.length} agents · {active} active · {blocked ? "1 at the desk" : "desk clear"}
            </span>
          </div>
          <div className="px-2 py-4 sm:px-6">
            <AgentOffice rooms={CONFIG.rooms} agents={agents} theme={theme} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 03 The approval desk ── */

function Desk({ decision }: { decision: "approved" | "denied" | null }) {
  const [limit, setLimit] = useState(200);
  const { rows, through, waiting, waitingTotal } = sortDesk(CONFIG.desk.requests, limit, decision ? { r4471: decision } : {});
  const badge = { waits: "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300", through: "bg-muted text-muted-foreground", approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300", denied: "bg-red-100 text-red-800 dark:bg-red-400/15 dark:text-red-300" };
  const word = { waits: "Waits for you", through: "Went through", approved: "Approved by you", denied: "Denied by you" };
  return (
    <div className="mt-12 grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-6">
      <div className={cn("self-start rounded-[16px] p-5 sm:p-6", INK)}>
        <p className="text-[12.5px] text-white/75">Auto-approve up to</p>
        <p className={cn("mt-1 text-[48px] leading-none", DISPLAY)} aria-hidden>
          $<Odometer value={limit} />
        </p>
        <Slider aria-label="Auto-approve limit" label={<span className="sr-only">Auto-approve limit</span>} hideValue min={0} max={500} step={10} value={limit} onValueChange={setLimit} marks={[100, 200, 300, 400]} formatValue={(v) => `$${v}`} className="mt-5 [--su-accent:#3fae72]" />
        <dl className="mt-6 grid grid-cols-2 gap-4">
          <div>
            <dd className={cn("text-[26px] leading-none", DISPLAY)}>{through}</dd>
            <dt className="mt-1.5 text-[12px] text-white/60">went through, logged</dt>
          </div>
          <div>
            <dd className={cn("text-[26px] leading-none text-amber-300", DISPLAY)}>{waiting.length}</dd>
            <dt className="mt-1.5 text-[12px] text-white/60">wait for you · ${waitingTotal}</dt>
          </div>
        </dl>
        <p className={cn(MONO, "mt-6 text-[10px] text-white/50")}>At the desk now</p>
        <ul className="mt-2.5 flex flex-col gap-1.5">
          {waiting.length === 0 && <li className="rounded-[8px] bg-white/6 px-3 py-2 text-[12.5px] text-white/60">Nothing waits. Everything under ${limit} went through.</li>}
          {waiting.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 rounded-[8px] bg-white/6 px-3 py-2 text-[12.5px]">
              <span className="flex min-w-0 items-center gap-2">
                <span aria-hidden className="size-1.5 flex-none rounded-full bg-amber-300" />
                <span className="truncate">{r.text}</span>
              </span>
              <span className="font-mono text-[12px]">${r.amount}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul aria-label="Requests this morning" className={cn("self-start", CARD)}>
        {rows.map((r) => (
          <li key={r.id} className="grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-4 py-3.5 last:border-b-0 sm:px-5">
            <span className="text-right font-mono text-[12.5px] tabular-nums">${r.amount}</span>
            <span className="min-w-0">
              <span className="block truncate text-[14px]">{r.text}</span>
              <span className="text-[12px] text-muted-foreground">{r.agent}</span>
            </span>
            <span className={cn("rounded-full px-2.5 py-1 text-[11.5px] font-medium whitespace-nowrap transition-colors duration-(--su-dur) ease-(--su-ease-out)", badge[r.status])}>{word[r.status]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── 04 The sign-in sheet ── */

function SignIn({ log, anim }: { log: Handoff[]; anim: boolean }) {
  const [min, setMin] = useState(60);
  const k = handoffAt(log, min);
  const cur = log[k];
  const last = k === log.length - 1;
  return (
    <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6">
      <div className={cn("self-start rounded-[16px] p-5 sm:p-6", INK)}>
        <p className={cn(MONO, "text-[10px] text-white/55")}>{CONFIG.log.day}</p>
        <div className="mt-4">
          <Slider aria-label="Time on the floor" label={<span className="sr-only">Time on the floor</span>} min={0} max={60} step={1} value={min} onValueChange={setMin} tooltip="always" formatValue={clock} marks={[0, 15, 30, 45, 60].map((v) => ({ value: v, label: clock(v) }))} hideValue className="pt-8 [--su-accent:#f0eee9]" />
        </div>
        <div aria-live="polite" className="mt-8 border-t border-white/12 pt-5">
          {cur ? (
            <div key={k} className={anim ? "su-nf-in" : undefined}>
              <p className="text-[19px] font-semibold tracking-[-0.02em]">
                {cur.from} → {cur.to}
              </p>
              <p className={cn("mt-1 text-[13.5px]", last ? "text-amber-300" : "text-white/75")}>{cur.text}</p>
            </div>
          ) : (
            <p className="text-[13.5px] text-white/60">Nobody has signed in yet. The doors open at nine.</p>
          )}
          <p className="mt-4 text-[12px] text-white/50">{last ? "This last line is whatever you decided, on the walk or at the desk." : `${log.length - k - 1} more handoff${log.length - k - 1 === 1 ? "" : "s"} before ten.`}</p>
        </div>
      </div>
      <ol aria-label="Handoffs" className={cn("self-start", CARD)}>
        {log.map((h, i) => (
          <li key={i} className="border-b border-border last:border-b-0">
            <button type="button" aria-current={i === k ? "step" : undefined} onClick={() => setMin(h.at)} className={cn("grid w-full grid-cols-[48px_minmax(0,1fr)] gap-3 px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:px-5", i === k ? "bg-muted/70" : i > k ? "opacity-45" : "")}>
              <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">{clock(h.at)}</span>
              <span>
                <span className="block text-[13.5px] font-medium">
                  {h.from} → {h.to}
                </span>
                <span className={cn("block text-[12.5px]", i === log.length - 1 ? "text-amber-800 dark:text-amber-300" : "text-muted-foreground")}>{h.text}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ── 05 The lease ── */

function Lease() {
  const [desks, setDesks] = useState(12);
  const total = leaseFor(desks);
  return (
    <div className="mt-12 grid gap-8 lg:grid-cols-[minmax(0,620px)_minmax(0,1fr)] lg:gap-12">
      <div className={cn("p-5 sm:p-6", CARD)}>
        <Slider label="Agent desks" min={1} max={60} step={1} value={desks} onValueChange={setDesks} marks={[15, 30, 45]} />
        <div aria-hidden className="mt-5 grid grid-cols-10 gap-1.5 sm:grid-cols-15">
          {Array.from({ length: 60 }, (_, i) => (
            <span key={i} className={cn("aspect-[1/0.9] rounded-[3px] transition-colors duration-(--su-dur) ease-(--su-ease-out)", i < Math.min(desks, FREE_DESKS) ? "bg-(--nf-green)/40" : i < desks ? "bg-(--nf-green)" : "bg-muted")} />
          ))}
        </div>
        <p className="mt-4 flex items-center gap-2 text-[12px] text-muted-foreground">
          <span aria-hidden className="size-2 rounded-[2px] bg-(--nf-green)/40" />
          first {FREE_DESKS} desks free
        </p>
      </div>
      <div className="lg:pt-4">
        <p className={cn(MONO, "text-[10px] text-muted-foreground")}>A month on the floor</p>
        <p className={cn("mt-2 text-[56px] leading-none", DISPLAY)} aria-live="polite">
          $<Odometer value={total} />
        </p>
        <p className="mt-3 text-[13.5px] text-muted-foreground">
          ${DESK_PRICE} per desk after the first {FREE_DESKS}. {desks} desk{desks === 1 ? "" : "s"}, billed monthly.
        </p>
        <ul className="mt-6 border-t border-border pt-4">
          {CONFIG.lease.includes.map((l) => (
            <li key={l} className="py-1.5 text-[14px]">
              {l}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ── 06 Book a tour ── */

function Tour({ anim }: { anim: boolean }) {
  const [day, setDay] = useState("Tue");
  const [time, setTime] = useState("9:00");
  const [email, setEmail] = useState("");
  const [booked, setBooked] = useState<string | null>(null);
  const id = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setBooked(null);
      return;
    }
    setBooked(`Booked for ${day} at ${time}. The invite is on its way to ${email}.`);
  };
  return (
    <section id="tour" aria-labelledby="nf-tour" className="border-t border-border">
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_520px] lg:px-16 lg:py-28">
        <div>
          <p className={cn(MONO, "text-[10.5px] text-muted-foreground")}>{CONFIG.tour.eyebrow}</p>
          <h2 id="nf-tour" className={cn("mt-5 text-[48px] leading-[1] sm:text-[80px]", DISPLAY)}>
            {CONFIG.tour.title}{" "}
            <span key={time} className={cn("text-(--nf-green)", anim && "su-nf-in inline-block")}>
              at {time}.
            </span>
          </h2>
          <p className="mt-5 text-[16px] leading-[1.6] text-muted-foreground">
            {CONFIG.tour.lead[0]}
            <br />
            {CONFIG.tour.lead[1]}
          </p>
        </div>
        <form onSubmit={submit} className={cn("rounded-[16px] p-5 sm:p-6", INK)}>
          <p className={cn(MONO, "text-[10px] text-white/55")}>Lobby · tours</p>
          <SegmentedControl aria-label="Day" options={CONFIG.tour.days.map((d) => ({ value: d, label: d }))} value={day} onValueChange={setDay} className="mt-4 w-full [&>*]:flex-1" />
          <SegmentedControl aria-label="Time" options={CONFIG.tour.times.map((t) => ({ value: t, label: t }))} value={time} onValueChange={setTime} className="mt-2 w-full [&>*]:flex-1" />
          <label htmlFor={`${id}-email`} className="mt-5 block text-[13px] font-medium">
            Work email
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input id={`${id}-email`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.example" className="h-10 min-w-0 flex-1 rounded-[9px] bg-white/90 px-3 text-[14px] text-[#1b1b19] outline-none placeholder:text-[#8a8780] focus-visible:ring-2 focus-visible:ring-[#3fae72]" />
            <button type="submit" className="h-10 rounded-[9px] bg-[#1f7a4d] px-4 text-[14px] font-medium text-white outline-none hover:bg-[#23895a] focus-visible:ring-2 focus-visible:ring-[#3fae72] focus-visible:ring-offset-2 focus-visible:ring-offset-(--nf-ink)">
              Book the tour
            </button>
          </div>
          <p role="status" className={cn("mt-4 text-[12.5px]", booked ? "text-[#7fdca5]" : "text-white/55")}>
            {booked ?? CONFIG.tour.note}
          </p>
        </form>
      </div>
    </section>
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

export interface NinefiveLandingTemplateProps {
  /** Product name in the header, the board and the footer. Default CONFIG.brand ("Ninebell"). */
  brand?: string;
  /** "auto" (default) follows the host page's theme; "light" or "dark" keeps one. The floor follows it. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

const ROOM_STOP: Record<string, number> = { intake: 1, build: 2, support: 3, billing: 4 };

export function NinefiveLandingTemplate({ brand = CONFIG.brand, theme = "auto", className }: NinefiveLandingTemplateProps) {
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [decision, setDecision] = useState<"approved" | "denied" | null>(null);
  const [stop, setStop] = useState(0);
  const [moved, setMoved] = useState(false);
  const still = useStill();
  const anim = moved && !still;

  const refund = picks.support !== "credit";
  const blockedNow = refund && !decision && picks.support === "refund";
  const agents = CONFIG.agents.map((a) => {
    if (a.id === "abacus" && blockedNow) return { ...a, state: "blocked" as const, say: "Refund over the limit, need a yes" };
    if (a.id === "abacus" && decision === "approved") return { ...a, state: "working" as const, tool: "issue_refund", say: "Refunded $240.00 to order 4471" };
    return a;
  });
  const waiting = blockedNow ? "Abacus waits at the desk: $240" : null;

  const log: Handoff[] = [
    { at: 2, from: "Sieve", to: "Intake", text: "Opened 14 new tickets, 3 marked urgent" },
    { at: 14, from: "Sieve", to: "Lens", text: "Passed the 3 urgent ones for a closer read" },
    picks.intake === "keep" ? { at: 21, from: "Lens", to: "Wrench", text: "Linked two reports of one bug; repro for Build" } : { at: 21, from: "Lens", to: "Wrench", text: "Same checkout bug twice; one repro for Build" },
    picks.build === "review" ? { at: 33, from: "Wrench", to: "Review", text: "Fix ready, 42 of 42 green, waiting on a person" } : { at: 33, from: "Wrench", to: "Build", text: "Ran the suite: 1 of 42 red, fix started" },
    picks.support === "credit" ? { at: 41, from: "Kindly", to: "Customer", text: "Order 4471 arrived damaged; sent a $260 credit code" } : { at: 41, from: "Kindly", to: "Abacus", text: "Order 4471 arrived damaged; refund $240" },
    picks.support === "credit"
      ? { at: 47, from: "Abacus", to: "Books", text: "Nothing over the limit; the desk stays clear" }
      : decision === "approved"
        ? { at: 47, from: "Abacus", to: "Customer", text: "You approved it: $240.00 refunded to order 4471" }
        : decision === "denied"
          ? { at: 47, from: "Abacus", to: "Kindly", text: "You held the refund; back to Support for credit" }
          : { at: 47, from: "Abacus", to: "You", text: "Refund over the $200 limit, waiting at the desk" },
  ];

  const roomChips = CONFIG.rooms
    .map((r) => r.id)
    .sort((a, b) => ROOM_STOP[a] - ROOM_STOP[b])
    .map((id) => {
      const k = ROOM_STOP[id];
      const s = CONFIG.stops[k];
      const picked = s.choice?.options.find((o) => o.id === picks[id]);
      const here = stop === k;
      const desk = id === "billing";
      const status = desk ? (picks.support === "credit" ? "✓ clear" : decision ? `✓ ${decision}` : "waits for you") : picked ? `✓ ${picked.label.split(" ")[0].toLowerCase()}` : here ? "you are here" : "—";
      return { id, label: CONFIG.rooms.find((r) => r.id === id)?.label ?? id, status, here, done: Boolean(desk ? decision || picks.support === "credit" : picked), desk };
    });

  const walkTo = (k: number) => {
    setMoved(true);
    const sec = document.getElementById("walk");
    if (!sec) return;
    const track = sec.querySelector<HTMLElement>("[data-layout='pinned'] > div");
    const behavior = still ? "auto" : "smooth";
    if (!track) return sec.scrollIntoView({ behavior });
    const top = track.getBoundingClientRect().top + window.scrollY;
    const range = track.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (range * k) / (CONFIG.stops.length - 1), behavior });
  };

  return (
    <div
      data-palette="ninefive-landing"
      data-theme={theme === "auto" ? undefined : theme}
      data-still={still || undefined}
      className={cn("relative isolate w-full overflow-x-clip bg-background font-[family-name:var(--nf-font)] text-foreground", theme === "dark" && "dark", className)}
      style={{ "--nf-font": "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif", "--su-accent": "var(--primary)" } as CSSProperties}
    >
      <style href="su-palette-ninefive-landing" precedence="default">{PALETTE_CSS}</style>
      <style>{CSS}</style>
      <SiteHeader brand={<Mark name={brand} />} brandLabel={brand} nav={CONFIG.nav} signIn={{ label: "Sign in", href: "#" }} cta={{ label: CONFIG.cta, href: "#tour" }} />
      <main>
        <Hero agents={agents} waiting={waiting} onRoom={(a) => walkTo(ROOM_STOP[a.room] ?? 0)} onWalk={() => walkTo(0)} theme={theme} />

        <section id="walk" aria-labelledby="nf-walk" className="border-t border-border pt-16 lg:pt-20">
          <div className="px-5 sm:px-8">
            <Head id="nf-walk" sign={CONFIG.walk.sign} title={CONFIG.walk.title} lead={CONFIG.walk.lead} />
          </div>
          <OfficeWalkthrough
            rooms={CONFIG.rooms}
            agents={CONFIG.agents}
            stops={CONFIG.stops}
            theme={theme}
            layout={still ? "still" : "auto"}
            insetTop={76}
            className="mt-10"
            onStop={(s) => setStop(CONFIG.stops.indexOf(s))}
            onChoice={(s, o) => {
              setMoved(true);
              const room = s.focus ?? "";
              setPicks((p) => ({ ...p, [room]: o.id }));
              if (room === "support") setDecision(null);
            }}
            onApprove={() => setDecision("approved")}
            onDecline={() => setDecision("denied")}
            top={
              <ul aria-label="Rooms so far" className="flex flex-wrap gap-2 px-4 sm:px-6">
                {roomChips.map((c) => (
                  <li key={c.id} className={cn("inline-flex items-center gap-3 rounded-full border px-4 py-2 text-[12.5px] shadow-[0_2px_8px_rgb(0_0_0/0.06)]", c.desk && !c.done ? "border-transparent bg-(--nf-ink) text-[#f0eee9]" : "border-border bg-card/95 backdrop-blur")}>
                    <span className={cn(MONO, "text-[10px]")}>{c.label}</span>
                    <span className={cn("font-medium", c.done ? "text-(--nf-green)" : c.desk ? "text-amber-300" : "text-muted-foreground")}>{c.status}</span>
                  </li>
                ))}
              </ul>
            }
          />
        </section>

        <section id="desk" aria-labelledby="nf-desk" className="mx-auto max-w-[1440px] px-5 py-20 sm:px-8 lg:px-16 lg:py-24">
          <Head id="nf-desk" sign={CONFIG.desk.sign} title={CONFIG.desk.title} lead={CONFIG.desk.lead} />
          <Desk decision={picks.support === "credit" ? null : decision} />
        </section>

        <section id="log" aria-labelledby="nf-log" className="mx-auto max-w-[1440px] px-5 pb-20 sm:px-8 lg:px-16 lg:pb-24">
          <Head
            id="nf-log"
            sign={CONFIG.log.sign}
            title={
              <>
                {CONFIG.log.title[0]}
                <br />
                {CONFIG.log.title[1]}
              </>
            }
            lead={CONFIG.log.lead}
          />
          <SignIn log={log} anim={anim} />
        </section>

        <section id="lease" aria-labelledby="nf-lease" className="mx-auto max-w-[1440px] px-5 pb-20 sm:px-8 lg:px-16 lg:pb-24">
          <Head id="nf-lease" sign={CONFIG.lease.sign} title={CONFIG.lease.title} lead={CONFIG.lease.lead} />
          <Lease />
        </section>

        <Tour anim={anim} />
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-7 text-[13px] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-16">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Mark name={brand} />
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

export default NinefiveLandingTemplate;
