"use client";

import { BentoSection } from "../../blocks/marketing/bento-section";
import { CTASection } from "../../blocks/marketing/cta-section";
import { FaqSection } from "../../blocks/marketing/faq-section";
import { FeatureGrid } from "../../blocks/marketing/feature-grid";
import { FooterColumns } from "../../blocks/marketing/footer-columns";
import { HeroCentered } from "../../blocks/marketing/hero";
import { LogoCloud } from "../../blocks/marketing/logo-cloud";
import { PricingPlans } from "../../blocks/marketing/pricing-plans";
import { SectionHeading } from "../../blocks/marketing/section-heading";
import { StatsBand } from "../../blocks/marketing/stats-band";
import { Testimonials } from "../../blocks/marketing/testimonials";
import { SiteHeader } from "../../blocks/site/site-header";
import { HeroGlobe } from "../../hero-globe/hero-globe";
import { CHECKS, CITIES, FEATURES, FOOTER, LOGOS, NAV, PLANS, QUESTIONS, QUOTES, RESPONSE_MS, STATS } from "./clear-launch-content";

const BRAND = <span className="font-heading text-[15px] font-semibold">Stillup</span>;

/** Clear Launch: a landing page in blue and white, one claim at a time. The words are in clear-launch-content.ts. */
export function ClearLaunchPage() {
  const slowest = Math.max(...RESPONSE_MS);
  return (
    <div className="bg-background text-foreground">
      <SiteHeader brand={BRAND} nav={NAV} signIn={{ href: "#sign-in" }} cta={{ label: "Start free", href: "#start" }} />
      <main>
        <HeroCentered
          title="Know your site is down before your customers do"
          lead="Stillup opens your pages from nine cities every 30 seconds and calls you when one of them breaks."
          primary={{ label: "Start free", href: "#start" }}
          secondary={{ label: "See how it works", href: "#how-it-works" }}
        >
          <HeroGlobe markers={CITIES} label="Cities the checks run from" className="mx-auto w-full max-w-[520px]" />
        </HeroCentered>
        <LogoCloud title="Watching over shops and products like these" logos={LOGOS} />
        <div id="how-it-works" className="scroll-mt-16">
          <FeatureGrid title="A visitor that never sleeps" lead="Every check is a real visit, from a real place, looking for what your customers look for." features={FEATURES} marker="none" />
        </div>
        <BentoSection
          title="What you see at 6:12 in the morning"
          tiles={[
            {
              id: "response",
              label: "Response time, last 24 hours",
              cols: 2,
              children: (
                <div className="flex h-full min-h-32 flex-col justify-end gap-3">
                  <div aria-hidden className="flex h-24 items-end gap-1">
                    {RESPONSE_MS.map((ms, i) => (
                      <span key={i} className="flex-1 rounded-sm bg-primary/80" style={{ height: `${(100 * ms) / slowest}%` }} />
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground">Between 199 and {slowest} ms, slowest at 9 in the morning</p>
                </div>
              ),
            },
            {
              id: "checks",
              label: "Now",
              cols: 2,
              children: (
                <ul className="flex flex-col divide-y">
                  {CHECKS.map((c) => (
                    <li key={c.name} className="flex items-center gap-3 py-2.5 text-sm">
                      <span aria-hidden className="size-2 rounded-full bg-primary" />
                      <span className="flex-1">{c.name}</span>
                      <span className="text-muted-foreground tabular-nums">{c.time}</span>
                    </li>
                  ))}
                </ul>
              ),
            },
          ]}
        />
        <StatsBand stats={STATS} tone="divided" />
        <Testimonials title="Fewer surprises" items={QUOTES} />
        <section id="pricing" className="mx-auto flex max-w-6xl scroll-mt-16 flex-col gap-10 px-4 py-14 sm:px-6 sm:py-20">
          <SectionHeading title="One price for the whole team" lead="Every plan has unlimited people. Stop whenever you like." />
          <PricingPlans plans={PLANS} />
        </section>
        <div id="questions" className="scroll-mt-16">
          <FaqSection title="Before you start" items={QUESTIONS} search={false} contact={false} />
        </div>
        <CTASection title="Your first check runs in a minute" lead="Three pages, free for as long as you like." primary={{ label: "Start free", href: "#start" }} />
      </main>
      <FooterColumns brand={BRAND} brandLabel="Stillup" blurb="A second pair of eyes on your website." columns={FOOTER} copyright="© 2027 Stillup" />
    </div>
  );
}
