"use client";
/** @registry name="template-agent-badge-landing" type="block" title="Agent badge landing page" description="A pegboard landing page for agent access control: the hero badge hangs on a pegboard next to a printed turnstile log, its scopes toggle and Run again replays the agent's calls one by one; one API call prints a badge from two sliders; a call outside the scopes asks for a one-time pass; Pull takes a badge off its peg and the agent stops; every check is written down in order; and the price is per badge on the wall. Light and dark." */

/**
 * AgentBadgeLandingTemplate: the Lanyard landing. One concept: "every agent wears a badge, every tool checks it".
 * The page hangs on a pegboard (drawn in CSS, with SVG hooks): the hero badge and the turnstile's paper log, the wall of
 * badges you can pull, and the closing peg. One state runs through it: the scopes toggled on the hero badge decide what
 * the turnstile lets in, the passes granted below and the badges pulled from the wall are written into the check log,
 * and the closing badge is the hero badge, back on its peg. All copy lives in CONFIG. Light and dark palettes go through
 * paletteCss; the paper log stays paper in both. Nothing plays on first render; under reduced motion and `?still=1` a run
 * finishes at once and the logo wall holds still.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing, paletteCss, writeClipboard, type PaletteVars } from "@/lib/some-uiux/utils";
import type { Actor, Approval, ApprovalDecision } from "@/lib/some-uiux/types";
import { SiteHeader } from "@/components/ui/some-uiux/blocks/site/site-header";
import { wantsStill } from "@/components/ui/some-uiux/blocks/marketing/device-frame";
import { buttonClass } from "@/components/ui/some-uiux/button";
import { Slider } from "@/components/ui/some-uiux/slider";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { AgentBadge, type AgentBadgeState } from "@/components/ui/some-uiux/agent-badge/agent-badge";
import { changedSlot, clockAfter, daysLabel, filterLog, issueCode, lastWord, maskKey, monthlyPrice, runChecks, tally, toggleScope, wallAt, FREE_BADGES, type AgentCall, type CheckResult, type LogEntry } from "./agent-badge-landing-utils";

/* ── Everything a buyer edits: brand and copy ── */

export const CONFIG = {
  brand: "Lanyard",
  /** The company the demo badges are issued to. */
  issuer: "Brightline Ltd",
  nav: [
    { label: "Badges", href: "#badges" },
    { label: "Turnstile", href: "#turnstile" },
    { label: "Wall", href: "#wall" },
    { label: "Price", href: "#price" },
  ],
  cta: "Start issuing",
  hero: {
    eyebrow: "Access for AI agents",
    title: ["Every agent gets a badge.", "Every tool checks it."],
    lead: "Scopes, a spend cap and an end date, issued by API and checked at every call. Toggle what the badge allows, then send the agent to work.",
    secondary: "Read the API",
    peg: "Peg 04 · live check",
  },
  agent: { name: "Invoice clerk", role: "Finance ops", id: "invoice-clerk", avatar: "/demo/avatars/sana-whitfield.svg" },
  scopes: ["invoices:read", "ledger:read", "email:draft", "email:send", "payments:write"],
  granted: ["invoices:read", "ledger:read", "email:draft"],
  keyPrefix: "ly_live_",
  logos: {
    title: "On the wall at 140 teams",
    names: ["Harrowgate", "KILNWORK", "MOSS & LANTERN", "Petrel Labs", "ondine", "QUARRY POST", "Fairlight", "Cobbleton", "Wrenfield", "SALTBOX", "Ashby & Co", "Tidewater", "Marlowe Row", "IRONBARK", "glenmore", "Pinfold"],
  },
  print: {
    eyebrow: "Print a badge",
    title: ["One call prints it"],
    lead: "Pick how long it lasts and what it may spend. The code and the badge follow each other.",
    keyBody: "3c81e0aa",
    keyTail: "9b4d",
  },
  turnstile: {
    eyebrow: "The turnstile",
    title: ["Outside its", "scopes, it asks"],
    lead: "A call the badge does not cover stops at the turnstile. Grant a one-time pass or keep it out; the badge itself does not change.",
  },
  wall: {
    eyebrow: "Take it back",
    title: ["Pull a badge,", "the agent stops"],
    lead: "Revoking is taking the badge off its peg. The next call fails, so the agent stops where it stands.",
  },
  log: { eyebrow: "Written down", title: ["Every check, in order"], paper: "Today, every check" },
  price: {
    eyebrow: "Price",
    title: ["Pay per badge", "on the wall"],
    lead: "The first five are free. Badges, not seats: people never need one.",
  },
  closing: { title: ["Hang it up.", "Send it out."], install: "npm i @lanyard/sdk", role: "Back on its peg" },
  footer: { links: ["Docs", "Status", "Security", "Changelog"], note: "Demo content" },
};

/** The calls the hero agent makes on every run, in order. */
const CALLS: AgentCall[] = [
  { tool: "invoices.read", scope: "invoices:read", did: "Read 14 open invoices", wants: "Read 14 open invoices", at: "14:02" },
  { tool: "ledger.read", scope: "ledger:read", did: "Matched 11 to payments", wants: "Match invoices to payments", at: "14:02" },
  { tool: "email.draft", scope: "email:draft", did: "Drafted 3 reminders", wants: "Draft 3 reminders", at: "14:03" },
  { tool: "email.send", scope: "email:send", did: "Sent 3 reminders", wants: "Send 3 reminders", at: "14:03" },
  { tool: "payments.write", scope: "payments:write", did: "Refunded a double charge, $86.00", wants: "Refund a double charge, $86.00", at: "14:04" },
];

