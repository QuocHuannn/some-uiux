import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "revision-history",
  title: "Revision History",
  description: "The saved versions of a post: who saved each one and when, a word by word comparison of any two, and a restore that asks first and can be undone. Controlled: you pass the revisions and an async restore, and the new current version back.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Content management",
    "Post editor",
    "Docs and wikis",
    "Undoing a bad save",
    "Reviewing who changed what"
  ],
  examples: [
    {
      title: "Revision History",
      controls: [
        "Compare with",
        "Previous Current",
        "Show autosaves Loading Fail the next restore",
        "Reset"
      ],
      registry: [
        "revision-history"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "revision-history"
      ],
    }
    ,{ title: "Your own diff and body", controls: ["Open Newest First"], registry: ["revision-history"] }
  ],
  registry: [
    "revision-history"
  ],
  props: [
    {
      rows: [
        {
          name: "revisions",
          type: "Revision[]",
          description: "The saved versions. A revision has id, createdAt, author, kind (manual or autosave), text, and optionally label (a name for a manual save) and title."
        },
        {
          name: "currentId",
          type: "string",
          default: "newest",
          description: "The version that is live. It shows a Current badge and cannot be restored."
        },
        {
          name: "onRestore",
          type: "(id) => void | Promise",
          description: "Restores a version. Called again with the previous current id when the person presses Undo. A rejection keeps the dialog open with the error. Without it the Restore button is hidden."
        },
        {
          name: "undoMs",
          type: "number",
          default: "8000",
          description: "How long the Undo bar stays."
        },
        {
          name: "base / defaultBase / onBaseChange",
          type: "\"previous\" | \"current\" | id",
          default: "\"previous\"",
          description: "What the selected version is compared with."
        },
        {
          name: "selectedId / defaultSelectedId / onSelectedChange",
          type: "string",
          default: "newest",
          description: "The version shown, controlled or not."
        },
        {
          name: "showAutosaves / defaultShowAutosaves / onShowAutosavesChange",
          type: "boolean",
          default: "false",
          description: "Whether autosaves are listed."
        },
        {
          name: "loading",
          type: "boolean",
          default: "false",
          description: "Shows skeleton rows."
        },
        {
          name: "renderDiff",
          type: "(base, target) => ReactNode",
          description: "Draws the comparison of a pair yourself, a diff from your server say. The built-in word diff of the body is then not computed; the title diff stays. base is the version compared with, target the selected one."
        },
        {
          name: "diffStats",
          type: "(base, target) => { added, removed }",
          description: "The word counts above the comparison, called once per pair. Without it, renderDiff shows no counts."
        },
        {
          name: "renderBody",
          type: "(revision) => ReactNode",
          default: "plain text",
          description: "Draws a version shown on its own (the first save), for example as rendered Markdown."
        },
        {
          name: "now",
          type: "number",
          description: "Fixes the clock for the day headings, for tests and screenshots."
        }
      ]
    }
  ],
  handles: [
    "Lists the saved versions of a document grouped by day, with who saved each one, the time, and whether it was a manual save or an autosave.",
    "Hides autosaves until asked, but never hides the version the person is looking at or the current one.",
    "Compares the selected version with the one before it, the current one or any other, as a word diff built with Prose Diff, with long unchanged stretches folded and a count of words added and removed.",
    "Restores a version only after a confirm that names it. The call is async: the dialog shows progress and keeps its error if the save fails.",
    "Offers Undo for a few seconds after a restore, which restores the version that was current before. A failed undo says so and keeps the bar.",
    "Stacks the list above the comparison on a narrow container and moves with the arrow keys."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The list and the diff paint as they are",
      timing: "none"
    },
    {
      state: "Hover",
      moves: "Row and button colour change",
      timing: "120ms, ease out"
    },
    {
      state: "Select a version",
      moves: "The comparison swaps at once",
      timing: "none"
    },
    {
      state: "Restore",
      moves: "A confirm dialog; the button shows a spinner while the call runs",
      timing: "180ms, ease out"
    },
    {
      state: "Restored",
      moves: "An Undo bar appears above the comparison and goes after the undo window",
      timing: "none"
    },
    {
      state: "Restore fails",
      moves: "The dialog stays with an error line and Restore again",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The dialog appears at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "prose-diff",
      title: "Prose Diff",
      note: "Draws the comparison."
    },
    {
      slug: "post-editor",
      title: "Post Editor",
      note: "Opens the history beside the draft."
    },
    {
      slug: "dialog",
      title: "Dialog",
      note: "Asks before a restore."
    }
  ],
  notes: [],
  whenToUse: [
    "The saved versions of a post or a page, with who saved each, a comparison of any two and a restore that can be undone.",
    "A review of what changed since the last published version."
  ],
  whenNotToUse: [
    "Showing one change inline in a draft.",
    "A diff of code: use [Inline Diff](/docs/diff)."
  ]
};

export default meta;
