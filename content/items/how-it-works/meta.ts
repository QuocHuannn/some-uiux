import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "how-it-works",
  title: "How It Works",
  description:
    "The three or four steps from sign-up to value, for a marketing page. Numbered steps joined by a line, side by side and as a timeline on phones; or a step list beside a picture of the active step, which can advance on its own with a progress bar and a pause button.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Onboarding steps on a landing page", "Product tour section", "Setup overview", "Process explainer"],
  examples: [
    { title: "How it works", controls: ["Steps", "3 steps 4 steps"], registry: ["how-it-works"] },
    { title: "Split", controls: ["Auto-advance", "Every 6s Off"], registry: ["how-it-works"] },
  ],
  registry: ["how-it-works"],
  props: [
    {
      rows: [
        { name: "steps", type: "{ title, text, icon?, duration?, visual? }[]", description: "Titles must be unique. icon replaces the step number in the row; duration shows as a small tag; visual is what the split variant shows for the step." },
        { name: "variant", type: "\"row\" | \"split\"", default: "\"row\"", description: "row: steps in a row from 768px (896px for 4), a timeline below. split: a vertical tab list beside a 4:3 visual from 896px, stacked below." },
        { name: "autoAdvance", type: "number (ms)", description: "Split: move to the next step after this long, with a progress bar on the active step and a Pause the tour button. Holds while the pointer or focus is on the section; stops once the user picks a step." },
        { name: "active / onActiveChange", type: "number / (index) => void", description: "Split: the active step, controlled." },
        { name: "action", type: "MarketingAction", description: "A link under the steps." },
        { name: "eyebrow / title / lead / align / spacing", type: "ReactNode / \"start\" | \"center\" / \"default\" | \"tight\"", default: "\"center\" / \"default\"", description: "The section heading and padding, as in the other marketing sections." },
      ],
    },
  ],
  handles: [
    "Joins the steps with a hairline that runs across on wide containers and down a rail on narrow ones.",
    "Gives the split list tab semantics: arrow keys, Home and End move and select, one tab stop.",
    "Brings in each step's visual with a short rise and fade, keyed by step.",
    "Never auto-advances offscreen, in a hidden tab or with reduced motion.",
  ],
  states: [
    { state: "Split, auto-advance", moves: "A bar fills under the active step, then the next step opens", timing: "autoAdvance, linear" },
    { state: "Pointer or focus on the section", moves: "The bar holds where it is", timing: "until it leaves" },
    { state: "Step picked", moves: "The tour stops; the picked step's visual rises in", timing: "280ms, ease out" },
    { state: "Reduced motion", moves: "No bar and no rise; steps change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "hero", title: "Hero", note: "The promise first, then how you get there." },
    { slug: "integrations-section", title: "Integrations Section", note: "Expand the Connect step into the full list." },
    { slug: "cta-section", title: "CTA Section", note: "Close with the ask once the steps are clear." },
  ],
  notes: [],
  whenToUse: ["Three or four steps that make the product feel easy to start.", "A short tour where each step deserves a picture (split)."],
  whenNotToUse: ["A feature list without an order: use [Feature Grid](/docs/feature-grid).", "In-product onboarding the user completes: use an onboarding checklist."],
};

export default meta;