/** The badges on the wall, with where each agent stops when its badge is pulled. */
const WALL = [
  { name: "Invoice clerk", team: "Finance ops", stop: "Stopped at email.send, 2 of 3 reminders queued, none sent" },
  { name: "Ticket triage", team: "Support", stop: "Stopped at tickets.assign, 9 tickets left unsorted" },
  { name: "Lead scout", team: "Sales", stop: "Stopped at crm.write, 4 leads kept as drafts" },
  { name: "Release notes", team: "Engineering", stop: "Stopped at docs.publish, the draft stays private" },
  { name: "Shift roster", team: "People ops", stop: "Stopped at calendar.write, no shifts moved" },
  { name: "Access audit", team: "Security", stop: "Stopped at report.send, findings held" },
  { name: "Refund checker", team: "Finance ops", stop: "Stopped at payments.read, 0 refunds checked" },
  { name: "Weekly digest", team: "Leadership", stop: "Stopped at email.send, the digest stays unsent" },
  { name: "Vendor intake", team: "Procurement", stop: "Stopped at forms.read, 2 vendors waiting" },
  { name: "Churn watch", team: "Customer success", stop: "Stopped at crm.read, no alerts raised" },
  { name: "Test runner", team: "Engineering", stop: "Stopped at ci.trigger, the suite did not start" },
  { name: "Contract reader", team: "Legal", stop: "Stopped at files.read, 1 contract half read" },
];

const STEP_MS = 600;

/* ── Palette: warm pegboard grey and badge green; dark = graphite with mint ── */

const LIGHT: PaletteVars = {
  "--background": "#f0eee9",
  "--foreground": "#151515",
  "--card": "#fbfaf8",
  "--card-foreground": "#151515",
  "--popover": "#fbfaf8",
  "--popover-foreground": "#151515",
  "--muted": "#e6e3dc",
  "--muted-foreground": "#66645e",
  "--border": "rgb(21 21 21 / 0.1)",
  "--input": "rgb(21 21 21 / 0.16)",
  "--secondary": "#e6e3dc",
  "--secondary-foreground": "#151515",
  "--accent": "#e6e3dc",
  "--accent-foreground": "#151515",
  "--primary": "#151515",
  "--primary-foreground": "#fafaf9",
  "--ring": "#138048",
  "--ly-green": "#138048",
  "--ly-green-ink": "#ffffff",
  "--ly-band": "#f5f4f0",
  "--ly-board-a": "#e9e7e2",
  "--ly-board-b": "#d9d7d1",
  "--ly-hole": "#4a4235",
  "--ly-hole-lip": "rgb(255 255 255 / 0.65)",
  "--ly-light": "rgb(255 255 255 / 0.55)",
  "--ly-shade": "rgb(0 0 0 / 0.08)",
};
const DARK: PaletteVars = {
  "--background": "#17181a",
  "--foreground": "#f1f0ed",
  "--card": "#1d1f23",
  "--card-foreground": "#f1f0ed",
  "--popover": "#1d1f23",
  "--popover-foreground": "#f1f0ed",
  "--muted": "#26282c",
  "--muted-foreground": "#a3a5aa",
  "--border": "rgb(255 255 255 / 0.09)",
  "--input": "rgb(255 255 255 / 0.15)",
  "--secondary": "#26282c",
  "--secondary-foreground": "#f1f0ed",
  "--accent": "#26282c",
  "--accent-foreground": "#f1f0ed",
  "--primary": "#f1f0ed",
  "--primary-foreground": "#151515",
  "--ring": "#3ddc97",
  "--ly-green": "#3ddc97",
  "--ly-green-ink": "#0b2a1c",
  "--ly-band": "#1a1b1e",
  "--ly-board-a": "#3a3632",
  "--ly-board-b": "#24221f",
  "--ly-hole": "#0e0d0c",
  "--ly-hole-lip": "rgb(255 220 180 / 0.12)",
  "--ly-light": "rgb(255 196 140 / 0.16)",
  "--ly-shade": "rgb(0 0 0 / 0.35)",
};
const PALETTE_CSS = paletteCss("agent-badge-landing", LIGHT, DARK);

/** The turnstile's paper: the same cream in both themes. */
const PAPER = "bg-[#f6f0e1] text-[#2a2824] [--foreground:#2a2824] [--muted-foreground:#625d50] shadow-[0_18px_40px_-14px_rgb(0_0_0/0.35),0_2px_4px_rgb(0_0_0/0.08)]";

const CSS = `
.su-ly-board {
  background-color: var(--ly-board-b);
  background-image:
    radial-gradient(circle at 50% 50%, var(--ly-hole) 0 6px, var(--ly-hole-lip) 6.6px, transparent 7.6px),
    radial-gradient(ellipse 70% 90% at 12% 0%, var(--ly-light), transparent 70%),
    linear-gradient(180deg, var(--ly-board-a), var(--ly-board-b));
  background-size: 54px 54px, 100% 100%, 100% 100%;
  background-position: 13px 10px, 0 0, 0 0;
  box-shadow: inset 0 14px 24px -16px var(--ly-shade), inset 0 -14px 24px -16px var(--ly-shade);
}
@keyframes su-ly-in { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
@keyframes su-ly-stamp { 0% { opacity: 0; transform: scale(1.5) rotate(-3deg); } 60% { opacity: 1; transform: scale(0.94) rotate(-3deg); } 100% { transform: scale(1) rotate(-3deg); } }
@keyframes su-ly-swap { from { opacity: 0; filter: blur(4px); transform: translateY(6px); } to { opacity: 1; filter: none; transform: none; } }
.su-ly-in { animation: su-ly-in 320ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
.su-ly-stamp { animation: su-ly-stamp 360ms cubic-bezier(0.22, 1, 0.36, 1) 120ms backwards; }
.su-ly-swap { animation: su-ly-swap 520ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
@media (prefers-reduced-motion: reduce) { .su-ly-in, .su-ly-stamp, .su-ly-swap { animation: none; } }
`;

/* ── Hooks ── */

const onMotionChange = (cb: () => void) => {
  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
};
/** Still for shots and reduced motion: `?still=1` or prefers-reduced-motion. False on the server and while hydrating, so the HTML matches. */
const useStill = () => useSyncExternalStore(onMotionChange, wantsStill, () => false);

