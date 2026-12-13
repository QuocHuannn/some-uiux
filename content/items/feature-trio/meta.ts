import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "feature-trio",
  title: "Feature Trio",
  description: "Three quiet cards, each a bold sentence with a live product moment under it. The first spans both columns; they reveal once on scroll.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "A product page that shows three things the product does",
    "A landing section where each claim needs to be seen, not described",
    "A tour of a dashboard, one live moment at a time"
  ],
  examples: [
    {
      title: "Feature Trio",
      controls: [],
      registry: [
        "feature-trio"
      ],
    }
  ],
  registry: [
    "feature-trio"
  ],
  props: [
    {
      rows: [
        {
          name: "cards",
          type: "FeatureTrioCard[]",
          description: "{ mark?, lead, text?, visual }. The first card spans both columns on 640px and up. Three is the design."
        },
        {
          name: "visual",
          type: "ReactNode | (revealed: boolean) => ReactNode",
          description: "The live moment. A function gets false until the card has scrolled in, then true, to start a count once."
        },
        {
          name: "eyebrow / title / lead",
          type: "ReactNode",
          description: "An optional heading above the cards."
        },
        {
          name: "align",
          type: "start | center",
          default: "start",
          description: "Heading alignment."
        },
        {
          name: "Motion",
          type: "-",
          description: "A 6px rise and fade, 180ms ease-out, 40ms apart, once. Visible on the server and before JavaScript, and still under reduced motion."
        }
      ]
    }
  ],
  handles: [
    "Puts a hairline above each card, a small mono mark, one bold sentence that carries on in muted text, and a slot for the live moment.",
    "Spans the first card across both columns and stacks to one column under 640px.",
    "Reveals once as the section scrolls in: a 6px rise and a fade, 40ms apart, never replayed.",
    "Shows everything on the server and before JavaScript runs, and shows the final state under reduced motion.",
    "Tells a function visual when its card has scrolled in, so a count or a grow starts then."
  ],
  states: [
    {
      state: "Scrolling in",
      moves: "Each card rises 6px and fades in, 40ms apart",
      timing: "180ms, ease-out"
    },
    {
      state: "Already on screen at load",
      moves: "The cards are shown as they are",
      timing: "none"
    },
    {
      state: "No JavaScript",
      moves: "The cards are visible",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The cards are visible and still",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "agent-cursors",
      title: "Agent cursors",
      note: "The live moment in the first card."
    },
    {
      slug: "uptime-bar",
      title: "Uptime bar",
      note: "The monitoring moment, with a count that ticks up once."
    },
    {
      slug: "chat-composer",
      title: "Chat composer",
      note: "The prompt moment."
    },
    {
      slug: "feature-grid",
      title: "Feature grid",
      note: "For many small features instead of three live ones."
    }
  ],
  notes: [],
  whenToUse: [
    "Three claims that each need a live component to be believed: collaboration, monitoring, a prompt.",
    "A quiet product section between a hero and a call to action."
  ],
  whenNotToUse: [
    "Many small features: a grid reads faster: use [Feature Grid](/docs/feature-grid).",
    "One feature shown large beside its text: use [Feature Split](/docs/feature-split)."
  ]
};

export default meta;
