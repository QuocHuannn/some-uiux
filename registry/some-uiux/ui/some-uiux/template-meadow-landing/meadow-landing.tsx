"use client";
/** @registry name="template-meadow-landing" type="block" title="Meadow journal landing page" description="A calm landing page for an AI journal: a full-bleed atmospheric hero that swaps a sunlit meadow for a dusk lake with the theme, a writing desk with three entries and a margin that files a line you type as you type it, a dappled paper band of leaf shadow, three writing rhythms with two reader notes, membership with a yearly or monthly switch, and a bento footer. Light and dark." */

/**
 * MeadowLandingTemplate: the Fernleaf landing. One idea: "your words in the middle, the companion in the margin".
 * The page is linen paper by day and a midnight desk by night; the hero artwork follows the same switch through CSS, so
 * there is no flash. Every word, the entries, the plans and the two artworks live in CONFIG. Nothing plays on first
 * render; the leaf shadow holds still under reduced motion and `?still=1`.
 */
import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { HeroAtmospheric, HeroAtmosphericAction } from "../hero-atmospheric/hero-atmospheric";
import { LeafShadow } from "@/components/ui/some-uiux/blocks/backgrounds/leaf-shadow";
import { FooterBento } from "@/components/ui/some-uiux/blocks/marketing/footer-bento";
import { fileLine, wordCount, type MarginFiling } from "./meadow-landing-utils";

/* ── Everything a buyer edits: brand, artwork and copy ── */

const ART = "/demo/template-meadow-landing";

