"use client";
/** @registry name="template-botanical-landing" type="block" title="Botanical studio landing page" description="A landing page for a tactile note and design studio under leaf shadow: a full-bleed sunlit-lawn hero, a studio board whose surface switches between lawn, chalk pastel and cotton paper (bleed or torn edge) under the same pinned notes, swatches you copy and a proof checklist you tick, a three-step workflow, two studio quotes, a membership call and a bento footer. Light and dark." */

/**
 * BotanicalLandingTemplate: the Dapple landing. One idea: "change the light on the table, never the notes". The hero and
 * the studio board are Leaf Shadow surfaces; the board's surface and edge switch while the pinned brief, swatches and
 * checklist stay put. Every word, surface, swatch and step lives in CONFIG. Nothing plays on first render; the canopy
 * holds still under reduced motion and `?still=1`.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { LeafShadow, type LeafShadowEdge, type LeafShadowVariant } from "@/components/ui/some-uiux/blocks/backgrounds/leaf-shadow";
import { FooterBento } from "@/components/ui/some-uiux/blocks/marketing/footer-bento";

/* ── Everything a buyer edits ── */

export const CONFIG = {
  brand: "Dapple",
  nav: [
    { label: "Surfaces", href: "#surfaces" },
    { label: "Studio", href: "#studio" },
    { label: "Notes", href: "#notes" },
    { label: "Pricing", href: "#pricing" },
  ],
  hero: {
    badge: "Botanical note studio · Release 2.3",
    title: ["Notes that feel like", "late-day sunlight"],
    lead: "Lay out sketches, type samples and living studio notes on tactile lawn, chalk pastel and cotton rag surfaces.",
    cta: "Open a sunlit board",
    nav: "Open studio",
    chips: ["Live dappled canopy light", "Endless tactile boards", "Desktop, tablet and web"],
  },
  surfaces: {
    eyebrow: "Tactile surfaces",
    title: ["Change the table surface", "without moving one note"],
    items: [
      { id: "grass", label: "Sunlit Lawn", note: "Summer lawn blades leaning one way under a moving birch canopy." },
      { id: "pastel", label: "Chalk Pastel", note: "Soft chalk strokes in pale greens with a powdery shade." },
      { id: "paper", label: "Cotton Paper", note: "Cold-press cotton rag with leaf shadow drifting across the tooth." },
    ] as { id: LeafShadowVariant; label: string; note: string }[],
    edge: { bleed: "Edge: Full bleed", organic: "Edge: Torn paper" },
    brief: { eyebrow: "Pinned brief", title: "Autumn Catalogue · Cover study", body: "Pair warm unbleached linen stock with deep pine ink and wide outer margins for the exhibition catalogue.", meta: "Edited 12m ago · 4 collaborators" },
    swatches: { eyebrow: "Daylight swatches", note: "Checked for sRGB and print proof", items: [{ name: "Birch Moss", hex: "#5C8A3A" }, { name: "Sun Fleck", hex: "#D9E89C" }, { name: "Deep Fern", hex: "#1E3A24" }] },
    checklist: { eyebrow: "Print proof checklist", items: ["Check 24 mm outer folio margins", "Approve 120 gsm cotton paper sample", "Export the stitched spine cover PDF"] },
  },
  workflow: {
    eyebrow: "Creative workflow",
    title: ["Made for tactile exploring,", "not ticket queues"],
    steps: [
      { title: "Pin clippings, no grid", body: "Drop sketches, type samples, colour chips and voice notes straight onto an open, sunlit canvas.", foot: "Spatial clusters · Instant zoom" },
      { title: "Set the room light", body: "Move any board between lawn, chalk pastel and cold-press paper while live leaf shadows breathe behind the work.", foot: "WebGL2 canopy light · No distraction" },
      { title: "Share a living folio", body: "Send clients a calm, read-only studio table where every swatch and note opens cleanly on desktop or tablet.", foot: "One-click links · Offline desktop sync" },
    ],
  },
  quotes: [
    { text: "Every other whiteboard feels like a fluorescent office. Dapple gives our art direction reviews the calm of a table in the sun.", name: "Maya Okafor", role: "Creative Director, Fieldhouse Studio", avatar: "maya-okafor" },
    { text: "Moving a board from cotton paper to sunlit grass changes how quickly the team notices colour balance problems.", name: "Lena Fischer", role: "Book Designer, Atelier Nordlicht", avatar: "lena-fischer" },
  ],
  pricing: {
    eyebrow: "Studio membership",
    title: "Start free with three boards. Upgrade when the studio grows.",
    body: "Solo makers keep unlimited local boards free. Studio Team adds shared live folios, custom paper scans and offline sync for $12 a seat.",
    primary: "Start a free studio",
    secondary: "Compare plans",
  },
  footer: {
    headline: "Tactile boards and slow notes for people who think in pictures.",
    origin: "Made between Copenhagen and Portland",
    newsletter: { title: "Studio dispatch", description: "New botanical surface packs, paper grain notes and a studio story each month.", placeholder: "studio@domain.com", buttonLabel: "Subscribe", note: "One note a month. Leave whenever you like." },
    columns: [
      { title: "Canvas", links: [{ label: "Surface library", href: "#surfaces" }, { label: "Spatial notes", href: "#studio" }, { label: "Living folios", href: "#studio", badge: "New" }, { label: "Pricing", href: "#pricing" }] },
      { title: "Resources", links: [{ label: "Botanical presets", href: "#" }, { label: "Type samples", href: "#" }, { label: "Desktop app", href: "#" }, { label: "Keyboard guide", href: "#" }] },
      { title: "Studio", links: [{ label: "Manifesto", href: "#" }, { label: "Changelog", href: "#" }, { label: "Careers", href: "#" }, { label: "Contact", href: "#" }] },
    ],
    release: { date: "Dec 4", version: "v2.3", title: "Two-Channel Canopy Light", highlights: ["Sharper foliage shadow map", "Torn-paper edge mode"], linkLabel: "Explore release" },
    status: { label: "Studio sync", headline: "All creative boards synced", uptime: "99.98% uptime · no incidents in 30 days" },
    copyright: "© 2026 Dapple Creative Tools",
    legal: ["Privacy", "Terms", "Security"],
  },
};

