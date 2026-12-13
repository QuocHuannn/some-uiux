import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "changelog-timeline",
  title: "Changelog Timeline",
  description: "A changelog for a long history: entries grouped by month under sticky headers, a month rail that follows the scroll, type filters with counts, details that open in place and a copyable link to every entry.",
  section: "Blocks",
  category: "Content",
  usedFor: [],
  examples: [
    {
      title: "Changelog Timeline",
      controls: [
        "Details open",
        "Many at once One at a time",
        "Filter chips Latest line"
      ],
      registry: [
        "changelog-timeline"
      ],
    }
  ],
  registry: [
    "changelog-timeline"
  ],
  props: [
    {
      rows: [
        {
          name: "entries",
          type: "ChangelogEntry[]",
          description: "Newest first, the same shape as Changelog Feed: { id, version?, date, title, tags, summary?, blocks? | body?, media?, links?, note?, badge? }. An entry with blocks, body, media, links or a note gets a Details button."
        },
        {
          name: "title / description / latest",
          type: "ReactNode / ReactNode / boolean",
          default: "\"Changelog\" / - / true",
          description: "The header. latest adds \"Latest: v2.4.0, November 12, 2026\" from the first entry."
        },
        {
          name: "actions",
          type: "ReactNode",
          description: "The header's end: a Subscribe button or form."
        },
        {
          name: "filter",
          type: "boolean",
          default: "true",
          description: "Type chips with counts (aria-pressed). Several can be on at once; none on shows everything. A Clear button and an empty state appear when the filters hide every entry."
        },
        {
          name: "expand / defaultOpen",
          type: "\"one\" | \"many\" / string[]",
          default: "\"many\" / []",
          description: "How Details behave: independent, or opening one closes the others. defaultOpen lists the ids open at first."
        },
        {
          name: "stickyTop / scrollRoot",
          type: "number / HTMLElement | null",
          default: "0 / window",
          description: "Height in px of a sticky header above the page, so the month bar sits under it. Pass the element when the timeline scrolls inside a box."
        },
        {
          name: "locale",
          type: "string",
          default: "\"en-US\"",
          description: "Dates and month names. Months are grouped in UTC, so the server and the browser agree."
        },
        {
          name: "Deep links",
          type: "#id",
          description: "Each entry has a Copy link button that copies the page URL with #id. Opening such a URL clears the filters, opens the entry and scrolls to it."
        },
        {
          name: "Months",
          type: "container query",
          description: "From 720px wide a rail lists the months with counts and marks the current one. Below that a sticky bar shows the current month with a select to jump."
        },
        {
          name: "Motion",
          type: "prefers-reduced-motion",
          description: "The expand animation and smooth scrolling turn off."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A long changelog people move around in: months with a rail that follows the scroll, filters with counts, details that open in place.",
    "Sharing one entry: each has a link that opens it."
  ],
  whenNotToUse: [
    "A short list of releases, an RSS link or a What's new popover: use [Changelog Feed](/docs/changelog-feed).",
    "Long announcements with a story to tell: use [Blog Post](/docs/blog-post)."
  ]
};

export default meta;
