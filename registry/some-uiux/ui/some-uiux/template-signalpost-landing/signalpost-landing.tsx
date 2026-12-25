"use client";
/** @registry name="template-signalpost-landing" type="block" title="Creator launch network landing page" description="An editorial landing page for a creator launch network: type your website and the live dispatch card builds a lineup with rates you can lock, a three-step workflow walks brief, lineup and wave on a dark stage, pixel edges dissolve one section into the next, a launch intensity dial and a buyer-role audit price the wave, a fanned deck of creator cards filters by channel and adds voices to the lineup, and the price follows a voices slider. Light and dark." */

/**
 * SignalpostLandingTemplate: the Crier landing. One concept: "your launch, carried by the voices your buyers already
 * read". One state runs through the page: the domain typed in the hero names the lineup everywhere; the voices locked on
 * the dispatch card are the ones approved in step 02, marked "In lineup" in the deck and counted in the closing. Sections
 * meet at pixel edges drawn as seeded SVG, the same on the server and in the browser. All copy lives in CONFIG; light and
 * dark palettes go through paletteCss and the closing stays ultramarine in both. Nothing plays on first render; the logo
 * row drifts only while on screen, and under reduced motion or `?still=1` it holds still.
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { SiteHeader } from "@/components/ui/some-uiux/blocks/site/site-header";
import { wantsStill } from "@/components/ui/some-uiux/blocks/marketing/device-frame";
import { Slider } from "@/components/ui/some-uiux/slider";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { AVG_REACH, INTENSITIES, cleanDomain, lineupTotals, pixelEdge, usd, wavePrice, type Creator } from "./signalpost-landing-utils";

/* ── Everything a buyer edits: brand and copy ── */

const AV = "/demo/avatars";

export const CONFIG = {
  brand: "crier",
  /** The product the demo lineup is built for, until the visitor types their own. */
  domain: "lumenpad.dev",
  nav: [
    { label: "How it works", href: "#how-it-works" },
    { label: "Roster", href: "#roster" },
    { label: "Pricing", href: "#pricing" },
  ],
  cta: "Start launch",
  hero: {
    eyebrow: ["Dispatch 042", "Creator launch network"],
    title: ["1,000+ voices.", "First post today."],
    lead: "Creators your buyers already read. Match by real audience overlap, launch in hours, and capture every engager straight into pipeline.",
    placeholder: "Enter your website",
    submit: "Build lineup",
    hint: "Try any domain · quotes arrive in 2 hours",
    browse: "Browse roster",
    points: [
      { title: "Engagers become leads", body: "Verified work emails and roles export straight to CSV." },
      { title: "Skip cold outreach", body: "Matched creators reply with live rates inside 2 hours." },
      { title: "Pay only when live", body: "Escrow quotes from $90. Zero retainer lock-in." },
    ],
    card: { title: "Live dispatch", window: "90m drop window", matched: 14, reach: "1.4M" },
  },
  logos: { label: "Used for launches by", names: ["Wharfside", "tinsel.", "ORBITAL", "Marginal", "SPROCKET", "fennel", "Halcyon", "TERRACE", "juniper", "LODESTAR"] },
  workflow: {
    eyebrow: "01 / Launch workflow",
    title: ["Creator marketing", "that ends in revenue"],
    steps: [
      { tag: "01 Brief", title: "Start with what you are launching", body: "Drop your URL. Crier reads your positioning, maps the buyers who already follow our roster, and drafts three sharp launch angles.", note: "No blank spreadsheet. Audience overlap is scored against real founder and engineer follow graphs." },
      { tag: "02 Lineup", title: "Approve voices with clear rates", body: "Creators send their slot and price up front. Approve the exact mix you want or tap Counter to adjust before the wave locks.", note: "Every match explains why their readers fit your buyer profile before you spend a dollar." },
      { tag: "03 Wave", title: "Dispatch in sync and capture every lead", body: "Posts drop in a coordinated 90-minute window to trigger feed velocity while every reply, bookmark and quote routes straight to your lead sheet.", note: "Replies, bookmarks and quotes land in one lead sheet with work emails and roles." },
    ],
    waves: { eyebrow: "Recent launch waves" },
  },
  velocity: {
    eyebrow: "02 / Built for velocity",
    title: ["Less chasing. More launches", "that land."],
    dial: { title: "Dial your launch intensity", body: (d: string) => `Pick how wide ${d} should run, from a quick 4-creator spark to a full 5-day multi-channel takeover.` },
    audit: { title: "Verify the audience before you pay", body: "Inspect exact buyer roles inside every creator's followers instead of guessing from vanity views." },
  },
  roster: { title: "The voices behind the reach", lead: (d: string) => `Filter by channel, click any card in the deck to inspect audience overlap, and add them directly to ${d}'s lineup.` },
  pricing: { eyebrow: "03 / Transparent pricing", title: "Price your next launch wave" },
  closing: { title: ["Creator launches are", "now a repeatable", "growth channel"], primary: "Build your lineup", secondary: "Review live workflow" },
  footer: "Demo content",
};

const CREATORS: Creator[] = [
  { id: "aiko", name: "Aiko Tanaka", handle: "@aikomakes", channel: "Social", topic: "Design systems & AI UI", audience: 64, overlap: 482, overlapRole: "founders follow", rate: 180, avatar: `${AV}/aiko-tanaka.svg` },
  { id: "ivo", name: "Ivo Brandt", handle: "@ivobuilds", channel: "Social", topic: "Developer infra & agents", audience: 52, overlap: 395, overlapRole: "staff engs follow", rate: 240, avatar: `${AV}/ivo-brandt.svg` },
  { id: "mara", name: "Mara Lindqvist", handle: "@maranotes", channel: "Newsletter", topic: "Weekly B2B growth teardown", audience: 38, overlap: 410, overlapRole: "GTM leads read", rate: 210, avatar: `${AV}/mara-lindqvist.svg` },
  { id: "linh", name: "Linh Tran", handle: "@linhmakes", channel: "Social", topic: "Indie SaaS & product craft", audience: 47, overlap: 351, overlapRole: "founders follow", rate: 140, avatar: `${AV}/linh-tran.svg` },
  { id: "jonas", name: "Jonas Berg", handle: "@jonaslive", channel: "Video", topic: "Live coding & tool reviews", audience: 89, overlap: 290, overlapRole: "CTOs subscribed", rate: 320, avatar: `${AV}/jonas-berg.svg` },
  { id: "priya", name: "Priya Nair", handle: "@priyaops", channel: "Newsletter", topic: "AI ops & evaluation briefs", audience: 29, overlap: 260, overlapRole: "ML leads read", rate: 190, avatar: `${AV}/priya-nair.svg` },
  { id: "maya", name: "Maya Okafor", handle: "@mayaloops", channel: "Social", topic: "Product-led distribution", audience: 44, overlap: 318, overlapRole: "growth leads follow", rate: 160, avatar: `${AV}/maya-okafor.svg` },
  { id: "lena", name: "Lena Fischer", handle: "@lenamotion", channel: "Video", topic: "Frontend motion teardowns", audience: 71, overlap: 240, overlapRole: "design engs subscribed", rate: 270, avatar: `${AV}/lena-fischer.svg` },
];
const HERO_CREATORS = CREATORS.slice(0, 4);

