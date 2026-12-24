"use client";

import { cn } from "@/lib/some-uiux/utils";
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
import { CALL, CITIES, FEATURES, FOOTER, LOGOS, NAV, NIGHT_MS, PLANS, QUESTIONS, QUOTES, STATS, STATUS_PAGE, TIMELINE } from "./clear-launch-content";

const BRAND = <span className="font-heading text-[15px] font-semibold">Stillup</span>;

/** Every section keeps the same distance to the next. */
const SPACE = "py-14 sm:py-20";
const TILE = "border bg-card ring-0 sm:p-6";

/** The night as bars; the stretch without an answer stands over the rest. */
function NightChart() {
  const slowest = Math.max(...NIGHT_MS.map((ms) => ms ?? 0));
  return (
    <div className="flex flex-col justify-end gap-3">
      <div role="img" aria-label="Response time of the checkout from midnight to 8: about 200 ms, rising to 287 ms, no answer from 6:12 to 6:31, then 230 ms" className="flex h-32 items-end gap-px sm:gap-1">
        {NIGHT_MS.map((ms, i) => (
          <span key={i} className={cn("flex-1 rounded-sm", ms === null ? "bg-primary" : "bg-primary/25")} style={{ height: ms === null ? "100%" : `${(74 * ms) / slowest}%` }} />
        ))}
      </div>
      <div aria-hidden className="relative h-5 text-[13px] leading-5 text-muted-foreground tabular-nums">
        <span>Midnight</span>
        <span className="absolute left-1/4 max-sm:hidden">2:00</span>
        <span className="absolute left-1/2 max-sm:-translate-x-1/2">4:00</span>
        <span className="absolute left-[77%] font-medium text-foreground max-sm:right-0 max-sm:left-auto">6:12, no answer</span>
      </div>
    </div>
  );
}

/** Clear Launch: a landing page in blue and white, one claim at a time. The words are in clear-launch-content.ts. */
export function ClearLaunchPage() {
  return (
    <div className="bg-background text-foreground">
      <SiteHeader brand={BRAND} nav={NAV} signIn={{ href: "#sign-in" }} cta={{ label: "Start free", href: "#start" }} />
      <main>
        <HeroCentered
          title="Know your site is down before your customers do"
          lead="Stillup opens your pages from nine cities every 30 seconds and calls you when one of them breaks."
          primary={{ label: "Start free", href: "#start" }}
          secondary={{ label: "See how it works", href: "#how-it-works" }}
          className="[&>div:last-child]:pb-0 sm:[&>div:last-child]:pb-0"
        >
          {/* From a tablet up the globe rises over the edge of the section like a horizon. */}
          <div className="sm:h-[460px] sm:overflow-hidden sm:[mask-image:linear-gradient(black_72%,transparent)]">
            <HeroGlobe markers={CITIES} label="Cities the checks run from" dots={22000} longitude={-2} className="-my-[8%] max-w-none sm:mx-0 sm:left-1/2 sm:-my-[72px] sm:w-[1000px] sm:-translate-x-1/2" />
          </div>
        </HeroCentered>
        <LogoCloud title="Watching over shops and products like these" logos={LOGOS} className={cn(SPACE, "max-sm:[&_ul]:gap-y-1")} />
        <div id="how-it-works" className="scroll-mt-16">
          <BentoSection
            title="What happened at 6:12 in the morning"
            lead="One night at Oatfield, a shop with four people and no night shift."
            className={SPACE}
            tiles={[
              { id: "night", label: "Checkout, response time", cols: 4, className: TILE, children: <NightChart /> },
              {
                id: "timeline",
                label: "Minute by minute",
                cols: 2,
                rows: 2,
                className: TILE,
                children: (
                  <ol className="flex flex-col justify-between divide-y">
                    {TIMELINE.map((t) => (
                      <li key={t.time} className="flex flex-1 items-center gap-5 py-3 text-[15px] leading-6">
                        <span className="w-16 flex-none text-[13px] text-muted-foreground tabular-nums">{t.time}</span>
                        <span>{t.text}</span>
                      </li>
                    ))}
                  </ol>
                ),
              },
              { id: "call", label: "What the call says", cols: 2, className: TILE, children: <p className="flex items-center text-[18px] leading-7 font-medium text-pretty">{CALL}</p> },
              {
                id: "status",
                label: "What customers read on the status page",
                cols: 2,
                className: TILE,
                children: (
                  <ul className="flex flex-col justify-center divide-y">
                    {STATUS_PAGE.map((s) => (
                      <li key={s.name} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
                        <span className="font-medium">{s.name}</span>
                        <span className="text-muted-foreground tabular-nums">{s.note}</span>
                      </li>
                    ))}
                  </ul>
                ),
              },
            ]}
          />
        </div>
        <div id="what-it-watches" className="scroll-mt-16">
          <FeatureGrid title="A visitor that never sleeps" lead="Every check is a real visit, from a real place, looking for what your customers look for." features={FEATURES} marker="none" className={cn(SPACE, "pb-6 sm:pb-10")} />
        </div>
        <StatsBand stats={STATS} tone="divided" className={cn(SPACE, "[&_dl]:grid-cols-1 sm:[&_dl]:grid-cols-3 [&_dl>div]:bg-card")} />
        <Testimonials title="Fewer surprises" items={QUOTES} className={SPACE} />
        <section id="pricing" className={cn("mx-auto flex max-w-6xl scroll-mt-16 flex-col gap-10 px-4 sm:px-6", SPACE)}>
          <SectionHeading title="One price for the whole team" lead="Every plan has unlimited people. Stop whenever you like." />
          <PricingPlans plans={PLANS} accent="var(--primary)" ctaSize="lg" className="dark:[&_h3+span]:text-foreground dark:[&_[role=listitem]]:[background:var(--card)] dark:[&_[role=listitem]:has(h3+span)]:border-primary" />
        </section>
        <div id="questions" className="scroll-mt-16">
          <FaqSection title="Before you start" items={QUESTIONS} search={false} contact={false} className={SPACE} />
        </div>
        <CTASection
          title="Your first check runs in a minute"
          lead="Three pages, free for as long as you like."
          primary={{ label: "Start free", href: "#start" }}
          background={<div className="bg-primary/[0.06]" />}
          className={SPACE}
        />
      </main>
      <FooterColumns brand={BRAND} brandLabel="Stillup" blurb="A second pair of eyes on your website." columns={FOOTER} copyright="© 2026 Stillup" />
    </div>
  );
}
