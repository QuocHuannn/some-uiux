import type { CSSProperties } from "react";
import { NextLink } from "@/components/docs/next-link";
import { KITS_LIVE } from "@/content/kits.generated";
import { START_HREF } from "@/lib/kit-paths";
import { SITE_URL } from "@/lib/site";
import { AgentSetup } from "../agent-setup";
import type { Counts, SiteType } from "../data";
import { CONTAINER, FOCUS } from "../section";
import { HeroMotion, HeroWord } from "./hero-motion";
import { HeroKinds, HeroWindow } from "./hero-window";
import { STAGE_CSS } from "./stage-styles";

const step = (i: number) => ({ "--su-i": i }) as CSSProperties;
const link = `group/l inline-flex min-h-11 items-center gap-1.5 rounded-md text-[14.5px] font-medium ${FOCUS}`;

/**
 * The first screen: name a kind of site, see a real one, copy the prompt that starts it. The headline's last words, the
 * chips, the window and the prompt are one control (hero-motion.tsx). On a phone they stack in that order, so the
 * picture is on the first screen; from 1024px the window stands beside the rest. The headline and lead paint at once
 * (they only slide, never fade), and the first picture is in the server HTML.
 */
export function Hero({ counts, sites, skills }: { counts: Counts; sites: SiteType[]; skills: number }) {
  return (
    <HeroMotion sites={sites} className="border-b border-foreground/[0.06]">
      <style href="su-landing-stage" precedence="default">
        {STAGE_CSS}
      </style>
      {/* Still light under the ripple, and a wash of page colour behind the copy, so text keeps AA contrast. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(48%_60%_at_78%_20%,color-mix(in_oklab,var(--su-accent,#7c6cff)_20%,transparent),transparent_70%),radial-gradient(36%_45%_at_100%_80%,color-mix(in_oklab,var(--chart-3)_12%,transparent),transparent_70%)]" />
      {/* The fade into the page below. It fills the hero rather than sitting at its foot, so it does not move while the
          page's HTML is still arriving. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-[5] bg-[linear-gradient(transparent_70%,var(--background))]" />

      <div className={`${CONTAINER} grid grid-cols-[minmax(0,1fr)] gap-x-10 pt-7 pb-10 sm:pt-12 sm:pb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.24fr)] lg:grid-rows-[auto_auto_1fr] lg:pt-14 lg:pb-16`}>
        <div className="min-w-0">
          <h1 style={step(0)} className="su-slide text-[38px] leading-[1.04] font-semibold tracking-[-0.045em] min-[400px]:text-[42px] sm:text-[60px] lg:text-[48px] xl:text-[56px]">
            Your agent’s UI kit <br />
            for{" "}
            <HeroWord className="bg-[linear-gradient(100deg,color-mix(in_oklab,var(--su-accent,#7c6cff)_88%,var(--foreground)),color-mix(in_oklab,var(--chart-1)_60%,var(--su-accent,#7c6cff))_70%)] bg-clip-text pr-[0.04em] text-transparent dark:bg-[linear-gradient(100deg,color-mix(in_oklab,var(--su-accent,#7c6cff)_70%,var(--foreground)),color-mix(in_oklab,var(--chart-1)_55%,var(--foreground))_70%)]" />
          </h1>
          <p style={step(1)} className="su-slide mt-3.5 max-w-[540px] text-[16px] leading-[25px] text-pretty text-[color-mix(in_oklab,var(--muted-foreground)_75%,var(--foreground))] sm:mt-5 sm:text-[18px] sm:leading-7">
            {counts.templates} whole sites and apps, {counts.total - counts.templates} parts. Your agent copies the source into your repo<span className="max-sm:hidden">, and it is yours to change. Free, MIT</span>.
          </p>
        </div>

        <div style={step(2)} className="su-rise mt-4 min-w-0 sm:mt-7">
          <HeroKinds />
        </div>

        <div style={step(3)} className="su-slide mt-3 min-w-0 sm:mt-5 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-1 lg:self-center">
          <HeroWindow />
        </div>

        <div style={step(3)} className="su-rise mt-4 min-w-0 sm:mt-5">
          <AgentSetup skills={skills} llms={`${SITE_URL}/llms.txt`} skillsUrl={`${SITE_URL}/r/some-uiux-skills.json`} />
          <div className="mt-3 flex flex-wrap items-center gap-x-5">
            {KITS_LIVE && (
              <NextLink
                href={START_HREF}
                className={`group/l inline-flex h-10 items-center gap-1.5 rounded-full border bg-card px-4 text-[14px] font-medium shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-colors duration-(--su-dur-fast) hover:bg-muted pointer-coarse:h-11 ${FOCUS}`}
              >
                Pick a style kit
                <span aria-hidden="true" className="text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/l:translate-x-0.5">
                  →
                </span>
              </NextLink>
            )}
            <NextLink href="/docs/gallery" className={link}>
              Browse the gallery
              <span aria-hidden="true" className="text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) group-hover/l:translate-x-0.5">
                →
              </span>
            </NextLink>
            {/* Where the row has no room for it, the header or its menu has the same link. */}
            <NextLink href="/docs/installation" className={`${link} text-muted-foreground hover:text-foreground max-sm:hidden lg:max-xl:hidden`}>
              Set up a project
            </NextLink>
          </div>
        </div>
      </div>
    </HeroMotion>
  );
}