/** Whether an element is on screen, so timers only run while someone can see them. */
function useSeen(ref: React.RefObject<HTMLElement | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver(([e]) => setSeen(!!e?.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return seen;
}

/* ── Small parts ── */

function Mark({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[16px] font-semibold tracking-[-0.01em]">
      <span aria-hidden className="relative grid size-[22px] place-items-center rounded-[6px] bg-foreground">
        <span className="h-[5px] w-[11px] rounded-full bg-(--ly-green)" />
      </span>
      {name}
    </span>
  );
}

function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase", className)}>
      <span aria-hidden className="h-2 w-6 rounded-full bg-(--ly-green)" />
      {children}
    </p>
  );
}

function Head({ id, eyebrow, title, lead, className }: { id: string; eyebrow: string; title: string[]; lead?: string; className?: string }) {
  return (
    <div className={className}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className="mt-5 text-[40px] leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-[52px] lg:text-[56px]">
        {title.map((t, i) => (
          <span key={t} className="block">
            {t}
            {i < title.length - 1 ? " " : ""}
          </span>
        ))}
      </h2>
      {lead && <p className="mt-5 max-w-[560px] text-[15.5px] leading-[1.6] text-muted-foreground">{lead}</p>}
    </div>
  );
}

const GREEN_BTN = cn("inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-(--ly-green) px-5 text-[14px] font-medium text-(--ly-green-ink) transition-[filter,transform] duration-(--su-dur-fast) ease-(--su-ease-out) hover:brightness-110 active:scale-[.97] motion-reduce:transition-none", focusRing);

function Avatar() {
  // eslint-disable-next-line @next/next/no-img-element -- a small illustrated portrait, no layout shift
  return <img src={CONFIG.agent.avatar} alt="" className="size-full object-cover" />;
}