const WAVES = [
  { name: "Wharfside", reach: "2.82M", text: "API launch wave across 24 dev-tool creators generated 418 qualified signups in 72 hours." },
  { name: "Sprocket", reach: "1.94M", text: "Open-source release with 16 creators: 2,100 stars and 96 design-partner calls in a week." },
  { name: "Terrace", reach: "940K", text: "Pricing relaunch across 9 newsletters turned 212 trials into paid seats in a month." },
  { name: "Fennel", reach: "620K", text: "A 4-creator spark for a beta waitlist filled 1,300 seats before lunch." },
];

const AUDIENCE = [
  { role: "Founders & CEOs", n: 482, pct: 41 },
  { role: "Staff & Principal Engineers", n: 341, pct: 29 },
  { role: "Design Engineers", n: 212, pct: 18 },
  { role: "Growth & GTM Leads", n: 141, pct: 12 },
];

const BRIEF_ROWS = [
  ["Founder overlap", "68% direct match"],
  ["Engineering leaders", "1,420 active accounts"],
  ["Estimated 24h reach", "640K to 1.1M views"],
  ["Ready to quote today", "14 creators online"],
] as const;

type Channel = "all" | Creator["channel"];

/* ── Palette: paper grey and ultramarine; dark = ink with the same blue ── */

const LIGHT: PaletteVars = {
  "--background": "#f3f3f2",
  "--foreground": "#121214",
  "--card": "#ffffff",
  "--card-foreground": "#121214",
  "--popover": "#ffffff",
  "--popover-foreground": "#121214",
  "--muted": "#ececeb",
  "--muted-foreground": "#66676c",
  "--border": "rgb(18 18 20 / 0.1)",
  "--input": "rgb(18 18 20 / 0.16)",
  "--secondary": "#ececeb",
  "--secondary-foreground": "#121214",
  "--accent": "#ececeb",
  "--accent-foreground": "#121214",
  "--primary": "#121214",
  "--primary-foreground": "#ffffff",
  "--ring": "#0b24c9",
  "--sp-blue": "#0b24c9",
  "--sp-blue-soft": "#3d55e6",
  "--sp-ink": "#19191c",
  "--sp-dot": "rgb(18 18 20 / 0.16)",
  "--sp-glow": "transparent",
  "--sp-locked": "#dff5ea",
  "--sp-locked-ink": "#11744a",
};
const DARK: PaletteVars = {
  "--background": "#0d0e11",
  "--foreground": "#f2f2f3",
  "--card": "#15161a",
  "--card-foreground": "#f2f2f3",
  "--popover": "#15161a",
  "--popover-foreground": "#f2f2f3",
  "--muted": "#1d1e23",
  "--muted-foreground": "#9c9ea6",
  "--border": "rgb(255 255 255 / 0.09)",
  "--input": "rgb(255 255 255 / 0.15)",
  "--secondary": "#1d1e23",
  "--secondary-foreground": "#f2f2f3",
  "--accent": "#1d1e23",
  "--accent-foreground": "#f2f2f3",
  "--primary": "#f2f2f3",
  "--primary-foreground": "#121214",
  "--ring": "#6f86ff",
  "--sp-blue": "#0b24c9",
  "--sp-blue-soft": "#8193ff",
  "--sp-ink": "#18181b",
  "--sp-dot": "rgb(130 150 255 / 0.14)",
  "--sp-glow": "rgb(40 70 210 / 0.22)",
  "--sp-locked": "rgb(40 180 120 / 0.16)",
  "--sp-locked-ink": "#5fe0a6",
};
const PALETTE_CSS = paletteCss("signalpost-landing", LIGHT, DARK);

const SERIF = "font-[family-name:var(--sp-serif)] font-normal";
const BLUE_BTN = cn("inline-flex h-10 cursor-pointer items-center justify-center rounded-[8px] bg-(--sp-blue) px-4 text-[14px] font-medium text-white transition-[filter,transform] duration-(--su-dur-fast) ease-(--su-ease-out) hover:brightness-125 active:scale-[.97] motion-reduce:transition-none", focusRing);

const CSS = `
@keyframes su-sp-drift { from { transform: translateX(0); } to { transform: translateX(-50%); } }
@keyframes su-sp-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes su-sp-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.su-sp-drift { animation: su-sp-drift 48s linear infinite; }
.su-sp-drift:hover { animation-play-state: paused; }
.su-sp-in { animation: su-sp-in 360ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
.su-sp-pulse { animation: su-sp-pulse 1.4s ease-in-out infinite; }
@media (min-width: 1280px) { .su-sp-card { --sp-step: 172px; } }
@media (min-width: 1024px) {
  .su-sp-card { position: absolute; top: 24px; left: 50%; transform: translateX(calc(-50% + var(--d) * var(--sp-step, 118px))) translateY(var(--y)) rotate(var(--r)); transition: transform 320ms cubic-bezier(0.22, 1, 0.36, 1); }
}
@media (prefers-reduced-motion: reduce) { .su-sp-drift, .su-sp-in, .su-sp-pulse { animation: none; } .su-sp-card { transition: none !important; } }
`;

/* ── Hooks ── */