/* ── Palette: pale sun-washed linen by day, deep forest by night ── */

const LIGHT: PaletteVars = {
  "--background": "#f6f7ef",
  "--foreground": "#18241a",
  "--card": "#ffffff",
  "--card-foreground": "#18241a",
  "--popover": "#ffffff",
  "--popover-foreground": "#18241a",
  "--muted": "#eef1e4",
  "--muted-foreground": "#5d6a5e",
  "--border": "rgb(24 36 26 / 0.1)",
  "--input": "rgb(24 36 26 / 0.14)",
  "--secondary": "#e9eddc",
  "--secondary-foreground": "#18241a",
  "--accent": "#e9eddc",
  "--accent-foreground": "#18241a",
  "--primary": "#18241a",
  "--primary-foreground": "#f4f8ea",
  "--bl-note": "rgb(255 255 255 / 0.88)",
  "--bl-row": "#f4f6ec",
  "--bl-check": "#2f6b3a",
};
const DARK: PaletteVars = {
  "--background": "#0a120c",
  "--foreground": "#e8efe2",
  "--card": "#101a12",
  "--card-foreground": "#e8efe2",
  "--popover": "#132015",
  "--popover-foreground": "#e8efe2",
  "--muted": "#121d14",
  "--muted-foreground": "#9aab9b",
  "--border": "rgb(255 255 255 / 0.09)",
  "--input": "rgb(255 255 255 / 0.14)",
  "--secondary": "#152117",
  "--secondary-foreground": "#e8efe2",
  "--accent": "#152117",
  "--accent-foreground": "#e8efe2",
  "--primary": "#eef6e4",
  "--primary-foreground": "#0f1a11",
  "--bl-note": "rgb(18 30 20 / 0.9)",
  "--bl-row": "#18241a",
  "--bl-check": "#a7dc8a",
};
const PALETTE_CSS = paletteCss("botanical-landing", LIGHT, DARK);
const SERIF = 'var(--su-font-editorial, "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif)';

/* ── Small parts ── */

function Mark({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[14.5px] font-semibold tracking-tight">
      <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 13c0-6 4-10 10-10 0 6-4 10-10 10zM3 13l6-6" />
      </svg>
      {name}
    </span>
  );
}

