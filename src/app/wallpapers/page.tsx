import type { Metadata } from "next";
import { DitherField } from "@/components/ui/some-uiux/blocks/backgrounds/dither-field";
import { NextLink } from "@/components/docs/next-link";
import { ShadcnAdd } from "@/components/docs/prose-blocks";
import { HeadGround } from "@/components/site/head-ground";
import { groundVars, nameVars, type Ground } from "@/components/site/thing";
import { WallpaperMaker } from "@/components/wallpapers/wallpaper-maker";
import { WallpaperSet } from "@/components/wallpapers/wallpaper-set";
import { DESKTOP, PATTERNS, PHONE, PRESETS, THUMB } from "@/components/wallpapers/wallpaper-data";
import { nameFit } from "@/lib/grounds";
import "@/components/docs/docs.css";
import "./wallpapers.css";

export const metadata: Metadata = {
  title: "Wallpapers",
  description: `${PRESETS.length} dithered wallpapers for desktop and phone, drawn in your browser from a few numbers, plus a maker for your own. Free to use, no attribution needed.`,
  alternates: { canonical: "/wallpapers" },
};

/** The stage's ground: the rose of Silk, the wallpaper on its screen. */
const GROUND: Ground = { l: [5, 0.85, "o"], d: [5, 0.85, "o"] };
const STAGE: [string, string, string] = ["var(--low)", "var(--mid)", "var(--high)"];
/** The live demo's ramp: the Sea palette. */
const SEA_VARS = "[--wp-sea-low:#a8e3dc] [--wp-sea-mid:#1f9a92] [--wp-sea-high:#0b3d47] dark:[--wp-sea-low:#0c4a57] dark:[--wp-sea-mid:#25a89f] dark:[--wp-sea-high:#c9fff0]";
const SEA: [string, string, string] = ["var(--wp-sea-low)", "var(--wp-sea-mid)", "var(--wp-sea-high)"];

/** /wallpapers: a set of dithered wallpapers, drawn on demand at full size, and a maker for your own. */
export default function WallpapersPage() {
  return (
    <>
      <section aria-labelledby="wp-title" className="site-g site-dither" style={groundVars(GROUND)}>
        <HeadGround ground={GROUND} />
        {/* The stage's own light, behind the screens only: words stay on the plain ground. */}
        <div aria-hidden="true" className="site-dither-light">
          <DitherField shape="waves" mask="none" clear={false} color={STAGE} className="size-full" />
        </div>
          <div className="site-band bg-transparent! min-[1020px]:min-h-[600px] min-[1020px]:grid-cols-2!">
            <div className="flex min-w-0 flex-col justify-between gap-10">
              <div>
                <div className="site-fit">
                  <h1 id="wp-title" className="site-name" style={nameVars(nameFit(`Wallpapers ${PRESETS.length}`))}>
                    Wallpapers <span className="text-(--site-soft)">{PRESETS.length}</span>
                  </h1>
                </div>
                <p className="site-page-lead mt-5">Light made of dots, for your desktop and your phone. Free for personal and commercial use, no attribution needed.</p>
              </div>
              <div>
                <div className="flex flex-wrap gap-2">
                  <a href="#set" className="site-btn" data-fill="">
                    Browse the set
                  </a>
                  <a href="#maker" className="site-btn">
                    Make your own
                  </a>
                </div>
                <p className="mt-5 max-w-[60ch] text-[1rem] leading-[1.55] text-pretty text-(--site-soft)">
                  Each one is a handful of numbers that your browser turns into a PNG, <span className="whitespace-nowrap">{DESKTOP.w} × {DESKTOP.h}</span> for a desktop or <span className="whitespace-nowrap">{PHONE.w} × {PHONE.h}</span> for a phone. Nothing is uploaded.
                </p>
              </div>
            </div>
            <HeroDevices />
          </div>
      </section>

      <section id="set" aria-labelledby="set-title" className="scroll-mt-16 px-(--site-gutter) pt-(--site-section)">
        <div className="site-headed">
          <h2 id="set-title" className="site-h2">
            Take one
          </h2>
          <p>Press Desktop or Phone and the full-size PNG is drawn on the spot. The button with the two sliders opens the wallpaper in the maker.</p>
        </div>
        <WallpaperSet />
      </section>

      <section id="maker" aria-labelledby="maker-title" className="scroll-mt-16 px-(--site-gutter) pt-(--site-section)">
        <div className="site-headed">
          <h2 id="maker-title" className="site-h2">
            Make your own
          </h2>
          <p>Choose one of {PATTERNS.length} patterns, a palette and the dots, then download the PNG at any size. The settings are in the address, so Copy link shares exactly this picture.</p>
        </div>
        <WallpaperMaker />
      </section>

      <section aria-labelledby="made-title" className="px-(--site-gutter) pt-(--site-section)">
        <div className="site-headed">
          <h2 id="made-title" className="site-h2">
            The same light behind your own page
          </h2>
          <p>
            The set uses the dither of{" "}
            <NextLink href="/docs/dither-field" className="site-text-link text-(--site-ink)">
              Dither Field
            </NextLink>
            . On a page it moves, follows the pointer and keeps clear of your text.{" "}
            <NextLink href="/docs/dither-wave" className="site-text-link text-(--site-ink)">
              Dither Wave
            </NextLink>{" "}
            is a band of light that rises from an edge.
          </p>
        </div>
        <div className={`site-demo overflow-hidden rounded-(--site-r) ${SEA_VARS}`}>
          <DitherField shape="waves" mask="none" color={SEA} className="w-full bg-card">
            <div className="flex min-h-[340px] flex-col items-start justify-end gap-2 p-6 sm:p-10">
              <p className="max-w-[20ch] text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.05] font-semibold tracking-[-0.03em] text-balance">Your headline, on dithered light.</p>
              <p className="max-w-[44ch] text-[15px] leading-6 text-muted-foreground">The waves roll on their own and brighten under your pointer, and the dots keep clear of this copy.</p>
            </div>
          </DitherField>
        </div>
        <ShadcnAdd items={["dither-field"]} />
      </section>
    </>
  );
}

/**
 * The stage's picture: a desktop and a phone wearing two of the set's previews. The frames are drawn with CSS and
 * sized by aspect ratio, so nothing moves while the pictures load.
 */
function HeroDevices() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[760px] self-center pr-[10%] pb-[8%] min-[1020px]:mr-0">
      <div className="rounded-[18px] bg-neutral-900 p-2">
        <div className="overflow-hidden rounded-[11px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export: a sized WebP preview */}
          <img src="/wallpapers/silk-desktop.webp" alt="" width={THUMB.desktop.w} height={THUMB.desktop.h} fetchPriority="high" className="block aspect-video h-auto w-full" />
        </div>
      </div>
      <div className="mx-auto h-[7%] w-[18%] bg-neutral-800 [clip-path:polygon(12%_0,88%_0,100%_100%,0_100%)]" />
      <div className="mx-auto h-1.5 w-[34%] rounded-full bg-neutral-900" />
      <div className="absolute right-0 bottom-0 w-[23%] rounded-[clamp(14px,3.4vw,26px)] bg-neutral-900 p-[2.2%] motion-safe:transition-transform motion-safe:duration-(--su-dur-slow) motion-safe:hover:-translate-y-1">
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