const onMotionChange = (cb: () => void) => {
  const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
};
/** Still for shots and reduced motion: `?still=1` or prefers-reduced-motion. False on the server and while hydrating, so the HTML matches. */
const useStill = () => useSyncExternalStore(onMotionChange, wantsStill, () => false);

/** Whether an element is on screen, so loops only run while someone can see them. */
function useSeen(ref: React.RefObject<HTMLElement | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver !== "function") return;
    const io = new IntersectionObserver(([e]) => setSeen(!!e?.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return seen;
}

/* ── Small parts ── */

function Wordmark({ name, className }: { name: string; className?: string }) {
  return <span className={cn(SERIF, "text-[21px] leading-none tracking-[-0.02em]", className)}>{name}</span>;
}

function Eyebrow({ children, dot, className }: { children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2 font-mono text-[10.5px] tracking-[0.14em] uppercase", className)}>
      {dot && <span aria-hidden className="size-1.5 bg-(--sp-blue)" />}
      {children}
    </p>
  );
}

function Face({ src, size = 36, className }: { src: string; size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a small illustrated portrait
    <img src={src} alt="" width={size} height={size} className={cn("flex-none rounded-full bg-[#dff3ea] object-cover", className)} style={{ width: size, height: size }} />
  );
}

function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex h-[18px] items-center rounded-[4px] bg-foreground/[0.06] px-1.5 font-mono text-[10px] text-muted-foreground", className)}>{children}</span>;
}

/** A ragged pixel edge from the colour above to the colour below, with an optional band of a third colour. */
function PixelEdge({ from, to, mid, seed, rows = 22, className }: { from: string; to: string; mid?: string; seed: number; rows?: number; className?: string }) {
  const cols = 208;
  const cells = pixelEdge(cols, rows, seed, !!mid);
  const path = (k: "to" | "mid") =>
    cells
      .filter((c) => c.kind === k)
      .map((c) => `M${c.x} ${c.y}h1v1h-1z`)
      .join("");
  return (
    <div aria-hidden className={cn("relative", className)} style={{ background: from }}>
      <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" className="block aspect-[208/22] min-h-20 w-full" shapeRendering="crispEdges">
        <path d={path("to")} fill={to} />
        {mid && <path d={path("mid")} fill={mid} />}
      </svg>
    </div>
  );
}

/* ── 01 Hero ── */

function LockButton({ c, locked, onToggle }: { c: Creator; locked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={locked}
      aria-label={`${locked ? "Unlock" : "Lock"} ${c.name}`}
      onClick={onToggle}
      className={cn(
        "inline-flex h-[26px] min-w-[68px] cursor-pointer items-center justify-center rounded-full border px-3 font-mono text-[10px] tracking-[0.1em] uppercase transition-colors duration-(--su-dur-fast)",
        locked ? "border-transparent bg-(--sp-locked) text-(--sp-locked-ink)" : "text-muted-foreground hover:border-foreground/30 hover:text-foreground",
        focusRing,
      )}
    >
      {locked ? "Locked" : "Lock"}
    </button>
  );
}

