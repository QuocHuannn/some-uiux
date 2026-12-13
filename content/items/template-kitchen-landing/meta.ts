import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-kitchen-landing",
  title: "Cooking App Landing",
  description: "A warm landing page for a cooking app that plans dinner from what is already in the fridge, light or dark. Tap the ingredients set into the headline and tonight's plan changes; phones fan in and pin while the plan, the prep list and the cooking timers go by; a rail of kinds of evening answers on a chat phone; only the missing items go on an order you can trim; widgets ride past to pin on the home screen; a held button says the next step; and the price follows how many plates. Leaf shadows and a wooden table, drawn in code.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "A launch page for a cooking, recipe or meal-planning app",
    "An interactive headline that changes the product shown under it",
    "A scroll-pinned phone walkthrough of a flow",
    "A small agent order waiting for a yes",
    "A brand-swappable template in light and dark",
  ],
  examples: [
    {
      title: "Cooking App Landing",
      controls: [],
      registry: ["template-kitchen-landing"],
    },
  ],
  registry: ["template-kitchen-landing"],
  props: [
    {
      rows: [
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page. The wood and the leaf shadow darken with it." },
        { name: "brand", type: "string", default: "\"Simmer\"", description: "Name in the header, the chat, the order, the closing and the footer." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "CONFIG", type: "kitchen-landing.tsx", description: "Every word, the headline's ingredient tiles, the fridge, the recipes (needs, uses, what to buy, prep and timed cook steps), the week, the kinds of evening, the price tiers and the closing words, at the top of the file." },
        { name: "planFor, orderFor, clockAfter, mmss, euro", type: "kitchen-landing-utils.ts", description: "Tonight's recipe from what was tapped, the order for what is missing, the clock a plan is ready at, a timer as mm:ss and euros." },
      ],
    },
  ],
  handles: [
    "Lays out a whole page in one component: header, the fridge headline with a phone on a wooden table, the pinned Plan / Prep / Cook phones, kinds of evening, the missing items, the home-screen widgets, say next, the price and a wooden closing footer.",
    "Re-plans from the headline: each ingredient tile is a toggle, and the recipe it picks runs through the hero card, the pinned phones, the order, the widgets, the spoken steps and the closing line.",
    "Ticks prep off on the phone, answers the question each kind of evening asks back, trims the order line by line before Order or Skip, and pins widgets to the home screen as they ride past.",
    "Says the next step while the button is held (pointer, Space or Enter) and starts that step's timer.",
    "Draws its own imagery: ingredients and the wood grain are SVG, the leaf shadow is the kit's Leaf Shadow background.",
  ],
  states: [
    { state: "First render", moves: "The plan, the phones and the widgets are drawn and nothing plays", timing: "none" },
    { state: "Tap an ingredient", moves: "The tile pops and the plan's name and card rise in", timing: "260ms, then 280ms ease-out" },
    { state: "Scroll through tonight", moves: "Side phones close into one, which pins while its screen and the copy change per step", timing: "follows the scroll" },
    { state: "Kinds of evening, widgets, closing words", moves: "The rail steps every 5.2 seconds, the widgets drift past, the closing word swaps, each with a pause or only in view", timing: "steady" },
    { state: "Reduced motion or ?still=1", moves: "Leaves hold, the rail, the widgets and the closing words stop, timers show without counting", timing: "0ms" },
  ],
  worksWith: [
    { slug: "phone-scroll-story", title: "Phone Scroll Story", note: "Installed with it. The pinned Plan / Prep / Cook phones." },
    { slug: "use-case-rail", title: "Use Case Rail", note: "Installed with it. Kinds of evening, with a Pause button." },
    { slug: "marquee", title: "Marquee", note: "Installed with it. The widgets riding past." },
    { slug: "leaf-shadow", title: "Leaf Shadow", note: "Installed with it. The dappled light on the hero wall." },
  ],
  notes: [],
  whenToUse: [
    "A launch page for a consumer app where the visitor's own input (what is in the fridge) should change what the page shows straight away.",
    "A warm, editorial page that walks a phone flow step by step on scroll.",
  ],
  whenNotToUse: [
    "A phone app for business numbers and agents: use [Phone App Landing](/docs/template-pocket-landing).",
    "A generative image studio: use [Studio Landing](/docs/template-studio-landing).",
  ],
};

export default meta;
