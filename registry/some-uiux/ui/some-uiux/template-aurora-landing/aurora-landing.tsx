"use client";
/** @registry name="template-aurora-landing" type="block" title="Aurora inference landing page" description="A landing page for a low-latency inference cloud under northern lights: an aurora-curtain hero with four headline numbers, live routing telemetry where a model and a pinned region change every number and the code sample, three platform cards, serverless or dedicated pricing, and a bento footer. Light and dark; the hero stays night." */

/**
 * AuroraLandingTemplate: the Nordlys landing. One idea: "one endpoint, the same latency everywhere". The hero is always a
 * polar night under Aurora curtains; below it the page follows the theme. Picking a model or pinning a region rewrites
 * the telemetry, the per-region latencies and the code in three languages from one state. Every word, model, region and
 * plan lives in CONFIG. Nothing plays on first render; the curtains hold still under reduced motion and `?still=1`.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { cn, focusRing, paletteCss, type PaletteVars } from "@/lib/some-uiux/utils";
import { Aurora } from "@/components/ui/some-uiux/blocks/backgrounds/aurora";
import { FooterBento } from "@/components/ui/some-uiux/blocks/marketing/footer-bento";
import { snippet, latencyAt, type CodeLang, type InferenceModel, type InferenceRegion } from "./aurora-landing-utils";

/* ── Everything a buyer edits ── */

export const CONFIG = {
  brand: "Nordlys",
  apiBase: "https://api.nordlys.dev/v1",
  envKey: "NORDLYS_API_KEY",
  header: "X-Nordlys-Region",
  nav: [
    { label: "Telemetry", href: "#telemetry" },
    { label: "Platform", href: "#platform" },
    { label: "Pricing", href: "#pricing" },
    { label: "Status", href: "#status" },
  ],
  hero: {
    badge: "Nordlys Engine 3.4 · 14 sovereign GPU regions",
    title: ["No-cold-start inference", "at the speed of the north"],
    lead: "Serve open and frontier models from hydro-powered GPU clusters with steady sub-40 ms time to first token and automatic failover between regions.",
    primary: "Start free",
    secondary: "Watch live runs",
    stats: [
      { value: "28 ms", label: "Median time to first token" },
      { value: "192 tok/s", label: "Sustained FP8 decode" },
      { value: "99.994%", label: "30-day global uptime" },
      { value: "14", label: "Sovereign GPU regions" },
    ],
  },
  telemetry: { eyebrow: "Live routing telemetry", title: ["One endpoint.", "The same latency in every region."], pin: "Pin a region", warm: "Warm pool ready", sdk: "Works with any chat-completions client" },
  platform: [
    { tag: "Warm tensor pools", title: "No cold starts in any of 14 regions", body: "Weights stay resident in high-bandwidth GPU memory across each regional pool, so a spike never waits on a container boot." },
    { tag: "Prefix KV cache", title: "Prompts reused across requests", body: "Long system prompts, schemas and tool specs stay pinned in a shared KV cache, cutting prefill time by up to 74%." },
    { tag: "Sovereign by default", title: "No prompt retention", body: "Keep inference inside Reykjavik or Frankfurt with signed audit logs and a written promise never to train on traffic." },
  ],
  pricing: {
    eyebrow: "Pricing",
    title: ["Start serverless,", "grow into your own clusters"],
    modes: { serverless: "Serverless", dedicated: "Dedicated GPUs" },
    plans: [
      { id: "dev", name: "Developer", price: { serverless: "$0", dedicated: "$2.40" }, per: { serverless: "/ month + tokens", dedicated: "/ GPU hour" }, body: "An API key in seconds, $25 of free inference and shared warm pools.", points: ["Every open-weight flagship model", "Automatic prefix KV cache", "Pin a region per request"], cta: "Start Developer" },
      { id: "prod", name: "Production", price: { serverless: "$290", dedicated: "$1,680" }, per: { serverless: "/ month committed", dedicated: "/ GPU node a month" }, body: "Reserved throughput lanes with a 99.99% uptime SLA and priority failover.", points: ["Sub-40 ms TTFT in the SLA", "Hot-swap your own LoRA adapters", "SOC 2 Type II, zero retention"], cta: "Start Production", featured: true },
      { id: "sov", name: "Sovereign", price: { serverless: "Custom", dedicated: "Custom" }, per: { serverless: "Hydro powered", dedicated: "Hydro powered" }, body: "Single-tenant clusters in Reykjavik or Frankfurt with private interconnects.", points: ["Isolated bare-metal GPU pods", "Private link to your cloud", "Named inference engineers"], cta: "Talk to engineering" },
    ],
  },
  footer: {
    headline: "Sub-40 ms inference from hydro-powered clusters.",
    origin: "Reykjavik · Frankfurt · Tokyo",
    newsletter: { title: "Inference engineering notes", description: "Benchmarks, speculative decoding releases and new GPU regions.", placeholder: "eng@company.com", buttonLabel: "Subscribe", note: "One digest a month. Nothing else." },
    columns: [
      { title: "Platform", links: [{ label: "Inference engine", href: "#platform" }, { label: "Prefix cache", href: "#platform" }, { label: "Regions", href: "#telemetry", badge: "14" }, { label: "Pricing", href: "#pricing" }] },
      { title: "Developers", links: [{ label: "Quickstart", href: "#" }, { label: "Drop-in endpoint", href: "#" }, { label: "Model catalog", href: "#" }, { label: "Status", href: "#status" }] },
      { title: "Company", links: [{ label: "Hydro datacenters", href: "#" }, { label: "Security", href: "#" }, { label: "Changelog", href: "#" }, { label: "Contact sales", href: "#" }] },
    ],
    release: { date: "Dec 9", version: "v3.4", title: "Speculative Draft Pools", highlights: ["2.1x faster reasoning decode", "Zero-copy prefix cache across zones"], linkLabel: "Read release notes" },
    status: { label: "Inference uptime", headline: "All 14 regions operational", linkLabel: "Status page", uptime: "99.994% uptime · no major outages" },
    copyright: "© 2026 Nordlys Compute",
    legal: ["Privacy", "Security", "SLA", "Terms"],
  },
};