function DispatchCard({ domain, locked, onToggle }: { domain: string; locked: string[]; onToggle: (id: string) => void }) {
  const t = lineupTotals(CREATORS, locked);
  return (
    <div className="relative rounded-[20px] border bg-card p-5 shadow-[0_30px_70px_-30px_rgb(20_30_80/0.28),0_2px_6px_rgb(0_0_0/0.04)] sm:p-6">
      <div className="flex items-center justify-between gap-3 border-b pb-4">
        <p className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden className="size-1.5 flex-none rounded-full bg-[#1fb173]" />
          <span className="font-mono text-[10.5px] font-bold tracking-[0.12em] uppercase">{CONFIG.hero.card.title}</span>
          <Chip className="truncate text-foreground">{domain}</Chip>
        </p>
        <span className="hidden font-mono text-[10px] tracking-[0.1em] text-muted-foreground uppercase sm:inline">{CONFIG.hero.card.window}</span>
      </div>
      <dl className="mt-4 grid grid-cols-3 rounded-[12px] border bg-foreground/[0.025] py-3">
        {[
          ["Matched", String(CONFIG.hero.card.matched)],
          ["Est. reach", CONFIG.hero.card.reach],
          ["Locked", usd(t.spend)],
        ].map(([k, v], i) => (
          <div key={k} className={cn("px-3.5", i > 0 && "border-l")}>
            <dt className="font-mono text-[9.5px] tracking-[0.12em] text-muted-foreground uppercase">{k}</dt>
            <dd className={cn("mt-1 text-[19px] font-medium tabular-nums", i === 2 && "text-[#0b24c9] dark:text-(--sp-blue-soft)")}>{v}</dd>
          </div>
        ))}
      </dl>
      <ul aria-label="Matched creators" className="mt-2">
        {HERO_CREATORS.map((c) => (
          <li key={c.id} className="flex items-center gap-3 border-b py-3 last:border-b-0">
            <Face src={c.avatar} size={36} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-[13.5px] font-medium">
                <span className="truncate">{c.name}</span>
                <Chip className="hidden sm:inline-flex">{c.channel}</Chip>
              </p>
              <p className="truncate text-[12px] text-muted-foreground">
                {c.audience}K · {c.overlap}+ {c.overlapRole}
              </p>
            </div>
            <span className="font-mono text-[12.5px] font-bold tabular-nums">${c.rate}</span>
            <LockButton c={c} locked={locked.includes(c.id)} onToggle={() => onToggle(c.id)} />
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-[12.5px]">
        <p className="text-muted-foreground" aria-live="polite">
          {t.count} {t.count === 1 ? "voice" : "voices"} locked · CSV lead sheet {t.count ? "armed" : "waiting"}
        </p>
        <a href="#how-it-works" className={cn("rounded text-[#0b24c9] hover:underline dark:text-(--sp-blue-soft)", focusRing)}>
          Inspect dispatch →
        </a>
      </div>
    </div>
  );
}

function LogoRow({ still }: { still: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const names = CONFIG.logos.names;
  const style = ["font-serif text-[16px]", "font-sans text-[14px] font-semibold", "font-sans text-[12.5px] font-bold tracking-[0.2em]", "font-serif text-[16px] italic", "font-sans text-[12px] tracking-[0.3em]", "font-sans text-[14px] font-medium lowercase", "font-serif text-[16px]", "font-mono text-[11.5px] tracking-[0.16em]", "font-sans text-[14px]", "font-sans text-[12.5px] font-bold tracking-[0.18em]"];
  const row = (hidden: boolean) =>
    names.map((n, i) => (
      <li key={`${hidden}-${n}`} aria-hidden={hidden || undefined} className={cn("flex-none px-6 text-foreground/70 sm:px-8", style[i % style.length])}>
        {n}
      </li>
    ));
  return (
    <div className="mx-auto flex max-w-[1232px] items-center gap-6 border-t px-5 py-6 sm:px-8 xl:px-0">
      <p className="hidden flex-none font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase sm:block">{CONFIG.logos.label}</p>
      <div ref={ref} className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
        <ul aria-label={CONFIG.logos.label} className={cn("flex w-max items-center", !still && seen && "su-sp-drift")}>
          {row(false)}
          {row(true)}
        </ul>
      </div>
    </div>
  );
}

function Hero({ domain, onDomain, locked, onToggle, still }: { domain: string; onDomain: (d: string) => void; locked: string[]; onToggle: (id: string) => void; still: boolean }) {
  const [value, setValue] = useState("");
  const uid = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onDomain(cleanDomain(value, domain));
    document.getElementById("how-it-works")?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  };
  return (
    <section id="start" aria-labelledby="sp-hero" className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(circle,var(--sp-dot)_1px,transparent_1.6px)] [background-size:8px_8px] [mask-image:radial-gradient(ellipse_42%_58%_at_76%_46%,black_25%,transparent_72%)]"
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_40%_45%_at_74%_42%,var(--sp-glow),transparent_70%)]" />
      <div className="relative mx-auto grid max-w-[1232px] gap-12 px-5 pt-16 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1fr)_460px] lg:justify-between lg:gap-10 xl:grid-cols-[minmax(0,600px)_556px] xl:px-0 lg:pt-[120px] lg:pb-[104px]">
        <div>
          <Eyebrow dot className="text-muted-foreground">
            {CONFIG.hero.eyebrow[0]} <span className="text-foreground/30">/</span> {CONFIG.hero.eyebrow[1]}
          </Eyebrow>
          <h1 id="sp-hero" className={cn(SERIF, "mt-6 text-[52px] leading-[0.98] tracking-[-0.035em] sm:text-[72px] lg:text-[66px] xl:text-[84px]")}>
            {CONFIG.hero.title[0]}
            <br />
            {CONFIG.hero.title[1]}
          </h1>
          <p className="mt-5 max-w-[500px] text-[15.5px] leading-[1.7] text-muted-foreground">{CONFIG.hero.lead}</p>
          <form onSubmit={submit} className="mt-8 flex h-[58px] max-w-[560px] items-center gap-2 rounded-[12px] border-2 border-(--sp-blue) bg-card p-1 pl-4 shadow-[0_10px_30px_-14px_rgb(11_36_201/0.45)] focus-within:ring-4 focus-within:ring-(--sp-blue)/15 dark:border-(--sp-blue-soft)/80">
            <label htmlFor={`${uid}-site`} className="sr-only">
              Your product website
            </label>
            <input id={`${uid}-site`} value={value} onChange={(e) => setValue(e.target.value)} placeholder={CONFIG.hero.placeholder} autoComplete="url" inputMode="url" className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground" />
            <button type="submit" className={cn(BLUE_BTN, "h-full rounded-[8px] px-4 sm:px-5")}>
              {CONFIG.hero.submit}
            </button>
          </form>
          <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px] text-muted-foreground">
            {CONFIG.hero.hint}
            <a href="#roster" className={cn("rounded text-foreground underline underline-offset-4", focusRing)}>
              {CONFIG.hero.browse} <span aria-hidden>↓</span>
            </a>
          </p>
          <ul className="mt-10 grid gap-5 border-t pt-8 sm:grid-cols-3 sm:gap-0">
            {CONFIG.hero.points.map((pt, i) => (
              <li key={pt.title} className={cn("sm:px-5", i === 0 && "sm:pl-0", i > 0 && "sm:border-l")}>
                <p className="text-[13px] font-semibold">{pt.title}</p>
                <p className="mt-1.5 text-[12.5px] leading-[1.55] text-muted-foreground">{pt.body}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:mt-0">
          <DispatchCard domain={domain} locked={locked} onToggle={onToggle} />
        </div>
      </div>
      <LogoRow still={still} />
    </section>
  );
}

/* ── 02 The workflow, on the dark stage ── */

function StepPanel({ step, domain, locked, onToggle, countered, onCounter, onStep, armed, onArm }: { step: number; domain: string; locked: string[]; onToggle: (id: string) => void; countered: string[]; onCounter: (id: string) => void; onStep: (n: number) => void; armed: boolean; onArm: () => void }) {
  const t = lineupTotals(CREATORS, locked);
  const lineup = CREATORS.filter((c) => locked.includes(c.id));
  const matched = CREATORS.filter((c) => HERO_CREATORS.includes(c) || locked.includes(c.id));
  return (
    <div className="rounded-[16px] bg-white p-5 text-[#121214] [--foreground:#121214] [--muted-foreground:#66676c] [--border:rgb(18_18_20/0.1)] sm:p-6">
      <div className="flex items-center gap-2.5">
        <span aria-hidden className="grid size-6 place-items-center rounded-full bg-[#0b24c9] text-[11px] font-semibold text-white uppercase">
          {domain[0]}
        </span>
        <p className="text-[15px] font-medium">{domain}</p>
        <Chip className="text-[#66676c]">Step 0{step + 1}</Chip>
      </div>
      <p className="mt-3 border-b border-[#121214]/10 pb-4 text-[13px] leading-[1.6] text-[#4b4c52]">{domain} 2.0 is live today. Coordinated creator wave scheduled for Tuesday 09:00 PT.</p>
      <div key={step} className="su-sp-in">
        {step === 0 && (
          <div className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex h-8 items-center gap-2 rounded-full bg-[#121214] px-3 text-[12px] text-white">
                <span aria-hidden className="su-sp-pulse size-2.5 rounded-[3px] bg-[#e0a43a]" />
                Scoring buyer overlap
              </span>
              <span className="text-[12px] text-[#66676c]">1,042 profiles scanned</span>
            </div>
            <dl className="mt-3">
              {BRIEF_ROWS.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-[#121214]/8 py-3 text-[13px] last:border-b-0">
                  <dt className="font-medium">{k}</dt>
                  <dd className="text-[#66676c]">{v}</dd>
                </div>
              ))}
            </dl>
            <button type="button" onClick={() => onStep(1)} className={cn("mt-3 h-10 w-full cursor-pointer rounded-[8px] bg-[#121214] text-[13px] font-medium text-white hover:bg-black", focusRing)}>
              Review {HERO_CREATORS.length} matched creators
            </button>
          </div>
        )}
        {step === 1 && (
          <div className="mt-4">
            <p className="flex justify-between text-[13px]">
              <span className="font-medium">Matched for {domain}</span>
              <span className="text-[#66676c]">
                {t.count} approved · {usd(t.spend)}
              </span>
            </p>
            <ul aria-label="Lineup" className="mt-2">
              {matched.map((c) => {
                const on = locked.includes(c.id);
                const sent = countered.includes(c.id);
                return (
                  <li key={c.id} className="flex items-center gap-3 border-b border-[#121214]/8 py-3 last:border-b-0">
                    <Face src={c.avatar} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">{c.name}</p>
                      <p className="truncate text-[11.5px] text-[#66676c]">
                        {c.overlap}+ {c.overlapRole}
                      </p>
                    </div>
                    <span className="text-[13px] font-semibold tabular-nums">${c.rate}</span>
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={`${on ? "Approved" : "Approve"} ${c.name}`}
                      onClick={() => onToggle(c.id)}
                      className={cn("h-8 min-w-[76px] cursor-pointer rounded-[6px] px-2.5 text-[12px] font-medium text-white transition-colors", on ? "bg-[#0b24c9] hover:bg-[#0a1fae]" : "bg-[#121214] hover:bg-black", focusRing)}
                    >
                      {on ? "Approved" : "Approve"}
                    </button>
                    <button
                      type="button"
                      aria-pressed={sent}
                      aria-label={`${sent ? "Counter sent to" : "Counter"} ${c.name}`}
                      onClick={() => onCounter(c.id)}
                      className={cn("hidden h-8 min-w-[66px] cursor-pointer rounded-[6px] border px-2.5 text-[12px] transition-colors sm:block", sent ? "border-[#0b24c9]/60 bg-[#eef1ff] text-[#0b24c9]" : "border-[#121214]/14 text-[#4b4c52] hover:border-[#121214]/30", focusRing)}
                    >
                      {sent ? "Sent" : "Counter"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {step === 2 && (
          <div className="mt-4">
            <p className="flex justify-between text-[13px]">
              <span className="font-medium">Drop window · Tue 09:00 to 10:30 PT</span>
              <span className="text-[#66676c]">{armed ? "Armed" : "Not armed"}</span>
            </p>
            <ol aria-label="Wave schedule" className="mt-2">
              {lineup.length === 0 && <li className="py-6 text-center text-[13px] text-[#66676c]">No voices approved yet. Approve a creator in step 02.</li>}
              {lineup.map((c, i) => (
                <li key={c.id} className="flex items-center gap-3 border-b border-[#121214]/8 py-3 last:border-b-0">
                  <span className="w-11 font-mono text-[11.5px] text-[#66676c]">{`${9 + Math.floor((i * 15) / 60)}`.padStart(2, "0")}:{String((i * 15) % 60).padStart(2, "0")}</span>
                  <Face src={c.avatar} size={28} />
                  <p className="min-w-0 flex-1 truncate text-[13px]">
                    {c.name} <span className="text-[#66676c]">· {c.channel === "Newsletter" ? "issue" : "quote + thread"}</span>
                  </p>
                  <span className={cn("rounded-full px-2 py-0.5 font-mono text-[10px] tracking-[0.08em] uppercase", armed ? "bg-[#dff5ea] text-[#11744a]" : "bg-[#121214]/6 text-[#66676c]")}>{armed ? "Armed" : "Queued"}</span>
                </li>
              ))}
            </ol>
            <button type="button" onClick={onArm} disabled={lineup.length === 0} aria-pressed={armed} className={cn("mt-3 h-10 w-full cursor-pointer rounded-[8px] text-[13px] font-medium text-white disabled:cursor-default disabled:opacity-40", armed ? "bg-[#11744a]" : "bg-[#0b24c9] hover:bg-[#0a1fae]", focusRing)}>
              {armed ? `Wave armed · ${lineup.length} voices · CSV lead sheet on` : "Arm the wave"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Workflow(props: { domain: string; locked: string[]; onToggle: (id: string) => void; step: number; onStep: (n: number) => void }) {
  const [countered, setCountered] = useState<string[]>(["mara"]);
  const [armed, setArmed] = useState(false);
  const [wave, setWave] = useState(0);
  const uid = useId();
  const w = WAVES[wave]!;
  return (
    <section id="how-it-works" aria-labelledby="sp-flow" className="scroll-mt-16 bg-(--sp-ink) text-white [--foreground:#f2f2f3] [--muted-foreground:#9c9ea6] [--border:rgb(255_255_255/0.1)]">
      <div className="mx-auto max-w-[1152px] px-5 pt-16 pb-12 sm:px-8 xl:px-0 lg:pt-[88px]">
        <Eyebrow className="text-white/65">{CONFIG.workflow.eyebrow}</Eyebrow>
        <h2 id="sp-flow" className={cn(SERIF, "mt-5 text-[44px] leading-[1.02] tracking-[-0.03em] sm:text-[64px] lg:text-[72px]")}>
          {CONFIG.workflow.title[0]}
          <br />
          {CONFIG.workflow.title[1]}
        </h2>
        <div className="mt-12 grid gap-10 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,540px)] lg:justify-between xl:grid-cols-[minmax(0,500px)_600px]">
          <div role="tablist" aria-label="Launch workflow" aria-orientation="vertical" className="flex flex-col gap-8">
            {CONFIG.workflow.steps.map((s, i) => {
              const on = props.step === i;
              return (
                <button
                  key={s.tag}
                  type="button"
                  role="tab"
                  id={`${uid}-tab${i}`}
                  aria-selected={on}
                  aria-controls={`${uid}-panel`}
                  tabIndex={on ? 0 : -1}
                  onClick={() => props.onStep(i)}
                  onKeyDown={(e: KeyboardEvent) => {
                    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                      e.preventDefault();
                      const n = (i + (e.key === "ArrowDown" ? 1 : 2)) % 3;
                      props.onStep(n);
                      document.getElementById(`${uid}-tab${n}`)?.focus();
                    }
                  }}
                  className={cn("cursor-pointer border-l-2 py-1 pl-5 text-left transition-colors duration-(--su-dur-fast)", on ? "border-white" : "border-white/15 hover:border-white/40", focusRing)}
                >
                  <span className={cn("inline-flex rounded-[4px] px-1.5 py-0.5 font-mono text-[10.5px] tracking-[0.08em] uppercase", on ? "bg-white/15 text-white" : "bg-white/8 text-white/70")}>{s.tag}</span>
                  <span className={cn("mt-3 block text-[19px] tracking-[-0.01em]", on ? "text-white" : "text-white/70")}>{s.title}</span>
                  <span className={cn("mt-2 block text-[13.5px] leading-[1.65]", on ? "text-white/75" : "text-white/60")}>{s.body}</span>
                  {on && <span className="mt-4 block rounded-[10px] border border-white/10 bg-white/[0.04] px-4 py-3 text-[12.5px] leading-[1.55] text-white/80">{s.note}</span>}
                </button>
              );
            })}
          </div>
          <div id={`${uid}-panel`} role="tabpanel" aria-labelledby={`${uid}-tab${props.step}`} className="self-start rounded-[22px] border border-white/10 bg-black/30 p-3 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.8)]">
            <StepPanel step={props.step} domain={props.domain} locked={props.locked} onToggle={props.onToggle} countered={countered} onCounter={(id) => setCountered((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))} onStep={props.onStep} armed={armed} onArm={() => setArmed((a) => !a)} />
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-6 border-t border-white/10 pt-10 lg:flex-row lg:items-end lg:justify-between">
          <div aria-live="polite">
            <Eyebrow className="text-white/65">{CONFIG.workflow.waves.eyebrow}</Eyebrow>
            <p className="mt-3 text-[40px] leading-none font-medium tracking-[-0.03em] tabular-nums sm:text-[48px]">{w.reach}</p>
            <p className="mt-3 max-w-[500px] text-[13.5px] leading-[1.6] text-white/65">{w.text}</p>
          </div>
          <div role="radiogroup" aria-label="Recent launch waves" className="flex flex-wrap gap-2">
            {WAVES.map((x, i) => (
              <button key={x.name} type="button" role="radio" aria-checked={wave === i} onClick={() => setWave(i)} className={cn("inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-4 text-[12.5px] transition-colors", wave === i ? "border-white bg-white text-[#121214]" : "border-white/15 text-white/80 hover:border-white/40", focusRing)}>
                {x.name}
                <span className={wave === i ? "text-[#0b24c9]" : "text-white/65"}>{x.reach}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 03 Velocity: the intensity dial and the audience audit ── */

function IntensityDial({ domain }: { domain: string }) {
  const [i, setI] = useState(1);
  const track = useRef<HTMLDivElement>(null);
  const tier = INTENSITIES[i]!;
  const last = INTENSITIES.length - 1;
  const pick = (e: PointerEvent) => {
    const r = track.current?.getBoundingClientRect();
    if (!r) return;
    setI(Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * last));
  };
  const onKey = (e: KeyboardEvent) => {
    const next = e.key === "ArrowRight" || e.key === "ArrowUp" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next === null) return;
    e.preventDefault();
    setI(Math.min(last, Math.max(0, next)));
  };
  const pct = (i / last) * 100;
  return (
    <div className="rounded-[16px] border bg-card p-6">
      <h3 className="text-[15px] font-semibold">{CONFIG.velocity.dial.title}</h3>
      <p className="mt-1.5 max-w-[440px] text-[12.5px] leading-[1.55] text-muted-foreground">{CONFIG.velocity.dial.body(domain)}</p>
      <div ref={track} onPointerDown={pick} className="relative mt-8 h-7 cursor-pointer touch-none rounded-full bg-[linear-gradient(90deg,#f4e6c8,#f5ece6_55%,#f6dede)] dark:bg-[linear-gradient(90deg,#3a3120,#2a2622_55%,#3a2224)]">
        <div aria-hidden className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#e6ae4c,#ecc06a)] transition-[width] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" style={{ width: `calc(28px + (100% - 28px) * ${pct / 100})` }} />
        {INTENSITIES.map((x, k) => (
          <span key={x.id} aria-hidden className="absolute top-1/2 size-1 -translate-1/2 rounded-full bg-[#c46a5d]/60" style={{ left: `calc(14px + (100% - 28px) * ${k / last})` }} />
        ))}
        <span
          role="slider"
          tabIndex={0}
          aria-label="Launch intensity"
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={i}
          aria-valuetext={`${tier.label}: ${tier.creators} creators, ${tier.credits} credits`}
          onKeyDown={onKey}
          className={cn("absolute top-1/2 grid size-6 -translate-1/2 place-items-center rounded-full border-2 border-[#e6ae4c] bg-white shadow-[0_2px_6px_rgb(0_0_0/0.2)] transition-[left] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", focusRing)}
          style={{ left: `calc(14px + (100% - 28px) * ${pct / 100})` }}
        >
          <span aria-hidden className="h-2.5 w-[5px] border-x border-[#e6ae4c]" />
        </span>
      </div>
      <div className="mt-2.5 flex justify-between">
        {INTENSITIES.map((x, k) => (
          <button key={x.id} type="button" onClick={() => setI(k)} aria-pressed={k === i} className={cn("cursor-pointer rounded px-0.5 text-[11.5px] transition-colors", k === i ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="mt-6 border-t pt-4" aria-live="polite">
        <p className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
          <span className="font-medium">{tier.label}</span>
          <span className="font-mono text-[11px] text-muted-foreground">
            {tier.multiplier}x · {tier.wave} · {tier.credits.toLocaleString("en-US")} credits
          </span>
        </p>
        <p className="mt-1 text-[12px] text-muted-foreground">{tier.blurb}</p>
      </div>
    </div>
  );
}

function AudienceAudit() {
  return (
    <div className="rounded-[16px] border bg-card p-6">
      <h3 className="text-[15px] font-semibold">{CONFIG.velocity.audit.title}</h3>
      <p className="mt-1.5 max-w-[440px] text-[12.5px] leading-[1.55] text-muted-foreground">{CONFIG.velocity.audit.body}</p>
      <ul className="mt-6">
        {AUDIENCE.map((a) => (
          <li key={a.role} className="group relative border-b py-3 text-[13px] last:border-b-0">
            <span aria-hidden className="absolute bottom-0 left-0 h-px bg-(--sp-blue-soft) transition-[width] duration-(--su-dur-slow)" style={{ width: `${a.pct}%` }} />
            <span className="flex justify-between gap-3">
              <span className="font-medium">{a.role}</span>
              <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
                {a.n} · {a.pct}%
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── 04 The roster deck ── */

function Deck({ domain, locked, onToggle }: { domain: string; locked: string[]; onToggle: (id: string) => void }) {
  const [channel, setChannel] = useState<Channel>("all");
  const [sel, setSel] = useState("linh");
  const shown = CREATORS.filter((c) => channel === "all" || c.channel === channel);
  const current = shown.find((c) => c.id === sel) ?? shown[0]!;
  const n = shown.length;
  const mid = (n - 1) / 2;
  const isIn = locked.includes(current.id);
  return (
    <section id="roster" aria-labelledby="sp-roster" className="scroll-mt-16 overflow-hidden pt-16 pb-20 lg:pt-[96px]">
      <div className="mx-auto max-w-[720px] px-5 text-center sm:px-8">
        <h2 id="sp-roster" className={cn(SERIF, "text-[40px] leading-[1.04] tracking-[-0.03em] sm:text-[56px]")}>
          {CONFIG.roster.title}
        </h2>
        <p className="mx-auto mt-4 max-w-[520px] text-[14px] leading-[1.6] text-muted-foreground">{CONFIG.roster.lead(domain)}</p>
        <SegmentedControl
          size="sm"
          aria-label="Channel"
          className="mt-6"
          value={channel}
          onValueChange={(v) => setChannel(v as Channel)}
          options={[
            { value: "all", label: "All voices" },
            { value: "Social", label: "Social" },
            { value: "Newsletter", label: "Newsletters" },
            { value: "Video", label: "Video" },
          ]}
        />
      </div>
      <ul aria-label="Creators" className="relative mx-auto mt-10 flex h-auto max-w-[1440px] snap-x gap-3 overflow-x-auto px-5 pb-6 lg:h-[300px] lg:overflow-visible xl:px-0 lg:pb-0">
        {shown.map((c, k) => {
          const d = k - mid;
          const on = c.id === current.id;
          const inLineup = locked.includes(c.id);
          return (
            <li
              key={c.id}
              className="su-sp-card w-[190px] flex-none snap-center"
              style={{ "--d": d, "--y": `${on ? -18 : d * d * 4}px`, "--r": `${on ? 0 : d * 3.2}deg`, zIndex: on ? 20 : 10 - Math.round(Math.abs(d)) } as CSSProperties}
            >
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setSel(c.id)}
                className={cn("flex w-full cursor-pointer flex-col rounded-[14px] border bg-card p-3.5 text-left shadow-[0_14px_30px_-16px_rgb(0_0_0/0.3)] transition-[border-color,box-shadow] duration-(--su-dur-fast)", on ? "border-(--sp-blue) shadow-[0_20px_50px_-18px_rgb(11_36_201/0.45)] dark:border-(--sp-blue-soft)" : "hover:border-foreground/25", focusRing)}
              >
                <span className="flex items-center justify-between">
                  <Chip>{c.channel}</Chip>
                  <span className="font-mono text-[12px] font-bold">${c.rate}</span>
                </span>
                <span className="mt-3 flex items-center gap-2.5">
                  <Face src={c.avatar} size={32} />
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold">{c.name}</span>
                    <span className="block truncate text-[11.5px] text-muted-foreground">{c.handle}</span>
                  </span>
                </span>
                <span className="mt-3 block min-h-[34px] text-[12px] leading-snug text-muted-foreground">{c.topic}</span>
                <span className="mt-3 flex items-center justify-between border-t pt-2.5 text-[11.5px]">
                  <span className="font-semibold">{c.audience}K</span>
                  <span className={inLineup ? "font-medium text-[#0b24c9] dark:text-(--sp-blue-soft)" : "text-muted-foreground"}>{inLineup ? "In lineup" : "Inspect"}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mx-auto mt-6 max-w-[760px] px-5 sm:px-8" aria-live="polite">
        <div className="flex flex-col gap-4 rounded-[14px] border bg-card p-4 sm:flex-row sm:items-center sm:px-5">
          <Face src={current.avatar} size={44} />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold">
              {current.name}{" "}
              <span className="text-[12px] font-normal text-muted-foreground">
                {current.overlap}+ {current.overlapRole}
              </span>
            </p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              {current.topic} · {current.audience}K audience · ${current.rate} per slot
            </p>
          </div>
          <button type="button" aria-pressed={isIn} onClick={() => onToggle(current.id)} className={cn(BLUE_BTN, "h-9 text-[13px]", isIn && "bg-foreground text-background")}>
            {isIn ? `Remove from ${domain} lineup` : `Add to ${domain} lineup`}
          </button>
        </div>
      </div>
    </section>
  );
}

/* ── 05 Pricing ── */

function Pricing({ domain }: { domain: string }) {
  const [plan, setPlan] = useState<"single" | "monthly">("single");
  const [voices, setVoices] = useState(12);
  return (
    <section id="pricing" aria-labelledby="sp-price" className="scroll-mt-16 px-5 pt-10 pb-24 sm:px-8 lg:pb-[120px]">
      <div className="mx-auto max-w-[870px] rounded-[22px] border bg-card p-6 sm:p-10">
        <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Eyebrow className="text-muted-foreground">{CONFIG.pricing.eyebrow}</Eyebrow>
            <h2 id="sp-price" className={cn(SERIF, "mt-3 text-[34px] leading-[1.05] tracking-[-0.025em] sm:text-[44px]")}>
              {CONFIG.pricing.title}
            </h2>
          </div>
          <SegmentedControl
            size="sm"
            aria-label="Plan"
            value={plan}
            onValueChange={(v) => setPlan(v as "single" | "monthly")}
            options={[
              { value: "single", label: "Single launch" },
              { value: "monthly", label: "Monthly GTM" },
            ]}
          />
        </div>
        <div className="mt-8 grid gap-8 border-t pt-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-12">
          <div>
            <Slider label="Creators in your wave" value={voices} onValueChange={setVoices} min={2} max={40} step={1} formatValue={(v) => `${v} voices`} />
            <p className="mt-4 text-[12px] leading-[1.6] text-muted-foreground">
              Estimated reach: <span className="font-semibold text-foreground">~{voices * AVG_REACH}K views</span> · Lead CSV export included · Pay only for posts that go live.
            </p>
          </div>
          <div className="sm:text-right" aria-live="polite">
            <p className="text-[12px] text-muted-foreground">{plan === "single" ? "Est. one-time escrow" : "Est. monthly budget"}</p>
            <p className="mt-1 text-[40px] leading-none font-medium tracking-[-0.03em] tabular-nums">{usd(wavePrice(voices, plan))}</p>
            <a href="#start" className={cn(BLUE_BTN, "mt-4 h-9 text-[13px]")}>
              Lock wave for {domain}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── The page ── */

export interface SignalpostLandingTemplateProps {
  /** Wordmark in the header and footer, and the product name in the copy. Default CONFIG.brand ("crier"). */
  brand?: string;
  /** The product the demo lineup is built for until the visitor types their own. Default CONFIG.domain. */
  domain?: string;
  /** "auto" (default) follows the host page's theme; "light" or "dark" keeps one. The closing stays ultramarine in both. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

export function SignalpostLandingTemplate({ brand = CONFIG.brand, domain: initialDomain = CONFIG.domain, theme = "auto", className }: SignalpostLandingTemplateProps) {
  const still = useStill();
  const [domain, setDomain] = useState(initialDomain);
  const [locked, setLocked] = useState<string[]>(["aiko", "ivo"]);
  const [step, setStep] = useState(1);
  const toggle = (id: string) => setLocked((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const t = lineupTotals(CREATORS, locked);
  const ink = "var(--sp-ink)";
  return (
    <div
      data-palette="signalpost-landing"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("relative isolate w-full overflow-x-clip bg-background font-[family-name:var(--sp-sans)] text-foreground antialiased", theme === "dark" && "dark", className)}
      style={{ "--sp-sans": "'Inter', 'Helvetica Neue', Helvetica, ui-sans-serif, system-ui, 'Segoe UI', Arial, sans-serif", "--sp-serif": "'Iowan Old Style', 'Charter', Georgia, 'Times New Roman', serif", "--su-accent": "var(--primary)" } as CSSProperties}
    >
      <style href="su-palette-signalpost-landing" precedence="default">
        {PALETTE_CSS}
      </style>
      <style>{CSS}</style>
      <div className="contents [--primary:#0b24c9] [--primary-foreground:#ffffff]">
        <SiteHeader brand={<Wordmark name={brand} />} brandLabel={brand} nav={CONFIG.nav} cta={{ label: CONFIG.cta, href: "#start" }} containerClassName="max-w-[1232px]" />
      </div>
      <main>
        <Hero domain={domain} onDomain={(d) => { setDomain(d); setStep(0); }} locked={locked} onToggle={toggle} still={still} />
        <PixelEdge from="var(--background)" to={ink} seed={7} />
        <Workflow domain={domain} locked={locked} onToggle={toggle} step={step} onStep={setStep} />
        <PixelEdge from={ink} to="var(--background)" mid="#0b24c9" seed={19} />
        <section aria-labelledby="sp-velocity" className="mx-auto max-w-[1152px] px-5 pt-8 pb-8 sm:px-8 xl:px-0 lg:pt-[72px]">
          <Eyebrow className="text-muted-foreground">{CONFIG.velocity.eyebrow}</Eyebrow>
          <h2 id="sp-velocity" className={cn(SERIF, "mt-4 text-[40px] leading-[1.04] tracking-[-0.03em] sm:text-[56px]")}>
            {CONFIG.velocity.title[0]}
            <br />
            {CONFIG.velocity.title[1]}
          </h2>
          <div className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <IntensityDial domain={domain} />
            <AudienceAudit />
          </div>
        </section>
        <Deck domain={domain} locked={locked} onToggle={toggle} />
        <Pricing domain={domain} />
      </main>
      <PixelEdge from="var(--background)" to="#0b24c9" mid={ink} seed={31} />
      <section aria-labelledby="sp-close" className="bg-[#0b24c9] text-white">
        <div className="mx-auto max-w-[880px] px-5 pt-14 pb-24 text-center sm:px-8 lg:pt-20 lg:pb-[120px]">
          <h2 id="sp-close" className={cn(SERIF, "text-[44px] leading-[1.02] tracking-[-0.03em] sm:text-[64px] lg:text-[76px]")}>
            {CONFIG.closing.title.map((l) => (
              <span key={l} className="sm:block">
                {l}{" "}
              </span>
            ))}
          </h2>
          <p className="mx-auto mt-6 max-w-[520px] text-[14px] leading-[1.65] text-white/75">
            Ready to dispatch for <span className="font-semibold text-white">{domain}</span> ({t.count} {t.count === 1 ? "voice" : "voices"} approved · {usd(t.spend)} selected). See who your buyers already follow in under two minutes.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="#start" className={cn("inline-flex h-11 items-center rounded-[10px] bg-white px-5 text-[14px] font-medium text-[#121214] hover:bg-white/90", focusRing)}>
              {CONFIG.closing.primary}
            </a>
            <a href="#how-it-works" className={cn("inline-flex h-11 items-center rounded-[10px] bg-[#121214] px-5 text-[14px] font-medium text-white hover:bg-black", focusRing)}>
              {CONFIG.closing.secondary}
            </a>
          </div>
        </div>
        <footer className="border-t border-white/12">
          <div className="mx-auto flex max-w-[1152px] flex-wrap items-center justify-between gap-3 px-5 py-8 text-[12.5px] sm:px-8 xl:px-0">
            <Wordmark name={brand} className="text-[18px]" />
            <p className="text-white/70">{CONFIG.footer}</p>
          </div>
        </footer>
      </section>
    </div>
  );
}

export default SignalpostLandingTemplate;
