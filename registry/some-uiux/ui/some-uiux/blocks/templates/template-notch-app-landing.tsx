"use client";

/**
 * NotchAppLandingTemplate: a landing page for a Mac notch utility for AI agents (the made-up "Brimly"): a CSS device
 * in the hero with a live notch island cycling through a run, an approval and a finished task, then one feature per
 * scene, pricing, FAQ-less call to action and a download banner. NAV, the hero scenes, the feature copy, PLANS and
 * the order list are constants at the top of the file. The scenes are scripted in template-notch-app-landing-scenes.tsx
 * and only play while on screen.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AgentPanel, Island, OrdersApp, useInView, useScene, type IslandState } from "./template-notch-app-landing-scenes";
import { CAPS, capState, ORDERS } from "./template-notch-app-landing-utils";

const NAV = [
  { label: "Features", href: "#features" },
  { label: "Keyboard", href: "#keyboard" },
  { label: "Pricing", href: "#pricing" },
];

const HERO = {
  title: ["Your agents, at the", "top", " of the screen"],
  lede: "puts every running agent in your Mac's notch: what it is doing, what it costs and when it needs you. Approve, hand over a file or talk to it without leaving the app you are in.",
  primary: "Download for Mac",
  secondary: "See it work",
};

const HERO_SCENES: IslandState[] = [
  { kind: "idle", title: "", time: "0:44" },
  { kind: "run", title: "Checking policy", time: "0:47", step: "Step 2 of 3", detail: "Checking policy" },
  { kind: "approval", title: "Refund agent", time: "1:02", text: "Refund order #4821" },
  { kind: "ready", title: "Research ready", time: "4:12" },
];

const KEYBOARD = {
  eyebrow: "KEYBOARD FIRST",
  title: "Your hands stay on the keys.",
  lede: "Every action in the notch has a shortcut, and you can change all of them. Click the screen, then press Option and Space.",
  keys: [
    [["⌥", "Space"], "Open the notch, or talk while held"],
    [["⏎"], "Approve what is asked"],
    [["Esc"], "Close, decide later"],
    [["⌥", "1–9"], "Jump to an agent"],
    [["⌘", "⇧", "D"], "Hand over the last download"],
  ] as [string[], string][],
};

const FOUR = {
  title: "Four things, one notch.",
  items: [
    ["Drop a file on the notch", "Drag a spreadsheet, a PDF or a folder to the top of the screen. The notch opens into a tray and the agent starts reading."],
    ["Say it out loud", "Hold Option and Space and talk. The notch shows the words as you say them and hands them to the agent when you let go."],
    ["Approve without switching apps", "A request shows up in the notch with what, how much and why. Press Return to approve or Esc to decide later."],
    ["See the cost before it surprises you", "Each agent shows its tokens and its price while it runs, and the notch peeks when a budget is close."],
  ] as [string, string][],
  mail: [["Ines Moreau", "Q3 refunds, the three we discussed"], ["Hiro Tanaka", "Re: pricing memo draft"], ["Billing", "Your November invoice"]],
  notes: [
    { icon: "folder", title: "Files, folders, a selection", text: "One file or forty. A folder arrives as one hand-off." },
    { icon: "person", title: "Choose who gets it", text: "Drop on an agent, or set a default per kind of file." },
    { icon: "clock", title: "Kept in the run", text: "Every hand-off is a step with who sent it and when." },
  ],
};

const AGENTS = {
  title: "One notch for every agent you run.",
  lede: "Pick an agent. The notch shows its status, its step and its own panel.",
  tabs: ["Research", "Refunds", "Ledger"],
  cal: [["9:00", "Standup", "#e8e8f8"], ["10:30", "Refund review", "#fde4c8"], ["13:00", "Pricing memo", "#cfe6fb"]],
};

const CAP = {
  title: "Set a cap. See it before it bites.",
  lede: (used: string) => `Refunds has used ${used} tokens today. Choose its daily cap.`,
};

const SCREENS = {
  eyebrow: "ANY SCREEN",
  title: "With a notch or without one.",
  lede: "On a laptop with a notch it wraps the camera. On an external display or an older laptop it floats under the menu bar as an island, and a paired phone shows the same run.",
  devices: ["Laptop with a notch", "External display", "Laptop without a notch"],
};

const PRICING = {
  eyebrow: "PRICING",
  title: ["Free for two agents.", "$8 a month for the rest."],
  lede: "Pro adds every agent you run, voice in the notch, token and time budgets and 90 days of run history. $72 a year if you pay yearly. Teams are $14 a seat, with approvals routed to the right person.",
  primary: "Start 14-day trial",
  secondary: "Download free",
};

const CTA = {
  title: ["Put your agents in the ", "notch", "."],
  lede: "is free for two agents. It takes a minute to install and lives in your menu bar.",
  primary: "Download for Mac",
  secondary: "Read the changelog",
};

const FOOTER = { links: ["Privacy", "Terms", "Changelog", "Support"] };

const CSS = `
.su-tn{--tn-acc:var(--tn-acc-user,#7c6cf2);--tn-bg:#fff;--tn-ink:#0f0f0f;--tn-mut:#6b6b6b;--tn-line:#ececec;--tn-soft:#f4f4f4;--tn-card:#fff;--tn-win:#fff;--tn-orders:#fff;--tn-screen-hero:linear-gradient(135deg,#e1def5 0%,#e1def5 12%,#f4f4f5 28%,#eee 60%);--tn-chip:#f1f1f1;--tn-screen:linear-gradient(135deg,#e0ddf5 0%,#edebf8 40%,#f1eff4 70%,#eeeeee 100%);color-scheme:light}
.dark .su-tn[data-theme=auto],.su-tn[data-theme=dark]{--tn-bg:#0a0a0a;--tn-ink:#f5f5f5;--tn-mut:#a2a2a2;--tn-line:#242424;--tn-soft:#131313;--tn-card:#161616;--tn-win:#1a1a1a;--tn-orders:#131313;--tn-screen-hero:linear-gradient(135deg,#353249 0%,#353249 12%,#272728 28%,#252525 50%);--tn-chip:#262626;--tn-screen:linear-gradient(135deg,#3a374f 0%,#2d2b3a 45%,#262629 70%,#242424 100%);color-scheme:dark}
/* Fills that carry white text use the accent deepened in oklab; small accent text uses that on light ground and the accent itself on dark. */
.su-tn{--tn-acc-fill:color-mix(in oklab,var(--tn-acc) 85%,black);--tn-acc-text:var(--tn-acc-fill)}
.dark .su-tn[data-theme=auto],.su-tn[data-theme=dark]{--tn-acc-text:var(--tn-acc)}
.su-tn{background:var(--tn-bg);color:var(--tn-ink);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
.su-tn .tn-h{letter-spacing:-.04em;line-height:1.02;font-weight:600}
.su-tn .tn-btn{background:var(--tn-acc-fill);color:#fff;border-radius:9px;font-weight:500;font-size:14px;padding:10px 16px;box-shadow:0 1px 2px rgb(0 0 0/.2),inset 0 1px 0 rgb(255 255 255/.22);transition:filter .12s,transform .12s}
.su-tn .tn-btn:hover{filter:brightness(1.08)}.su-tn .tn-btn:active{transform:translateY(1px)}
.su-tn .tn-ghost{background:var(--tn-card);color:var(--tn-ink);border:1px solid var(--tn-line);border-radius:9px;font-weight:500;font-size:14px;padding:10px 16px;transition:background .12s}
.su-tn .tn-ghost:hover{background:var(--tn-soft)}
.su-tn{--tn-frame:transparent}
.dark .su-tn[data-theme=auto],.su-tn[data-theme=dark]{--tn-frame:rgb(255 255 255/.14)}
.su-tn .tn-phone{box-shadow:0 30px 60px -24px rgb(0 0 0/.45),0 0 0 1px var(--tn-frame)}
.su-tn .tn-tab{display:block;width:58px;height:18px;border-radius:0 0 9px 9px;background:#000}
.su-tn .tn-key{display:grid;place-items:center;min-width:46px;height:46px;padding:0 10px;border-radius:9px;background:#fff;color:#111;font-size:15px;box-shadow:0 2px 0 rgb(0 0 0/.12),0 8px 14px -8px rgb(0 0 0/.3);transition:transform .08s,box-shadow .08s}
.su-tn .tn-key[data-down=true]{transform:translateY(2px);box-shadow:0 0 0 rgb(0 0 0/.12)}
.su-tn a:focus-visible,.su-tn button:focus-visible{outline:2px solid var(--tn-acc);outline-offset:2px}
@keyframes su-tn-wave{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}
@keyframes su-tn-pulse{0%,100%{opacity:.75}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.su-tn *{animation:none!important;transition-duration:0s!important}}
`;

function Tab() {
  return <span className="tn-tab" aria-hidden />;
}

function Seg({ options, value, onChange, label }: { options: string[]; value: number; onChange: (i: number) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-[9px] bg-[var(--tn-soft)] p-[3px] text-[12px]">
      {options.map((o, i) => (
        <button key={o} type="button" role="radio" aria-checked={value === i} onClick={() => onChange(i)} className={cn("rounded-[7px] px-3 py-1 transition-colors", value === i ? "bg-[var(--tn-acc-fill)] text-white shadow-sm" : "text-[var(--tn-mut)] hover:text-[var(--tn-ink)]")}>
          {o}
        </button>
      ))}
    </div>
  );
}

/** A Mac screen: a menu bar (with the notch in its middle) over a lavender desktop that holds one window. */
function Screen({ menu, island, children, className, bare, hero }: { menu?: string[]; island?: ReactNode; children: ReactNode; className?: string; bare?: boolean; hero?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden rounded-[18px]", className)} style={{ background: hero ? "var(--tn-screen-hero)" : "var(--tn-screen)" }}>
      {!bare && (
        <div className="relative z-10 flex h-8 items-center justify-between px-5 text-[13px] text-[var(--tn-ink)]">
          <span className="flex gap-4">
            {(menu ?? []).map((m, i) => (
              <span key={m} className={cn(i === 0 && "font-semibold")}>
                {m}
              </span>
            ))}
          </span>
          <span className="max-sm:hidden">Tue 9:41</span>
          <span className="sm:hidden" />
        </div>
      )}
      {island && <div className="absolute inset-x-0 top-0 z-20 flex justify-center">{island}</div>}
      {children}
    </div>
  );
}

function Window({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-[12px] bg-[var(--tn-win)] text-[var(--tn-ink)] shadow-[0_10px_30px_-12px_rgb(40_30_90/.35),0_1px_2px_rgb(0_0_0/.08)]", className)}>
      <div className="flex items-center gap-3 px-4 py-3 text-[13px]">
        <span className="flex gap-1.5" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-[9px] rounded-full bg-[var(--tn-chip)]" />
          ))}
        </span>
        {title}
      </div>
      {children}
    </div>
  );
}

function KeyboardScene() {
  const k = KEYBOARD;
  const [down, setDown] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.altKey && e.code === "Space") {
        e.preventDefault();
        setDown(true);
        setOpen((o) => !o);
      }
    };
    const up = () => setDown(false);
    window.addEventListener("keydown", on);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", on);
      window.removeEventListener("keyup", up);
    };
  }, []);
  const press = () => {
    setDown(true);
    setOpen((o) => !o);
    window.setTimeout(() => setDown(false), 160);
  };
  return (
    <section id="keyboard" className="bg-[var(--tn-acc-fill)] px-5 pb-[70px] text-white md:px-8">
      <div className="mx-auto max-w-[560px] md:max-w-[740px]">
        <div className="flex justify-center">
          <Tab />
        </div>
        <h2 className="tn-h mt-[24px] text-center text-[clamp(34px,6vw,46px)] md:text-[34px] font-semibold md:mt-5">{k.title}</h2>
        <p className="mx-auto mt-3 max-w-[30em] text-center text-[14px] leading-[1.55] text-white/90">{k.lede}</p>
        <div ref={ref} className="mt-9">
          <Screen menu={["Docs", "File", "Edit", "View"]} island={<Island state={open ? { kind: "panel", title: "Research", time: "4:12", text: "Reading q3-refunds.csv" } : { kind: "idle", title: "Research running", time: "4:12", dot: "#3b9cff" }} />} className="rounded-[14px] pb-8">
            <Window title="Pricing memo" className="mx-[8%] mt-6">
              <div className="px-6 pt-4 pb-8">
                <p className="text-[20px] font-medium tracking-[-0.02em]">Pricing memo, draft 3</p>
                <div className="mt-5 grid gap-2.5">
                  {[100, 88, 94, 62].map((w, i) => (
                    <span key={i} className="h-2 rounded-full bg-[var(--tn-chip)]" style={{ width: `${w}%` }} />
                  ))}
                </div>
              </div>
            </Window>
          </Screen>
        </div>
        <div className="mt-9 flex justify-center gap-2.5">
          <button type="button" aria-label="Option" data-down={down} onClick={press} className="tn-key w-[50px]">
            ⌥
          </button>
          <button type="button" aria-label="Space" data-down={down} onClick={press} className="tn-key w-[106px]">
            Space
          </button>
        </div>
        <ul className="mt-8 grid gap-x-8 text-[12px] text-white/90 md:grid-cols-2">
          {k.keys.map(([keys, label]) => (
            <li key={label} className="flex items-center justify-between gap-4 border-b border-white/20 py-3">
              <span className="flex gap-1.5">
                {keys.map((x) => (
                  <kbd key={x} className="grid h-5 min-w-[1.4rem] place-items-center rounded-[5px] bg-white px-1.5 text-[11px] font-medium text-[#111] shadow-[0_1px_0_rgb(0_0_0/.15)]">
                    {x}
                  </kbd>
                ))}
              </span>
              <span className="text-right">{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const IconFolder = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
    <path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.7l1.3 1.5h5A1.5 1.5 0 0 1 14 6v5.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 11.5z" />
  </svg>
);
const IconPerson = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <circle cx="8" cy="5.5" r="2.5" />
    <path d="M3 13.5c.6-2.4 2.5-3.5 5-3.5s4.4 1.1 5 3.5" />
  </svg>
);
const IconClock = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <circle cx="8" cy="8" r="5.5" />
    <path d="M8 5v3.2l2 1.3" />
  </svg>
);

function FourThings() {
  const f = FOUR;
  const [open, setOpen] = useState(0);
  const islands: IslandState[] = [
    { kind: "tray", title: "Research", time: "Ready", file: "q3-refunds.csv" },
    { kind: "voice", title: "Research", time: "0:04", text: "Refund the three orders we discussed" },
    { kind: "panel", title: "Refunds", time: "1:02", text: "Refund order #4821", approve: true },
    { kind: "cost", title: "Research", time: "4:12", text: "39.0k tokens · EUR 0.42" },
  ];
  return (
    <section id="features" className="px-5 pt-0 pb-[56px] md:px-8">
      <div className="mx-auto grid max-w-[1000px] gap-x-12 md:grid-cols-[360px_1fr] md:items-start">
        <div className="md:pt-0">
          <Tab />
          <h2 className="tn-h mt-9 text-[clamp(32px,6.2vw,36px)] md:mt-12">{f.title}</h2>
          <ol className="mt-8 grid gap-1.5">
            {f.items.map(([t, d], i) => (
              <li key={t}>
                <button type="button" aria-expanded={open === i} onClick={() => setOpen(i)} className={cn("w-full rounded-[10px] px-4 py-3 text-left transition-colors", open === i ? "bg-[var(--tn-soft)]" : "hover:bg-[var(--tn-soft)]")}>
                  <span className="flex items-center gap-3 text-[14px] font-medium">
                    <span className="grid size-5 place-items-center rounded-[6px] bg-[var(--tn-chip)] text-[10px] font-normal text-[var(--tn-mut)]">{i + 1}</span>
                    {t}
                  </span>
                  {open === i && <span className="mt-2 block pl-8 text-[13px] leading-[1.55] text-[var(--tn-mut)]">{d}</span>}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-10 md:mt-6">
          <Screen menu={["Mail", "File", "Edit", "View"]} island={<Island state={islands[open]} />} className="rounded-[18px]">
            <div className="px-[8%] pt-8 pb-0">
              <Window title="Inbox" className="rounded-b-none">
                <ul className="text-[15px]">
                  {f.mail.map(([a, b]) => (
                    <li key={a} className="grid grid-cols-[110px_1fr] gap-3 border-t border-[var(--tn-line)] px-5 py-3">
                      <b className="font-medium">{a}</b>
                      <span className="truncate text-[var(--tn-mut)]">{b}</span>
                    </li>
                  ))}
                  <li className="h-12 border-t border-[var(--tn-line)]" />
                </ul>
              </Window>
            </div>
            {open === 0 && (
              <div className="absolute right-[10%] bottom-[38%] flex items-center gap-2 rounded-[10px] bg-white px-3 py-2 text-[14px] text-[#111] shadow-[0_8px_20px_-8px_rgb(0_0_0/.4)]" style={{ animation: "su-tn-pulse 2.2s ease-in-out infinite" }}>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
                  <path d="M4 1.8h5.5L12.5 5v9.2H4z" />
                  <path d="M9.5 1.8V5h3" />
                </svg>
                q3-refunds.csv
              </div>
            )}
          </Screen>
          <ul className="mt-5 grid gap-x-5 gap-y-4 text-[11px] leading-[1.5] text-[var(--tn-mut)] sm:grid-cols-3">
            {f.notes.map((n) => (
              <li key={n.title} className="grid grid-cols-[28px_1fr] gap-2.5">
                <span className="grid size-6 place-items-center rounded-[7px] bg-[color-mix(in_srgb,var(--tn-acc)_14%,var(--tn-bg))] text-[var(--tn-acc)]">{n.icon === "folder" ? <IconFolder /> : n.icon === "person" ? <IconPerson /> : <IconClock />}</span>
                <span>
                  <b className="block text-[12px] font-medium text-[var(--tn-ink)]">{n.title}</b>
                  {n.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function AgentsScene() {
  const a = AGENTS;
  const [tab, setTab] = useState(1);
  return (
    <section className="border-t border-[var(--tn-line)] px-5 pb-[64px] md:px-8">
      <div className="mx-auto grid max-w-[1000px] gap-x-12 md:grid-cols-[360px_1fr] md:items-center">
        <div>
          <Tab />
          <h2 className="tn-h mt-9 max-w-[9em] text-[clamp(32px,6.2vw,36px)] md:mt-10">{a.title}</h2>
          <p className="mt-3 max-w-[22em] text-[13px] leading-[1.55] text-[var(--tn-mut)]">{a.lede}</p>
          <div className="mt-5">
            <Seg options={a.tabs} value={tab} onChange={setTab} label="Agent" />
          </div>
        </div>
        <div className="mt-8 md:mt-10">
          <Screen menu={["Calendar", "File", "Edit", "View"]} island={<AgentPanel agent={a.tabs[tab]} />} className="min-h-[360px] rounded-[18px]">
            <div className="px-[8%] pt-[210px] pb-0 md:pt-[200px]">
              <Window title="Calendar · Tuesday" className="rounded-b-none">
                <ul className="px-5 pb-0 text-[14px]">
                  {a.cal.map(([t, n, c]) => (
                    <li key={t} className="grid grid-cols-[48px_1fr] items-center gap-3 py-2">
                      <span className="text-[var(--tn-mut)]">{t}</span>
                      <span className="rounded-[7px] px-3 py-2 font-medium text-[#111]" style={{ background: c }}>
                        {n}
                      </span>
                    </li>
                  ))}
                </ul>
              </Window>
            </div>
          </Screen>
        </div>
      </div>
    </section>
  );
}

function CapScene() {
  const [cap, setCap] = useState(1);
  const c = capState(CAPS[cap]);
  const ticks = 44;
  const lit = Math.round((c.usedShare) * ticks);
  const r = 40;
  const circ = 2 * Math.PI * r;
  return (
    <section className="border-t border-[var(--tn-line)] bg-[var(--tn-soft)] px-5 pb-[64px] md:px-8">
      <div className="mx-auto grid max-w-[1000px] gap-x-12 md:grid-cols-[360px_1fr] md:items-center">
        <div>
          <Tab />
          <h2 className="tn-h mt-9 max-w-[10em] text-[clamp(32px,6.2vw,36px)] md:mt-10">{CAP.title}</h2>
          <p className="mt-3 text-[13px] text-[var(--tn-mut)]">{CAP.lede("39.0k")}</p>
          <div className="mt-5">
            <Seg options={CAPS.map((x) => `${x / 1000}k`)} value={cap} onChange={setCap} label="Daily cap" />
          </div>
        </div>
        <div className="mt-8 rounded-[14px] border border-[var(--tn-line)] bg-[var(--tn-card)] p-5 md:mt-14">
          <div className="grid grid-cols-[84px_1fr] items-center gap-5">
            <svg viewBox="0 0 100 100" className="size-[84px] -rotate-90" aria-hidden>
              <circle cx="50" cy="50" r={r} fill="none" stroke="var(--tn-chip)" strokeWidth="13" />
              <circle cx="50" cy="50" r={r} fill="none" stroke={c.over ? "#e5484d" : "var(--tn-acc)"} strokeWidth="13" strokeDasharray={`${circ * Math.min(1, c.leftShare)} ${circ}`} strokeLinecap="butt" style={{ transition: "stroke-dasharray .28s ease-in-out" }} />
            </svg>
            <div>
              <p className="text-[30px] leading-none font-semibold tracking-[-0.03em]">{c.left}</p>
              <p className="mt-1.5 text-[11px] text-[var(--tn-mut)]">tokens left of {c.capLabel} today</p>
              <div className="mt-3 flex h-3 items-stretch gap-[2px]" aria-hidden>
                {Array.from({ length: ticks }, (_, i) => (
                  <span key={i} className="w-[3px] rounded-[1px]" style={{ background: i < lit ? (c.over ? "#e5484d" : "#e8a317") : "var(--tn-chip)" }} />
                ))}
              </div>
            </div>
          </div>
          <p className="mt-4 text-[11px] text-[var(--tn-mut)]">{c.note}</p>
        </div>
      </div>
    </section>
  );
}

function Device({ kind, label }: { kind: "notch" | "external" | "plain"; label: string }) {
  const rows = ORDERS.slice(0, kind === "external" ? 4 : 5);
  return (
    <figure className="text-center">
      <div className={cn("mx-auto", kind === "external" ? "w-full" : "w-full")}>
        <div className="relative rounded-[14px] border-[5px] border-[#111] bg-[#111] p-0 shadow-[0_24px_40px_-24px_rgb(0_0_0/.45)]">
          <Screen bare className="rounded-[8px]">
            <div className="flex justify-center pt-1.5">
              {kind === "notch" ? <Island state={{ kind: "idle", title: "Research", time: "4:12", dot: "#3b9cff" }} flush /> : <Island state={{ kind: "idle", title: "", time: "4:12", dot: "#3b9cff" }} island />}
            </div>
            <div className="px-[9%] pt-3 pb-3">
              <OrdersApp rows={rows} money compact footer />
            </div>
          </Screen>
        </div>
        {kind !== "external" && <div className="mx-auto h-2 w-[104%] -translate-x-[2%] rounded-b-[10px] bg-gradient-to-b from-[#d9d9db] to-[#b8b8bb]" />}
        {kind === "external" && <div className="mx-auto mt-0 h-3 w-12 bg-gradient-to-b from-[#c8c8ca] to-[#9d9d9f]" />}
      </div>
      <figcaption className="mt-3 text-[12px] font-medium">{label}</figcaption>
    </figure>
  );
}

function Keys() {
  const rows = [
    ["esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"],
    ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "delete"],
    ["tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]", "\\"],
    ["caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "return"],
    ["shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "shift"],
    ["fn", "ctrl", "⌥", "⌘", "space", "⌘", "⌥"],
  ];
  return (
    <div className="grid gap-[2px] rounded-[6px] bg-[#0d0d0f] p-[6px]" aria-hidden>
      {rows.map((r, i) => (
        <div key={i} className="flex gap-[2px]">
          {r.map((k, j) => (
            <span key={j} className={cn("grid h-[7px] place-items-center rounded-[1px] bg-[#2a2a2d] text-[3px] text-[#a0a0a0]", k === "space" ? "flex-[6]" : k.length > 2 ? "flex-[1.5]" : "flex-1")}>
              {k}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function LaptopBase() {
  return (
    <div className="relative mx-auto mt-[-1px] w-[112%] max-w-none -translate-x-[6%]" style={{ perspective: 900 }}>
      <div className="relative origin-top rounded-b-[22px] rounded-t-[10px] bg-gradient-to-b from-[#e8e8ea] to-[#c4c4c8] px-[14%] pt-[6%] pb-[7%] shadow-[0_30px_60px_-20px_rgb(0_0_0/.8)]" style={{ transform: "rotateX(22deg)" }}>
        <Keys />
        <div className="mx-auto mt-[5%] h-[34px] w-[48%] rounded-[6px] bg-gradient-to-b from-[#dcdcde] to-[#cfcfd2] shadow-[inset_0_1px_2px_rgb(0_0_0/.15)] sm:h-[48px]" />
      </div>
    </div>
  );
}

function Hero({ brand, platform }: { brand: string; platform: string }) {
  const [a, b, c] = HERO.title;
  const { ref, seen } = useInView<HTMLDivElement>();
  const scene = useScene(HERO_SCENES.length, [3000, 2600, 3000, 2400], seen);
  return (
    <section className="px-5 pt-[55px] pb-0 text-center">
      <h1 className="tn-h mx-auto max-w-[9.5em] text-[clamp(42px,8vw,60px)] !leading-[0.95]">
        {a}
        <br />
        <span className="px-[0.06em]" style={{ background: "linear-gradient(transparent 57.5%, color-mix(in srgb,var(--tn-acc) 38%,transparent) 57.5%, color-mix(in srgb,var(--tn-acc) 38%,transparent) 93%, transparent 93%)" }}>{b}</span>
        {c}
      </h1>
      <p className="mx-auto mt-[21px] max-w-[574px] text-[17px] leading-[1.62] text-[var(--tn-mut)]">
        {brand} {HERO.lede}
      </p>
      <p className="mt-8 flex flex-wrap justify-center gap-3">
        <a href="#top" className="tn-btn !px-[18px] !py-[7px]">
          {platform}
        </a>
        <a href="#features" className="tn-ghost !px-[18px] !py-[7px]">
          {HERO.secondary}
        </a>
      </p>
      <div ref={ref} className="mx-auto mt-[47px] w-[min(320px,62%)] md:hidden">
        <div className="tn-phone overflow-hidden rounded-[44px] border-[10px] border-[#0b0b0d] bg-[#0b0b0d]">
          <Screen bare hero className="rounded-[34px]">
            <div className="flex justify-center pt-2">
              <Island state={HERO_SCENES[scene]} wide />
            </div>
            <div className="px-[13px] pt-[37px]">
              <OrdersApp rows={ORDERS} hero />
            </div>
          </Screen>
        </div>
      </div>
      <div className="mx-auto mt-14 hidden w-full max-w-[560px] md:block">
        <div className="rounded-[16px] border-[7px] border-[#15151a] bg-[#15151a] shadow-[0_30px_60px_-24px_rgb(0_0_0/.5)]">
          <Screen bare hero className="rounded-[10px]">
            <div className="flex justify-center pt-2">
              <Island state={HERO_SCENES[scene]} wide />
            </div>
            <div className="mx-auto max-w-[390px] px-3 pt-5 pb-4">
              <OrdersApp rows={ORDERS.slice(0, 7)} />
            </div>
          </Screen>
        </div>
        <div className="mx-auto h-[10px] w-[112%] -translate-x-[6%] rounded-b-[14px] bg-gradient-to-b from-[#dcdce0] to-[#b9b9bf]" />
      </div>
    </section>
  );
}

export interface NotchAppLandingTemplateProps {
  /** Name in the header, the hero copy and the footer. */
  brand?: string;
  /** One accent for eyebrows, checks, ticks and the waveform. */
  accent?: string;
  /** The element that scrolls when the page sits inside a box instead of the window. */
  scrollRoot?: HTMLElement | null;
  /** auto follows a .dark ancestor; light or dark pins it. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

export function NotchAppLandingTemplate({ brand = "Brimly", accent, scrollRoot, theme = "auto", className }: NotchAppLandingTemplateProps) {
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const t: HTMLElement | Window = scrollRoot ?? window;
    const read = () => setScrolled((scrollRoot ? scrollRoot.scrollTop : window.scrollY) > 8);
    read();
    t.addEventListener("scroll", read, { passive: true });
    return () => t.removeEventListener("scroll", read);
  }, [scrollRoot]);
  const style = { "--tn-acc-user": accent } as CSSProperties;
  return (
    <div id="top" data-theme={theme} className={cn("su-tn min-h-full overflow-x-clip", className)} style={style}>
      <style>{CSS}</style>
      <header className={cn("sticky top-0 z-40 transition-shadow", scrolled && "shadow-[0_1px_0_var(--tn-line)]")} style={{ background: "color-mix(in srgb,var(--tn-bg) 92%,transparent)", backdropFilter: "blur(10px)" }}>
        <div className="mx-auto flex h-[64px] max-w-[1000px] items-center gap-6 px-6 md:px-8">
          <a href="#top" className="flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.02em]">
            <svg width="21" height="18" viewBox="0 0 21 18" className="ml-[0.5px] mr-px" aria-hidden>
              <path d="M4 0h2.25v3.5a2 2 0 0 0 2 2h4.15a2 2 0 0 0 2-2V0H17a4 4 0 0 1 4 4v8a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V4a4 4 0 0 1 4-4z" fill="currentColor" />
            </svg>
            {brand}
          </a>
          <nav aria-label="Main" className="hidden flex-1 justify-center gap-7 text-[12px] text-[var(--tn-mut)] md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="hover:text-[var(--tn-ink)]">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-6 md:ml-0">
            <a href="#top" className="text-[13px] text-[var(--tn-mut)] hover:text-[var(--tn-ink)]">
              Sign in
            </a>
            <a href="#top" className="tn-btn !px-[11.75px] !py-1.5 !text-[12.6px]">
              Download for Mac
            </a>
            <button type="button" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)} className="-ml-4 grid size-8 place-items-center text-[var(--tn-mut)] md:hidden">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                {menu ? <path d="m3.5 3.5 9 9m0-9-9 9" /> : <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />}
              </svg>
            </button>
          </div>
        </div>
        {menu && (
          <nav aria-label="Menu" className="grid border-t border-[var(--tn-line)] bg-[var(--tn-bg)] px-6 py-2 md:hidden">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} onClick={() => setMenu(false)} className="py-2.5 text-[16px]">
                {n.label}
              </a>
            ))}
          </nav>
        )}
      </header>
      <main>
        <Hero brand={brand} platform={HERO.primary} />
        <div className="mt-[44px] md:mt-[52px]">
          <KeyboardScene />
        </div>
        <div className="pt-0">
          <FourThings />
        </div>
        <AgentsScene />
        <CapScene />
        <section className="border-t border-[var(--tn-line)] px-5 pb-[64px] text-center md:px-8">
          <div className="mx-auto max-w-[1000px]">
            <div className="flex justify-start">
              <Tab />
            </div>
            <p className="mt-9 text-[10.5px] font-medium tracking-[0.12em] text-[var(--tn-acc-text)]">{SCREENS.eyebrow}</p>
            <h2 className="tn-h mt-3 text-[clamp(32px,6.2vw,40px)]">{SCREENS.title}</h2>
            <p className="mx-auto mt-4 max-w-[36em] text-[13px] leading-[1.6] text-[var(--tn-mut)]">{SCREENS.lede}</p>
            <div className="mt-10 grid gap-10 md:grid-cols-3 md:items-center md:gap-6">
              <Device kind="notch" label={SCREENS.devices[0]} />
              <Device kind="external" label={SCREENS.devices[1]} />
              <Device kind="plain" label={SCREENS.devices[2]} />
            </div>
          </div>
        </section>
        <section id="pricing" className="border-t border-[var(--tn-line)] px-5 pb-[56px] md:px-8">
          <div className="mx-auto max-w-[1000px]">
            <Tab />
            <div className="mx-auto mt-9 max-w-[420px] border-t border-[var(--tn-line)] pt-9 md:max-w-[880px]">
              <p className="text-[10.5px] font-medium tracking-[0.12em] text-[var(--tn-acc-text)]">{PRICING.eyebrow}</p>
              <div className="mt-3 grid gap-5 md:grid-cols-[1fr_auto] md:items-end md:gap-10">
                <div>
                  <h2 className="tn-h text-[clamp(30px,5.6vw,36px)]">
                    <span className="block">{PRICING.title[0]}</span>
                    <span className="block">{PRICING.title[1]}</span>
                  </h2>
                  <p className="mt-4 max-w-[34em] text-[13px] leading-[1.65] text-[var(--tn-mut)]">{PRICING.lede}</p>
                </div>
                <p className="flex gap-3">
                  <a href="#top" className="tn-btn !px-3.5 !py-2 !text-[12px]">
                    {PRICING.primary}
                  </a>
                  <a href="#top" className="tn-ghost !px-3.5 !py-2 !text-[12px]">
                    {PRICING.secondary}
                  </a>
                </p>
              </div>
              <div className="mt-8 border-t border-[var(--tn-line)]" />
            </div>
          </div>
        </section>
        <section className="overflow-hidden bg-[#0a0a0a] px-5 pt-[88px] text-white md:px-8">
          <div className="mx-auto max-w-[1000px]">
            <h2 className="tn-h max-w-[9em] text-[clamp(44px,8.6vw,64px)] md:max-w-none">
              {CTA.title[0]}
              <span className="text-[var(--tn-acc)]">{CTA.title[1]}</span>
              {CTA.title[2]}
            </h2>
            <p className="mt-5 max-w-[26em] text-[14px] leading-[1.6] text-white/60">
              {brand} {CTA.lede}
            </p>
            <p className="mt-7 flex flex-wrap gap-3">
              <a href="#top" className="tn-btn">
                {CTA.primary}
              </a>
              <a href="#top" className="rounded-[9px] bg-white px-4 py-2.5 text-[14px] font-medium text-[#0f0f0f]">
                {CTA.secondary}
              </a>
            </p>
            <div className="mx-auto mt-16 w-[min(600px,78%)] pb-0">
              <div className="rounded-t-[14px] border-[5px] border-[#16161a] bg-[#05050a] p-0">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[4px]" style={{ background: "radial-gradient(60% 40% at 50% 0%, rgb(124 108 242/.45), transparent 70%), #07070b" }}>
                  <span className="absolute top-0 left-1/2 h-[7%] w-[16%] -translate-x-1/2 rounded-b-[6px] bg-black" />
                </div>
              </div>
              <LaptopBase />
            </div>
            <div className="h-[56px]" />
          </div>
        </section>
      </main>
      <footer className="px-6 py-8 md:px-8">
        <div className="mx-auto flex max-w-[1000px] flex-col items-center gap-4 text-[12px] text-[var(--tn-mut)] md:flex-row md:justify-between">
          <a href="#top" className="flex items-center gap-2 text-[13px] font-semibold text-[var(--tn-ink)]">
            <svg width="18" height="15.4" viewBox="0 0 21 18" aria-hidden>
              <path d="M4 0h2.25v3.5a2 2 0 0 0 2 2h4.15a2 2 0 0 0 2-2V0H17a4 4 0 0 1 4 4v8a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6V4a4 4 0 0 1 4-4z" fill="currentColor" />
            </svg>
            {brand}
          </a>
          <nav aria-label="Footer" className="flex gap-6">
            {FOOTER.links.map((l) => (
              <a key={l} href="#top" className="hover:text-[var(--tn-ink)]">
                {l}
              </a>
            ))}
          </nav>
          <p>© {brand}. Demo content.</p>
        </div>
      </footer>
    </div>
  );
}

export default NotchAppLandingTemplate;
