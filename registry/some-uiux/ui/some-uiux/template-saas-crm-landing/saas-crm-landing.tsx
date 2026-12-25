"use client";
/** @registry name="template-saas-crm-landing" type="block" title="SaaS CRM landing page" description="A cobalt and white landing page for a sales CRM: a rounded cobalt hero with an email signup framing a working CRM dashboard (KPIs, a pipeline chart you can read month by month, a progress ring and a leads table you filter by stage or search), a moving logo strip, two feature cards with a 7/30/90-day switch, monthly or annual pricing, six benefits, a three-tone testimonial wall, questions and a dark closing banner. Light and dark." */

/**
 * SaasCrmLandingTemplate: the Pipewise landing. One idea: "the product is the hero". The dashboard inside the cobalt
 * hero is live: the sidebar, the stage filter and search on the leads table, and the chart that reads out the month
 * under the pointer. Every word, lead, plan and quote lives in CONFIG. Nothing plays on first render except the logo
 * strip, which stops under reduced motion and `?still=1`.
 */
import { useId, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/some-uiux/accordion";
import { annualMonthly, filterLeads, isEmail, linePath, usd, usdShort, type DealStage, type Lead } from "./saas-crm-landing-utils";

/* ── Everything a buyer edits ── */

export const CONFIG = {
  brand: "Pipewise",
  nav: [
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "Benefits", href: "#benefits" },
    { label: "Reviews", href: "#reviews" },
    { label: "FAQ", href: "#faq" },
  ],
  cta: "Get started",
  hero: {
    badge: "Relationship management for serious teams",
    title: ["Grow Customer Relationships", "That Last."],
    lead: "Bring every pipeline, contact and follow-up into one quick workspace. Made for revenue teams who close without spreadsheet mess.",
    email: "Work email address",
    done: (email: string) => `Thanks. We sent a workspace link to ${email}.`,
    invalid: "Enter a work email like name@company.com.",
  },
  user: { name: "Nadia Brooks", initials: "NB", role: "Head of Sales" },
  sidebar: ["Dashboard", "Notifications", "Emails", "Calendar", "Leads", "Tasks", "Reports"],
  pipelines: [
    { label: "Enterprise Q4", color: "#2563eb" },
    { label: "Inbound Growth", color: "#10b981" },
  ],
  kpis: [
    { label: "Total Deals Closed", value: "45", delta: "+18%", note: "vs last month", primary: true },
    { label: "Revenue Generated", value: "$75,250", delta: "+12%", note: "Net recurring ARR" },
    { label: "Top Sales Rep", value: "Tom K.", initials: "TK", note: "14 enterprise deals" },
    { label: "Sales Conversion", value: "25%", delta: "+3.2%", note: "Qualified to won" },
  ],
  chart: {
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"],
    closed: [22400, 28900, 31200, 38600, 41800, 47300, 52100, 63400, 75250],
    forecast: [18000, 23500, 27100, 30200, 36800, 40100, 46900, 55300, 66800],
  },
  progress: { label: "Q4 Sprint", done: 41, active: 33 },
  logos: ["Northwind", "Brightline", "Kestrel", "Juniper", "Halcyon", "Ardent", "Lumora", "Ridgeway"],
  trusted: "Trusted by 10,000+ revenue teams",
  features: {
    eyebrow: "Features",
    title: ["Sharper Tools to", "Speed Up Your Growth"],
    lead: "Focused tools that simplify the daily work, make the pipeline easy to read, and lift close rates.",
    analytics: { title: "Advanced Analytics Dashboard", body: "Turn raw deal data into clear reports with live numbers, period comparisons and conversion benchmarks.", rep: "Diego Santos" },
    org: { title: "Organised Relationships", body: "Manage every account with live stage progress, priority cues and a tidy timeline for each relationship." },
  },
  periods: {
    "7D": { label: "Last 7 Days", total: 48420, delta: "+14.2%", win: "28.4%", peak: 9840, series: [3, 4.2, 3.8, 5.1, 4.6, 6.2, 7.4] },
    "30D": { label: "Last 30 Days", total: 142850, delta: "+22.6%", win: "31.8%", peak: 24670, series: [3, 3.9, 4.4, 4.1, 5.6, 6.1, 7.9] },
    "90D": { label: "Last 90 Days", total: 394200, delta: "+34.1%", win: "35.0%", peak: 68190, series: [2.6, 3.4, 4.8, 5.2, 6.4, 7.1, 8.6] },
  },
  accounts: [
    { title: "Smart CRM Rollout", who: "Ana Costa · Added Dec 04", tag: "Medium" },
    { title: "Halcyon Renewal Desk", who: "Leo Duarte · Added Dec 08", tag: "High" },
    { title: "Ridgeway Pipeline Sync", who: "Maya Okafor · Added Dec 10", tag: "Active" },
  ],
  stageCard: { eyebrow: "Stage: security review", text: "Legal redline call set for Thursday", pct: 68 },
  pricing: {
    eyebrow: "Pricing",
    title: "Simple, Honest Pricing",
    lead: "Free for 14 days. Add seats and automation when your pipeline is ready.",
    discount: 0.2,
    save: "Save 20%",
    plans: [
      { id: "pro", name: "Pro Plan", body: "For solo founders and growing sales teams organising contacts and automating follow-ups.", monthly: 29, cta: "Upgrade to Pro", features: ["Up to 5,000 contacts", "Advanced reporting", "Up to 200 GB storage", "Custom dashboards", "Pipeline analytics", "AI deal insights"] },
      { id: "ent", name: "Enterprise Plan", badge: "Most Popular", body: "For multi-region revenue teams who need custom roles, deep forecasting and dedicated support.", monthly: 39, cta: "Upgrade to Enterprise", features: ["Unlimited contacts", "Richer analytics", "Unlimited storage", "Custom branding", "Predictive forecasting", "Dedicated account support"] },
    ],
  },
  benefits: {
    eyebrow: "Benefits",
    title: ["The Real Advantages", "Your Team Gets"],
    lead: "Practical gains that lift team pace, deal hygiene and customer retention.",
    items: [
      { icon: "eye", title: "Every interaction in view", body: "Pipewise keeps every contact, email thread, note, activity and task in one place." },
      { icon: "board", title: "Smoother pipelines", body: "Track leads, automate follow-ups and move deals forward in a faster, tidier sales flow." },
      { icon: "bolt", title: "A more productive team", body: "Automate the repetitive steps: reminders, handoffs, email sends and daily task assignment." },
      { icon: "globe", title: "Works from anywhere", body: "Stay connected and productive on desktop and phone, wherever the team sits." },
      { icon: "flow", title: "Automation that routes", body: "Route leads by territory, send instant deal alerts and keep the pipeline accurate on its own." },
      { icon: "grid", title: "Your own dashboard", body: "Build the workspace you want from modular widgets and saved views for every revenue role." },
    ],
  },
  reviews: {
    eyebrow: "Testimonials",
    title: "Trusted by Teams Everywhere",
    lead: "Revenue teams around the world use Pipewise to work together, close and grow.",
    items: [
      { tone: "ink", text: "This CRM changed how our team manages customers and opportunities. After three months of steady use, qualified pipeline was up 35%, thanks to better workflows and cleaner handoffs.", name: "Alex Moreau", role: "VP of Revenue · Northwind", initials: "AM" },
      { tone: "plain", text: "Our team finally stopped juggling spreadsheets and moved to a cleaner, far more predictable deal flow.", name: "Daniel Reyes", role: "Project Coordinator · Brightline", initials: "DR" },
      { tone: "plain", text: "We left messy manual updates behind for one clear workflow that keeps sales and onboarding in step.", name: "Alison Grant", role: "Team Operations Lead · Ardent", initials: "AG" },
      { tone: "plain", text: "In one afternoon the whole account team was reviewing renewals together on one live dashboard.", name: "Liam Hart", role: "IT Director · Juniper", initials: "LH" },
      { tone: "plain", text: "A minute after importing our CSV, the whole pipeline was organised and ready for standup.", name: "Alex Lindgren", role: "Systems Administrator · Kestrel", initials: "AL" },
      { tone: "plain", text: "Customer response time dropped by 40%, so account managers send faster, more thoughtful follow-ups.", name: "Ethan Rowe", role: "Operations Manager · Halcyon", initials: "ER" },
      { tone: "blue", text: "Pipewise is a modern CRM that feels calm, quick and dependable. It tidies daily tasks, organises customer conversations and helps teams close more without drowning in settings.", name: "Maya Rahimi", role: "Business Process Analyst · Lumora", initials: "MR" },
    ],
  },
  faq: {
    eyebrow: "FAQ",
    title: ["Your Questions", "Answered"],
    lead: "Clear answers about onboarding, security and team plans.",
    items: [
      { q: "What is Pipewise and who is it for?", a: "Pipewise is a customer relationship manager for startups, agencies, sales teams and growing revenue organisations that want clarity without a heavy setup." },
      { q: "Do I need technical experience to use Pipewise?", a: "No. Most teams connect their inbox, import contacts from a CSV or another CRM, and run their first live pipeline in under fifteen minutes." },
      { q: "Is my customer data secure?", a: "Yes. Records are encrypted in transit with TLS 1.3 and at rest with AES-256, with role-based access, audit logs and single sign-on on Enterprise." },
      { q: "Does Pipewise support team collaboration?", a: "Every deal timeline has shared notes, mentions, owner handoffs and a live activity feed, so account executives, SDRs and success stay aligned." },
      { q: "What kind of support do you offer?", a: "Pro workspaces get email and in-app chat replies within four business hours. Enterprise adds a dedicated account architect and custom onboarding." },
      { q: "Can I move my data from another CRM?", a: "Yes. The guided importer maps contacts, companies, custom fields, stages and past notes from spreadsheets or older CRMs, with duplicate checks." },
    ],
  },
  closing: { badge: "Relationship management for serious teams", title: ["Grow Stronger Relationships.", "Close More Deals."], lead: "Bring the whole sales pipeline, customer timelines and revenue reports into one quick workspace today.", cta: "Start Free Today", goal: "Quarterly Goal", goalNote: "18 deals active", goalPct: 60, live: "Live Deals", synced: "Synced" },
  footer: {
    about: "Customer relationship management for fast sales teams and clear revenue forecasts.",
    columns: [
      { title: "Main Pages", links: ["Home", "Features", "Pricing", "Benefits", "Reviews"] },
      { title: "Resources", links: ["FAQ", "CRM Migration", "Integrations", "Changelog", "Contact Sales"] },
      { title: "Legal", links: ["Privacy Policy", "Terms & Conditions", "Security Overview", "System Status"] },
    ],
    subscribe: "Subscribe",
    note: "Demo CRM workspace. Names and numbers are invented.",
  },
};