/** Models on the routing panel: their base numbers and the model id in code. */
export const MODELS: InferenceModel[] = [
  { id: "fern-70b", name: "Fern 4 70B", spec: "FP8 · 128k context", ttft: 26, decode: 192, cache: 94.2, price: 0.38 },
  { id: "deepline-r2", name: "Deepline R2", spec: "FP8 · Speculative", ttft: 34, decode: 148, cache: 91.8, price: 0.62 },
  { id: "quill-coder", name: "Quill Coder 32B", spec: "INT8 · Prefix cache", ttft: 19, decode: 236, cache: 96.5, price: 0.21 },
];

/** Regions you can pin: extra milliseconds over the model's best, the header value and a short note. */
export const REGIONS: InferenceRegion[] = [
  { id: "is-rek-1", name: "Reykjavik", extra: 0, note: "100% hydro" },
  { id: "eu-fra-2", name: "Frankfurt", extra: 4, note: "EU sovereign" },
  { id: "us-iad-1", name: "Virginia", extra: 2, note: "Low-hop east" },
  { id: "ap-nrt-1", name: "Tokyo", extra: 6, note: "Subsea low-hop" },
];

const LANGS: { id: CodeLang; label: string }[] = [
  { id: "ts", label: "TypeScript" },
  { id: "py", label: "Python" },
  { id: "curl", label: "cURL" },
];

/* ── Palette: frost white by day, polar navy by night; the hero is night in both ── */

