import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "content-table",
  title: "Content Table",
  description: "The posts list of a CMS. Search, filter chips with counts, and bulk Publish, Schedule and Archive that go through one async callback with a pending state and an error line. Controlled: you pass the posts and wire onBulk to your API.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Posts list",
    "CMS",
    "Editorial calendar",
    "Review queue"
  ],
  examples: [
    {
      title: "Content Table",
      controls: [
        "Fail the next bulk action",
        "Reset"
      ],
      registry: [
        "content-table"
      ],
    },
    {
      title: "Nothing yet and loading",
      controls: [],
      registry: [
        "content-table"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "content-table"
      ],
    }
  ],
  registry: [
    "content-table"
  ],
  props: [
    {
      rows: [
        {
          name: "posts",
          type: "Post[]",
          description: "The posts. A post has id, title, slug, status, author { name, avatar? }, tags, updatedAt and, when scheduled, scheduledAt (epoch ms)."
        },
        {
          name: "onBulk",
          type: "(action, ids, { at? }) => Promise | void",
          description: "Publish, schedule or archive. Return a promise: the button is pending until it settles, and a rejection shows its message under the table. Only posts the action applies to are sent."
        },
        {
          name: "onOpen",
          type: "(post) => void",
          description: "A row was clicked or opened with Enter."
        },
        {
          name: "onCreate",
          type: "() => void",
          description: "Shows New post in the toolbar and in the empty state."
        },
        {
          name: "loading",
          type: "boolean",
          default: "false",
          description: "Shows placeholder rows."
        },
        {
          name: "now",
          type: "number",
          description: "Fixes the clock the ages count from, for tests and screenshots."
        },
        {
          name: "empty",
          type: "ReactNode",
          description: "Replaces the state of a table with no posts."
        }
      ]
    }
  ],
  handles: [
    "Lists posts with their path, status (Draft, In review, Scheduled, Published, Archived), author, tags and last edit, sorted by the newest edit.",
    "Searches and filters through chips with counts: status, tag and author, all from the Data table.",
    "Offers Publish, Schedule and Archive on the selected posts. Posts a bulk action does not apply to (already live, archived) are skipped and counted, never silently changed.",
    "Runs each bulk action through one async callback. The button shows a pending state, the selection stays if it fails, and the error is written under the table.",
    "Fits its width without clipping: below 900px it drops Tags, below 700px Author, and on a phone it keeps only the title and status, with the author and the age as one muted line under the title and a short scheduled date. Draws the empty and loading states."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The rows paint as they are",
      timing: "none"
    },
    {
      state: "Select rows",
      moves: "The bulk bar rises in with the count",
      timing: "180ms, ease out"
    },
    {
      state: "Bulk action runs",
      moves: "The pressed button shows a spinner, the others stop taking clicks",
      timing: "none"
    },
    {
      state: "It succeeds",
      moves: "Statuses change on screen at once, the bar closes and one line says what happened",
      timing: "120ms, ease out"
    },
    {
      state: "It fails",
      moves: "Rows stay as they were, the selection stays, an error line appears",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The bar appears and goes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "data-table",
      title: "Data Table",
      note: "The table, search, filter chips, selection and bar underneath."
    },
    {
      slug: "post-editor",
      title: "Post Editor",
      note: "Opens from a row: pass onOpen."
    },
    {
      slug: "seo-panel",
      title: "SEO Panel",
      note: "Scores the post you open."
    }
  ],
  notes: [],
  whenToUse: [
    "The posts list of a CMS: status, author, tags and last edit, with filters and bulk publish, schedule and archive.",
    "Any list of records that move through states and are acted on in bulk."
  ],
  whenNotToUse: [
    "A plain data grid with no workflow: use [Data Table](/docs/data-table).",
    "Writing one post: use [Post Editor](/docs/post-editor)."
  ]
};

export default meta;
