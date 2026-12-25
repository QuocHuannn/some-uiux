"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { AuraOrb } from "../../aura-orb/aura-orb";
import { AuroraText } from "../../aurora-text/aurora-text";
import { GradientFloor } from "../../blocks/backgrounds/gradient-floor";
import { CTASection } from "../../blocks/marketing/cta-section";
import { FeatureSplit } from "../../blocks/marketing/feature-split";
import { FooterMinimal } from "../../blocks/marketing/footer-minimal";
import { PricingCard } from "../../blocks/marketing/pricing-card";
import { SectionHeading } from "../../blocks/marketing/section-heading";
import { Testimonials } from "../../blocks/marketing/testimonials";
import { SiteHeader } from "../../blocks/site/site-header";
import { ChatComposer } from "../../chat-composer/chat-composer";
import { HeroAurora } from "../../hero-aurora/hero-aurora";
import { ANSWER, BILL, BUDGETS, DOUBT, FOOTER, INCOMING, INVOICES, NAME, NAV, PLAN, PRICE_NOTES, QUESTION, QUOTES, REPLY, ROWS, SOURCES, SPOKEN } from "./night-glow-content";

const BRAND = <span className="font-heading text-[16px] font-semibold tracking-[-0.01em]">{NAME}</span>;

/** The bar's button in the size and finish of every other main button on the page. */
const BAR_CTA =
  "md:[&_a[href='#start']]:h-9 md:[&_a[href='#start']]:rounded-[min(10px,calc(var(--radius,1rem)*99))] md:[&_a[href='#start']]:px-4.5 md:[&_a[href='#start']]:text-sm md:[&_a[href='#start']]:shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.14),0_2px_6px_-2px_rgb(0_0_0/0.18)]";

/** Every section keeps the same distance to the next. */
const SPACE = "py-14 sm:py-20";
const SECTION = cn("mx-auto w-full max-w-6xl scroll-mt-16 px-4 sm:px-6", SPACE);

/** The page has one light, between blue and violet; every glowing piece takes its colours from here. */
const LIGHT = ["var(--primary)", "var(--chart-3)", "var(--chart-2)"];
const GLOW = "bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--primary)_26%,transparent),transparent)]";
/** The orb's deep and lit colours. In the dark --chart-3 is sky blue, which would turn the whole orb blue: violet there instead. */
const ORB_HUE =
  "[--orb-hue:var(--chart-3)] [--orb-lit:color-mix(in_oklab,var(--chart-3)_72%,white)] dark:[--orb-hue:color-mix(in_oklab,var(--primary)_80%,var(--secondary))] dark:[--orb-lit:var(--primary)]";
const ORB_COLORS: [string, string, string, string] = [
  "var(--chart-2)",
  "var(--orb-lit)",
  "color-mix(in oklab, var(--primary) 55%, var(--orb-hue))",
  "var(--orb-hue)",
];

/** A picture of the product, lit from behind. */
function Lit({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate">
      <div aria-hidden className={cn("absolute inset-x-0 -inset-y-14 -z-10", GLOW)} />
      <div className="rounded-2xl border bg-card p-5 sm:p-6">{children}</div>
    </div>
  );
}

const PICTURES = [
  <Lit key="bill">
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-[15px] font-medium">{BILL.from}</span>
      <span className="font-heading text-[24px] font-semibold tabular-nums">{BILL.amount}</span>
    </div>
    <dl className="mt-4 divide-y border-t text-[14px]">
      {BILL.rows.map((r) => (
        <div key={r.label} className="flex justify-between gap-4 py-2.5 last:pb-0">
          <dt className="text-muted-foreground">{r.label}</dt>
          <dd className="font-medium tabular-nums">{r.value}</dd>
        </div>
      ))}
    </dl>
  </Lit>,
  <Lit key="doubt">
    <p className="text-[16px] leading-7 text-pretty">{DOUBT.text}</p>
    <p className="mt-4 flex items-center gap-2 border-t pt-4 text-[14px] text-muted-foreground">
      <span aria-hidden className="size-2 rounded-full bg-primary" />
      {DOUBT.who}
    </p>
  </Lit>,
];

