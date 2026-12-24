"use client";

import { DitherWave } from "../../blocks/backgrounds/dither-wave";
import { FaqSection } from "../../blocks/marketing/faq-section";
import { FeatureGrid } from "../../blocks/marketing/feature-grid";
import { FooterStatus } from "../../blocks/marketing/footer-status";
import { HeroCentered } from "../../blocks/marketing/hero";
import { PricingPlans } from "../../blocks/marketing/pricing-plans";
import { SectionHeading } from "../../blocks/marketing/section-heading";
import { SiteHeader } from "../../blocks/site/site-header";
import { CodeBlock } from "../../code-block/code-block";
import { DitherHeatmap } from "../../dither-heatmap/dither-heatmap";
import { SdkQuickstart } from "../../sdk-quickstart/sdk-quickstart";
import { SplitFlapText } from "../../split-flap-text/split-flap-text";
import { TypewriterTerminal } from "../../typewriter-terminal/typewriter-terminal";
import { cn } from "@/lib/some-uiux/utils";
import { AGENT_PROMPT, DAYS, EVENT, FEATURES, FOOTER, HOURS, INSTALL, LOAD, NAV, PLANS, QUESTIONS, SESSION, SNIPPETS, TIMES } from "./dot-matrix-content";

const BRAND = <span className="font-heading text-[15px] font-semibold tracking-[-0.03em]">halfpast</span>;

/** Every section keeps the same distance to the next. */
const SPACE = "py-14 sm:py-20";
const SECTION = cn("mx-auto w-full max-w-6xl scroll-mt-16 px-4 sm:px-6", SPACE);

/** Dot Matrix: a page for an API in one ink, with the time on a departure board. The words are in dot-matrix-content.ts. */
export function DotMatrixPage() {
  return (
    <div className="bg-background text-foreground">
      <SiteHeader variant="wave" brand={BRAND} brandLabel="Halfpast" nav={NAV} signIn={{ href: "#sign-in" }} cta={{ label: "Get an API key", href: "#start" }} />
      <main>
        <HeroCentered
          align="start"
          title={
            <>
              Your code runs{" "}
              <SplitFlapText words={TIMES} label="on time" className="mt-3 text-[0.82em] sm:text-[0.9em]" />
            </>
          }
          lead="Halfpast calls your URL at the minute you name, in the time zone you mean. If your server does not answer, it tries again."
          primary={{ label: "Get an API key", href: "#start" }}
          secondary={{ label: "Read the quickstart", href: "#quickstart" }}
          background={<DitherWave level={0.42} amplitude={0.14} fade={0.4} clearTop={64} color="foreground" />}
          className="-mt-16 pt-16 [&>div:last-child]:pb-56 sm:[&>div:last-child]:pb-72"
        />

        <div id="quickstart" className="scroll-mt-16">
          <SdkQuickstart title="Three steps to the first run" lead="A name, a time, a zone and a URL. That is the whole of it." install={INSTALL} snippets={SNIPPETS} agentPrompt={AGENT_PROMPT} agentTitle="Or hand it to your coding agent" agentLead="It finds the timers you already have and moves them over." className={SPACE} />
        </div>

        <section id="load" className={SECTION}>
          <SectionHeading align="start" title="Everyone wants midnight" lead="Runs last week, by the hour they started. The busiest one took 26,000, and they still began on time." className="mb-10" />
          <DitherHeatmap rows={DAYS} columns={HOURS} values={LOAD} columnLabelEvery={6} cellHeight={36} label="Runs an hour, last week" color="var(--foreground)" />
        </section>

        <section className={SECTION}>
          <SectionHeading align="start" title="When it goes wrong, you can see it" lead="Ask from the terminal, or let us post the event to you." className="mb-10" />
          <div className="grid gap-4 lg:grid-cols-2">
            <TypewriterTerminal script={SESSION} title="halfpast" lines={13} className="min-w-0" />
            <CodeBlock code={EVENT} language="json" filename="Sent to your URL" wrapToggle={false} className="min-w-0 bg-card" />
          </div>
        </section>

        <FeatureGrid align="start" title="What you no longer write yourself" features={FEATURES} marker="number" className={cn(SPACE, "pb-6 sm:pb-10")} />

        <section id="pricing" className={SECTION}>
          <SectionHeading align="start" title="Pay for runs, not for servers" className="mb-10" />
          <PricingPlans plans={PLANS} accent="var(--primary)" ctaSize="lg" />
        </section>

        <div id="limits" className="scroll-mt-16">
          <FaqSection layout="split" title="Limits, regions and data" items={QUESTIONS} search={false} contact={false} className={SPACE} />
        </div>
      </main>
      <FooterStatus brand={BRAND} brandLabel="Halfpast" blurb="Schedules as an API." columns={FOOTER} status={{ label: "Running on time", detail: "38 ms median delay", href: "#status" }} copyright="© 2026 Halfpast" />
    </div>
  );
}