/** Three J hooks screwed into the board, drawn. */
function Hooks({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 240 200" aria-hidden className={cn("pointer-events-none drop-shadow-[10px_14px_10px_rgb(0_0_0/0.28)]", className)}>
      <defs>
        <linearGradient id={`${id}m`} x1="0" x2="1">
          <stop offset="0" stopColor="#8d9096" />
          <stop offset="0.35" stopColor="#f4f5f7" />
          <stop offset="0.6" stopColor="#b8bbc1" />
          <stop offset="1" stopColor="#6f7278" />
        </linearGradient>
      </defs>
      {[30, 110, 190].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i === 1 ? -6 : 4})`}>
          <rect x="-9" y="0" width="18" height="16" rx="3" fill={`url(#${id}m)`} />
          <path d={`M0 12 V${118 + i * 6} q0 26 22 26 q14 0 14 -18`} fill="none" stroke={`url(#${id}m)`} strokeWidth="9" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}

function Stamp({ verdict, fresh }: { verdict: "in" | "out"; fresh?: boolean }) {
  return (
    <span
      className={cn(
        "inline-grid h-[20px] min-w-9 -rotate-3 place-items-center rounded-[3px] border-[1.5px] px-1 font-mono text-[10.5px] font-bold tracking-[0.08em] uppercase",
        verdict === "in" ? "border-[#1d6b41] text-[#1d6b41]" : "border-[#a5342e] text-[#a5342e]",
        fresh && "su-ly-stamp",
      )}
    >
      {verdict === "in" ? "In" : "Out"}
    </span>
  );
}

/** The paper turnstile log: the hero's checks, written as they happen. */
function TurnstilePaper({ results, shown, agent, fresh }: { results: CheckResult[]; shown: number; agent: string; fresh: boolean }) {
  const rows = results.slice(0, shown);
  const t = tally(rows);
  return (
    <div className={cn("relative rotate-[0.6deg] rounded-[4px] px-5 pt-6 pb-3 font-mono", PAPER)}>
      <span aria-hidden className="absolute top-2.5 left-1/2 h-2 w-12 -translate-x-1/2 rounded-full bg-[#2a2824]/12 shadow-[inset_0_1px_2px_rgb(0_0_0/0.25)]" />
      <div className="flex items-baseline justify-between gap-3 border-b-2 border-[#2a2824] pb-2">
        <p className="text-[12.5px] font-bold tracking-[0.12em] uppercase">Turnstile</p>
        <p className="text-[10.5px] tracking-[0.1em] text-[#625d50] uppercase">
          {agent} · {t.in} in · {t.out} out
        </p>
      </div>
      <ol aria-label="Checks on this run" aria-live="polite" className="min-h-[200px]">
        {rows.length === 0 && <li className="py-12 text-center text-[11.5px] text-[#625d50]">No calls yet. The badge is on its peg.</li>}
        {rows.map((r) => (
          <li key={r.tool} className={cn("grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 border-b border-[#2a2824]/12 py-2.5 last:border-b-0", fresh && "su-ly-in")}>
            <span className="text-[11.5px] text-[#625d50]">{r.at}</span>
            <span className="min-w-0">
              <span className="block truncate text-[12.5px]">{r.tool}</span>
              <span className="block truncate text-[10.5px] text-[#625d50]">{r.verdict === "in" ? (r.pass ? `${r.did}, one-time pass` : r.did) : `needs ${r.scope}`}</span>
            </span>
            <Stamp verdict={r.verdict} fresh={fresh} />
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ── 01 The hero: the badge and the turnstile on the pegboard ── */

interface HeroRun {
  results: CheckResult[];
  shown: number;
  running: boolean;
  runs: number;
}

function Hero({ granted, onToggle, run, onRun, brand }: { granted: string[]; onToggle: (id: string) => void; run: HeroRun; onRun: () => void; brand: string }) {
  const done = !run.running && run.shown === run.results.length;
  const last = done ? lastWord(run.results) : undefined;
  const state: AgentBadgeState = run.running ? "active" : last ? (last.verdict === "out" ? "denied" : "checked") : "active";
  const t = tally(run.results.slice(0, run.shown));
  return (
    <section aria-labelledby="ly-hero" className="relative">
      <div className="mx-auto grid max-w-[1152px] gap-8 px-5 pt-14 pb-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end lg:gap-10 xl:px-0 lg:pt-[88px] lg:pb-14">
        <div>
          <Eyebrow>{CONFIG.hero.eyebrow}</Eyebrow>
          <h1 id="ly-hero" className="mt-5 text-[42px] leading-[0.98] font-semibold tracking-[-0.05em] sm:text-[56px] xl:text-[64px]">
            {CONFIG.hero.title[0]}
            <br />
            <span className="text-muted-foreground">{CONFIG.hero.title[1]}</span>
          </h1>
        </div>
        <div>
          <p className="text-[15px] leading-[1.6] text-muted-foreground">{CONFIG.hero.lead}</p>
          <div className="mt-6 flex flex-wrap items-center gap-5">
            <a href="#badges" className={GREEN_BTN}>
              {CONFIG.cta}
            </a>
            <a href="#badges" className={cn("inline-flex items-center gap-1.5 rounded-md text-[14px] font-medium underline-offset-4 hover:underline", focusRing)}>
              {CONFIG.hero.secondary} <span aria-hidden>→</span>
            </a>
          </div>
        </div>
      </div>

      <div className="su-ly-board relative overflow-hidden">
        <Hooks className="absolute top-6 -left-6 hidden w-[240px] md:block" />
        <div className="relative mx-auto grid max-w-[1152px] items-start justify-items-center gap-10 px-5 py-10 sm:px-8 md:grid-cols-[318px_minmax(0,440px)] md:justify-center md:gap-14 lg:gap-[76px] lg:py-8">
          <div className="w-[318px] max-w-full rounded-[28px] border border-(--ly-green)/70 p-2 shadow-[0_0_0_4px_color-mix(in_srgb,var(--ly-green)_10%,transparent)]">
            <AgentBadge
              agent={{ name: CONFIG.agent.name, role: `${CONFIG.agent.role} · ${CONFIG.issuer}`, avatar: <Avatar /> }}
              issuer={`${brand} · ${CONFIG.issuer}`}
              scopes={CONFIG.scopes.map((s) => ({ id: s, label: s, granted: granted.includes(s) }))}
              onScopeToggle={run.running ? undefined : onToggle}
              cap={{ spent: 12.4, limit: 40 }}
              expires={{ label: "14 days", left: 0.62 }}
              keyTail="4f2a"
              keyPrefix={CONFIG.keyPrefix}
              state={state}
              check={last ? { tool: last.tool, ok: last.verdict === "in", reason: last.verdict === "out" ? `needs ${last.scope}` : undefined } : undefined}
              footer={
                <button type="button" onClick={onRun} disabled={run.running} className={cn(GREEN_BTN, "h-9 w-full rounded-[10px] disabled:cursor-default disabled:bg-foreground/[0.06] disabled:text-muted-foreground disabled:hover:brightness-100")}>
                  {run.running ? "At work…" : "Run again"}
                </button>
              }
            />
          </div>
          <div className="w-full max-w-[440px] md:mt-6">
            <p className="mb-4 flex items-center justify-between gap-3 rounded-full bg-card/85 px-3.5 py-2 font-mono text-[10.5px] tracking-[0.1em] uppercase shadow-[0_1px_2px_rgb(0_0_0/0.08)] backdrop-blur">
              <span className="flex items-center gap-2 font-semibold">
                <span aria-hidden className="size-1.5 rounded-full bg-(--ly-green)" />
                {CONFIG.hero.peg}
              </span>
              <span className="hidden text-muted-foreground sm:inline">
                {granted.length} scopes · {t.in} in · {t.out} out
              </span>
            </p>
            <TurnstilePaper results={run.results} shown={run.shown} agent={CONFIG.agent.name} fresh={run.runs > 0} />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 02 The logo wall ── */

const LOGO_STYLE = [
  "font-serif text-[19px] italic",
  "font-sans text-[13px] font-bold tracking-[0.24em]",
  "font-serif text-[15px] font-semibold tracking-[0.12em]",
  "font-sans text-[17px] font-bold tracking-[-0.02em]",
  "font-sans text-[18px] font-semibold tracking-[-0.03em] lowercase",
  "font-mono text-[12.5px] font-bold tracking-[0.28em]",
  "font-serif text-[18px]",
  "font-sans text-[15px] font-medium",
];

function LogoWall({ still }: { still: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (still || paused || !seen) return;
    const t = setInterval(() => setTick((n) => n + 1), 2600);
    return () => clearInterval(t);
  }, [still, paused, seen]);
  const names = CONFIG.logos.names;
  const wall = wallAt(names, 8, tick);
  const prev = tick > 0 ? wallAt(names, 8, tick - 1) : wall;
  const changed = changedSlot(prev, wall);
  const hidden = names.filter((n) => !wall.includes(n));
  return (
    <section aria-labelledby="ly-logos" className="mx-auto max-w-[1152px] px-5 pt-20 pb-24 sm:px-8 xl:px-0">
      <h2 id="ly-logos" className="text-center text-[13.5px] text-muted-foreground">
        {CONFIG.logos.title}
      </h2>
      <div ref={ref} className="mt-8 grid grid-cols-2 gap-x-6 gap-y-9 sm:mt-10 sm:grid-cols-4 sm:gap-y-12">
        {wall.map((n, i) => (
          <span key={`${i}-${n}`} className={cn("grid h-8 place-items-center text-center text-foreground/80", LOGO_STYLE[names.indexOf(n) % LOGO_STYLE.length], i === changed && tick > 0 && "su-ly-swap")}>
            {n}
          </span>
        ))}
      </div>
      <p className="sr-only">Also: {hidden.join(", ")}</p>
      <div className="mt-10 flex justify-center">
        <button
          type="button"
          aria-pressed={paused}
          aria-label={paused ? "Play logo swaps" : "Pause logo swaps"}
          onClick={() => setPaused((p) => !p)}
          className={cn("inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border bg-card/60 px-3.5 text-[12.5px] text-muted-foreground transition-colors hover:text-foreground", focusRing)}
        >
          {paused ? (
            <svg viewBox="0 0 12 12" aria-hidden className="size-2.5 fill-current">
              <path d="M3 2v8l7-4z" />
            </svg>
          ) : (
            <svg viewBox="0 0 12 12" aria-hidden className="size-2.5 fill-current">
              <path d="M3 2h2v8H3zM7 2h2v8H7z" />
            </svg>
          )}
          {paused ? "Play" : "Pause"}
        </button>
      </div>
    </section>
  );
}

/* ── 03 Print a badge ── */

function KeyField({ body, tail }: { body: string; tail: string }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const full = maskKey(CONFIG.keyPrefix, body, tail, true);
  const hold = { onPointerDown: () => setShown(true), onPointerUp: () => setShown(false), onPointerLeave: () => setShown(false), onBlur: () => setShown(false) };
  const keys = {
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setShown(true);
      }
    },
    onKeyUp: () => setShown(false),
  };
  return (
    <div className="mt-5 flex h-9 w-full items-center gap-2 rounded-[10px] border bg-card pr-1.5 pl-3">
      <p className="min-w-0 flex-1 truncate font-mono text-[12.5px]">
        <span aria-hidden>{maskKey(CONFIG.keyPrefix, body, tail, shown)}</span>
        <span className="sr-only">{shown ? full : `${CONFIG.keyPrefix} key, hidden, ends in ${tail.split("").join(" ")}`}</span>
      </p>
      <button type="button" aria-label="Hold to reveal" aria-pressed={shown} {...hold} {...keys} className={cn("grid size-7 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground", focusRing)}>
        <svg viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.4" className="size-3.5">
          <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8Z" />
          <circle cx="8" cy="8" r="2" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={copied ? "Copied" : "Copy"}
        onClick={() => {
          void writeClipboard(full).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1400);
          });
        }}
        className={cn("grid size-7 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground", focusRing)}
      >
        <svg viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
          {copied ? <path d="m3.5 8.5 3 3 6-7" /> : <><rect x="5.25" y="5.25" width="8" height="8" rx="1.75" /><path d="M10.75 5.25V4A1.75 1.75 0 0 0 9 2.25H4A1.75 1.75 0 0 0 2.25 4v5A1.75 1.75 0 0 0 4 10.75h1.25" /></>}
        </svg>
      </button>
    </div>
  );
}

function Print({ brand }: { brand: string }) {
  const [days, setDays] = useState(14);
  const [cap, setCap] = useState(40);
  const [lang, setLang] = useState<"ts" | "curl">("ts");
  const uid = useId();
  const scopes = CONFIG.granted;
  const code = issueCode(lang, { brand, agent: CONFIG.agent.id, scopes, days, cap });
  return (
    <section id="badges" aria-labelledby="ly-print" className="mx-auto grid max-w-[1152px] gap-12 px-5 pt-8 pb-24 sm:px-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-24 xl:px-0 lg:pb-[120px]">
      <div className="min-w-0">
        <Head id="ly-print" {...CONFIG.print} />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 sm:gap-8">
          <Slider label="Expires in" value={days} onValueChange={setDays} min={1} max={90} step={1} formatValue={daysLabel} />
          <Slider label="Spend cap" value={cap} onValueChange={setCap} min={5} max={250} step={5} formatValue={(v) => `$${v}`} />
        </div>
        <SegmentedControl
          role="tablist"
          size="sm"
          aria-label="Language"
          className="mt-8"
          value={lang}
          onValueChange={(v) => setLang(v as "ts" | "curl")}
          options={[
            { value: "ts", label: "TypeScript", id: `${uid}-ts`, controls: `${uid}-code` },
            { value: "curl", label: "curl", id: `${uid}-curl`, controls: `${uid}-code` },
          ]}
        />
        <div id={`${uid}-code`} role="tabpanel" aria-labelledby={`${uid}-${lang}`} className="mt-3">
          <CodeBlock code={code} language={lang === "ts" ? "ts" : "bash"} filename={lang === "ts" ? "issue.ts" : "issue.sh"} className="bg-[#f7f6f2] dark:bg-muted/30" />
        </div>
      </div>
      <div className="mx-auto w-[300px] max-w-full lg:mt-6">
        <AgentBadge
          clip={false}
          agent={{ name: CONFIG.agent.name, role: CONFIG.agent.role, avatar: <Avatar /> }}
          issuer={`${brand} · ${CONFIG.issuer}`}
          scopes={scopes.map((s) => ({ id: s, label: s, granted: true }))}
          cap={{ spent: 0, limit: cap }}
          expires={{ label: daysLabel(days), left: 1 }}
          keyTail={CONFIG.print.keyTail}
          keyPrefix={CONFIG.keyPrefix}
          className="[&>article>div:first-child]:relative [&>article>div:first-child]:before:absolute [&>article>div:first-child]:before:top-3 [&>article>div:first-child]:before:left-1/2 [&>article>div:first-child]:before:h-2 [&>article>div:first-child]:before:w-11 [&>article>div:first-child]:before:-translate-x-1/2 [&>article>div:first-child]:before:rounded-full [&>article>div:first-child]:before:bg-(--ly-green)"
        />
        <KeyField body={CONFIG.print.keyBody} tail={CONFIG.print.keyTail} />
      </div>
    </section>
  );
}

/* ── 04 The turnstile: outside its scopes, it asks ── */

const ACTORS: Actor[] = [{ id: "clerk", type: "agent", label: CONFIG.agent.name } as Actor];
const ASKED_AT = 1_765_000_000_000;

function Turnstile({ results, decided, onDecide, onReset }: { results: CheckResult[]; decided: Record<string, "pass" | "out">; onDecide: (tool: string, d: "pass" | "out") => void; onReset: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const waiting = results.find((r) => r.verdict === "out" && !decided[r.tool]);
  const approvals: Approval[] = waiting
    ? [{ id: waiting.tool, actor: "clerk", title: `Let ${CONFIG.agent.name} call ${waiting.tool} once`, detail: `${waiting.wants}. The badge needs ${waiting.scope}.`, requestedAt: ASKED_AT }]
    : [];
  return (
    <div className="min-w-0">
      <ApprovalPrompt
        approvals={approvals}
        actors={ACTORS}
        history={0}
        now={ASKED_AT + 30_000}
        labels={{ approve: "Allow once", deny: "Keep out", region: "Turnstile asks" }}
        onDecision={(a: Approval, d: ApprovalDecision) => onDecide(a.id, d === "approved" ? "pass" : "out")}
        empty={
          <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3.5 text-[13.5px]">
            <span className="text-muted-foreground">Nothing waiting at the turnstile. The badge did not change.</span>
            <button type="button" onClick={onReset} className={buttonClass("secondary", "sm")}>
              Start over
            </button>
          </div>
        }
      />
      <ul aria-label="Calls on this run" className="mt-4 flex flex-col gap-1">
        {results.map((r) => {
          const d = decided[r.tool];
          const ok = r.verdict === "in" || d === "pass";
          const isOpen = open === r.tool;
          return (
            <li key={r.tool} className={cn("rounded-[10px]", !ok && "bg-foreground/[0.04]")}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : r.tool)}
                className={cn("grid w-full cursor-pointer grid-cols-[20px_minmax(0,128px)_minmax(0,1fr)_auto] items-center gap-3 rounded-[10px] px-2.5 py-2 text-left text-[13px] hover:bg-foreground/[0.04]", focusRing)}
              >
                <span aria-hidden className="grid size-5 place-items-center rounded-[5px] border font-mono text-[10px] text-muted-foreground uppercase">
                  {r.tool[0]}
                </span>
                <span className="truncate font-mono text-[12px] text-muted-foreground">{r.tool}</span>
                <span className="min-w-0 truncate">
                  {r.wants}
                  {d === "pass" ? " (one-time pass)" : ""}
                </span>
                <span className="flex items-center gap-2 text-[12px] text-muted-foreground tabular-nums">
                  {STEP_MS}ms
                  {ok ? (
                    <svg viewBox="0 0 16 16" aria-label="Let through" className="size-3.5 text-(--ly-green)" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m3.5 8.5 3 3 6-7" />
                    </svg>
                  ) : (
                    <span className="flex items-center gap-1 text-[#a8281f] dark:text-[#ff7b72]">
                      <svg viewBox="0 0 16 16" aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                        <circle cx="8" cy="8" r="6" />
                        <path d="m6 6 4 4m0-4-4 4" />
                      </svg>
                      {d === "out" ? "Kept out" : "Failed"}
                    </span>
                  )}
                </span>
              </button>
              {(!ok || isOpen) && (
                <p className="pb-2.5 pl-[calc(20px+0.75rem+0.625rem+128px+0.75rem)] text-[12.5px] text-muted-foreground max-sm:pl-[calc(20px+1.375rem)]">
                  {ok ? `Checked against ${r.scope}${d === "pass" ? " on a one-time pass" : ""}, at ${r.at}.` : `Turned away: needs ${r.scope}`}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── 05 The wall: pull a badge ── */

function WallBadge({ b, pulled, onPull }: { b: (typeof WALL)[number]; pulled: boolean; onPull: () => void }) {
  return (
    <li className="relative">
      <div
        className={cn(
          "relative flex h-full min-h-[128px] flex-col rounded-[12px] border bg-card px-3 pt-5 pb-3 shadow-[0_14px_28px_-14px_rgb(0_0_0/0.45),0_1px_2px_rgb(0_0_0/0.08)] transition-[opacity,transform,box-shadow,background-color] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
          pulled && "translate-y-1.5 border-dashed border-foreground/25 bg-card/25 opacity-80 shadow-none",
        )}
      >
        <span aria-hidden className={cn("absolute top-2 left-1/2 h-1.5 w-7 -translate-x-1/2 rounded-full", pulled ? "bg-foreground/20" : "bg-(--ly-green)")} />
        <p className="truncate text-[13.5px] font-semibold tracking-[-0.01em]">{b.name}</p>
        <p className="truncate text-[11.5px] text-muted-foreground">{b.team}</p>
        {pulled ? (
          <>
            <p className="mt-1.5 line-clamp-3 text-[11px] leading-snug text-muted-foreground">{b.stop}</p>
            <button type="button" onClick={onPull} className={cn("mt-auto h-7 w-full cursor-pointer rounded-[7px] text-[12px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline", focusRing)} aria-label={`Hang ${b.name}'s badge back`}>
              Hang back
            </button>
          </>
        ) : (
          <button type="button" onClick={onPull} aria-label={`Pull ${b.name}'s badge`} className={cn("mt-auto h-7 w-full cursor-pointer rounded-[7px] border bg-background/60 text-[12px] font-medium transition-colors hover:bg-foreground/[0.06]", focusRing)}>
            Pull
          </button>
        )}
      </div>
    </li>
  );
}

/* ── 06 The log ── */

function LogPaper({ entries, filter, fresh }: { entries: LogEntry[]; filter: "all" | "in" | "out"; fresh: Set<string> }) {
  const list = filterLog(entries, filter);
  return (
    <div className={cn("relative rotate-[0.5deg] rounded-[4px] px-5 pt-6 pb-2 font-mono", PAPER)}>
      <span aria-hidden className="absolute top-2.5 left-1/2 h-2 w-12 -translate-x-1/2 rounded-full bg-[#2a2824]/12 shadow-[inset_0_1px_2px_rgb(0_0_0/0.25)]" />
      <div className="flex items-baseline justify-between border-b-2 border-[#2a2824] pb-2">
        <p className="text-[12.5px] font-bold tracking-[0.12em] uppercase">{CONFIG.log.paper}</p>
        <p className="text-[10.5px] tracking-[0.1em] text-[#625d50] uppercase">
          {list.length} {list.length === 1 ? "entry" : "entries"}
        </p>
      </div>
      <ol aria-label="Check log" className="min-h-[160px]">
        {list.length === 0 && <li className="py-10 text-center text-[11.5px] text-[#625d50]">Nothing here yet.</li>}
        {list.map((e) => (
          <li key={e.id} className={cn("grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 border-b border-[#2a2824]/12 py-2.5 last:border-b-0", fresh.has(e.id) && "su-ly-in")}>
            <span className="text-[11.5px] text-[#625d50]">{e.at}</span>
            <span className="min-w-0">
              <span className="block text-[12px] leading-snug">{e.text}</span>
              <span className="block text-[10.5px] text-[#625d50]">{e.who}</span>
            </span>
            <Stamp verdict={e.verdict} />
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ── 07 Price ── */

function Price() {
  const [n, setN] = useState(24);
  const total = monthlyPrice(n);
  return (
    <div className="relative rounded-[22px] border bg-card px-5 pt-8 pb-6 shadow-[0_18px_40px_-20px_rgb(0_0_0/0.3)] sm:px-6">
      <span aria-hidden className="absolute top-3 left-1/2 h-2 w-7 -translate-x-1/2 rounded-full bg-(--ly-green)" />
      <Slider label="Badges on the wall" value={n} onValueChange={setN} min={1} max={200} step={1} formatValue={(v) => `${v} ${v === 1 ? "badge" : "badges"}`} />
      <p className="mt-8 flex items-baseline gap-2">
        <span className="text-[56px] leading-none font-semibold tracking-[-0.05em] tabular-nums sm:text-[64px]">${total}</span>
        <span className="text-[13.5px] text-muted-foreground">a month</span>
      </p>
      <p className="mt-4 text-[13px] text-muted-foreground">{FREE_BADGES} free, then $2 a badge, $1 each after 50.</p>
    </div>
  );
}

/* ── 08 The closing peg ── */

function Install() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void writeClipboard(CONFIG.closing.install).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        });
      }}
      className={cn("inline-flex h-11 cursor-pointer items-center gap-3 rounded-full bg-[#151515] px-5 font-mono text-[13px] text-white shadow-[0_10px_24px_-10px_rgb(0_0_0/0.5)] dark:bg-[#0c0c0d] dark:ring-1 dark:ring-white/10", focusRing)}
      aria-label={copied ? "Copied" : `Copy ${CONFIG.closing.install}`}
    >
      <span aria-hidden className="text-white/45">
        $
      </span>
      {CONFIG.closing.install}
      <span aria-hidden className="font-sans text-[12px] text-white/55">
        {copied ? "Copied" : "Copy"}
      </span>
    </button>
  );
}

/* ── The page ── */

export interface AgentBadgeLandingTemplateProps {
  /** Product name in the header, on every badge and in the footer. Default CONFIG.brand ("Lanyard"). */
  brand?: string;
  /** "auto" (default) follows the host page's theme; "light" or "dark" keeps one. The paper logs stay paper in both. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

export function AgentBadgeLandingTemplate({ brand = CONFIG.brand, theme = "auto", className }: AgentBadgeLandingTemplateProps) {
  const still = useStill();
  const [granted, setGranted] = useState<string[]>(CONFIG.granted);
  const [run, setRun] = useState<HeroRun>(() => {
    const results = runChecks(CALLS, CONFIG.granted);
    return { results, shown: results.length, running: false, runs: 0 };
  });
  const [decided, setDecided] = useState<Record<string, "pass" | "out">>({});
  const [pulled, setPulled] = useState<string[]>([]);
  const [events, setEvents] = useState<LogEntry[]>([]);
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());

  // A run reveals one check every STEP_MS.
  useEffect(() => {
    if (!run.running) return;
    const t = setTimeout(() => setRun((r) => (r.shown >= r.results.length ? { ...r, running: false } : { ...r, shown: r.shown + 1, running: r.shown + 1 < r.results.length })), STEP_MS);
    return () => clearTimeout(t);
  }, [run]);

  const startRun = () => {
    const results = runChecks(CALLS, granted);
    setDecided({});
    setRun((r) => (still ? { results, shown: results.length, running: false, runs: r.runs + 1 } : { results, shown: 0, running: true, runs: r.runs + 1 }));
  };

  const note = (text: string, verdict: "in" | "out", who = CONFIG.agent.name) => {
    const id = `e${events.length}-${text}`;
    setEvents((list) => [...list, { id, at: clockAfter("14:04", 2 + list.length), text, who, verdict }]);
    setFresh((s) => new Set(s).add(id));
  };

  const onDecide = (tool: string, d: "pass" | "out") => {
    setDecided((m) => ({ ...m, [tool]: d }));
    const r = run.results.find((x) => x.tool === tool);
    note(d === "pass" ? `${tool} let through on a one-time pass` : `${tool} kept out, needs ${r?.scope ?? "a scope"}`, d === "pass" ? "in" : "out");
  };

  const onPull = (name: string) => {
    const back = pulled.includes(name);
    setPulled((p) => (back ? p.filter((x) => x !== name) : [...p, name]));
    note(back ? "Badge hung back" : "Badge revoked", back ? "in" : "out", name);
  };

  const base: LogEntry[] = run.results.slice(0, run.shown).map((r) => ({
    id: `run${run.runs}-${r.tool}`,
    at: r.at,
    text: r.verdict === "in" ? `${r.tool} let through` : `${r.tool} turned away, needs ${r.scope}`,
    who: CONFIG.agent.name,
    verdict: r.verdict,
  }));
  const entries = [...base, ...events];
  const last = lastWord(run.results);
  const heroDone = !run.running && run.shown === run.results.length;

  return (
    <div
      data-palette="agent-badge-landing"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("relative isolate w-full overflow-x-clip bg-background font-[family-name:var(--ly-font)] text-foreground antialiased", theme === "dark" && "dark", className)}
      style={{ "--ly-font": "'Inter', 'Helvetica Neue', Helvetica, ui-sans-serif, system-ui, 'Segoe UI', Arial, sans-serif", "--su-accent": "var(--ly-green)" } as CSSProperties}
    >
      <style href="su-palette-agent-badge-landing" precedence="default">
        {PALETTE_CSS}
      </style>
      <style>{CSS}</style>
      <SiteHeader brand={<Mark name={brand} />} brandLabel={brand} nav={CONFIG.nav} signIn={{ label: "Sign in", href: "#" }} cta={{ label: CONFIG.cta, href: "#badges" }} containerClassName="max-w-[1312px]" />
      <main>
        <Hero granted={granted} onToggle={(id) => setGranted((g) => toggleScope(g, id, CONFIG.scopes))} run={run} onRun={startRun} brand={brand} />
        <LogoWall still={still} />
        <Print brand={brand} />

        <section id="turnstile" aria-labelledby="ly-turnstile" className="border-y bg-(--ly-band)">
          <div className="mx-auto grid max-w-[1152px] gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[minmax(0,1fr)_540px] lg:gap-20 xl:px-0 lg:py-[128px]">
            <Head id="ly-turnstile" {...CONFIG.turnstile} />
            <Turnstile results={runChecks(CALLS, granted)} decided={decided} onDecide={onDecide} onReset={() => setDecided({})} />
          </div>
        </section>

        <section id="wall" aria-labelledby="ly-wall">
          <div className="mx-auto max-w-[1152px] px-5 pt-24 pb-12 sm:px-8 xl:px-0 lg:pt-[128px]">
            <Head id="ly-wall" {...CONFIG.wall} />
          </div>
          <div className="su-ly-board relative overflow-hidden">
            <Hooks className="absolute -top-16 left-[12%] hidden w-[200px] opacity-90 md:block" />
            <ul aria-label="Badges on the wall" className="relative mx-auto grid max-w-[1152px] grid-cols-2 gap-x-3 gap-y-6 px-5 py-10 sm:grid-cols-3 sm:px-8 lg:grid-cols-6 lg:gap-x-3.5 lg:gap-y-8 xl:px-0 lg:py-12">
              {WALL.map((b) => (
                <WallBadge key={b.name} b={b} pulled={pulled.includes(b.name)} onPull={() => onPull(b.name)} />
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="ly-log" className="border-b">
          <div className="mx-auto grid max-w-[1152px] gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[minmax(0,1fr)_580px] lg:gap-10 xl:px-0 lg:py-[120px]">
            <div>
              <Head id="ly-log" {...CONFIG.log} />
              <SegmentedControl
                size="sm"
                aria-label="Show checks"
                className="mt-6"
                value={filter}
                onValueChange={(v) => setFilter(v as "all" | "in" | "out")}
                options={[
                  { value: "all", label: "All" },
                  { value: "in", label: "Let through" },
                  { value: "out", label: "Turned away" },
                ]}
              />
            </div>
            <LogPaper entries={entries} filter={filter} fresh={fresh} />
          </div>
        </section>

        <section id="price" aria-labelledby="ly-price">
          <div className="mx-auto grid max-w-[1152px] items-center gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[minmax(0,1fr)_552px] lg:gap-20 xl:px-0 lg:py-[120px]">
            <Head id="ly-price" {...CONFIG.price} />
            <Price />
          </div>
        </section>
      </main>

      <section aria-labelledby="ly-close" className="su-ly-board relative overflow-hidden">
        <Hooks className="absolute top-[110px] left-[3%] hidden w-[220px] md:block" />
        <div className="relative mx-auto flex max-w-[1152px] flex-col items-center px-5 pt-24 pb-8 sm:px-8 xl:px-0 lg:pt-[104px]">
          <h2 id="ly-close" className="text-center text-[48px] leading-[0.95] font-semibold tracking-[-0.055em] sm:text-[68px] lg:text-[76px]">
            {CONFIG.closing.title[0]}
            <br />
            <span className="text-foreground/55">{CONFIG.closing.title[1]}</span>
          </h2>
          <div className="mt-12 w-[280px] max-w-full">
            <AgentBadge
              agent={{ name: CONFIG.agent.name, role: CONFIG.closing.role, avatar: <Avatar /> }}
              issuer={`${brand} · ${CONFIG.issuer}`}
              scopes={granted.map((s) => ({ id: s, label: s, granted: true }))}
              keyTail="4f2a"
              keyPrefix={CONFIG.keyPrefix}
              state={heroDone && last ? (last.verdict === "out" ? "denied" : "checked") : "active"}
              check={heroDone && last ? { tool: last.tool, ok: last.verdict === "in", reason: last.verdict === "out" ? `needs ${last.scope}` : undefined } : undefined}
            />
          </div>
          <div className="mt-8">
            <Install />
          </div>
          <footer className="mt-20 flex w-full flex-col gap-4 rounded-2xl border bg-background/85 px-5 py-4 text-[13px] backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Mark name={brand} />
            </div>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
              {CONFIG.footer.links.map((l) => (
                <a key={l} href="#" className={cn("rounded text-muted-foreground transition-colors hover:text-foreground", focusRing)}>
                  {l}
                </a>
              ))}
            </nav>
            <p className="text-muted-foreground">{CONFIG.footer.note}</p>
          </footer>
        </div>
      </section>
    </div>
  );
}

export default AgentBadgeLandingTemplate;