const LEADS: Lead[] = [
  { initials: "JB", name: "James Boyd", company: "Crate Works", email: "james@crateworks.io", stage: "Negotiation", value: 24500, next: "Today, 2:30 PM" },
  { initials: "EO", name: "Elena Ortega", company: "Halcyon Labs", email: "elena@halcyonlabs.co", stage: "Proposal", value: 18200, next: "Tomorrow, 10:00 AM" },
  { initials: "MR", name: "Marco Rossi", company: "Northwind Cloud", email: "marco@northwind.dev", stage: "Qualified", value: 12800, next: "Thu, 11:15 AM" },
  { initials: "PN", name: "Priya Nair", company: "Juniper Supply", email: "priya@junipersupply.com", stage: "Negotiation", value: 31400, next: "Fri, 4:00 PM" },
];
const STAGES: (DealStage | "All")[] = ["All", "Qualified", "Proposal", "Negotiation"];
const AVATAR_TONES = ["bg-[#2563eb]", "bg-[#7c3aed]", "bg-[#0e7490]", "bg-[#1f2937]"];

/* ── Palette: white and cobalt by day, ink and cobalt by night ── */

const LIGHT: PaletteVars = {
  "--background": "#ffffff",
  "--foreground": "#0f172a",
  "--card": "#ffffff",
  "--card-foreground": "#0f172a",
  "--popover": "#ffffff",
  "--popover-foreground": "#0f172a",
  "--muted": "#f5f8fd",
  "--muted-foreground": "#5b6579",
  "--border": "rgb(15 23 42 / 0.08)",
  "--input": "rgb(15 23 42 / 0.12)",
  "--secondary": "#eef3fc",
  "--secondary-foreground": "#0f172a",
  "--accent": "#eef3fc",
  "--accent-foreground": "#0f172a",
  "--primary": "#2563eb",
  "--primary-foreground": "#ffffff",
  "--sc-ink": "#0d1117",
  "--sc-link": "#1d4ed8",
  "--sc-soft": "#f6f9fe",
  "--sc-tint": "#e8f0fd",
  "--sc-hero-a": "#2f62e8",
  "--sc-hero-b": "#5d8ff5",
  "--sc-hero-c": "#9bbcf8",
};
const DARK: PaletteVars = {
  "--background": "#0a0f1a",
  "--foreground": "#eef2f9",
  "--card": "#0f1625",
  "--card-foreground": "#eef2f9",
  "--popover": "#121a2b",
  "--popover-foreground": "#eef2f9",
  "--muted": "#111a2b",
  "--muted-foreground": "#93a0b8",
  "--border": "rgb(255 255 255 / 0.08)",
  "--input": "rgb(255 255 255 / 0.13)",
  "--secondary": "#141e33",
  "--secondary-foreground": "#eef2f9",
  "--accent": "#141e33",
  "--accent-foreground": "#eef2f9",
  "--primary": "#2f63e0",
  "--primary-foreground": "#ffffff",
  "--sc-ink": "#0b1020",
  "--sc-link": "#9db8ff",
  "--sc-soft": "#0d1422",
  "--sc-tint": "#13203a",
  "--sc-hero-a": "#1e47c4",
  "--sc-hero-b": "#2a55d0",
  "--sc-hero-c": "#1b2c5c",
};
const PALETTE_CSS = paletteCss("saas-crm-landing", LIGHT, DARK);

