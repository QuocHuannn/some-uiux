import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "consequences",
  title: "Consequences",
  description:
    "The list that goes inside a confirmation: what the action removes or changes, each line with a count or a before → after, the names of what is affected (the first few, then \"and N more\" that expands), and an optional list of what stays. Counts and names read as sentences to screen readers, and a destructive tone tints the card without lowering contrast.",
  section: "Blocks",
  category: "Safeguards",
  usedFor: ["Delete project, workspace or account confirmations", "Plan downgrades and permission changes", "Any confirm dialog that should say exactly what happens"],
  examples: [
    { title: "Consequences", controls: [], registry: ["consequences"] },
    { title: "Plan change", controls: [], registry: ["consequences"] },
  ],
  registry: ["consequences"],
  props: [
    {
      title: "Consequences",
      rows: [
        { name: "subject / subjectDescription", type: "ReactNode", description: "What the action applies to, with a short line of context." },
        { name: "title", type: "ReactNode", description: "Heading over the list (\"Deleting this project removes\"); it names the list." },
        { name: "items", type: "Consequence[]", default: "required", description: "label, count or from/to, names, icon, description." },
        { name: "kept", type: "Consequence[]", description: "What the action leaves alone, under a Stays heading." },
        { name: "tone", type: "\"neutral\" | \"destructive\"", default: "\"neutral\"", description: "Destructive tints the border, title and icons red." },
        { name: "limit / locale / messages", type: "number / string / Partial<ConsequencesMessages>", default: "3 / \"en-US\" / -", description: "Names before folding, number format, every string." },
      ],
    },
  ],
  handles: [
    "Each row says how many or what changes, never a bare label; a count smaller than the names given is raised to the names' total.",
    "Long name lists fold after `limit` behind \"and N more\"; the toggle stays where it is and keeps focus. Names you do not list are added to the count (\"and 12 more\").",
    "Screen readers hear one sentence per row: \"Seats, from 10 to 3\", \"Shared links, 5: Client review, …\".",
    "A Stays section shows what is left alone, so a reader sees both sides of the action.",
  ],
  states: [{ state: "Expand names", moves: "The rest of the names appear in place", timing: "none" }],
  worksWith: [
    { slug: "two-step-button", title: "Two Step Button", note: "The confirm button under the list." },
    { slug: "bulk-scope-confirm", title: "Bulk Scope Confirm", note: "When the count itself can change before confirming." },
    { slug: "dialog", title: "Dialog", note: "The usual home for the list." },
  ],
  notes: [{ title: "Counts come from you", paragraphs: ["The list shows what you pass. Count on the server at the moment the dialog opens, and if the set can change before Confirm, re-check it when the action runs."] }],
  whenToUse: ["Inside any confirmation for an action with more than one effect."],
  whenNotToUse: ["A bulk action on a selection that can grow: use [Bulk Scope Confirm](/docs/bulk-scope-confirm), which locks when the count drifts."],
};

export default meta;
