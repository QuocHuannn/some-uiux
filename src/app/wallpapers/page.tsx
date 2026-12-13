import type { Metadata } from "next";
import Link from "next/link";
import { DitherField } from "@/components/ui/some-uiux/blocks/backgrounds/dither-field";
import { InstallCommand } from "@/components/landing/install-command";
import { BEZEL_INNER, BEZEL_OUTER, CONTAINER, FOCUS, TEXT_LINK } from "@/components/landing/section";
import { WallpaperMaker } from "@/components/wallpapers/wallpaper-maker";
import { WallpaperSet } from "@/components/wallpapers/wallpaper-set";
import { DESKTOP, PATTERNS, PHONE, PRESETS, THUMB } from "@/components/wallpapers/wallpaper-data";
import { SITE_URL } from "@/lib/site";
import { cn } from "@/lib/some-uiux/utils";

export const metadata: Metadata = {
  title: "Wallpapers",
  description: `${PRESETS.length} dithered wallpapers for desktop and phone, drawn in your browser from a few numbers, plus a maker for your own. Free to use, no attribution needed.`,
  alternates: { canonical: "/wallpapers" },
};

const EYEBROW = "font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase";
const H2 = "text-[clamp(1.9rem,4vw,3rem)] leading-none font-semibold tracking-[-0.035em]";
const BUTTON = cn("inline-flex h-10 items-center gap-2 rounded-[10px] px-4 text-[14px] font-medium transition-[background-color,color] duration-(--su-dur-fast) ease-(--su-ease-out) pointer-coarse:h-11", FOCUS);
/** The hero's ramp: the site accent, dim to bright in dark mode and pale to deep in light mode. */
const RAMP_VARS = "[--wp-low:#d9d3ff] [--wp-mid:#7c6cff] [--wp-high:#2a1f6e] dark:[--wp-low:#2a2163] dark:[--wp-mid:#7c6cff] dark:[--wp-high:#e4deff]";
const RAMP: [string, string, string] = ["var(--wp-low)", "var(--wp-mid)", "var(--wp-high)"];
/** The live demo's ramp: the Sea palette. */
const SEA_VARS = "[--wp-sea-low:#a8e3dc] [--wp-sea-mid:#1f9a92] [--wp-sea-high:#0b3d47] dark:[--wp-sea-low:#0c4a57] dark:[--wp-sea-mid:#25a89f] dark:[--wp-sea-high:#c9fff0]";
const SEA: [string, string, string] = ["var(--wp-sea-low)", "var(--wp-sea-mid)", "var(--wp-sea-high)"];

const FACTS = [
  { k: String(PRESETS.length), v: "originals in the set" },
  { k: String(PATTERNS.length), v: "light patterns to start from" },
  { k: "0 KB", v: "uploaded: every pixel is drawn here" },
];

