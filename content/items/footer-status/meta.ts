import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "footer-status",
  title: "Footer Status",
  description: "A status pill that links to your status page, an optional 30-day uptime strip, and link columns.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "A service where reliability is part of the pitch",
    "A developer product with a public status page",
    "A footer that answers 'is it down?' before anyone asks"
  ],
  examples: [
    {
      title: "Footer Status",
      controls: [],
      registry: [
        "footer-status"
      ],
    }
  ],
  registry: [
    "footer-status"
  ],
  props: [
    {
      rows: [
        {
          name: "status",
          type: "{ state?, label?, detail?, href? }",
          description: "state: operational (default), degraded, outage. With href the pill is a link and lifts 1px on hover."
        },
        {
          name: "uptime",
          type: "UptimeDay[]",
          description: "Daily status, oldest first; thirty is the design. Left out, no strip."
        },
        {
          name: "uptimeLabel",
          type: "string",
          default: "Uptime",
          description: "Name of the strip."
        },
        {
          name: "columns",
          type: "FooterLinkColumn[]",
          description: "Two or three read best."
        },
        {
          name: "Motion",
          type: "-",
          description: "The dot is still when operational and pulses for degraded and outage. The pill lifts 1px in 120ms, ease-out."
        }
      ]
    }
  ],
  handles: [
    "Shows state as a coloured dot and words: operational, degraded or disruption.",
    "Keeps the dot still when all is well; only degraded and disruption pulse.",
    "Links the pill to your status page and lifts it 1px on hover.",
    "Draws an optional 30-day uptime strip from your data; the footer never fetches."
  ],
  states: [
    {
      state: "Operational",
      moves: "Green still dot",
      timing: "none"
    },
    {
      state: "Degraded or disruption",
      moves: "The dot pulses",
      timing: "ping, while it lasts"
    },
    {
      state: "Pill hover",
      moves: "Lifts 1px, fills",
      timing: "120ms, ease-out"
    },
    {
      state: "Reduced motion",
      moves: "The dot is still",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "uptime-bar",
      title: "Uptime bar",
      note: "The 30-day strip."
    },
    {
      slug: "status-dot",
      title: "Status dot",
      note: "The pill's dot."
    },
    {
      slug: "site-footer",
      title: "Site footer",
      note: "The app-style footer with accordions and a theme switch."
    }
  ],
  notes: [],
  whenToUse: [
    "A service where reliability is part of the pitch.",
    "A developer product with a public status page."
  ],
  whenNotToUse: [
    "A site with no status page to link to: a pill that goes nowhere is noise: use [Footer Minimal](/docs/footer-minimal)."
  ]
};

export default meta;