export const CONFIG = {
  brand: "Fernleaf",
  images: { light: `${ART}/meadow.svg`, dark: `${ART}/dusk.svg` },
  avatarBase: "/demo/avatars",
  nav: [
    { label: "Desk", href: "#desk" },
    { label: "Paper", href: "#paper" },
    { label: "Rhythms", href: "#rhythms" },
    { label: "Pricing", href: "#pricing" },
  ],
  hero: {
    eyebrow: "Slow AI journal · Late autumn edition",
    title: ["A soft place for", "half-finished thoughts"],
    lead: "Write unhurried morning pages, notice what returns across the seasons, and let a quiet companion hold the threads you were about to lose.",
    primary: "Begin writing free",
    secondary: "Tour the paper room",
    caption: "Kept on your device · Plain markdown folders · No streaks, no pings",
    navAction: "Open desk",
  },
  desk: {
    eyebrow: "The writing desk",
    title: "The page stays yours. The margin keeps the threads.",
    tryLabel: "Write a line for the margin",
    placeholder: "Pale light on the desk; three pages before the inbox.",
    margin: "Quiet margin",
    preview: "Margin preview",
    words: "words",
  },
  paper: {
    eyebrow: "Sunlit paper",
    title: "Made to outlive feeds, trends and apps",
    lead: "Fernleaf treats private writing as something to hand down. Your notebooks open on any computer, decades from now.",
    features: [
      { tag: "01 · Your folder", title: "Plain markdown, on your machine", body: "Each page is saved locally first, encrypted at rest. Take ten years of notebooks with you in one folder, no export request." },
      { tag: "02 · Quiet companion", title: "Reflections only when asked", body: "No pop-ups, streaks or red dots. Pull out the margin when you want to follow a theme back through the seasons." },
      { tag: "03 · Walk and talk", title: "Speak on the walk, edit at the desk", body: "Leave a three-minute voice note outdoors and come home to tidy paragraphs waiting on the page." },
    ],
  },
  rhythms: {
    eyebrow: "Three rhythms",
    title: "From one morning page to a bound book of the season",
    items: [
      { tag: "Daily · 07:30", title: "Three slow paragraphs", body: "A warm empty sheet with one quiet date line and no toolbar asking for attention." },
      { tag: "Weekly · Sunday", title: "A one-page Sunday gathering", body: "Fernleaf collects open loops, returning questions and lines worth keeping into one calm page." },
      { tag: "Seasonal · Equinox", title: "A volume ready to print", body: "When the season turns, set your favourite entries as a clean book file, ready for a printer." },
    ],
    quotes: [
      { text: "It feels like opening a cloth notebook at a quiet table, not signing in to one more workspace.", name: "Aiko Tanaka", role: "Essay writer and editor, Sapporo", avatar: "aiko-tanaka" },
      { text: "The seasonal threads brought back a building idea I wrote down in spring and had entirely forgotten.", name: "Jonas Berg", role: "Lead architect, Bergen", avatar: "jonas-berg" },
    ],
  },
  pricing: {
    eyebrow: "Membership",
    title: "Free on your device for good. Pay only for sync and reflection.",
    yearly: "Yearly (save 22%)",
    monthly: "Monthly",
    plans: [
      { id: "folder", name: "Home Folder", price: { yearly: 0, monthly: 0 }, per: { yearly: "/ always", monthly: "/ always" }, body: "Unlimited local markdown notebooks on desktop, phone and the web, with offline search.", points: ["Local-first plain markdown", "Sunlit paper and dusk themes", "Zip export whenever you like"], cta: "Download Home" },
      { id: "circle", name: "Fernleaf Circle", badge: "Most picked", price: { yearly: 7, monthly: 9 }, per: { yearly: "/ month, billed yearly", monthly: "/ month" }, body: "End-to-end encrypted sync on every device, seasonal threads, voice notes and printable books each quarter.", points: ["Zero-knowledge encrypted sync", "Weekly and seasonal thread gathering", "Unlimited voice notes and book layouts"], cta: "Start a 14-day quiet trial", featured: true },
    ],
  },
  footer: {
    headline: "Quiet software for people who think in sentences.",
    origin: "Made in Lisbon and Sapporo",
    newsletter: { title: "Letters of the season", description: "One slow essay as each season turns, with notes on what changed in the folder.", placeholder: "Email address", buttonLabel: "Send me letters", note: "Four letters a year. Leave in one click." },
    columns: [
      { title: "Workspace", links: [{ label: "Writing desk", href: "#desk" }, { label: "Paper room", href: "#paper" }, { label: "Rhythms", href: "#rhythms" }, { label: "Pricing", href: "#pricing" }] },
      { title: "Approach", links: [{ label: "Calm software", href: "#" }, { label: "Local-first privacy", href: "#" }, { label: "Encryption", href: "#", badge: "E2EE" }, { label: "Season books", href: "#" }] },
      { title: "Studio", links: [{ label: "Journal", href: "#" }, { label: "Changelog", href: "#" }, { label: "Press kit", href: "#" }, { label: "Contact", href: "#" }] },
    ],
    release: { date: "Nov 21", version: "v3.1", title: "Autumn Paper and the Spoken Margin", highlights: ["Dappled paper room mode", "Offline voice transcription"], linkLabel: "Read the notes" },
    status: { label: "Folder sync", headline: "Encrypted sync running normally", uptime: "99.99% uptime · no incidents in 30 days" },
    copyright: "© 2026 Fernleaf Press",
    legal: ["Privacy", "Encryption", "Terms"],
  },
};

/** The three entries on the desk, each with what the margin noticed. */
const ENTRIES = [
  { id: "morning", tab: "Morning pages", when: "Thursday · 07:12", season: "Late autumn", title: "Before the inbox opens", body: "Walked the river path before sunrise. When I write down the three questions that matter before reading any message, the whole morning slows down to meet them.", words: 342, insight: "Slow mornings have come back four times since October. Pages begun before 8:00 mention schedule worry half as often.", tags: ["Morning clarity", "River walk", "Kept hours"] },
  { id: "weekly", tab: "Weekly gathering", when: "Sunday · 19:40", season: "Week 44", title: "What stayed quiet this week", body: "Two decisions felt pressing on Tuesday and pointless by Friday. Keeping one holding page for unfinished ideas stopped me rushing either of them.", words: 518, insight: "Three threads met this week: smaller scope, slower reviews, and saying no to late Friday meetings.", tags: ["Holding page", "Decision pace", "Quiet Fridays"] },
  { id: "field", tab: "Field notes", when: "Saturday · 16:05", season: "Hill cabin", title: "Light across the valley floor", body: "The rain lifted around four. Drew chapter three on paper first, then spoke the last paragraph aloud on the walk back to the porch.", words: 289, insight: "Linked to your September draft on quiet tools. Fernleaf gathered six related passages into your Autumn book.", tags: ["Chapter three", "Voice note", "Autumn book"] },
] as const;

