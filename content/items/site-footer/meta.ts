import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "site-footer",
  title: "Site Footer",
  description: "Brand and blurb, link columns, a newsletter form, socials, a status line, a theme switch and the legal row. Columns fold into accordions on phones.",
  section: "Blocks",
  category: "Layout",
  usedFor: [
    "Marketing site footer",
    "Docs footer links",
    "Status line in footer",
    "Newsletter sign-up"
  ],
  examples: [
    {
      title: "Site footer",
      controls: [],
      registry: ["site-footer"],
    }
  ],
  registry: [
    "site-footer"
  ],
  props: [
    {
      rows: [
        {
          name: "brand / blurb",
          type: "ReactNode",
          description: "Top left, above the newsletter."
        },
        {
          name: "columns",
          type: "{ title, links }[]",
          description: "3 to 5 columns from 640px; accordions below."
        },
        {
          name: "newsletter",
          type: "{ onSubscribe, title?, description?, placeholder?, button?, thanks? }",
          description: "Checks the address shape, shows a spinner while onSubscribe runs, then the thanks line; a thrown message shows under the field."
        },
        {
          name: "socials",
          type: "{ href, kind?, label?, icon? }[]",
          default: "[]",
          description: "Icon links opened in a new tab. kind is optional: the platform (Discord, X, GitHub, LinkedIn, YouTube and more) is detected from the URL and names the link. kind, label and icon override."
        },
        {
          name: "status",
          type: "{ state?: \"operational\" | \"degraded\" | \"outage\", label?, href? }",
          description: "A dot and a line such as All systems normal, linked to your status page."
        },
        {
          name: "theme",
          type: "{ value: \"light\" | \"dark\" | \"system\", onChange }",
          description: "A Segmented Control."
        },
        {
          name: "copyright / legal",
          type: "ReactNode / NavLink[]",
          description: "The bottom row."
        },
        {
          name: "onNavigate",
          type: "(href, event) => void",
          description: "Every internal link click."
        },
        {
          name: "variant",
          type: "\"default\" | \"wave\"",
          default: "\"default\"",
          description: "\"wave\": a Dither Wave band rises into the footer colour at the top, and the closing line, columns, legal row and theme switch sit on that colour below in white (the accent by default, shaded until white text passes AA; buttons invert). It stays coloured in light and dark."
        },
        {
          name: "closing",
          type: "{ title, description?, actions? }",
          description: "The wave variant's closing line: a headline, an optional line under it and up to two actions."
        },
        {
          name: "wave",
          type: "DitherWaveProps & { height? }",
          description: "The wave band: any Dither Wave prop (cell, level, amplitude, grain, speed). color is the footer's colour (default \"primary\"); height is the band in px (176 on a phone, growing to 360)."
        }
      ]
    }
  ],
  handles: [
    "Sets the brand and a blurb on the left and 3 to 5 link columns on the right, with the grid adapting to the number of columns.",
    "Folds the columns into multiple-open accordions below 640px, with taller rows for touch.",
    "Includes a newsletter mini-form: onSubscribe resolves to show the thanks line and a thrown message shows as an alert under the field.",
    "Checks the address with looksLikeEmail before calling onSubscribe, and keeps a reserved line for the error so the layout does not jump.",
    "Shows a status line from operational, degraded or outage with a still coloured dot, optionally linked to your status page.",
    "Detects the platform of each social link from its URL, adds a Light, Dark or System switch through theme, and ends with a copyright and a legal row."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The footer paints as it is",
      timing: "none"
    },
    {
      state: "Link hover or focus",
      moves: "The link colour changes",
      timing: "120ms, ease out"
    },
    {
      state: "Column accordion on a phone",
      moves: "The column's links open or close",
      timing: "180ms, ease out"
    },
    {
      state: "Subscribing",
      moves: "The button shows its loading state",
      timing: "none"
    },
    {
      state: "Subscribed or failed",
      moves: "The form is replaced by the thanks line, or the error appears in the reserved line",
      timing: "none, at once"
    },
    {
      state: "Status dot",
      moves: "The dot stays still for every state",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The accordion opens at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "segmented-control",
      title: "Segmented control",
      note: "Installed with it. The theme prop renders it as the Light, Dark and System switch."
    },
    {
      slug: "accordion",
      title: "Accordion",
      note: "Installed with it. Each link column becomes an item on small screens."
    },
    {
      slug: "newsletter",
      title: "Newsletter",
      note: "Pairs with it: use the full block on a page and keep the footer's mini-form for the quiet ask."
    }
  ],
  notes: [],
  whenToUse: [
    "The bottom of a marketing site: link columns, a newsletter sign-up, socials, a status line and the legal row.",
    "Docs and product sites that need the same links on phones without a long scroll: columns fold into accordions."
  ],
  whenNotToUse: [
    "Footers inside app screens: keep those to a line of help links."
  ]
};

export default meta;
