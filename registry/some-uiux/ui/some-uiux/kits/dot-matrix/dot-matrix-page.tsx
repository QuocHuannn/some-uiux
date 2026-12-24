"use client";

import type { CSSProperties } from "react";
import { DitherWave } from "../../blocks/backgrounds/dither-wave";
import { CTASection } from "../../blocks/marketing/cta-section";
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
import { AGENT_PROMPT, DAYS, EVENT, FEATURES, FOOTER, HOURS, HOURS_BY_TWO, INSTALL, LOAD, LOAD_BY_TWO, NAV, PLANS, QUESTIONS, SESSION, SNIPPETS, TIMES } from "./dot-matrix-content";

const BRAND = <span className="font-heading text-[15px] font-semibold tracking-[-0.03em]">halfpast</span>;

/** Every section keeps the same distance to the next. */
const SPACE = "py-14 sm:py-20";
const SECTION = cn("mx-auto w-full max-w-6xl scroll-mt-16 px-4 sm:px-6", SPACE);

/** Code in the page's one ink: values step back, everything else is ink. These are the colours the code block and the terminal write in. */
const ONE_INK = Object.fromEntries([
  ...["violet-700", "violet-300", "sky-700", "sky-300", "blue-700", "blue-300", "rose-700", "rose-300", "amber-800", "amber-200", "teal-700", "teal-300"].map((c) => [`--color-${c}`, "var(--foreground)"]),
  ...["emerald-700", "emerald-400", "emerald-300", "amber-700", "amber-300"].map((c) => [`--color-${c}`, "var(--muted-foreground)"]),
]) as CSSProperties;
/** Code, terminal and cards share one corner and one flat surface, and a box inside a card has a smaller one; the prompt's button is as large as the page's. */
const PANELS = "[&_[data-slot=code-block]]:rounded-2xl [&_[data-slot=code-block]]:bg-card [&_[data-slot=code-block]]:shadow-none [&_figure>div:first-of-type]:rounded-2xl [&_figure>div:first-of-type]:shadow-none [&_aside]:rounded-2xl [&_aside_[class*=min(12px]]:rounded-lg [&_figcaption]:bg-muted/40 [&_aside_button[aria-live]]:h-9 [&_aside_button[aria-live]]:px-4.5 [&_aside_button[aria-live]]:text-sm [&_aside_button[aria-live]]:rounded-[min(10px,calc(var(--radius,1rem)*99))]";

/** Dot Matrix: a page for an API in one ink, with the time on a departure board. The words are in dot-matrix-content.ts. */
export function DotMatrixPage() {
  return (
    <div className={cn("bg-background text-foreground", PANELS)} style={ONE_INK}>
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
          <SdkQuickstart title="Three steps to the first run" lead="A name, a time, a zone and a URL. That is the whole of it." install={INSTALL} snippets={SNIPPETS} agentPrompt={AGENT_PROMPT} agentTitle="Or hand it to your coding agent" agentLead="It finds the timers you already have and moves them over." className={cn(SPACE, "pt-20 sm:pt-28")} />
        </div>

        <section id="load" className={SECTION}>
          <SectionHeading align="start" title="Everyone wants midnight" lead="Runs last week, by the hour they started. The busiest one took 26,000, and they still began on time." className="mb-10" />
          <DitherHeatmap rows={DAYS} columns={HOURS} values={LOAD} columnLabelEvery={6} cellHeight={36} snap label="Runs an hour, last week" color="var(--foreground)" className="max-sm:hidden" />
          <DitherHeatmap rows={DAYS} columns={HOURS_BY_TWO} values={LOAD_BY_TWO} columnLabelEvery={3} cellHeight={36} snap label="Runs an hour, last week, the busier hour of every two" color="var(--foreground)" className="sm:hidden" />
        </section>

        <section className={SECTION}>
          <SectionHeading align="start" title="When it goes wrong, you can see it" lead="Ask from the terminal, or let us post the event to you." className="mb-10" />
          <div className="grid gap-4 lg:grid-cols-2">
            <TypewriterTerminal script={SESSION} title="halfpast" lines={13} className="min-w-0" />
            <CodeBlock code={EVENT} language="json" filename="Sent to your URL" wrapToggle={false} className="min-w-0" />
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

        <CTASection
          title="Your first job can run at half past"
          lead="Ten thousand runs a month cost nothing."
          primary={{ label: "Get an API key", href: "#start" }}
          background={<DitherWave level={0.2} amplitude={0.1} fade={0.35} color="foreground" seed={3} />}
          className={cn(SPACE, "max-sm:pt-8 [&>div]:pb-28 sm:[&>div]:pb-32")}
        />
      </main>
      <FooterStatus brand={BRAND} brandLabel="Halfpast" blurb="Schedules as an API." columns={FOOTER} status={{ label: "Running on time", detail: "38 ms median delay", href: "#status" }} copyright="© 2026 Halfpast" />
    </div>
  );
}