const LIGHT: PaletteVars = {
  "--background": "#f6f8fb",
  "--foreground": "#0c1220",
  "--card": "#ffffff",
  "--card-foreground": "#0c1220",
  "--popover": "#ffffff",
  "--popover-foreground": "#0c1220",
  "--muted": "#f1f4f8",
  "--muted-foreground": "#5b6476",
  "--border": "rgb(12 18 32 / 0.09)",
  "--input": "rgb(12 18 32 / 0.14)",
  "--secondary": "#eef1f6",
  "--secondary-foreground": "#0c1220",
  "--accent": "#eef1f6",
  "--accent-foreground": "#0c1220",
  "--primary": "#0c1220",
  "--primary-foreground": "#ffffff",
  "--al-tile": "#f6f8fb",
  "--al-good": "#047857",
  "--al-good-bg": "rgb(16 185 129 / 0.12)",
};
const DARK: PaletteVars = {
  "--background": "#0a0e18",
  "--foreground": "#eef2f8",
  "--card": "#0f1524",
  "--card-foreground": "#eef2f8",
  "--popover": "#121a2b",
  "--popover-foreground": "#eef2f8",
  "--muted": "#131b2c",
  "--muted-foreground": "#94a0b6",
  "--border": "rgb(255 255 255 / 0.09)",
  "--input": "rgb(255 255 255 / 0.14)",
  "--secondary": "#151d2f",
  "--secondary-foreground": "#eef2f8",
  "--accent": "#151d2f",
  "--accent-foreground": "#eef2f8",
  "--primary": "#f4f7fb",
  "--primary-foreground": "#0a0e18",
  "--al-tile": "#0b1120",
  "--al-good": "#34d399",
  "--al-good-bg": "rgb(52 211 153 / 0.12)",
};
const PALETTE_CSS = paletteCss("aurora-landing", LIGHT, DARK);
const CODE_BG = "bg-[#0b1020] text-[#dbe3f1]";

/* ── Small parts ── */

function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase", className)}>{children}</p>;
}

function H2({ id, lines }: { id: string; lines: string[] }) {
  return (
    <h2 id={id} className="text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] sm:text-[40px]">
      {lines[0]}
      <br className="max-sm:hidden" /> {lines[1]}
    </h2>
  );
}

function Mark({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[14px] font-semibold tracking-tight", className)}>
      <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        <path d="M8 1.5v13M1.5 8h13M3.6 3.6l8.8 8.8M12.4 3.6l-8.8 8.8" opacity=".45" />
        <path d="M8 4.2 9.1 6.9 11.8 8 9.1 9.1 8 11.8 6.9 9.1 4.2 8 6.9 6.9Z" fill="currentColor" stroke="none" />
      </svg>
      {name}
    </span>
  );
}