const CSS = `@keyframes su-sc-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
.su-sc-marquee { animation: su-sc-marquee 36s linear infinite; }
[data-still] .su-sc-marquee { animation: none; }
@media (prefers-reduced-motion: reduce) { .su-sc-marquee { animation: none; } }`;

const STAGE_TONE: Record<DealStage, string> = {
  Qualified: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  Proposal: "bg-amber-500/14 text-amber-700 dark:text-amber-300",
  Negotiation: "bg-primary/12 text-(--sc-link)",
};

/* ── Small parts ── */

function Mark({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight", className)}>
      <svg aria-hidden viewBox="0 0 16 16" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <circle cx="8" cy="8" r="2.4" />
        <path d="M8 1.5v2.2M8 12.3v2.2M1.5 8h2.2M12.3 8h2.2M3.4 3.4l1.6 1.6M11 11l1.6 1.6M12.6 3.4 11 5M5 11l-1.6 1.6" />
      </svg>
      {name}
    </span>
  );
}

function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-(--sc-link) uppercase", className)}>
      <svg aria-hidden viewBox="0 0 12 12" className="size-2.5" fill="currentColor">
        <path d="M6 0l1.2 4.8L12 6 7.2 7.2 6 12 4.8 7.2 0 6l4.8-1.2z" />
      </svg>
      {children}
    </p>
  );
}

function Head({ eyebrow, title, lead, id, center = true }: { eyebrow: string; title: string | string[]; lead: string; id: string; center?: boolean }) {
  const lines = Array.isArray(title) ? title : [title];
  return (
    <div className={cn(center && "mx-auto max-w-[640px] text-center")}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className="mt-4 text-[32px] leading-[1.1] font-semibold tracking-[-0.035em] sm:text-[40px]">
        {lines[0]}
        {lines[1] && (
          <>
            <br className="max-sm:hidden" /> {lines[1]}
          </>
        )}
      </h2>
      <p className="mt-4 text-[15px] leading-[1.6] text-muted-foreground">{lead}</p>
    </div>
  );
}

function Avatar({ initials, i = 0, className }: { initials: string; i?: number; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-7 flex-none place-items-center rounded-full text-[10px] font-semibold text-white", AVATAR_TONES[i % AVATAR_TONES.length], className)}>
      {initials}
    </span>
  );
}

function Arrow({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn("size-3", className)} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 11 11 5M6 5h5v5" />
    </svg>
  );
}

function Tick() {
  return (
    <span aria-hidden className="grid size-4 flex-none place-items-center rounded-full bg-primary/12 text-(--sc-link)">
      <svg viewBox="0 0 16 16" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
    </span>
  );
}

