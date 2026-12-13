import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "footer-minimal",
  title: "Footer Minimal",
  description: "One line: the brand, a few links and the copyright. A centred stack on a phone.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "A one-page site that ends at a call to action",
    "A waitlist or launch page",
    "A product whose links all live in the header"
  ],
  examples: [
    {
      title: "Footer Minimal",
      controls: [],
      registry: [
        "footer-minimal"
      ],
    }
  ],
  registry: [
    "footer-minimal"
  ],
  props: [
    {
      rows: [
        {
          name: "brand",
          type: "ReactNode",
          description: "The mark or name, linked to brandHref."
        },
        {
          name: "links",
          type: "FooterLinkItem[]",
          default: "[]",
          description: "Any number; they wrap."
        },
        {
          name: "copyright",
          type: "ReactNode",
          description: "Right on one row, last when stacked."
        },
        {
          name: "Motion",
          type: "-",
          description: "Links fade colour in 120ms, ease-out."
        }
      ]
    }
  ],
  handles: [
    "Sits on one row from 768px, brand left and copyright right.",
    "Centres into a stack on a phone with 40px tap rows.",
    "Takes any number of links; they wrap."
  ],
  states: [
    {
      state: "Link hover",
      moves: "Colour fades to the foreground",
      timing: "120ms, ease-out"
    },
    {
      state: "Reduced motion",
      moves: "Nothing moves in this block",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "cta-section",
      title: "CTA section",
      note: "The ask above it."
    },
    {
      slug: "site-footer",
      title: "Site footer",
      note: "The app-style footer with accordions and a theme switch."
    }
  ],
  notes: [],
  whenToUse: [
    "A one-page site or a launch page that ends at a call to action.",
    "A product whose links all live in the header."
  ],
  whenNotToUse: [
    "A site with many pages to link: give them columns: use [Footer Columns](/docs/footer-columns)."
  ]
};

export default meta;