/* ── Palette: linen by day, midnight desk by night ── */

const LIGHT: PaletteVars = {
  "--background": "#f8f6f1",
  "--foreground": "#1b1a17",
  "--card": "#f3f0e9",
  "--card-foreground": "#1b1a17",
  "--popover": "#ffffff",
  "--popover-foreground": "#1b1a17",
  "--muted": "#efebe2",
  "--muted-foreground": "#6b675e",
  "--border": "rgb(27 26 23 / 0.1)",
  "--input": "rgb(27 26 23 / 0.14)",
  "--secondary": "#ece8de",
  "--secondary-foreground": "#1b1a17",
  "--accent": "#ece8de",
  "--accent-foreground": "#1b1a17",
  "--primary": "#1b1a17",
  "--primary-foreground": "#faf8f3",
  "--ml-panel": "#ffffff",
  "--ml-chip": "#ffffff",
};
const DARK: PaletteVars = {
  "--background": "#0d111b",
  "--foreground": "#eeebe4",
  "--card": "#121726",
  "--card-foreground": "#eeebe4",
  "--popover": "#161b2a",
  "--popover-foreground": "#eeebe4",
  "--muted": "#161b2a",
  "--muted-foreground": "#9a9cab",
  "--border": "rgb(255 255 255 / 0.09)",
  "--input": "rgb(255 255 255 / 0.14)",
  "--secondary": "#1a2031",
  "--secondary-foreground": "#eeebe4",
  "--accent": "#1a2031",
  "--accent-foreground": "#eeebe4",
  "--primary": "#f4f1ea",
  "--primary-foreground": "#11141d",
  "--ml-panel": "#0f1421",
  "--ml-chip": "#1a2031",
};
const PALETTE_CSS = paletteCss("meadow-landing", LIGHT, DARK);
const SERIF = 'var(--su-font-editorial, "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif)';

/* ── Small parts ── */

function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase", className)}>{children}</p>;
}

function Title({ id, children, className }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={cn("text-[32px] leading-[1.12] font-normal tracking-[-0.015em] text-balance sm:text-[40px] lg:text-[44px]", className)} style={{ fontFamily: SERIF }}>
      {children}
    </h2>
  );
}

