import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pricing-plans",
  title: "Pricing",
  description: "Three blocks for a pricing page: plan cards that line up whatever their content (or a split layout with one wide featured card and an audience switch), a comparison table with a sticky header and counted rows, and an FAQ.",
  section: "Blocks",
  category: "Marketing",
  variants: [
    {
      title: "Pricing compare",
      description: "A plan comparison table with a sticky header (name, price, CTA), grouped rows, check, dash or value cells, per-row preview links and an only-differences switch; per-plan accordions or a compact table on narrow screens."
    },
    {
      title: "Pricing FAQ",
      description: "A pricing FAQ: a heading and lead beside an accordion of questions."
    },
    {
      title: "Pricing",
      description: "Plan cards that line up whatever their content, or a split layout with one wide featured card; an audience switch (just me / team), a billing switch on top or inside the featured card, highlights, feature tooltips and a trust line."
    }
  ],
  usedFor: ["Pricing page with plan cards", "Plan comparison table", "Monthly and yearly billing switch", "Pricing FAQ"],
  examples: [
    {
      title: "Pricing",
      controls: [],
      registry: ["pricing-plans"],
    },
    {
      title: "Split layout with an audience switch",
      controls: [],
      registry: ["pricing-plans"],
    }
  ],
  registry: [
    "pricing-plans"
  ],
  props: [
    {
      rows: [
        {
          name: "PricingPlans · plans",
          type: "PricingPlan[]",
          description: "{ id, name, description?, badge?, price, featured?, cta: { label, href? | onClick?, variant?, disabled?, hint? }, highlights?: { icon?, label, value }[], featuresTitle?, features?: { label, included?, tooltip? }[], footnote? }. All cards share one subgrid, so names, prices, buttons, highlights and lists line up; the featured card gets an accent edge and glow and comes first when stacked. cta.disabled shows the button without an action (e.g. \"Included in your plan\"); cta.hint is one short line under it."
        },
        {
          name: "PricingPlans · price",
          type: "{ amount, was?, per?, note?, seats? } | Record<billing, …>",
          description: "One price, or one per billing option. was is struck through (with “was” for screen readers). seats { total, claimed, held?, noun? } draws a seat meter under the price for a launch price: one segment per seat, claimed in the accent, held pale, and “6 of 20 launch seats left · 13 claimed”."
        },
        {
          name: "PricingPlans · billing",
          type: "{ options: { value, label, badge? }[], value?, defaultValue?, onValueChange? }",
          description: "SegmentedControl above the cards (e.g. Monthly / Yearly with “save 20%”); prices update politely. savePercent(\"$29\", \"$278\") → 20 helps write the badge."
        },
        {
          name: "accent",
          type: "CSS colour",
          default: "\"#6366f1\"",
          description: "Featured edge, glow, checks and badges (also on PricingCompare)."
        },
        {
          name: "ctaSize",
          type: "\"md\" | \"lg\"",
          default: "\"md\"",
          description: "Size of the plan buttons; \"lg\" matches the hero's and the call to action's."
        },
        {
          name: "PricingCompare · plans / groups",
          type: "{ id, name, price?, cta?: { label, href? | onClick?, disabled? }, featured? }[] / { title, rows: { label, tooltip?, values } }[]",
          description: "values per plan id: true ✓, false –, or text. Wide (≥720px container): a table with a sticky plan header and the featured column tinted. Narrow: one accordion item per plan."
        },
        {
          name: "PricingCompare · stickyTop / differencesToggle / caption",
          type: "px / boolean / string",
          default: "0 / false / “Compare plans”",
          description: "Header offset under your top bar; a switch to hide rows that are the same everywhere; the table caption (screen readers)."
        },
        {
          name: "PricingFaq · items",
          type: "{ id?, question, answer }[]",
          description: "On the some-uiux Accordion (keyboard ↑ ↓ between questions). title / description on the left when there's room; defaultOpen ids."
        }
      ]
    },
    {
      title: "Split layout with an audience switch",
      rows: [
        {
          name: "PricingPlans · layout",
          type: "\"grid\" | \"split\"",
          default: "\"grid\"",
          description: "split: plain plans as narrow cards beside one wide featured card (price and button on the left, highlights and features as hairline rows on the right). Stacks below a ~860px container, featured first."
        },
        {
          name: "PricingPlans · audience",
          type: "{ options: { value, label, hint? }[], value?, defaultValue?, onValueChange? }",
          description: "A switch above the cards; a plan with audience: string[] shows only for those values, a plan without one always. Controlled or not; write the value to the URL in onValueChange."
        },
        {
          name: "PricingPlans · billing.placement",
          type: "\"above\" | \"featured\"",
          default: "\"above\"",
          description: "featured: the billing switch sits in the head of the featured card that bills by option (a keyed price, or plan.billing)."
        },
        {
          name: "PricingPlan · audience / billing / aside",
          type: "string[] / string[] / ReactNode",
          description: "Which audiences and billing options a plan is sold under (a monthly plan can take the lifetime card's place); aside is a short line at the right of a split card's head when it has no switch."
        },
        {
          name: "PricingTrust · items",
          type: "ReactNode[]",
          description: "Short facts with a check under the headline. Facts only: no endorsements you do not have."
        },
        {
          name: "PricingCompare · row.href / previewLabel / narrow",
          type: "string / string / \"accordion\" | \"table\"",
          default: "- / \"Preview\" / \"accordion\"",
          description: "A Preview link beside a counted row; narrow=\"table\" keeps a compact table on phones for two or three plans (the header buttons hide there, the cards above carry them)."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A pricing section with two to four plans whose names, prices, buttons and features line up across cards.",
    "Monthly and yearly billing with a savings badge and one featured plan."
  ],
  whenNotToUse: [
    "Showing a user's current usage against their plan: use [Usage Meter](/docs/usage-meter).",
    "More than four plans: the cards get narrow; use a comparison table instead."
  ]
};

export default meta;
