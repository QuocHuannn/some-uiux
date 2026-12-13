import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "announcement-pill",
  title: "Announcement Pill",
  description: "The New line above a hero headline, with the story one hover away. The pill grows in place into a small changelog card with a title, two lines, an image or a short list and a link, and shrinks back when you leave. Click or Enter keeps it open, Esc closes it, and nothing on the page moves.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Launch above a hero",
    "Changelog teaser",
    "Release note",
    "Beta invite",
    "Docs home"
  ],
  examples: [
    {
      title: "Announcement Pill",
      controls: [
        "Card",
        "List Image",
        "Grows from",
        "Centre Start",
        "Hover preview Open"
      ],
      registry: [
        "announcement-pill"
      ],
    },
    {
      title: "From a changelog entry",
      controls: [],
      registry: [
        "announcement-pill"
      ],
    },
    {
      title: "Click only",
      controls: [],
      registry: [
        "announcement-pill"
      ],
    }
  ],
  registry: [
    "announcement-pill"
  ],
  props: [
    {
      rows: [
        {
          name: "text",
          type: "ReactNode",
          description: "The pill's line, e.g. Run replays are here. Keep it under about 40 characters."
        },
        {
          name: "label",
          type: "string",
          default: "\"New\"",
          description: "The word in the accent at the start of the pill, such as New, Beta or a version."
        },
        {
          name: "card",
          type: "{ title?, date?, description?, media?, items?, link? }",
          description: "What the card shows. description is cut at two lines, items at three. fromChangelogEntry(entry) builds it."
        },
        {
          name: "align",
          type: "\"center\" | \"start\"",
          default: "\"center\"",
          description: "Where the card grows from: the pill's centre (a centred hero) or its left edge."
        },
        {
          name: "open / defaultOpen / onOpenChange",
          type: "boolean / (open) => void",
          default: "false",
          description: "The card kept open. A hover or focus preview is not reported."
        },
        {
          name: "preview",
          type: "boolean",
          default: "true",
          description: "Show the card on hover and keyboard focus. Off: click or Enter only."
        },
        {
          name: "hoverDelay",
          type: "number",
          default: "200",
          description: "Pause before a hover preview, in ms, so a pointer passing over does not open it."
        },
        {
          name: "width",
          type: "number",
          default: "360",
          description: "Card width in px. It never gets wider than the screen less 48px."
        },
        {
          name: "fromChangelogEntry",
          type: "(entry, linkLabel?) => card",
          description: "Title, summary, date, media and the first link (or the entry's own page) of a changelog-feed entry."
        }
      ]
    }
  ],
  handles: [
    "Puts a New pill above a headline that grows in place into a small card: a date, a title, two lines, an image or three points and a link.",
    "Keeps the pill where it is as the card's top row, so it reads as one surface growing; the hero under it never moves.",
    "Shows a preview on hover after a short pause, or when the pill gets keyboard focus, and drops it when the pointer or focus leaves.",
    "Keeps the card open on click or Enter, with a close button; Esc and a click outside close it and focus goes back to the pill.",
    "Takes a changelog-feed entry as it is, through fromChangelogEntry.",
    "Fits a phone: the card is never wider than the screen less 48px."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. A card that starts open paints open",
      timing: "none"
    },
    {
      state: "Open",
      moves: "The card's surface fades in and its body folds open down from the pill",
      timing: "180ms fold, 120ms fade, ease out"
    },
    {
      state: "Close",
      moves: "The card fades out",
      timing: "120ms, ease out"
    },
    {
      state: "Chevron",
      moves: "Turns a quarter while the card is shown",
      timing: "180ms, ease out"
    },
    {
      state: "Hover on the pill",
      moves: "The fill darkens a step",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The card appears and goes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "hero",
      title: "Hero",
      note: "Pass the pill as the hero's eyebrow."
    },
    {
      slug: "changelog-feed",
      title: "Changelog Feed",
      note: "The entry the card links to, with fromChangelogEntry."
    },
    {
      slug: "announcement-bar",
      title: "Announcement Bar",
      note: "A notice for the whole site, above the header."
    }
  ],
  notes: [],
  whenToUse: [
    "A launch or a new feature above a hero headline, with a short card that explains it without leaving the page.",
    "A teaser that links a landing page to the matching changelog entry."
  ],
  whenNotToUse: [
    "A notice for every page, above the header: use [Announcement Bar](/docs/announcement-bar).",
    "The full list of releases: use [Changelog Feed](/docs/changelog-feed).",
    "A message about one action, like Saved: use [Toast](/docs/toast)."
  ]
};

export default meta;
