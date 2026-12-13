import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "editorial-desk",
  title: "Editorial Desk",
  description: "The home of a content team: four numbers, an AI row of things that need you with a one-click fix each, and the posts as a table, a board by status or a calendar of scheduled posts. Every fix, move and new time is a callback you own.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Content team home",
    "Editorial board",
    "Publishing calendar",
    "Quality queue for posts"
  ],
  examples: [
    {
      title: "Editorial Desk",
      controls: [
        "Fail the next fix",
        "Reset"
      ],
      registry: [
        "editorial-desk"
      ],
    }
  ],
  registry: [
    "editorial-desk"
  ],
  props: [
    {
      rows: [
        {
          name: "posts",
          type: "Post[]",
          description: "The posts. Besides the Content table fields, cover { src, alt? }, seo (0 to 100) and imagesMissingAlt feed the thumbnail, the ring and the numbers."
        },
        {
          name: "onFix",
          type: "(item, signal?) => Promise | void",
          description: "Fixes one item of the AI row. item has kind ('seo', 'alt' or 'stale'), postId, postTitle and detail. A rejection shows its message on the card. signal aborts when the desk unmounts."
        },
        {
          name: "previous",
          type: "Partial<DeskStats>",
          description: "Last week's four numbers. With them each number shows its change since."
        },
        {
          name: "onChange",
          type: "(id, patch) => Promise | void",
          description: "A board drop (status, scheduledAt) or a calendar drag (scheduledAt). The desk shows it at once and keeps it until posts answers."
        },
        {
          name: "onBulk",
          type: "(action, ids, { at? }) => Promise | void",
          description: "Bulk actions of the table view, as the Content table takes them."
        },
        {
          name: "onOpen / onCreate",
          type: "(post) => void / () => void",
          description: "Open a post from any view; New post in the toolbar."
        },
        {
          name: "view / defaultView / onViewChange",
          type: "'table' | 'board' | 'calendar'",
          default: "'table'",
          description: "The active view."
        },
        {
          name: "now",
          type: "number",
          description: "Fixes the clock for 'older than a week', the ages and the month the Calendar view opens on, for tests, screenshots and a desk given a fixed date."
        }
      ]
    }
  ],
  handles: [
    "Shows four numbers of the week: posts published, drafts older than seven days, the average SEO score and the pictures without alt text.",
    "Puts what needs the writer in an AI row: weak SEO, missing alt text, a draft nobody touched for a week. Each card shows what the AI already drafted (the alt text, the new title) with Apply, which runs your own async fix, and Review, which opens the post.",
    "Shows the same posts as a table with cover thumbnails and an SEO ring, as a board by status where a drop changes the status, or as a calendar where a drag moves the publish time.",
    "Shows a change at once and keeps it until your posts prop answers; a fix that fails keeps its card and says why.",
    "Never fetches and never edits your data: fixes, moves and new times are callbacks."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing moves; the numbers, the row and the table paint as they are",
      timing: "none"
    },
    {
      state: "Fix runs",
      moves: "The button shows a spinner and waits for your promise",
      timing: "none"
    },
    {
      state: "Fix succeeds",
      moves: "The card folds away and the count in the row goes down",
      timing: "180ms, ease out"
    },
    {
      state: "Fix fails",
      moves: "The card stays and an error line says why",
      timing: "none"
    },
    {
      state: "Switch view",
      moves: "The view swaps in place",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Everything changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "content-table",
      title: "Content Table",
      note: "The Table view."
    },
    {
      slug: "kanban-board",
      title: "Kanban Board",
      note: "The Board view."
    },
    {
      slug: "event-calendar",
      title: "Event Calendar",
      note: "The Calendar view."
    },
    {
      slug: "seo-panel",
      title: "SEO Panel",
      note: "Where the scores come from."
    },
    {
      slug: "post-editor",
      title: "Post Editor",
      note: "Opens from a row, a card or an event: pass onOpen."
    }
  ],
  notes: [],
  whenToUse: [
    "The first screen of a content team: what happened this week, what needs the writer, and the posts as a table, a board or a calendar.",
    "A place where AI proposes fixes and a person accepts them with one click."
  ],
  whenNotToUse: [
    "Only the posts list: use [Content Table](/docs/content-table).",
    "A task board for any work: use [Kanban Board](/docs/kanban-board)."
  ]
};

export default meta;
