import type { Metadata } from "next";
import { landingData } from "@/components/landing/data";
import { LandingHeader } from "@/components/landing/landing-header";
import { MotionBand } from "@/components/landing/motion/motion-band";
import { SectionRail } from "@/components/landing/section-rail";
import { Hero } from "@/components/landing/stage/hero";
import { PlaygroundSection, ThemeSection } from "@/components/landing/stage/sections";
import { ClosingCta } from "@/components/landing/wall/closing-cta";
import { FaqBlock } from "@/components/landing/wall/faq";
import { HowItWorksStory } from "@/components/landing/wall/how-story";
import { MicroBento } from "@/components/landing/wall/micro-bento";
import { ReleaseSection } from "@/components/landing/wall/release";
import { TemplatesShowcase } from "@/components/landing/wall/templates-showcase";
import { UiWall } from "@/components/landing/wall/ui-wall";
import { SiteFooter } from "@/components/site/site-footer";
import { groupCounts, templateNav } from "@/components/site/site-data";
import { REPO_URL, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME}: the UI kit for AI products` },
  description: "React and Tailwind components, blocks and templates for AI products: chat, agents, tool calls, reviews and more, copied into your repo with the shadcn CLI.",
  alternates: { canonical: "/" },
};

export default function Home() {
  const { counts, motion, wall, templates, release } = landingData();

  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-lg bg-background px-3 py-2 text-[14px] font-medium shadow-[0_0_0_2px_var(--ring)] focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        Skip to content
      </a>
      <LandingHeader templates={templateNav()} repoUrl={REPO_URL} counts={groupCounts()} />
      <main id="main" tabIndex={-1} className="overflow-x-clip outline-none">
        <Hero counts={counts} release={release} />
        <UiWall items={wall} total={counts.gallery} />
        <PlaygroundSection />
        <MicroBento counts={counts} />
        <MotionBand motion={motion} />
        <ThemeSection />
        <TemplatesShowcase items={templates} count={counts.templates} />
        <HowItWorksStory />
        <ReleaseSection release={release} />
        <FaqBlock counts={counts} />
        <ClosingCta counts={counts} />
      </main>
      <SectionRail />
      <SiteFooter />
    </>
  );
}
