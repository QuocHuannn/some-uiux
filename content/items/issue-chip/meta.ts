import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "issue-chip",
  title: "Issue Chip",
  description: "A compact chip for the issue a line turned into: status ring, id and title at the end of a row. Rows that have no issue yet get a quiet Create issue button that only appears when the row is hovered, focused or holds the caret.",
  section: "Components",
  category: "Data display",
  usedFor: ["Follow-up lists", "Checklist rows", "Comment references", "Table cells"],
  examples: [
    {
      title: "Issue Chip",
      controls: ["Size", "24px 20px", "Titles"],
      registry: ["issue-chip"],
    },
    {
      title: "Every status",
      controls: [],
      registry: ["issue-chip"],
    }
  ],
  registry: ["issue-chip"],
  props: [
    {
      rows: [
        {
          name: "issue",
          type: "{ id, title?, status?, statusLabel?, icon?, assignee? } | null",
          description: "The linked issue. Leave it out (or pass null) to show the Create action instead, or nothing when there is no onCreate."
        },
        {
          name: "onOpen / href",
          type: "(e) => void / string",
          description: "What a click does. With href the chip renders as a link; with neither it is a plain labelled group."
        },
        {
          name: "showTitle",
          type: "boolean",
          default: "true",
          description: "Shows the title after the id, cut with an ellipsis when the row is narrow."
        },
        {
          name: "showAssignee",
          type: "boolean",
          default: "false",
          description: "Prints the assignee after the title. Screen readers hear it in either case."
        },
        {
          name: "onCreate / createLabel",
          type: "() => void / string",
          default: "- / \"Create issue\"",
          description: "Turns an empty row into a Create action, and the words on it."
        },
        {
          name: "shortcut",
          type: "string",
          description: "A key hint inside the Create action, split on spaces into keys (\"⌘ Enter\"). Hidden on small screens."
        },
        {
          name: "active",
          type: "boolean",
          description: "Forces the Create action on or off, for a row that has the caret. Left out, hovering the parent or a data-issue-row ancestor, or focusing the button, reveals it."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "20 or 24px tall."
        },
        {
          name: "IssueStatusGlyph",
          type: "{ status, label? }",
          description: "Just the status ring. Decorative unless you give it a label."
        }
      ]
    }
  ],
  handles: [
    "Squeezes an issue into one small chip: status ring, id and a title that truncates to fit the row.",
    "Opens the issue on click or acts as a link, and is announced as id, title, status and assignee in one name.",
    "Becomes a Create issue button on rows without an issue, kept out of sight until the row is hovered or focused.",
    "Shows a keyboard hint such as ⌘ Enter on the Create button, dropped on phones.",
    "Stays out of the caret's way in a rich editor: it is not editable and sits after the row's text."
  ],
  states: [
    { state: "First render", moves: "Nothing", timing: "none" },
    { state: "Row hovered or focused", moves: "The Create button fades in", timing: "120ms ease out" },
    { state: "Chip hovered", moves: "The fill darkens one step", timing: "120ms ease out" },
    { state: "Touch screen", moves: "The Create button is always visible", timing: "none" },
    { state: "Reduced motion", moves: "Appears at once", timing: "0ms" }
  ],
  worksWith: [
    { slug: "pill-picker", title: "Pill Picker", note: "Uses the same status rings for its status options." },
    { slug: "related-links", title: "Related Links", note: "Rows in its groups carry the same status glyph." }
  ],
  notes: [],
  whenToUse: [
    "Showing which issue a to-do or meeting follow-up became, with a way to create one when it has none.",
    "A small issue reference inside a comment, a list row or a table cell."
  ],
  whenNotToUse: [
    "A status with no issue behind it: use [Status Dot](/docs/status-dot).",
    "A label people can remove: use [Tag](/docs/tag)."
  ]
};

export default meta;
