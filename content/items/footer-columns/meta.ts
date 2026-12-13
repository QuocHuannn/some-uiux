import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "footer-columns",
  title: "Footer Columns",
  description: "Brand, blurb and the Newsletter sign-up on one side, link columns that stay two across on a phone on the other.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "A product site with a sign-up and a handful of link groups",
    "A footer that must work well on a phone without accordions",
    "A marketing page that also collects emails"
  ],
  examples: [
    {
      title: "Footer Columns",
      controls: [],
      registry: [
        "footer-columns"
      ],
    }
  ],
  registry: [
    "footer-columns"
  ],
  props: [
    {
      rows: [
        {
          name: "columns",
          type: "FooterLinkColumn[]",
          description: "{ title, links }. Two to four read best."
        },
        {
          name: "newsletter",
          type: "{ onSubscribe, title?, text?, placeholder?, submitLabel?, note?, successText? }",
          description: "Passed to the Newsletter block. Resolve for the thank-you; throw or return a message for an error. Left out, no form."
        },
        {
          name: "socials / legal",
          type: "FooterLinkItem[]",
          default: "[]",
          description: "Text links."
        },
        {
          name: "brand / blurb",
          type: "ReactNode",
          description: "The mark or name, and one or two sentences."
        },
        {
          name: "Motion",
          type: "-",
          description: "Links fade colour in 120ms, ease-out. The form follows the Newsletter block."
        }
      ]
    }
  ],
  handles: [
    "Uses the Newsletter block as its sign-up: address check, busy, error and a thank-you in the same space.",
    "Puts link columns two across on a phone, three or four from 640px.",
    "Shows social links as words, never platform marks; pass an icon of your own if you want one.",
    "Stacks the legal row with the links first on a phone."
  ],
  states: [
    {
      state: "Submit",
      moves: "Busy, then a thank-you in the same space",
      timing: "none"
    },
    {
      state: "Invalid address",
      moves: "Message under the field, no layout jump",
      timing: "none"
    },
    {
      state: "Link hover",
      moves: "Colour fades to the foreground",
      timing: "120ms, ease-out"
    }
  ],
  worksWith: [
    {
      slug: "newsletter",
      title: "Newsletter",
      note: "The sign-up in Footer columns."
    },
    {
      slug: "site-footer",
      title: "Site footer",
      note: "The app-style footer with accordions and a theme switch."
    }
  ],
  notes: [],
  whenToUse: [
    "A product site with a sign-up and a few groups of links.",
    "A footer that must stay short and readable on a phone without accordions."
  ],
  whenNotToUse: [
    "Many link groups that need folding on a phone: use [Site Footer](/docs/site-footer)."
  ]
};

export default meta;
