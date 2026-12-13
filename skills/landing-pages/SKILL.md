---
name: some-uiux-landing-pages
description: Assemble a marketing or launch page from some-uiux blocks - site header, hero with a background, logo cloud, features, bento, stats, testimonials, FAQ, call to action, newsletter or waitlist, footer - or start from the SaaS and waitlist landing templates. Use when building or redesigning a landing, pricing-adjacent or product launch page.
---

# Landing pages from kit blocks

Start from a template when the page is a classic SaaS or launch page, then swap copy and sections. Build from blocks when the page has its own story.

```bash
# Whole pages: edit the demo brand and copy
npx shadcn@latest add @some-uiux/template-saas-landing
npx shadcn@latest add @some-uiux/template-waitlist-landing

# Or the blocks
npx shadcn@latest add @some-uiux/site-header @some-uiux/hero @some-uiux/dot-spotlight @some-uiux/logo-cloud @some-uiux/feature-grid @some-uiux/stats-band @some-uiux/testimonials @some-uiux/faq-section @some-uiux/cta-section @some-uiux/footer-columns
```

## Page order that works

1. `SiteHeader` (+ `AnnouncementBar` above it for a launch).
2. `HeroCentered`: one promise, one primary action, proof under it. Optional `background` (any kit background) and `figure` (a product shot or a live kit component).
3. `LogoCloud`: who uses it (only real customers or integrations).
4. `FeatureGrid` (or `FeatureTrio` / `BentoSection` with live kit parts in the tiles): what it does, in the reader's words.
5. `HowItWorks` or `SdkQuickstart` for developer products.
6. `StatsBand`: numbers with context.
7. `Testimonials`: real quotes, real names.
8. `FaqSection`: the objections.
9. `CTASection`, then a footer (`FooterColumns`, `FooterMinimal`, `FooterStatus`, `FooterWordmark`).

## The page

```tsx
"use client";
import { SiteHeader, type NavEntry } from "@/components/ui/some-uiux/blocks/site/site-header";
import { HeroCentered } from "@/components/ui/some-uiux/blocks/marketing/hero";
import { DotSpotlight } from "@/components/ui/some-uiux/blocks/backgrounds/dot-spotlight";
import { LogoCloud } from "@/components/ui/some-uiux/blocks/marketing/logo-cloud";
import { FeatureGrid, type Feature } from "@/components/ui/some-uiux/blocks/marketing/feature-grid";
import { Testimonials, type Testimonial } from "@/components/ui/some-uiux/blocks/marketing/testimonials";
import { FaqSection, type FaqItem } from "@/components/ui/some-uiux/blocks/marketing/faq-section";
import { CTASection } from "@/components/ui/some-uiux/blocks/marketing/cta-section";
import { FooterColumns } from "@/components/ui/some-uiux/blocks/marketing/footer-columns";

const NAV: NavEntry[] = [
  { label: "Product", href: "#features" },
  { label: "Customers", href: "#customers" },
  { label: "FAQ", href: "#faq" },
];

const FEATURES: Feature[] = [
  { title: "Every run traced", text: "Each tool call, cost and decision is recorded and replayable." },
  { title: "Approvals in the loop", text: "Risky actions wait for a person, with the diff in front of them." },
  { title: "Scored releases", text: "A held-out eval runs on every prompt change before it ships." },
];

const QUOTES: Testimonial[] = [{ quote: "Reviews that took a morning now take ten minutes.", name: "Mara Lindqvist", role: "Head of Platform", company: "Northwind" }];

const FAQ: FaqItem[] = [
  { id: "models", question: "Which models can I use?", answer: "Any provider with an API key." },
  { id: "data", question: "Where is my data stored?", answer: "In the region you pick, encrypted at rest." },
];

export function LandingPage() {
  return (
    <>
      <SiteHeader brand={<span className="font-semibold">Northwind</span>} nav={NAV} cta={{ label: "Start free", href: "/sign-up" }} sticky />
      <main>
        <HeroCentered
          title="Ship the agent you tested"
          lead="Trace, score and approve every agent run before it reaches your users."
          primary={{ label: "Start free", href: "/sign-up" }}
          secondary={{ label: "Read the docs", href: "/docs" }}
          background={<DotSpotlight />}
        />
        <LogoCloud title="Works with the tools you already use" logos={[{ name: "Postgres" }, { name: "Slack" }, { name: "GitHub" }, { name: "Linear" }]} columns={4} />
        <section id="features">
          <FeatureGrid eyebrow="Features" title="What it does" features={FEATURES} columns={3} />
        </section>
        <section id="customers">
          <Testimonials title="Teams that run on Northwind" items={QUOTES} columns={2} />
        </section>
        <section id="faq">
          <FaqSection items={FAQ} />
        </section>
        <CTASection title="Try it on last week's runs" primary={{ label: "Start free", href: "/sign-up" }} />
      </main>
      <FooterColumns brand="Northwind" columns={[{ title: "Product", links: [{ label: "Docs", href: "/docs" }] }]} copyright="© 2026 Northwind" />
    </>
  );
}
```

Read each block's page (`https://someuiux.ventrarocket.vn/docs/md/<slug>.md`) for its variants: `CTASection` `tone` (`plain`, `accent`, `inverted`), `FaqSection` `layout` (`stacked`, `split`, `columns`), `FeatureGrid` `columns` and `marker`, `StatsBand` `tone`, `SiteHeader` `variant` and mega menus (`kind: "mega"` / `"dropdown"` entries).

## Show the product, not a stock image

The strongest hero figure is a kit component running on scripted data: an `AgentGraph` or `AgentPlan` fed by a small timer (`some-uiux-agent-run-views` skill), an `ApprovalPrompt`, a `ChatComposer`. `BentoSection` and `FeatureTrio` tiles take any node, so live parts fit there too. Mark scripted demos as such for screen readers (`live={false}` on `ApprovalPrompt`) and pause them under reduced motion.

## More blocks

The kit also has `hero-split`, `hero-product`, `hero-statement`, `feature-split`, `pricing-plans`, `pricing-card`, `pricing-calculator`, `scroll-over-hero` and `testimonials-carousel`, plus `device-frame` and full landing templates such as `template-studio-landing` and `template-analytics-landing`.

## Pitfalls

- One `h1` per page: `HeroCentered` renders `h1` by default; pass `as="h2"` when the hero is not the page's first heading.
- Never ship the demo copy, logos, faces or numbers from templates and examples. Replace every one with real content, or remove the section.
- Backgrounds behind text need a quiet zone (`focus="center"`) and must keep body copy at AA contrast in light and dark.
- Keep each section's anchor `id` stable; the header's nav and the footer link to them.
- Animated sections (marquees, counters, live demos) must hold still under reduced motion and pause offscreen; kit parts do, your own code must too (`some-uiux-motion` skill).
- Check the page at 360px wide: the header collapses into a drawer, grids stack, nothing should scroll sideways.
