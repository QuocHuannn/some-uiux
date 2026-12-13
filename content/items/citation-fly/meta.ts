import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "citation-fly",
  title: "Citation Fly",
  description: "An answer whose citations travel. Pick a numbered chip and a copy flies on an arc to its source, which lands with a small pop and a flash, so you see which card it means. Back, or Escape, flies it home and puts focus on the chip again.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "Link a claim to its source",
    "Short answers with sources beside them",
    "Onboarding and demos",
    "Make citations obvious"
  ],
  examples: [
    {
      title: "Citation Fly",
      controls: [
        "Reset"
      ],
      registry: [
        "citation-fly"
      ],
    }
  ],
  registry: [
    "citation-fly"
  ],
  props: [
    {
      rows: [
        {
          name: "textrequired",
          type: "string",
          default: "required",
          description: "The answer, with [1] or [1, 3] markers numbered in the order of sources. A number with no source stays text."
        },
        {
          name: "sourcesrequired",
          type: "FlySource[]",
          default: "required",
          description: "id, title, domain, and optionally url, quote and meta (a short line such as Updated 12 Nov)."
        },
        {
          name: "active / defaultActive",
          type: "number | null",
          default: "null",
          description: "The picked source, 1-based. Controlled when active is set."
        },
        {
          name: "onActiveChange",
          type: "(n | null) => void",
          description: "A chip, Back or Escape changed the pick."
        },
        {
          name: "sourcesLabel",
          type: "string",
          default: "\"Sources\"",
          description: "The heading over the cards."
        },
        {
          name: "Motion",
          type: "-",
          description: "The flight is travel across the component, 280 to 560ms by distance, ease in-out, lifting to 1.06 at most; the card lands with a 1.5% pop and the motion lib's flash. A new pick cancels a flight in the air. Reduced motion: no flight, the card is marked and focused at once."
        }
      ]
    }
  ],
  handles: [
    "Reads [1] and [1, 3] markers out of the answer text; a number with no source stays text.",
    "Marks and focuses the picked source at once, then flies a copy of the chip on an arc to the source's number.",
    "Lands the card with a small pop and a flash, and opens its full quote with a Back button.",
    "Flies home on Back or Escape and returns focus to the chip that opened it.",
    "Lays the sources beside the answer from 44rem of width and under it below; the arc bows sideways when it travels down.",
    "Cancels a flight still in the air when another chip is picked, so quick clicks never queue up."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing",
      timing: "none"
    },
    {
      state: "Chip picked",
      moves: "A copy of the chip flies to the source, faster for a short hop",
      timing: "560ms at most, ease in-out"
    },
    {
      state: "Card lands",
      moves: "A 1.5% pop with a small overshoot, then a background flash",
      timing: "280ms, ease out"
    },
    {
      state: "Back",
      moves: "The chip flies home and flashes",
      timing: "560ms at most, ease in-out"
    },
    {
      state: "Reduced motion",
      moves: "No flight; the card is marked and focused at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "citations",
      title: "Citations",
      note: "Inline previews with the matched passage, for many sources."
    },
    {
      slug: "ai-answer",
      title: "AI Answer",
      note: "A full answer with steps and follow-ups."
    }
  ],
  notes: [],
  whenToUse: [
    "Short answers with a few sources beside them, where seeing which card a number means is the point.",
    "Demos and onboarding where the link between a claim and its source should be obvious."
  ],
  whenNotToUse: [
    "Many citations with previews of the matched passage: use [Citations](/docs/citations).",
    "An answer wired to sentences and quotes: use [Grounded Answer](/docs/grounded-answer)."
  ]
};

export default meta;
