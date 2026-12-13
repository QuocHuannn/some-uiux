import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "footer-wordmark",
  title: "Footer Wordmark",
  description: "The brand word as wide as the page, cropped at the bottom and fading out, above a quiet row of links and the legal line.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "The end of a landing page that wants a confident last impression",
    "A brand with a short, strong name",
    "A marketing site where the footer is part of the design"
  ],
  examples: [
    {
      title: "Footer Wordmark",
      controls: [],
      registry: [
        "footer-wordmark"
      ],
    }
  ],
  registry: [
    "footer-wordmark"
  ],
  props: [
    {
      rows: [
        {
          name: "word",
          type: "string",
          description: "The word set huge. Three to eight letters work best."
        },
        {
          name: "tagline",
          type: "ReactNode",
          description: "A short line left of the links."
        },
        {
          name: "links / socials / legal",
          type: "FooterLinkItem[]",
          default: "[]",
          description: "{ label, href, external?, icon? }. Socials are words; pass an icon of your own if you want a mark."
        },
        {
          name: "fill",
          type: "number",
          default: "1",
          description: "Share of the container width the word takes."
        },
        {
          name: "crop",
          type: "number",
          default: "0.14",
          description: "How far below the clip edge the baseline sits, in em. Measured from the real baseline, so the foot of an L or the bowl of an e is cut cleanly in any font."
        },
        {
          name: "Motion",
          type: "-",
          description: "Links fade colour in 120ms, ease-out. Nothing else moves."
        }
      ]
    }
  ],
  handles: [
    "Sets the word as wide as its container from the width and the length of the word, in CSS, with no resize listener.",
    "Crops it at the bottom edge and fades it out, so it reads as an edge and not as text to read.",
    "Hides the word from screen readers; the links and legal row carry the content.",
    "Keeps the link row two across on a phone, with no sideways scroll."
  ],
  states: [
    {
      state: "Link hover",
      moves: "Colour fades to the foreground",
      timing: "120ms, ease-out"
    },
    {
      state: "Resize",
      moves: "The word rescales with the container",
      timing: "none"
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
      note: "The ask just above the footer."
    },
    {
      slug: "site-footer",
      title: "Site footer",
      note: "The app-style footer with accordions and a theme switch."
    }
  ],
  notes: [],
  whenToUse: [
    "The end of a landing page with a short, strong brand name.",
    "A marketing site where the footer is part of the look."
  ],
  whenNotToUse: [
    "A long company name: it shrinks until it stops reading as a mark.",
    "An app screen: keep those to a line of help links: use [Footer Minimal](/docs/footer-minimal)."
  ]
};

export default meta;