/** Pill tabs or a two-way switch on a soft track. `inverse` draws it on the night hero or the code panel. */
function Pills<T extends string>({ items, value, onChange, label, role = "tablist", inverse, size = "md" }: { items: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; role?: "tablist" | "group"; inverse?: boolean; size?: "sm" | "md" }) {
  return (
    <div role={role} aria-label={label} className={cn("inline-flex max-w-full flex-wrap gap-1 rounded-full border p-1", inverse ? "border-white/10 bg-white/6" : "bg-card")}>
      {items.map((it) => {
        const on = it.id === value;
        return (
          <button
            key={it.id}
            type="button"
            role={role === "tablist" ? "tab" : undefined}
            aria-selected={role === "tablist" ? on : undefined}
            aria-pressed={role === "group" ? on : undefined}
            onClick={() => onChange(it.id)}
            className={cn(
              "rounded-full font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
              size === "sm" ? "h-7 px-3 text-[12px]" : "h-8 px-3.5 text-[12.5px]",
              on ? (inverse ? "bg-white text-[#0b1020]" : "bg-primary text-primary-foreground") : inverse ? "text-white/65 hover:text-white" : "text-muted-foreground hover:text-foreground",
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

function Arrow() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

/* ── Hero under the curtains ── */

function Hero({ still }: { still: boolean }) {
  return (
    <Aurora variant="curtains" palette="arctic" paused={still} interactive={!still} mask="none" className="dark bg-[#070a12] text-white [color-scheme:dark]">
      <div className="mx-auto flex max-w-[1120px] flex-col items-center px-5 pt-28 pb-12 text-center sm:px-8 sm:pt-40 lg:pt-[168px]">
        <p className="inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3 py-1 text-[11.5px] font-medium text-emerald-100">
          <span aria-hidden className="size-1.5 rounded-full bg-emerald-300" />
          {CONFIG.hero.badge}
        </p>
        <h1 className="mt-6 text-[40px] leading-[1.04] font-semibold tracking-[-0.045em] text-balance sm:text-[56px] lg:text-[64px]">
          {CONFIG.hero.title[0]}
          <br className="max-sm:hidden" /> {CONFIG.hero.title[1]}
        </h1>
        <p className="mt-6 max-w-[34rem] text-[15.5px] leading-[1.65] text-white/72 sm:text-[16.5px]">{CONFIG.hero.lead}</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <a href="#pricing" className={cn("inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-[14px] font-medium text-[#0b1020] transition-opacity hover:opacity-90", focusRing)}>
            {CONFIG.hero.primary}
            <Arrow />
          </a>
          <a href="#telemetry" className={cn("inline-flex h-11 items-center rounded-full border border-white/15 bg-white/8 px-6 text-[14px] font-medium text-white transition-colors hover:bg-white/14", focusRing)}>
            {CONFIG.hero.secondary}
          </a>
        </div>
        <dl className="mt-20 grid w-full grid-cols-2 gap-y-6 rounded-[20px] border border-white/10 bg-[#0b1020]/60 p-5 text-left backdrop-blur-md sm:mt-28 sm:p-6 lg:grid-cols-4">
          {CONFIG.hero.stats.map((s, i) => (
            <div key={s.label} className={cn("px-3 sm:px-5", i % 2 === 1 && "border-l border-white/10", i === 2 && "lg:border-l lg:border-white/10")}>
              <dd className="text-[22px] font-semibold tracking-[-0.03em] sm:text-[26px]">{s.value}</dd>
              <dt className="mt-1 text-[12px] text-white/55">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </Aurora>
  );
}

/* ── 01 Live routing telemetry ── */

function Telemetry({ brand }: { brand: string }) {
  const [modelId, setModelId] = useState(MODELS[0].id);
  const [regionId, setRegionId] = useState(REGIONS[0].id);
  const [lang, setLang] = useState<CodeLang>("ts");
  const [copied, setCopied] = useState(false);
  const model = MODELS.find((m) => m.id === modelId) ?? MODELS[0];
  const region = REGIONS.find((r) => r.id === regionId) ?? REGIONS[0];
  const code = snippet(lang, { model, region, apiBase: CONFIG.apiBase, envKey: CONFIG.envKey, header: CONFIG.header });
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(t);
  }, [copied]);
  const copy = () => {
    void navigator.clipboard?.writeText(code).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  };
  const tiles = [
    { label: "Median TTFT", value: `${latencyAt(model, region)} ms` },
    { label: "Sustained decode", value: `${model.decode} tok/s` },
    { label: "KV cache hit", value: `${model.cache}%` },
    { label: "Blended / 1M tok", value: `$${model.price.toFixed(2)}` },
  ];
  return (
    <section id="telemetry" aria-labelledby="al-tele" className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8 lg:py-28">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Eyebrow className="mb-4">{CONFIG.telemetry.eyebrow}</Eyebrow>
          <H2 id="al-tele" lines={CONFIG.telemetry.title} />
        </div>
        <Pills label="Model" items={MODELS.map((m) => ({ id: m.id, label: m.name }))} value={modelId} onChange={setModelId} />
      </div>
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="rounded-[22px] border bg-card p-5 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[17px] font-semibold tracking-tight">{model.name}</h3>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">{model.spec}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-(--al-good-bg) px-2.5 py-1 text-[11.5px] font-medium text-(--al-good)">
              <span aria-hidden className="size-1.5 rounded-full bg-current" />
              {CONFIG.telemetry.warm}
            </span>
          </div>
          <dl aria-live="polite" className="mt-6 grid grid-cols-2 gap-3">
            {tiles.map((t) => (
              <div key={t.label} className="rounded-[14px] border bg-(--al-tile) p-4">
                <dt className="text-[12px] text-muted-foreground">{t.label}</dt>
                <dd className="mt-2 text-[22px] font-semibold tracking-[-0.03em] tabular-nums">{t.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 border-t pt-5">
            <Eyebrow className="mb-3">{CONFIG.telemetry.pin}</Eyebrow>
            <div role="group" aria-label={CONFIG.telemetry.pin} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {REGIONS.map((r) => {
                const on = r.id === regionId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setRegionId(r.id)}
                    className={cn(
                      "rounded-[12px] border px-3 py-2 text-left transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)",
                      on ? "border-transparent bg-primary text-primary-foreground" : "bg-(--al-tile) hover:border-foreground/20",
                      focusRing,
                    )}
                  >
                    <span className="block text-[13px] font-semibold">{r.name}</span>
                    <span className={cn("block text-[11.5px] tabular-nums", on ? "opacity-70" : "text-muted-foreground")}>{latencyAt(model, r)} ms</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className={cn("flex min-w-0 flex-col overflow-hidden rounded-[22px] border border-white/8", CODE_BG)}>
          <div className="flex items-center justify-between gap-3 px-4 pt-4">
            <Pills label="Language" items={LANGS} value={lang} onChange={setLang} inverse size="sm" />
            <button type="button" onClick={copy} className={cn("h-7 rounded-full border border-white/12 bg-white/6 px-3 text-[12px] font-medium text-white/80 hover:text-white", focusRing)}>
              <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <pre aria-label={`${LANGS.find((l) => l.id === lang)?.label} example for ${brand}`} tabIndex={0} className={cn("min-h-[300px] flex-1 overflow-x-auto px-5 py-6 font-mono text-[12.5px] leading-[1.75]", focusRing)}>
            <code>{code}</code>
          </pre>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 px-5 py-3 font-mono text-[11.5px] text-white/55">
            <span>
              {region.id} · {region.note}
            </span>
            <span className="font-sans">{CONFIG.telemetry.sdk}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 02 Platform ── */

function Platform() {
  return (
    <section id="platform" aria-label="Platform" className="mx-auto max-w-[1120px] px-5 sm:px-8">
      <ul className="grid gap-4 md:grid-cols-3">
        {CONFIG.platform.map((f) => (
          <li key={f.tag} className="rounded-[20px] border bg-card p-6">
            <p className="text-[10.5px] font-semibold tracking-[0.16em] text-(--al-good) uppercase">{f.tag}</p>
            <h3 className="mt-3 text-[17px] font-semibold tracking-tight">{f.title}</h3>
            <p className="mt-2 text-[13.5px] leading-[1.65] text-muted-foreground">{f.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── 03 Pricing ── */

function Pricing() {
  const [mode, setMode] = useState<"serverless" | "dedicated">("serverless");
  return (
    <section id="pricing" aria-labelledby="al-price" className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8 lg:py-28">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Eyebrow className="mb-4">{CONFIG.pricing.eyebrow}</Eyebrow>
          <H2 id="al-price" lines={CONFIG.pricing.title} />
        </div>
        <Pills
          role="group"
          label="Billing"
          items={[
            { id: "serverless", label: CONFIG.pricing.modes.serverless },
            { id: "dedicated", label: CONFIG.pricing.modes.dedicated },
          ]}
          value={mode}
          onChange={setMode}
        />
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {CONFIG.pricing.plans.map((p) => {
          const dark = "featured" in p && p.featured;
          return (
            <article key={p.id} aria-labelledby={`al-plan-${p.id}`} className={cn("flex flex-col rounded-[22px] border p-6 sm:p-7", dark ? "border-transparent bg-[#0b1020] text-white dark:border-white/10 dark:bg-[#141c30]" : "bg-card")}>
              <h3 id={`al-plan-${p.id}`} className="text-[13.5px] font-semibold">
                {p.name}
              </h3>
              <p className="mt-5 flex flex-wrap items-baseline gap-x-2">
                <span className="text-[34px] font-semibold tracking-[-0.04em] tabular-nums">{p.price[mode]}</span>
                <span className={cn("text-[12.5px]", dark ? "text-white/60" : "text-muted-foreground")}>{p.per[mode]}</span>
              </p>
              <p className={cn("mt-4 text-[13.5px] leading-[1.6]", dark ? "text-white/70" : "text-muted-foreground")}>{p.body}</p>
              <ul className="mt-6 flex flex-col gap-2.5 text-[13.5px]">
                {p.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
              <a
                href="#"
                className={cn("mt-8 inline-flex h-11 items-center justify-center rounded-full px-6 text-[14px] font-medium transition-opacity hover:opacity-90", dark ? "bg-white text-[#0b1020]" : "border bg-(--al-tile) text-foreground", focusRing)}
              >
                {p.cta}
              </a>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ── The page ── */

/** Thirty days of uptime, oldest first: one degraded day. */
const BARS = Array.from({ length: 30 }, (_, i) => (i === 19 ? ("degraded" as const) : ("ok" as const)));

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

export interface AuroraLandingTemplateProps {
  /** Name in the header, the code and the footer. Default CONFIG.brand ("Nordlys"). */
  brand?: string;
  /** "auto" (default) follows the host page below the hero; "light" or "dark" keeps one. The hero is night in both. */
  theme?: "auto" | "light" | "dark";
  className?: string;
}

export function AuroraLandingTemplate({ brand = CONFIG.brand, theme = "auto", className }: AuroraLandingTemplateProps) {
  const still = useStill();
  return (
    <div
      data-palette="aurora-landing"
      data-theme={theme === "auto" ? undefined : theme}
      className={cn("relative isolate w-full overflow-x-clip bg-background text-foreground", theme === "dark" && "dark", className)}
      style={{ "--su-accent": "var(--primary)" } as CSSProperties}
    >
      <style href="su-palette-aurora-landing" precedence="default">
        {PALETTE_CSS}
      </style>
      <header className="absolute inset-x-0 top-0 z-10 text-white">
        <div className="mx-auto flex h-[72px] max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-8">
          <a href="#" aria-label={`${brand} home`} className={cn("rounded-md", focusRing)}>
            <Mark name={brand} />
          </a>
          <nav aria-label="Main" className="hidden items-center gap-7 text-[13px] text-white/75 md:flex">
            {CONFIG.nav.map((n) => (
              <a key={n.href} href={n.href} className={cn("rounded-sm transition-colors hover:text-white", focusRing)}>
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-4 text-[13px]">
            <a href="#" className={cn("hidden rounded-sm text-white/75 hover:text-white sm:inline", focusRing)}>
              Docs
            </a>
            <a href="#pricing" className={cn("inline-flex h-9 items-center rounded-full bg-white px-4 font-medium text-[#0b1020] hover:opacity-90", focusRing)}>
              Get API key
            </a>
          </div>
        </div>
      </header>
      <main>
        <Hero still={still} />
        <Telemetry brand={brand} />
        <Platform />
        <Pricing />
      </main>
      <div id="status">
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
          copyright={CONFIG.footer.copyright.replace("Nordlys", brand)}
          legal={CONFIG.footer.legal.map((l) => ({ label: l, href: "#" }))}
          containerClassName="max-w-[1120px]"
          className="bg-background"
        />
      </div>
    </div>
  );
}

export default AuroraLandingTemplate;