/** /wallpapers: a set of dithered wallpapers, drawn on demand at full size, and a maker for your own. */
export default function WallpapersPage() {
  return (
    <>
      <section aria-labelledby="wp-title" className="border-b">
        <div className={RAMP_VARS}>
          <DitherField shape="aurora" mask="none" color={RAMP} className="w-full bg-background">
            <div className={cn(CONTAINER, "grid grid-cols-1 items-center gap-12 py-14 sm:py-20 lg:min-h-[600px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10")}>
              <div className="flex min-w-0 flex-col gap-6">
              <p className={EYEBROW}>Wallpapers / {PRESETS.length} originals</p>
              <h1 id="wp-title" className="max-w-[14ch] text-[clamp(2.6rem,6vw,4.75rem)] leading-[0.92] font-semibold tracking-[-0.045em] text-balance">
                Dithered light, for every screen.
              </h1>
              <p className="max-w-[52ch] text-[15.5px] leading-7 text-muted-foreground text-pretty">
                Wallpapers made of ordered-dither dots, the same light our DitherField background draws. Each one is a handful of numbers your browser turns into a {DESKTOP.w} × {DESKTOP.h} desktop or a {PHONE.w} × {PHONE.h} phone PNG. Free for personal and commercial use, no attribution needed.
              </p>
              <div className="flex flex-wrap gap-2">
                <a href="#set" className={cn(BUTTON, "bg-foreground text-background hover:bg-foreground/85")}>
                  Browse the set
                </a>
                <a href="#maker" className={cn(BUTTON, "border bg-card hover:bg-muted")}>
                  Make your own
                </a>
              </div>
              </div>
              <HeroDevices />
            </div>
          </DitherField>
        </div>
      </section>

      <section id="set" aria-labelledby="set-title" className={cn(CONTAINER, "flex scroll-mt-16 flex-col gap-8 py-16 sm:py-24")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
          <div className="flex flex-col gap-3">
            <p className={EYEBROW}>The set / 01</p>
            <h2 id="set-title" className={H2}>
              {PRESETS.length} wallpapers, two sizes each.
            </h2>
          </div>
          <p className="text-[14.5px] leading-6 text-muted-foreground text-pretty">
            Pick Desktop or Phone and the full-size PNG is drawn on the spot, so the page ships only small previews. Edit opens any of them in the maker.
          </p>
        </div>
        <WallpaperSet />
        <ul className="grid grid-cols-3 gap-2 sm:gap-3">
          {FACTS.map((f) => (
            <li key={f.v} className="flex flex-col gap-1 rounded-[16px] border bg-card px-3 py-3 sm:flex-row sm:items-baseline sm:gap-3 sm:px-4 sm:py-3.5">
              <span className="font-mono text-[22px] font-semibold tracking-[-0.02em] tabular-nums">{f.k}</span>
              <span className="text-[12px] leading-4 text-muted-foreground sm:text-[13px]">{f.v}</span>
            </li>
          ))}
        </ul>
      </section>

      <section id="maker" aria-labelledby="maker-title" className="scroll-mt-16 border-y bg-muted/30">
        <div className={cn(CONTAINER, "flex flex-col gap-8 py-16 sm:py-24")}>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
            <div className="flex flex-col gap-3">
              <p className={EYEBROW}>The maker / 02</p>
              <h2 id="maker-title" className={H2}>
                Make your own.
              </h2>
            </div>
            <p className="text-[14.5px] leading-6 text-muted-foreground text-pretty">
              Choose a pattern, a palette and the dots, then download the PNG at any size. Settings ride in the link, so Copy link shares exactly this picture.
            </p>
          </div>
          <WallpaperMaker />
        </div>
      </section>

      <section aria-labelledby="made-title" className={cn(CONTAINER, "grid gap-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16")}>
        <div className="flex flex-col gap-4">
          <p className={EYEBROW}>Made with DitherField / 03</p>
          <h2 id="made-title" className={H2}>
            Put the light behind your own page.
          </h2>
          <p className="max-w-[50ch] text-[14.5px] leading-6 text-muted-foreground text-pretty">
            The set and the maker use the dither of the kit&apos;s{" "}
            <Link href="/docs/dither-field" className={TEXT_LINK}>
              Dither Field
            </Link>{" "}
            background: a Bayer threshold per dot, a three-stop colour ramp and square dots cut by a gap. On a page it moves, follows the pointer and keeps clear of your copy.
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <div className={BEZEL_OUTER}>
            <div className={cn(BEZEL_INNER, SEA_VARS)}>
              <DitherField shape="waves" mask="none" color={SEA} className="w-full bg-card">
                <div className="flex min-h-[280px] flex-col items-start justify-end gap-2 p-6 sm:p-8">
                  <p className={EYEBROW}>Live on a page</p>
                  <p className="max-w-[20ch] text-[24px] leading-[1.1] font-semibold tracking-[-0.025em] text-balance">Your headline, on dithered light.</p>
                  <p className="max-w-[40ch] text-[13.5px] leading-5 text-muted-foreground">The waves roll on their own and brighten under your pointer, and the dots keep clear of this copy.</p>
                </div>
              </DitherField>
            </div>
          </div>
          <InstallCommand command={`npx shadcn@latest add ${SITE_URL}/r/dither-field.json`} />
          <p className="text-[13px] text-muted-foreground">
            Also try{" "}
            <Link href="/docs/dither-wave" className={TEXT_LINK}>
              Dither Wave
            </Link>{" "}
            for a band of light that rises from an edge.
          </p>
        </div>
      </section>
    </>
  );
}

/**
 * The hero's picture: a desktop and a phone wearing two of the set's previews. The frames are drawn with CSS and
 * sized by aspect ratio, so nothing moves while the pictures load.
 */
function HeroDevices() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[620px] pr-[10%] pb-[8%] lg:mr-0">
      <div className="rounded-[18px] bg-foreground/[0.06] p-2 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.55)] ring-1 ring-foreground/10 backdrop-blur-sm">
        <div className="overflow-hidden rounded-[11px] ring-1 ring-black/20">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export: a sized WebP preview */}
          <img src="/wallpapers/silk-desktop.webp" alt="" width={THUMB.desktop.w} height={THUMB.desktop.h} fetchPriority="high" className="block aspect-video h-auto w-full" />
        </div>
      </div>
      <div className="mx-auto h-[7%] w-[18%] bg-gradient-to-b from-foreground/15 to-foreground/5 [clip-path:polygon(12%_0,88%_0,100%_100%,0_100%)]" />
      <div className="mx-auto h-1.5 w-[34%] rounded-full bg-foreground/10" />
      <div className="absolute right-0 bottom-0 w-[23%] rounded-[clamp(14px,3.4vw,26px)] bg-neutral-900 p-[2.2%] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/15 motion-safe:transition-transform motion-safe:duration-(--su-dur-slow) motion-safe:hover:-translate-y-1">
        <div className="relative overflow-hidden rounded-[clamp(11px,2.7vw,21px)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
          <img src="/wallpapers/aurora-phone.webp" alt="" width={THUMB.phone.w} height={THUMB.phone.h} className="block h-auto w-full" />
          <span className="absolute top-[2.5%] left-1/2 h-[3%] w-[30%] -translate-x-1/2 rounded-full bg-black" />
          <span className="absolute inset-x-0 top-[14%] text-center font-semibold text-white/90 tabular-nums [font-size:clamp(13px,2.6vw,24px)]">9:41</span>
        </div>
      </div>
    </div>
  );
}