function Mark({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[14px] font-semibold tracking-tight">
      <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        <circle cx="8" cy="8" r="6.2" />
        <path d="M4.2 9.6c1.4-.9 2.6-.9 3.8 0s2.4.9 3.8 0M5 6.6c1-.6 2-.6 3 0s2 .6 3 0" />
      </svg>
      {name}
    </span>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return <span className="inline-flex h-7 items-center rounded-full border bg-(--ml-chip) px-3 text-[12px] text-foreground/80">{children}</span>;
}

function Check() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="mt-[3px] size-3.5 flex-none" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

/** Pill tabs or a two-way switch: one dark pill on a soft track. */
function Pills<T extends string>({ items, value, onChange, label, role = "tablist", controls }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; role?: "tablist" | "group"; controls?: string }) {
  return (
    <div role={role} aria-label={label} className="inline-flex flex-wrap gap-1 rounded-full border bg-(--ml-chip) p-1 max-sm:rounded-[18px]">
      {items.map((it) => {
        const on = it.id === value;
        return (
          <button
            key={it.id}
            type="button"
            role={role === "tablist" ? "tab" : undefined}
            aria-selected={role === "tablist" ? on : undefined}
            aria-pressed={role === "group" ? on : undefined}
            aria-controls={role === "tablist" ? controls : undefined}
            onClick={() => onChange(it.id)}
            className={cn(
              "h-8 rounded-full px-3.5 text-[12.5px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
              on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              focusRing,
            )}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

/* ── 01 The writing desk ── */

function Desk() {
  const [tab, setTab] = useState<(typeof ENTRIES)[number]["id"]>("morning");
  const [line, setLine] = useState("");
  const panel = useId();
  const entry = ENTRIES.find((e) => e.id === tab) ?? ENTRIES[0];
  const filing: MarginFiling = fileLine(line);
  return (
    <section id="desk" aria-labelledby="ml-desk" className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8 lg:py-24">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[560px]">
          <Eyebrow className="mb-4">{CONFIG.desk.eyebrow}</Eyebrow>
          <Title id="ml-desk">{CONFIG.desk.title}</Title>
        </div>
        <Pills label="Entries" items={ENTRIES.map((e) => ({ id: e.id, label: e.tab }))} value={tab} onChange={setTab} controls={panel} />
      </div>
      <div id={panel} role="tabpanel" aria-label={entry.tab} className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.38fr)_minmax(0,1fr)]">
        <article className="rounded-[24px] border bg-card p-6 sm:p-9">
          <div className="flex items-center justify-between border-b pb-4 text-[12px] text-muted-foreground">
            <span>{entry.when}</span>
            <span>{entry.season}</span>
          </div>
          <h3 className="mt-7 text-[26px] leading-tight tracking-[-0.01em]" style={{ fontFamily: SERIF }}>
            {entry.title}
          </h3>
          <p className="mt-4 text-[15px] leading-[1.75] text-foreground/80">{entry.body}</p>
          <div className="mt-7 border-t pt-5">
            <label htmlFor={`${panel}-line`} className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
              {CONFIG.desk.tryLabel}
            </label>
            <input
              id={`${panel}-line`}
              value={line}
              onChange={(e) => setLine(e.target.value)}
              placeholder={CONFIG.desk.placeholder}
              className={cn("mt-3 h-11 w-full rounded-[12px] border bg-(--ml-panel) px-4 text-[14px] text-foreground placeholder:text-foreground/75", focusRing)}
            />
          </div>
        </article>
        <aside aria-label={CONFIG.desk.margin} className="flex flex-col gap-4 rounded-[24px] border bg-card p-6 sm:p-7">
          <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            <span>{CONFIG.desk.margin}</span>
            <span>
              {entry.words} {CONFIG.desk.words}
            </span>
          </div>
          <p className="text-[15px] leading-[1.65]">{entry.insight}</p>
          <div className="flex flex-wrap gap-2">
            {entry.tags.map((t) => (
              <Chip key={t}>{t}</Chip>
            ))}
          </div>
          <div aria-live="polite" className="mt-auto rounded-[16px] border bg-(--ml-panel) p-5">
            <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">{CONFIG.desk.preview}</p>
            <p className="mt-2 text-[13.5px] leading-[1.6] text-foreground/80">
              Kept quietly beside your {filing.label.toLowerCase()} entries. Waiting for your Sunday gathering whenever you open it.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Chip>{filing.label}</Chip>
              <Chip>
                {wordCount(line || CONFIG.desk.placeholder)} {CONFIG.desk.words}
              </Chip>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

/* ── 02 The paper band under leaf shadow ── */

function Paper({ still }: { still: boolean }) {
  return (
    <section id="paper" aria-labelledby="ml-paper" className="mx-auto max-w-[1120px] px-5 sm:px-8">
      <LeafShadow variant="paper" paused={still} interactive={!still} density={0.62} softness={0.7} className="overflow-hidden rounded-[28px] border">
        <div className="relative px-6 py-12 sm:px-12 sm:py-14">
          <Eyebrow className="mb-4">{CONFIG.paper.eyebrow}</Eyebrow>
          <Title id="ml-paper" className="max-w-[640px]">
            {CONFIG.paper.title}
          </Title>
          <p className="mt-4 max-w-[620px] text-[15px] leading-[1.7] text-foreground/75">{CONFIG.paper.lead}</p>
          <ul className="mt-10 grid gap-4 md:grid-cols-3">
            {CONFIG.paper.features.map((f) => (
              <li key={f.tag} className="rounded-[18px] border bg-(--ml-panel)/85 p-6 shadow-[0_10px_30px_-18px_rgb(0_0_0/0.25)] backdrop-blur-[2px]">
                <p className="text-[10.5px] font-medium tracking-[0.14em] text-muted-foreground uppercase">{f.tag}</p>
                <h3 className="mt-3 text-[15.5px] font-semibold tracking-tight">{f.title}</h3>
                <p className="mt-2 text-[13.5px] leading-[1.65] text-muted-foreground">{f.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </LeafShadow>
    </section>
  );
}

/* ── 03 Rhythms and reader notes ── */

function Rhythms({ avatarBase }: { avatarBase: string }) {
  return (
    <section id="rhythms" aria-labelledby="ml-rhythms" className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8 lg:py-28">
      <Eyebrow className="mb-4">{CONFIG.rhythms.eyebrow}</Eyebrow>
      <Title id="ml-rhythms" className="max-w-[580px]">
        {CONFIG.rhythms.title}
      </Title>
      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {CONFIG.rhythms.items.map((r) => (
          <li key={r.tag} className="rounded-[20px] border bg-card p-6">
            <p className="text-[10.5px] font-medium tracking-[0.14em] text-muted-foreground uppercase">{r.tag}</p>
            <h3 className="mt-3 text-[16px] font-semibold tracking-tight">{r.title}</h3>
            <p className="mt-2 text-[13.5px] leading-[1.65] text-muted-foreground">{r.body}</p>
          </li>
        ))}
      </ul>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {CONFIG.rhythms.quotes.map((q) => (
          <figure key={q.name} className="flex flex-col justify-between gap-7 rounded-[20px] border bg-card p-7">
            <blockquote className="text-[19px] leading-[1.5] sm:text-[21px]" style={{ fontFamily: SERIF }}>
              &ldquo;{q.text}&rdquo;
            </blockquote>
            <figcaption className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral; a Next app can pass an optimized URL */}
              <img src={`${avatarBase}/${q.avatar}.svg`} alt="" width={36} height={36} className="size-9 rounded-full bg-muted" />
              <span>
                <span className="block text-[13.5px] font-semibold">{q.name}</span>
                <span className="block text-[12.5px] text-muted-foreground">{q.role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

/* ── 04 Membership ── */

function Pricing() {
  const [cycle, setCycle] = useState<"yearly" | "monthly">("yearly");
  return (
    <section id="pricing" aria-labelledby="ml-price" className="mx-auto max-w-[1120px] px-5 pb-20 sm:px-8 lg:pb-28">
      <div className="rounded-[28px] border bg-card p-6 sm:p-12">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[560px]">
            <Eyebrow className="mb-4">{CONFIG.pricing.eyebrow}</Eyebrow>
            <Title id="ml-price">{CONFIG.pricing.title}</Title>
          </div>
          <Pills
            role="group"
            label="Billing"
            items={[
              { id: "yearly", label: CONFIG.pricing.yearly },
              { id: "monthly", label: CONFIG.pricing.monthly },
            ]}
            value={cycle}
            onChange={setCycle}
          />
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {CONFIG.pricing.plans.map((p) => {
            const dark = "featured" in p && p.featured;
            return (
              <article
                key={p.id}
                aria-labelledby={`ml-plan-${p.id}`}
                className={cn("flex flex-col rounded-[22px] border p-7", dark ? "border-transparent bg-[#14161c] text-[#f4f1ea] dark:bg-[#f4f1ea] dark:text-[#14161c]" : "bg-(--ml-panel)")}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 id={`ml-plan-${p.id}`} className="text-[14px] font-semibold">
                    {p.name}
                  </h3>
                  {"badge" in p && <span className="rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-medium dark:bg-black/8">{p.badge}</span>}
                </div>
                <p className="mt-6 flex items-baseline gap-2">
                  <span className="text-[44px] leading-none tracking-[-0.02em]" style={{ fontFamily: SERIF }}>
                    ${p.price[cycle]}
                  </span>
                  <span className={cn("text-[13px]", dark ? "opacity-65" : "text-muted-foreground")}>{p.per[cycle]}</span>
                </p>
                <p className={cn("mt-4 text-[14px] leading-[1.6]", dark ? "opacity-75" : "text-muted-foreground")}>{p.body}</p>
                <ul className="mt-6 flex flex-col gap-2.5 text-[13.5px]">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex gap-2.5">
                      <Check />
                      {pt}
                    </li>
                  ))}
                </ul>
                <a
                  href="#"
                  className={cn(
                    "mt-8 inline-flex h-11 items-center justify-center rounded-full px-6 text-[14px] font-medium transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) hover:opacity-90",
                    dark ? "bg-[#f4f1ea] text-[#14161c] dark:bg-[#14161c] dark:text-[#f4f1ea]" : "border bg-background text-foreground",
                    focusRing,
                  )}
                >
                  {p.cta}
                </a>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ── The page ── */

/** Thirty days of sync status, oldest first. */
const BARS = Array.from({ length: 30 }, () => "ok" as const);

function useStill() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setStill(mq.matches || new URLSearchParams(window.location.search).get("still") === "1");
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, []);
  return still;
}

export interface MeadowLandingTemplateProps {
  /** Name in the hero bar, the copy and the footer. Default CONFIG.brand ("Fernleaf"). */
  brand?: string;
  /** "auto" (default) follows the host page's theme and swaps the meadow for the dusk lake; "light" or "dark" keeps one. */
  theme?: "auto" | "light" | "dark";
  /** Folder of the reader portraits (aiko-tanaka.svg, jonas-berg.svg). Default "/demo/avatars". */
  avatarBase?: string;
  className?: string;
}

export function MeadowLandingTemplate({ brand = CONFIG.brand, theme = "auto", avatarBase = CONFIG.avatarBase, className }: MeadowLandingTemplateProps) {
  const still = useStill();
  const image = theme === "auto" ? CONFIG.images : theme === "dark" ? CONFIG.images.dark : CONFIG.images.light;
  return (
    <div
      data-palette="meadow-landing"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("relative isolate w-full overflow-x-clip bg-background text-foreground", theme === "dark" && "dark", className)}
      style={{ "--su-accent": "var(--primary)" } as CSSProperties}
    >
      <style href="su-palette-meadow-landing" precedence="default">
        {PALETTE_CSS}
      </style>
      <HeroAtmospheric
        image={image}
        tone={theme}
        frame="bleed"
        parallax={!still}
        minHeight="min-h-[620px] sm:min-h-[720px] lg:min-h-[900px]"
        brand={<Mark name={brand} />}
        nav={CONFIG.nav}
        navAction={
          <HeroAtmosphericAction href="#desk" variant="chip" className="border border-[var(--su-atmo-line)] bg-[rgb(var(--su-atmo-sky)/0.7)]">
            {CONFIG.hero.navAction}
          </HeroAtmosphericAction>
        }
        eyebrow={CONFIG.hero.eyebrow}
        title={
          <>
            {CONFIG.hero.title[0]}
            <br className="max-sm:hidden" /> {CONFIG.hero.title[1]}
          </>
        }
        subtitle={CONFIG.hero.lead.replace("Fernleaf", brand)}
        actions={
          <>
            <HeroAtmosphericAction href="#desk">
              {CONFIG.hero.primary}
              <svg aria-hidden viewBox="0 0 16 16" className="ml-2 size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </HeroAtmosphericAction>
            <HeroAtmosphericAction href="#paper" variant="chip" className="h-11 border border-[var(--su-atmo-line)] bg-[rgb(var(--su-atmo-sky)/0.75)] px-5 text-[14.5px]">
              {CONFIG.hero.secondary}
            </HeroAtmosphericAction>
          </>
        }
        footer={<p className="text-center text-[12.5px]">{CONFIG.hero.caption}</p>}
      />
      <main>
        <Desk />
        <Paper still={still} />
        <Rhythms avatarBase={avatarBase} />
        <Pricing />
      </main>
      <FooterBento
        brand={<Mark name={brand} />}
        brandLabel={brand}
        brandHref="#"
        headline={CONFIG.footer.headline}
        origin={CONFIG.footer.origin}
        newsletter={CONFIG.footer.newsletter}
        columns={CONFIG.footer.columns}
        release={{ ...CONFIG.footer.release, href: "#" }}
        status={{ ...CONFIG.footer.status, href: "#", bars: BARS }}
        copyright={CONFIG.footer.copyright.replace("Fernleaf", brand)}
        legal={CONFIG.footer.legal.map((l) => ({ label: l, href: "#" }))}
        containerClassName="max-w-[1120px]"
        className="bg-background"
      />
    </div>
  );
}

export default MeadowLandingTemplate;
