import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "blog-grid",
  title: "Blog Grid",
  description: "A blog index: a featured post and a grid of cards with cover, tags, title, excerpt, author, date and reading time. Tag chips filter it, and Load more or numbered pages page through it.",
  section: "Blocks",
  category: "Content",
  usedFor: [
    "Engineering blog index",
    "Release posts archive",
    "Tagged post lists",
    "Featured article"
  ],
  examples: [
    {
      "title": "Blog Grid",
      "controls": [],
      "registry": [
        "blog-grid"
      ],
    },
    {
      "title": "List layout",
      "controls": [],
      "registry": [
        "blog-grid"
      ],
    }
  ],
  registry: [
    "blog-grid"
  ],
  props: [
    {
      rows: [
        {
          name: "posts",
          type: "BlogPostSummary[]",
          description: "{ id, title, excerpt?, href?, tags?, author: { name, avatar? }, date, minutes?, cover?: { src?, alt?, hue? }, featured? }. Without src, the cover is a pattern in the given hue."
        },
        {
          name: "title / description",
          type: "ReactNode",
          description: "The header."
        },
        {
          name: "featured",
          type: "boolean",
          default: "true",
          description: "The featured (or first) post as a large card. Hidden while a tag is selected."
        },
        {
          name: "filter",
          type: "boolean",
          default: "true",
          description: "Tag chips with counts."
        },
        {
          name: "layout",
          type: "\"grid\" | \"list\"",
          default: "\"grid\"",
          description: "Grid: a featured card and cards. List: compact rows with a small cover, for archives."
        },
        {
          name: "pageSize / paging",
          type: "number / \"load-more\" | \"pagination\"",
          default: "6 / \"load-more\"",
          description: "How the grid pages."
        },
        {
          name: "onSelect",
          type: "(post) => void",
          description: "For cards without href, or to track clicks."
        },
        {
          name: "empty",
          type: "ReactNode",
          default: "built-in",
          description: "Shown when a tag has no posts."
        }
      ]
    }
  ],
  handles: [
    "Shows a large featured card, the first post or the one marked featured, above a grid of cards with cover, tags, title, excerpt, author, date and reading time.",
    "Builds tag chips from the posts with a count each, and hides the featured card while a tag filter is active.",
    "Pages the rest with a Load more button or numbered Pagination, set by paging and pageSize with a default of 6.",
    "Renders every card as a link when it has an href and as a button that calls onSelect when it does not.",
    "Switches layout to list for compact archive rows with a small cover that appears from 520px.",
    "Shows an empty state with a Show all posts button when a tag leaves nothing, and announces the filtered count for screen readers."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The cards paint as they are",
      timing: "none"
    },
    {
      state: "Card hover",
      moves: "The cover scales up slightly",
      timing: "280ms, ease out"
    },
    {
      state: "Tag filter",
      moves: "The list changes at once and the page resets to 1",
      timing: "none"
    },
    {
      state: "Load more",
      moves: "The next page of cards is added to the grid",
      timing: "none, at once"
    },
    {
      state: "Reduced motion",
      moves: "The cover stays still",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "toggle-group",
      title: "Toggle group",
      note: "Installed with it. The tag chips are pressed-state Toggles."
    },
    {
      slug: "pagination",
      title: "Pagination",
      note: "Installed with it. paging=\"pagination\" renders it under the grid."
    },
    {
      slug: "blog-post",
      title: "Blog post",
      note: "Pairs with it: PostCard from this block also renders the related posts there."
    }
  ],
  notes: [],
  whenToUse: [
    "A blog or news index with a featured post and filters by tag.",
    "Any card grid of articles: guides, case studies, release notes."
  ],
  whenNotToUse: [
    "One article's page: use [Blog Post](/docs/blog-post).",
    "Dated product updates: use [Changelog Feed](/docs/changelog-feed)."
  ]
};

export default meta;