function Ring({ pct, size = 84, stroke = 9, children, className }: { pct: number; size?: number; stroke?: number; children?: ReactNode; className?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className={cn("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg aria-hidden viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity=".14" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(c * pct) / 100} ${c}`} />
      </svg>
      <span className="relative text-center">{children}</span>
    </span>
  );
}

const Pill = ({ on, children, onClick, size = "md", ...rest }: { on: boolean; children: ReactNode; onClick: () => void; size?: "sm" | "md" } & Record<`aria-${string}`, string | boolean | undefined>) => (
  <button
    type="button"
    onClick={onClick}
    {...rest}
    className={cn(
      "rounded-full font-medium whitespace-nowrap transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
      size === "sm" ? "h-6 px-2.5 text-[11px]" : "h-8 px-3.5 text-[12.5px]",
      on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
      focusRing,
    )}
  >
    {children}
  </button>
);

/* ── The dashboard in the hero ── */

function PipelineChart() {
  const { months, closed, forecast } = CONFIG.chart;
  const [at, setAt] = useState(months.length - 1);
  const W = 560;
  const H = 150;
  const max = Math.max(...closed, ...forecast) * 1.08;
  const c = linePath(closed, W, H, max);
  const f = linePath(forecast, W, H, max);
  const area = `${c.d} L${W} ${H} L0 ${H}Z`;
  const [x, y] = c.pts[at];
  const gid = useId();
  return (
    <div className="min-w-0 rounded-[14px] border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-[13px] font-semibold">Analytics</h4>
          <p className="text-[11px] text-muted-foreground">Total Pipeline & Closed Revenue</p>
        </div>
        <div className="flex gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            Closed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-1.5 rounded-full bg-primary/35" />
            Forecast
          </span>
        </div>
      </div>
      <div className="relative mt-3">
        <svg
          viewBox={`0 0 ${W} ${H + 18}`}
          className="block h-auto w-full overflow-visible"
          role="img"
          aria-label={`Closed revenue by month, ${months[0]} ${usd(closed[0])} to ${months[months.length - 1]} ${usd(closed[closed.length - 1])}`}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = Math.round(((e.clientX - r.left) / r.width) * (months.length - 1));
            setAt(Math.max(0, Math.min(months.length - 1, i)));
          }}
        >
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--primary)" stopOpacity=".22" />
              <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${gid})`} />
          <path d={f.d} fill="none" stroke="var(--primary)" strokeOpacity=".4" strokeWidth="1.6" strokeDasharray="4 4" />
          <path d={c.d} fill="none" stroke="var(--primary)" strokeWidth="2.2" />
          <line x1={x} x2={x} y1={y} y2={H} stroke="var(--primary)" strokeOpacity=".25" strokeDasharray="2 3" />
          <circle cx={x} cy={y} r="4.5" fill="var(--card)" stroke="var(--primary)" strokeWidth="2.2" />
          {months.map((m, i) => (
            <text key={m} x={c.pts[i][0]} y={H + 16} textAnchor={i === 0 ? "start" : i === months.length - 1 ? "end" : "middle"} className="fill-muted-foreground text-[10px]">
              {m}
            </text>
          ))}
        </svg>
        <span
          aria-live="polite"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-[130%] rounded-md bg-(--sc-ink) px-2 py-1 text-[10.5px] font-semibold whitespace-nowrap text-white tabular-nums dark:bg-white dark:text-[#0b1020]"
          style={{ left: `${Math.min(92, Math.max(8, (x / W) * 100))}%`, top: `${(y / (H + 18)) * 100}%` }}
        >
          {months[at]} · {usd(closed[at])}
        </span>
      </div>
    </div>
  );
}

function LeadsTable() {
  const [stage, setStage] = useState<DealStage | "All">("All");
  const [q, setQ] = useState("");
  const rows = filterLeads(LEADS, stage, q);
  const sid = useId();
  return (
    <div className="min-w-0 rounded-[14px] border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 id={sid} className="text-[13px] font-semibold">
          Leads & Contacts Table
        </h4>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Stage" className="flex flex-wrap gap-1 rounded-full bg-(--sc-soft) p-0.5">
            {STAGES.map((s) => (
              <Pill key={s} size="sm" on={s === stage} aria-pressed={s === stage} onClick={() => setStage(s)}>
                {s}
              </Pill>
            ))}
          </div>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search leads..." aria-label="Filter contacts" className={cn("h-7 w-[150px] rounded-full border bg-(--sc-soft) px-3 text-[11.5px] placeholder:text-muted-foreground", focusRing)} />
        </div>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table aria-labelledby={sid} className="w-full min-w-[620px] text-left text-[12px]">
          <thead className="text-[11px] text-muted-foreground">
            <tr className="border-b">
              <th className="py-2 font-medium">Contact</th>
              <th className="py-2 font-medium">Email</th>
              <th className="py-2 font-medium">Stage</th>
              <th className="py-2 font-medium">Deal Value</th>
              <th className="py-2 text-right font-medium">Next Follow-Up</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.email} className="border-b last:border-0">
                <td className="py-2.5">
                  <span className="flex items-center gap-2.5">
                    <Avatar initials={l.initials} i={LEADS.indexOf(l)} />
                    <span>
                      <span className="block font-semibold">{l.name}</span>
                      <span className="block text-[11px] text-muted-foreground">{l.company}</span>
                    </span>
                  </span>
                </td>
                <td className="py-2.5 text-muted-foreground">{l.email}</td>
                <td className="py-2.5">
                  <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-medium", STAGE_TONE[l.stage])}>{l.stage}</span>
                </td>
                <td className="py-2.5 font-semibold tabular-nums">{usd(l.value)}</td>
                <td className="py-2.5 text-right text-muted-foreground">{l.next}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="py-6 text-center text-muted-foreground">
                  No leads match. Clear the search or pick All.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Dashboard({ brand }: { brand: string }) {
  const [nav, setNav] = useState("Dashboard");
  const { done, active, label } = CONFIG.progress;
  return (
    <div className="rounded-[20px] border border-white/40 bg-white/30 p-2 shadow-[0_30px_80px_-30px_rgb(15_40_120/0.55)] backdrop-blur-sm dark:border-white/10 dark:bg-white/5">
      <div className="flex overflow-hidden rounded-[14px] border bg-(--sc-soft) text-left text-foreground">
        <aside className="hidden w-[190px] flex-none flex-col border-r bg-card p-3 md:flex">
          <div className="flex items-center justify-between px-1.5 py-1">
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold">
              <span aria-hidden className="grid size-5 place-items-center rounded-md bg-primary text-white">
                <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="8" cy="8" r="3" />
                </svg>
              </span>
              {brand}
            </span>
            <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[9.5px] font-semibold text-(--sc-link)">CRM</span>
          </div>
          <nav aria-label={`${brand} app`} className="mt-4 flex flex-col gap-0.5">
            {CONFIG.sidebar.map((s) => (
              <button
                key={s}
                type="button"
                aria-current={s === nav ? "page" : undefined}
                onClick={() => setNav(s)}
                className={cn("flex h-8 items-center justify-between rounded-[8px] px-2.5 text-[12px] transition-colors", s === nav ? "bg-primary text-white" : "text-muted-foreground hover:bg-(--sc-soft) hover:text-foreground", focusRing)}
              >
                {s}
                {s === "Notifications" && <span className="rounded-full bg-primary/12 px-1.5 text-[10px] text-(--sc-link)">4</span>}
              </button>
            ))}
          </nav>
          <p className="mt-6 border-t px-2.5 pt-4 text-[9.5px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">Pipelines</p>
          <ul className="mt-2 flex flex-col gap-2 px-2.5 text-[12px]">
            {CONFIG.pipelines.map((p) => (
              <li key={p.label} className="flex items-center gap-2">
                <span aria-hidden className="size-1.5 rounded-full" style={{ background: p.color }} />
                {p.label}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex items-center gap-2 rounded-[10px] border p-2">
            <Avatar initials={CONFIG.user.initials} />
            <span className="text-[11.5px]">
              <span className="block font-semibold">{CONFIG.user.name}</span>
              <span className="block text-[10.5px] text-muted-foreground">{CONFIG.user.role}</span>
            </span>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] text-muted-foreground">{nav} Overview</p>
              <h3 className="text-[15px] font-semibold">Welcome back, {CONFIG.user.name}</h3>
            </div>
            <div className="flex gap-2">
              <span className="inline-flex h-7 items-center rounded-full border bg-card px-3 text-[11px]">Q4 Target: 84%</span>
              <a href="#pricing" className={cn("inline-flex h-7 items-center rounded-full bg-primary px-3 text-[11px] font-medium text-white", focusRing)}>
                + New Deal
              </a>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {CONFIG.kpis.map((k) => (
              <div key={k.label} className={cn("rounded-[12px] border p-3", k.primary ? "border-transparent bg-primary text-white" : "bg-card")}>
                <p className={cn("text-[11px]", k.primary ? "text-white" : "text-muted-foreground")}>{k.label}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[19px] font-semibold tracking-[-0.02em] tabular-nums">
                    {k.initials && <Avatar initials={k.initials} className="size-5 text-[8.5px]" />}
                    <span className={cn(k.initials && "text-[15px]")}>{k.value}</span>
                  </span>
                  {k.delta && <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-medium", k.primary ? "bg-black/20 text-white" : "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300")}>{k.delta}</span>}
                </div>
                <p className={cn("mt-1 text-[10.5px]", k.primary ? "text-white" : "text-muted-foreground")}>{k.note}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)]">
            <PipelineChart />
            <div className="rounded-[14px] border bg-card p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-[13px] font-semibold">Project Progress</h4>
                <span className="text-[11px] text-muted-foreground">{label}</span>
              </div>
              <div className="mt-3 grid place-items-center text-primary dark:text-[#5f8ff5]">
                <Ring pct={done} size={96} stroke={10}>
                  <span className="block text-[20px] font-semibold text-foreground tabular-nums">{done}%</span>
                  <span className="block text-[9.5px] text-muted-foreground">Completed</span>
                </Ring>
              </div>
              <ul className="mt-3 flex justify-between text-[10.5px] text-muted-foreground">
                <li className="flex items-center gap-1">
                  <span aria-hidden className="size-1.5 rounded-full bg-primary" />
                  Done {done}%
                </li>
                <li className="flex items-center gap-1">
                  <span aria-hidden className="size-1.5 rounded-full bg-primary/50" />
                  Active {active}%
                </li>
                <li className="flex items-center gap-1">
                  <span aria-hidden className="size-1.5 rounded-full bg-primary/20" />
                  Pending {100 - done - active}%
                </li>
              </ul>
            </div>
          </div>
          <LeadsTable />
        </div>
      </div>
    </div>
  );
}

function Signup({ dark }: { dark?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "invalid" | "done">("idle");
  const id = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setState(isEmail(email) ? "done" : "invalid");
  };
  if (state === "done")
    return (
      <p role="status" className="mx-auto mt-7 max-w-[420px] rounded-full bg-white/15 px-5 py-3 text-[13.5px] text-white">
        {CONFIG.hero.done(email.trim())}
      </p>
    );
  return (
    <form onSubmit={submit} noValidate className="mx-auto mt-7 w-full max-w-[440px]">
      <div className={cn("flex items-center gap-2 rounded-full p-1.5 pl-5 shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)]", dark ? "bg-[#0b1020]" : "bg-white dark:bg-[#0b1020]")}>
        <label htmlFor={id} className="sr-only">
          {CONFIG.hero.email}
        </label>
        <input
          id={id}
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (state === "invalid") setState("idle");
          }}
          placeholder="Enter your email"
          aria-invalid={state === "invalid"}
          aria-describedby={state === "invalid" ? `${id}-err` : undefined}
          className="h-9 min-w-0 flex-1 bg-transparent text-[14px] text-[#0f172a] outline-none placeholder:text-[#64748b] dark:text-white dark:placeholder:text-white/45"
        />
        <button type="submit" className={cn("h-9 flex-none rounded-full bg-[#0d1117] px-5 text-[13px] font-medium text-white hover:opacity-90 dark:bg-primary", focusRing)}>
          {CONFIG.cta}
        </button>
      </div>
      {state === "invalid" && (
        <p id={`${id}-err`} className="mt-2 text-[12.5px] text-white">
          {CONFIG.hero.invalid}
        </p>
      )}
    </form>
  );
}

function Hero({ brand }: { brand: string }) {
  return (
    <section aria-labelledby="sc-hero" className="px-2 pt-2 sm:px-4 sm:pt-4 lg:px-5 lg:pt-5">
      <div className="relative overflow-hidden rounded-[24px] bg-[linear-gradient(180deg,var(--sc-hero-a)_0%,var(--sc-hero-b)_55%,var(--sc-hero-c)_100%)] px-3 pb-6 text-white sm:rounded-[32px] sm:px-8 sm:pb-12">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_40%_at_50%_0%,rgb(255_255_255/0.18),transparent)]" />
        <header className="relative mx-auto flex h-[68px] max-w-[1100px] items-center justify-between gap-4 px-2">
          <a href="#" aria-label={`${brand} home`} className={cn("rounded-md", focusRing)}>
            <Mark name={brand} />
          </a>
          <nav aria-label="Main" className="hidden items-center gap-8 text-[13px] text-white/85 md:flex">
            {CONFIG.nav.map((n) => (
              <a key={n.href} href={n.href} className={cn("rounded-sm hover:text-white", focusRing)}>
                {n.label}
              </a>
            ))}
          </nav>
          <a href="#pricing" className={cn("inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0d1117] px-4 text-[13px] font-medium text-white hover:opacity-90", focusRing)}>
            {CONFIG.cta}
            <Arrow />
          </a>
        </header>
        <div className="relative mx-auto max-w-[760px] pt-10 text-center sm:pt-14">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/12 px-3 py-1 text-[11.5px] font-medium">
            <span aria-hidden>✦</span>
            {CONFIG.hero.badge}
          </p>
          <h1 id="sc-hero" className="mt-5 text-[38px] leading-[1.06] font-semibold tracking-[-0.045em] text-balance sm:text-[52px] lg:text-[56px]">
            {CONFIG.hero.title[0]}
            <br className="max-sm:hidden" /> {CONFIG.hero.title[1]}
          </h1>
          <p className="mx-auto mt-5 max-w-[34rem] text-[15px] leading-[1.6] text-white/85">{CONFIG.hero.lead.replace("Pipewise", brand)}</p>
          <Signup />
        </div>
        <div className="relative mx-auto mt-10 max-w-[1060px] sm:mt-12">
          <Dashboard brand={brand} />
        </div>
      </div>
    </section>
  );
}

/* ── Logos ── */

function Logos() {
  const row = [...CONFIG.logos, ...CONFIG.logos];
  return (
    <section aria-label={CONFIG.trusted} className="mx-auto max-w-[1120px] px-5 pt-14 pb-6 sm:px-8">
      <p className="text-center text-[13px] text-muted-foreground">{CONFIG.trusted}</p>
      <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <ul className="su-sc-marquee flex w-max gap-12">
          {row.map((l, i) => (
            <li key={`${l}-${i}`} aria-hidden={i >= CONFIG.logos.length} className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight text-muted-foreground">
              <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                {i % 4 === 0 ? <circle cx="8" cy="8" r="5.5" /> : i % 4 === 1 ? <path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" /> : i % 4 === 2 ? <path d="M2 8h12M8 2v12M4 4l8 8" /> : <path d="M8 2l6 6-6 6-6-6z" />}
              </svg>
              {l}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── Features ── */

function Features() {
  const [period, setPeriod] = useState<keyof typeof CONFIG.periods>("30D");
  const p = CONFIG.periods[period];
  const W = 280;
  const H = 90;
  const line = linePath(p.series, W, H, 9);
  const lower = linePath(
    p.series.map((v) => v * 0.72),
    W,
    H,
    9,
  );
  const peak = line.pts[line.pts.length - 2];
  return (
    <section id="features" aria-labelledby="sc-feat" className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8 lg:py-28">
      <Head id="sc-feat" eyebrow={CONFIG.features.eyebrow} title={CONFIG.features.title} lead={CONFIG.features.lead} />
      <div className="mt-12 grid gap-4 lg:grid-cols-2">
        <article className="rounded-[24px] border bg-(--sc-soft) p-3 pb-7">
          <div className="rounded-[18px] bg-primary p-3 sm:p-4">
            <div className="rounded-[14px] bg-card p-4 text-foreground shadow-[0_20px_40px_-20px_rgb(0_0_0/0.4)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[13px] font-semibold">{CONFIG.features.analytics.rep}</p>
                  <p className="text-[11px] text-muted-foreground">{p.label}</p>
                </div>
                <div role="group" aria-label="Period" className="flex gap-1 rounded-full bg-(--sc-soft) p-0.5">
                  {(Object.keys(CONFIG.periods) as (keyof typeof CONFIG.periods)[]).map((k) => (
                    <Pill key={k} size="sm" on={k === period} aria-pressed={k === period} onClick={() => setPeriod(k)}>
                      {k}
                    </Pill>
                  ))}
                </div>
              </div>
              <p aria-live="polite" className="mt-3 flex flex-wrap items-baseline gap-2">
                <span className="text-[24px] font-semibold tracking-[-0.03em] tabular-nums">{usd(p.total)}</span>
                <span className="rounded-full bg-emerald-500/12 px-1.5 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300">{p.delta}</span>
                <span className="text-[11.5px] text-muted-foreground">
                  Win rate <strong className="text-foreground">{p.win}</strong>
                </span>
              </p>
              <div className="relative mt-2">
                <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" aria-hidden>
                  <path d={`${line.d} L${W} ${H} L0 ${H}Z`} fill="var(--primary)" fillOpacity=".1" />
                  <path d={lower.d} fill="none" stroke="var(--primary)" strokeOpacity=".4" strokeWidth="1.4" strokeDasharray="3 3" />
                  <path d={line.d} fill="none" stroke="var(--primary)" strokeWidth="2" />
                  <circle cx={peak[0]} cy={peak[1]} r="3.5" fill="var(--card)" stroke="var(--primary)" strokeWidth="2" />
                </svg>
                <span className="absolute -translate-x-1/2 -translate-y-[135%] rounded-md bg-(--sc-ink) px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums dark:bg-white dark:text-[#0b1020]" style={{ left: `${(peak[0] / W) * 100}%`, top: `${(peak[1] / H) * 100}%` }}>
                  {usd(p.peak)}
                </span>
              </div>
            </div>
          </div>
          <h3 className="mt-6 px-3 text-[17px] font-semibold tracking-tight">{CONFIG.features.analytics.title}</h3>
          <p className="mt-2 px-3 text-[13.5px] leading-[1.6] text-muted-foreground">{CONFIG.features.analytics.body}</p>
        </article>
        <article className="rounded-[24px] border bg-(--sc-soft) p-3 pb-7">
          <div className="flex flex-col gap-2 rounded-[18px] bg-(--sc-tint) p-3 sm:p-4">
            {CONFIG.accounts.map((a, i) => (
              <div key={a.title} className={cn("flex items-center justify-between gap-3 rounded-[12px] border bg-card p-3", i === 0 && "border-primary/40")}>
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-semibold">{a.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{a.who}</p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-medium",
                    a.tag === "High" ? "bg-amber-500/14 text-amber-700 dark:text-amber-300" : a.tag === "Active" ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" : "bg-primary/12 text-(--sc-link)",
                  )}
                >
                  {a.tag}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 rounded-[12px] border bg-card p-3">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.1em] text-(--sc-link) uppercase">{CONFIG.stageCard.eyebrow}</p>
                <p className="mt-1 text-[12px]">{CONFIG.stageCard.text}</p>
              </div>
              <Ring pct={CONFIG.stageCard.pct} size={44} stroke={5} className="text-primary dark:text-[#5f8ff5]">
                <span className="text-[10.5px] font-semibold text-foreground">{CONFIG.stageCard.pct}%</span>
              </Ring>
            </div>
          </div>
          <h3 className="mt-6 px-3 text-[17px] font-semibold tracking-tight">{CONFIG.features.org.title}</h3>
          <p className="mt-2 px-3 text-[13.5px] leading-[1.6] text-muted-foreground">{CONFIG.features.org.body}</p>
        </article>
      </div>
    </section>
  );
}

/* ── Pricing ── */

function Pricing() {
  const [annual, setAnnual] = useState(false);
  const P = CONFIG.pricing;
  return (
    <section id="pricing" aria-labelledby="sc-price" className="mx-auto max-w-[1120px] px-5 pb-20 sm:px-8 lg:pb-28">
      <Head id="sc-price" eyebrow={P.eyebrow} title={P.title} lead={P.lead} />
      <div className="mt-7 flex justify-center">
        <div role="group" aria-label="Billing" className="inline-flex items-center gap-1 rounded-full border bg-(--sc-soft) p-1">
          <Pill on={!annual} aria-pressed={!annual} onClick={() => setAnnual(false)}>
            Monthly
          </Pill>
          <Pill on={annual} aria-pressed={annual} onClick={() => setAnnual(true)}>
            Annual <span className={cn("ml-1 text-[10.5px] font-semibold", annual ? "text-white/85" : "text-(--sc-link)")}>{P.save}</span>
          </Pill>
        </div>
      </div>
      <div className="mx-auto mt-8 grid max-w-[960px] gap-4 md:grid-cols-2">
        {P.plans.map((plan) => {
          const featured = "badge" in plan;
          const price = annual ? annualMonthly(plan.monthly, P.discount) : plan.monthly;
          return (
            <article key={plan.id} aria-labelledby={`sc-plan-${plan.id}`} className={cn("rounded-[22px] border p-6 sm:p-7", featured ? "border-primary/25 bg-(--sc-tint)" : "bg-card")}>
              <div className="flex items-center justify-between gap-3">
                <h3 id={`sc-plan-${plan.id}`} className="flex items-center gap-2.5 text-[18px] font-semibold tracking-tight">
                  <span aria-hidden className={cn("grid size-7 place-items-center rounded-[8px] text-[13px]", featured ? "bg-primary text-white" : "bg-(--sc-soft) text-primary")}>
                    {featured ? "☼" : "+"}
                  </span>
                  {plan.name}
                </h3>
                {featured && <span className="rounded-full bg-primary px-2.5 py-1 text-[10.5px] font-semibold text-white">{plan.badge}</span>}
              </div>
              <p className="mt-4 text-[13px] leading-[1.6] text-muted-foreground">{plan.body}</p>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b pb-6">
                <a href="#" className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13px] font-medium text-white hover:opacity-90", featured ? "bg-[#0d1117] dark:bg-white dark:text-[#0b1020]" : "bg-primary", focusRing)}>
                  {plan.cta}
                  <Arrow />
                </a>
                <p aria-live="polite">
                  <span className="text-[32px] font-semibold tracking-[-0.04em] tabular-nums">${price}</span>
                  <span className="text-[12.5px] text-muted-foreground">/month</span>
                </p>
              </div>
              <ul className="mt-5 grid gap-x-4 gap-y-3 text-[12.5px] sm:grid-cols-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Tick />
                    {f}
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ── Benefits ── */

const ICONS: Record<string, ReactNode> = {
  eye: <path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8zM8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />,
  board: <path d="M3 3h4v10H3zM9 3h4v6H9z" />,
  bolt: <path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />,
  globe: <path d="M8 14.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM1.5 8h13M8 1.5c2 2 2 11 0 13M8 1.5c-2 2-2 11 0 13" />,
  flow: <path d="M3 3h3v3H3zM10 10h3v3h-3zM4.5 6v2.5a2 2 0 0 0 2 2H10" />,
  grid: <path d="M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z" />,
};

function Benefits() {
  const B = CONFIG.benefits;
  return (
    <section id="benefits" aria-labelledby="sc-ben" className="mx-auto max-w-[1120px] px-5 pb-20 sm:px-8 lg:pb-28">
      <Head id="sc-ben" eyebrow={B.eyebrow} title={B.title} lead={B.lead} />
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {B.items.map((b) => (
          <li key={b.title} className="rounded-[20px] border bg-(--sc-soft) p-6">
            <span aria-hidden className="grid size-9 place-items-center rounded-[10px] bg-primary text-white">
              <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                {ICONS[b.icon]}
              </svg>
            </span>
            <h3 className="mt-5 text-[15px] font-semibold tracking-tight">{b.title}</h3>
            <p className="mt-2 text-[13px] leading-[1.6] text-muted-foreground">{b.body.replace("Pipewise", CONFIG.brand)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Testimonials ── */

function Review({ r }: { r: (typeof CONFIG.reviews.items)[number] }) {
  const loud = r.tone !== "plain";
  return (
    <figure
      className={cn(
        "flex flex-col justify-between gap-6 rounded-[20px] border p-6",
        r.tone === "ink" && "border-transparent bg-[#0d1117] text-white lg:min-h-[380px] dark:border-white/10 dark:bg-[#141c2e]",
        r.tone === "blue" && "border-transparent bg-primary text-white lg:min-h-[380px]",
        r.tone === "plain" && "bg-(--sc-soft)",
      )}
    >
      <div>
        {loud && (
          <p aria-label="Five stars" className="mb-4 text-[13px] tracking-[0.2em]">
            ★★★★★
          </p>
        )}
        <blockquote className={cn("text-[13.5px] leading-[1.65]", loud ? "text-white" : "text-foreground/85")}>&ldquo;{r.text}&rdquo;</blockquote>
      </div>
      <figcaption className="flex items-center gap-3">
        <span aria-hidden className={cn("grid size-8 place-items-center rounded-full text-[10.5px] font-semibold", loud ? "bg-black/25 text-white" : "bg-(--sc-tint) text-(--sc-link)")}>
          {r.initials}
        </span>
        <span>
          <span className="block text-[12.5px] font-semibold">{r.name}</span>
          <span className={cn("block text-[11px]", loud ? "text-white" : "text-muted-foreground")}>{r.role}</span>
        </span>
      </figcaption>
    </figure>
  );
}

function Reviews() {
  const R = CONFIG.reviews;
  const [a, b, c, d, e, f, g] = R.items;
  return (
    <section id="reviews" aria-labelledby="sc-rev" className="mx-auto max-w-[1120px] px-5 pb-20 sm:px-8 lg:pb-28">
      <Head id="sc-rev" eyebrow={R.eyebrow} title={R.title} lead={R.lead} />
      <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-4">
          <Review r={a} />
          <Review r={e} />
        </div>
        <div className="flex flex-col gap-4">
          <Review r={b} />
          <Review r={d} />
          <Review r={f} />
        </div>
        <div className="flex flex-col gap-4 md:col-span-2 lg:col-span-1">
          <Review r={c} />
          <Review r={g} />
        </div>
      </div>
    </section>
  );
}

/* ── FAQ ── */

function Faq() {
  const F = CONFIG.faq;
  return (
    <section id="faq" aria-labelledby="sc-faq" className="mx-auto grid max-w-[1120px] gap-10 px-5 pb-20 sm:px-8 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-16 lg:pb-28">
      <Head id="sc-faq" eyebrow={F.eyebrow} title={F.title} lead={F.lead} center={false} />
      <Accordion type="single" collapsible defaultValue="0" className="flex flex-col gap-3">
        {F.items.map((it, i) => (
          <AccordionItem key={it.q} value={String(i)} className="rounded-[16px] border bg-card px-5 data-[state=open]:border-primary/35 data-[state=open]:bg-(--sc-soft)">
            <AccordionTrigger className="py-4 text-[14px] font-semibold">{it.q.replace("Pipewise", CONFIG.brand)}</AccordionTrigger>
            <AccordionContent className="pb-4 text-[13.5px] leading-[1.65] text-muted-foreground">{it.a.replace("Pipewise", CONFIG.brand)}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

/* ── Closing banner ── */

function Closing() {
  const C = CONFIG.closing;
  return (
    <section aria-labelledby="sc-close" className="px-2 sm:px-4 lg:px-5">
      <div className="relative overflow-hidden rounded-[24px] bg-[#0b1020] px-5 py-16 text-center text-white sm:rounded-[32px] sm:py-20">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_50%_0%,rgb(37_99_235/0.45),transparent)]" />
        <div aria-hidden className="absolute top-6 left-6 hidden w-[200px] rounded-[16px] border border-white/10 bg-white/5 p-3 text-left backdrop-blur lg:block">
          <p className="text-[10.5px] text-white/60">Project Progress</p>
          <div className="mt-2 flex items-center gap-2.5 text-[#5f8ff5]">
            <Ring pct={C.goalPct} size={40} stroke={4}>
              <span className="text-[9.5px] font-semibold text-white">{C.goalPct}%</span>
            </Ring>
            <span className="text-[11px] text-white">
              <span className="block font-semibold">{C.goal}</span>
              <span className="block text-white/55">{C.goalNote}</span>
            </span>
          </div>
        </div>
        <div aria-hidden className="absolute right-6 bottom-6 hidden w-[230px] rounded-[16px] border border-white/10 bg-white/5 p-3 text-left backdrop-blur lg:block">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold">{C.live}</span>
            <span className="rounded-full bg-primary/30 px-2 py-0.5 text-[9.5px] text-[#a9c2ff]">{C.synced}</span>
          </div>
          <ul className="mt-2 flex flex-col gap-1.5">
            {LEADS.slice(0, 3).map((l, i) => (
              <li key={l.email} className="flex items-center justify-between rounded-[8px] bg-white/5 px-2 py-1.5 text-[11px]">
                <span className="flex items-center gap-1.5">
                  <span className={cn("size-1.5 rounded-full", ["bg-[#5f8ff5]", "bg-emerald-400", "bg-amber-400"][i])} />
                  {l.name}
                </span>
                <span className="font-semibold tabular-nums">{usdShort(l.value)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mx-auto max-w-[620px]">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-[11.5px]">
            <span aria-hidden>✦</span>
            {C.badge}
          </p>
          <h2 id="sc-close" className="mt-5 text-[32px] leading-[1.1] font-semibold tracking-[-0.04em] sm:text-[44px]">
            {C.title[0]}
            <br /> {C.title[1]}
          </h2>
          <p className="mx-auto mt-4 max-w-[30rem] text-[14.5px] leading-[1.6] text-white/70">{C.lead}</p>
          <a href="#pricing" className={cn("mt-7 inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-6 text-[14px] font-medium text-white hover:opacity-90", focusRing)}>
            {C.cta}
            <Arrow />
          </a>
        </div>
      </div>
    </section>
  );
}

function Footer({ brand }: { brand: string }) {
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState("");
  const F = CONFIG.footer;
  return (
    <footer className="mx-auto max-w-[1120px] px-5 pt-16 pb-8 sm:px-8">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))]">
        <div>
          <Mark name={brand} />
          <p className="mt-4 max-w-[320px] text-[13.5px] leading-[1.6] text-muted-foreground">{F.about}</p>
          {sent ? (
            <p role="status" className="mt-5 text-[13px] text-(--sc-link)">
              Subscribed. Product updates go to {email}.
            </p>
          ) : (
            <form
              className="mt-5 flex max-w-[340px] gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (isEmail(email)) setSent(true);
              }}
            >
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" aria-label="Subscribe to product updates" className={cn("h-9 min-w-0 flex-1 rounded-full border bg-(--sc-soft) px-4 text-[13px]", focusRing)} />
              <button type="submit" className={cn("h-9 rounded-full bg-primary px-4 text-[13px] font-medium text-white", focusRing)}>
                {F.subscribe}
              </button>
            </form>
          )}
        </div>
        {F.columns.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="text-[13px] font-semibold">{c.title}</p>
            <ul className="mt-4 flex flex-col gap-2.5 text-[13px] text-muted-foreground">
              {c.links.map((l) => (
                <li key={l}>
                  <a href="#" className={cn("rounded-sm hover:text-foreground", focusRing)}>
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="mt-12 flex flex-col gap-2 border-t pt-6 text-[12.5px] text-muted-foreground sm:flex-row sm:justify-between">
        <p>
          © 2026 {brand}. All rights reserved.
        </p>
        <p>{F.note}</p>
      </div>
    </footer>
  );
}

/* ── The page ── */

const never = () => () => {};
/** `?still=1` in the address (screenshots); the CSS sees to reduced motion. False on the server and while hydrating, so the HTML matches. */
const useStill = () => useSyncExternalStore(never, () => new URLSearchParams(window.location.search).get("still") === "1", () => false);

export interface SaasCrmLandingTemplateProps {
  /** Product name in the header, the dashboard, the copy and the footer. Default CONFIG.brand ("Pipewise"). */
  brand?: string;
  /** "auto" (default) follows the host page's theme; "light" or "dark" keeps one. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

export function SaasCrmLandingTemplate({ brand = CONFIG.brand, theme = "auto", className }: SaasCrmLandingTemplateProps) {
  const still = useStill();
  return (
    <div
      data-palette="saas-crm-landing"
      data-theme={theme === "auto" ? undefined : theme}
      data-still={still || undefined}
      className={cn("relative isolate w-full overflow-x-clip bg-background text-foreground", theme === "dark" && "dark", className)}
      style={{ "--su-accent": "var(--primary)" } as CSSProperties}
    >
      <style href="su-palette-saas-crm-landing" precedence="default">
        {PALETTE_CSS}
      </style>
      <style>{CSS}</style>
      <main>
        <Hero brand={brand} />
        <Logos />
        <Features />
        <Pricing />
        <Benefits />
        <Reviews />
        <Faq />
        <Closing />
      </main>
      <Footer brand={brand} />
    </div>
  );
}

export default SaasCrmLandingTemplate;