function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[11.5px] font-medium tracking-[0.16em] text-muted-foreground uppercase", className)}>{children}</p>;
}

function Title({ id, lines, className }: { id: string; lines: string[]; className?: string }) {
  return (
    <h2 id={id} className={cn("text-[34px] leading-[1.1] font-normal tracking-[-0.015em] sm:text-[44px]", className)} style={{ fontFamily: SERIF }}>
      {lines[0]}
      {lines[1] && (
        <>
          <br className="max-sm:hidden" /> {lines[1]}
        </>
      )}
    </h2>
  );
}

function Note({ eyebrow, children, foot, className }: { eyebrow: string; children: ReactNode; foot: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-[300px] flex-col rounded-[18px] border bg-(--bl-note) p-6 text-foreground shadow-[0_18px_40px_-22px_rgb(0_0_0/0.45)] backdrop-blur-[3px]", className)}>
      <Eyebrow className="text-[10.5px]">{eyebrow}</Eyebrow>
      <div className="mt-4 flex-1">{children}</div>
      <p className="mt-6 text-[12.5px] text-muted-foreground">{foot}</p>
    </div>
  );
}

/* ── Hero ── */

function Hero({ brand, still }: { brand: string; still: boolean }) {
  return (
    <LeafShadow variant="grass" paused={still} interactive={!still} className="relative min-h-[640px] sm:min-h-[760px] lg:min-h-[900px]">
      <div className="absolute inset-0 bg-[radial-gradient(60%_45%_at_50%_45%,rgb(246_247_239/0.55),transparent)] dark:bg-[radial-gradient(60%_45%_at_50%_45%,rgb(8_18_10/0.45),transparent)]" aria-hidden />
      <div aria-hidden className="absolute inset-x-0 top-0 h-44 dark:bg-[linear-gradient(rgb(6_14_8/0.7),transparent)]" />
      <header className="relative mx-auto flex h-[88px] max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-8">
        <a href="#" aria-label={`${brand} home`} className={cn("rounded-md", focusRing)}>
          <Mark name={brand} />
        </a>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[13.5px] text-foreground/80 md:flex">
          {CONFIG.nav.map((n) => (
            <a key={n.href} href={n.href} className={cn("rounded-sm hover:text-foreground", focusRing)}>
              {n.label}
            </a>
          ))}
        </nav>
        <a href="#surfaces" className={cn("inline-flex h-9 items-center rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:opacity-90", focusRing)}>
          {CONFIG.hero.nav}
        </a>
      </header>
      <div className="relative mx-auto flex max-w-[760px] flex-col items-center px-5 pt-24 pb-28 text-center sm:pt-36 lg:pt-[168px]">
        <p className="rounded-full border bg-(--bl-note) px-3.5 py-1 text-[11px] font-medium tracking-[0.14em] uppercase backdrop-blur-sm">{CONFIG.hero.badge}</p>
        <h1 className="mt-6 text-[44px] leading-[1.04] font-normal tracking-[-0.02em] text-balance sm:text-[60px] lg:text-[72px]" style={{ fontFamily: SERIF }}>
          {CONFIG.hero.title[0]}
          <br className="max-sm:hidden" /> {CONFIG.hero.title[1]}
        </h1>
        <p className="mt-5 max-w-[30rem] text-[16px] leading-[1.6] text-foreground/80 sm:text-[17.5px]">{CONFIG.hero.lead}</p>
        <a href="#surfaces" className={cn("mt-9 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 text-[15px] font-medium text-primary-foreground hover:opacity-90", focusRing)}>
          {CONFIG.hero.cta}
          <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </a>
      </div>
      <ul className="absolute inset-x-0 bottom-7 mx-auto flex w-fit max-w-[calc(100%-2rem)] flex-wrap justify-center gap-x-4 gap-y-1 rounded-full border bg-(--bl-note) px-5 py-2 text-[12.5px] backdrop-blur-sm max-sm:rounded-[18px]">
        {CONFIG.hero.chips.map((c, i) => (
          <li key={c} className="flex items-center gap-4">
            {i > 0 && (
              <span aria-hidden className="text-muted-foreground">
                ·
              </span>
            )}
            {c}
          </li>
        ))}
      </ul>
    </LeafShadow>
  );
}