/** Night Glow: an AI product's page under one violet light. The words are in night-glow-content.ts. */
export function NightGlowPage() {
  const [asked, setAsked] = useState(QUESTION);
  return (
    <div className="bg-background text-foreground">
      <SiteHeader brand={BRAND} brandLabel={NAME} nav={NAV} signIn={{ href: "#sign-in" }} cta={{ label: "Start free", href: "#start" }} className={cn("border-transparent", BAR_CTA)} />
      <main>
        <HeroAurora
          title={
            <>
              Talk to your books. <AuroraText colors={LIGHT}>They answer.</AuroraText>
            </>
          }
          description="Ledgerlight reads every bill as it lands, books it, and tells you where you stand when you ask."
          startLabel="Start free"
          startDoneLabel="Done"
          sampleLabel="Send a sample bill"
          footnote="Free for 30 days on your own bills."
          product={NAME}
          workspace="Forsberg"
          budgets={BUDGETS}
          invoices={INVOICES}
          incoming={INCOMING}
          bookedToday={9}
          buttons="standard"
          className="-mt-16 pt-16 [&>div]:px-4 sm:[&>div]:px-6 max-sm:[&_kbd]:hidden [&_[class*=rounded-t-]]:rounded-t-2xl [&_p.text-xs]:text-[13px] [&_p.text-xs]:text-foreground/75 [&_p.text-base]:text-foreground/80 [&>div>div]:max-w-[69rem] dark:[--su-ha-a:var(--chart-3)] dark:[--su-ha-b:var(--primary)] dark:[--su-ha-c:var(--chart-2)]"
        />

        <div id="what-it-does" className="scroll-mt-16">
          <FeatureSplit rows={ROWS.map((row, i) => ({ ...row, media: PICTURES[i] }))} title="The dull part, done" lead="You keep the decisions. It keeps the drawer of receipts." className={cn("px-4 sm:px-6 [&>div]:max-w-[69rem]", SPACE)} />
        </div>

        <section id="ask" className={SECTION}>
          <SectionHeading title="Ask it like you would ask a person" lead="It answers from your bank and your bills, and shows which ones." className="mb-10 sm:mb-12" />
          <div className="mx-auto flex max-w-[640px] flex-col gap-5">
            <p className="ml-auto max-w-[85%] rounded-2xl bg-secondary px-4 py-2.5 text-[15px] leading-6 text-secondary-foreground">{asked}</p>
            <div className="flex flex-col gap-3">
              <p className="text-[16px] leading-7 text-pretty">{asked === QUESTION ? ANSWER : "This page is a sample, so the books behind it are too. Start free to ask your own."}</p>
              {asked === QUESTION && (
                <ul aria-label="Where the answer comes from" className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                  {SOURCES.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="relative isolate">
              <div aria-hidden className={cn("absolute -inset-y-14 inset-x-0 -z-10", GLOW)} />
              <ChatComposer placeholder="Ask about your money" onSubmit={(m) => setAsked(m.text)} footer={false} attachMenu={false} modeMenu={false} maxRows={4} />
            </div>
          </div>
        </section>

        <section className={cn(SECTION, "flex flex-col items-center gap-8 text-center")}>
          <AuraOrb size={200} state="listening" amplitude={0.4} colors={ORB_COLORS} className={ORB_HUE} base="var(--secondary)" caption="Listening" label={`${NAME}, voice`} />
          <SectionHeading title="Or say it on the way home" />
          <div className="flex max-w-xl flex-col gap-2 text-[18px] leading-8 text-pretty">
            <p>{SPOKEN}</p>
            <p className="text-muted-foreground">{REPLY}</p>
          </div>
        </section>

        <Testimonials title="Shoebox, retired" items={QUOTES} className={SPACE} />

        <section id="price" className={SECTION}>
          <SectionHeading title="One price, all of it" className="mb-10 sm:mb-12" />
          <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
            <dl className="flex flex-col divide-y border-y">
              {PRICE_NOTES.map((n) => (
                <div key={n.title} className="py-5">
                  <dt className="font-heading text-[18px] font-semibold">{n.title}</dt>
                  <dd className="mt-1 text-[15px] leading-6 text-muted-foreground">{n.text}</dd>
                </div>
              ))}
            </dl>
            <div className="relative isolate">
              <div aria-hidden className={cn("absolute -inset-y-14 inset-x-0 -z-10", GLOW)} />
              <PricingCard {...PLAN} cta={{ label: "Start free", href: "#start" }} ctaSize="lg" className="max-w-none" />
            </div>
          </div>
        </section>

        <CTASection
          title="Send it one bill tonight"
          lead="See it booked before you close the laptop."
          primary={{ label: "Start free", href: "#start" }}
          background={<GradientFloor color={LIGHT.slice(0, 2)} height={0.8} />}
          className={SPACE}
        />
      </main>
      <FooterMinimal brand={BRAND} brandLabel={NAME} links={FOOTER} copyright={`© 2026 ${NAME}`} />
    </div>
  );
}