/* ── 01 Surfaces: the studio board ── */

function Surfaces({ still }: { still: boolean }) {
  const S = CONFIG.surfaces;
  const [variant, setVariant] = useState<LeafShadowVariant>("grass");
  const [edge, setEdge] = useState<LeafShadowEdge>("bleed");
  const [done, setDone] = useState<boolean[]>([true, true, false]);
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(null), 1400);
    return () => window.clearTimeout(t);
  }, [copied]);
  const current = S.items.find((s) => s.id === variant) ?? S.items[0];
  const ready = done.filter(Boolean).length;
  return (
    <section id="surfaces" aria-labelledby="bl-surf" className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8 lg:py-28">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Eyebrow className="mb-4">{S.eyebrow}</Eyebrow>
          <Title id="bl-surf" lines={S.title} />
          <p aria-live="polite" className="mt-4 text-[15px] text-muted-foreground">
            {current.note}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Surface" className="inline-flex flex-wrap gap-1 rounded-full border bg-card p-1">
            {S.items.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={s.id === variant}
                onClick={() => setVariant(s.id)}
                className={cn("h-9 rounded-full px-4 text-[13px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", s.id === variant ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground", focusRing)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-pressed={edge === "organic"}
            onClick={() => setEdge((e) => (e === "bleed" ? "organic" : "bleed"))}
            className={cn("h-11 rounded-full border bg-card px-4 text-[13px] font-medium", focusRing)}
          >
            {S.edge[edge]}
          </button>
        </div>
      </div>
      <div id="studio" className="mt-10 rounded-[28px] border bg-card p-3 sm:p-4">
        <LeafShadow variant={variant} edge={edge} paused={still} interactive={!still} className="rounded-[20px]">
          <div className="grid gap-4 p-4 sm:p-10 md:grid-cols-3">
            <Note eyebrow={S.brief.eyebrow} foot={S.brief.meta}>
              <h3 className="text-[23px] leading-[1.2]" style={{ fontFamily: SERIF }}>
                {S.brief.title}
              </h3>
              <p className="mt-3 text-[14px] leading-[1.65] text-foreground/80">{S.brief.body}</p>
            </Note>
            <Note eyebrow={S.swatches.eyebrow} foot={S.swatches.note}>
              <ul className="flex flex-col gap-3">
                {S.swatches.items.map((sw) => (
                  <li key={sw.hex}>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(sw.hex).then(() => setCopied(sw.hex), () => setCopied(null));
                      }}
                      aria-label={`Copy ${sw.name} ${sw.hex}`}
                      className={cn("flex w-full items-center gap-3 rounded-[12px] border bg-(--bl-row) p-2.5 text-left text-[14px]", focusRing)}
                    >
                      <span aria-hidden className="size-7 flex-none rounded-[8px] border" style={{ background: sw.hex }} />
                      <span className="flex-1 font-medium">{sw.name}</span>
                      <span aria-live="polite" className="font-mono text-[12px] text-muted-foreground">
                        {copied === sw.hex ? "Copied" : sw.hex}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Note>
            <Note eyebrow={S.checklist.eyebrow} foot={<span aria-live="polite">{`${ready} of ${done.length} notes ready`}</span>}>
              <ul className="flex flex-col gap-3">
                {S.checklist.items.map((it, i) => (
                  <li key={it}>
                    <label className="flex cursor-pointer items-start gap-3 rounded-[12px] border bg-(--bl-row) p-3 text-[14px] has-focus-visible:ring-2 has-focus-visible:ring-ring">
                      <input type="checkbox" checked={done[i]} onChange={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))} className="peer sr-only" />
                      <span aria-hidden className={cn("mt-0.5 grid size-5 flex-none place-items-center rounded-[6px] border", done[i] && "border-transparent bg-(--bl-check) text-[#0f1a11] dark:text-[#0f1a11]")}>
                        {done[i] && (
                          <svg viewBox="0 0 16 16" className="size-3 text-white dark:text-[#0f1a11]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3.5 8.5l3 3 6-7" />
                          </svg>
                        )}
                      </span>
                      <span className={cn(done[i] && "text-muted-foreground line-through")}>{it}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </Note>
          </div>
        </LeafShadow>
      </div>
    </section>
  );
}

/* ── 02 Workflow and quotes ── */

function Workflow({ avatarBase }: { avatarBase: string }) {
  const W = CONFIG.workflow;
  return (
    <section id="notes" aria-labelledby="bl-flow" className="mx-auto max-w-[1120px] px-5 pb-20 sm:px-8 lg:pb-28">
      <Eyebrow className="mb-4">{W.eyebrow}</Eyebrow>
      <Title id="bl-flow" lines={W.title} />
      <ol className="mt-10 grid gap-4 md:grid-cols-3">
        {W.steps.map((s, i) => (
          <li key={s.title} className="flex flex-col rounded-[22px] border bg-card p-7">
            <span className="font-mono text-[12px] text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-6 text-[22px] leading-tight" style={{ fontFamily: SERIF }}>
              {s.title}
            </h3>
            <p className="mt-3 flex-1 text-[14px] leading-[1.65] text-muted-foreground">{s.body}</p>
            <p className="mt-6 border-t pt-4 text-[12.5px] text-foreground/75">{s.foot}</p>
          </li>
        ))}
      </ol>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {CONFIG.quotes.map((q) => (
          <figure key={q.name} className="flex flex-col justify-between gap-8 rounded-[22px] border bg-card p-7">
            <blockquote className="text-[20px] leading-[1.45] sm:text-[22px]" style={{ fontFamily: SERIF }}>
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

function Pricing() {
  const P = CONFIG.pricing;
  return (
    <section id="pricing" aria-labelledby="bl-price" className="mx-auto max-w-[1120px] px-5 pb-20 sm:px-8 lg:pb-28">
      <div className="flex flex-col gap-8 rounded-[28px] border bg-card p-7 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-[560px]">
          <Eyebrow className="mb-4">{P.eyebrow}</Eyebrow>
          <h2 id="bl-price" className="text-[32px] leading-[1.12] tracking-[-0.015em] sm:text-[40px]" style={{ fontFamily: SERIF }}>
            {P.title}
          </h2>
          <p className="mt-4 text-[14.5px] leading-[1.65] text-muted-foreground">{P.body}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href="#" className={cn("inline-flex h-11 items-center rounded-full bg-primary px-6 text-[14px] font-medium text-primary-foreground hover:opacity-90", focusRing)}>
            {P.primary}
          </a>
          <a href="#" className={cn("inline-flex h-11 items-center rounded-full border bg-background px-6 text-[14px] font-medium", focusRing)}>
            {P.secondary}
          </a>
        </div>
      </div>
    </section>
  );
}

/* ── The page ── */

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

export interface BotanicalLandingTemplateProps {
  /** Name in the header, the quotes and the footer. Default CONFIG.brand ("Dapple"). */
  brand?: string;
  /** "auto" (default) follows the host page's theme; "light" or "dark" keeps one. The leaf shadow follows it too. */
  theme?: "auto" | "light" | "dark";
  /** Folder of the two quote portraits (maya-okafor.svg, lena-fischer.svg). Default "/demo/avatars". */
  avatarBase?: string;
  className?: string;
}

export function BotanicalLandingTemplate({ brand = CONFIG.brand, theme = "auto", avatarBase = "/demo/avatars", className }: BotanicalLandingTemplateProps) {
  const still = useStill();
  return (
    <div
      data-palette="botanical-landing"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("relative isolate w-full overflow-x-clip bg-background text-foreground", theme === "dark" && "dark", className)}
      style={{ "--su-accent": "var(--primary)" } as CSSProperties}
    >
      <style href="su-palette-botanical-landing" precedence="default">
        {PALETTE_CSS}
      </style>
      <main>
        <Hero brand={brand} still={still} />
        <Surfaces still={still} />
        <Workflow avatarBase={avatarBase} />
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
        copyright={CONFIG.footer.copyright.replace("Dapple", brand)}
        legal={CONFIG.footer.legal.map((l) => ({ label: l, href: "#" }))}
        containerClassName="max-w-[1120px]"
        className="bg-background"
      />
    </div>
  );
}

export default BotanicalLandingTemplate;
