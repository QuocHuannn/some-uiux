import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "description-list",
  title: "Description List",
  description: "Label and value pairs for record details: beside or above each other, one or two columns, or a compact summary. Copy, row actions, inline edit and empty values marked.",
  section: "Components",
  category: "Data display",
  usedFor: ["Run, trace and request details", "Agent and workspace settings you edit in place", "Customer, invoice and plan summaries", "IDs and keys people copy"],
  examples: [
    { title: "Description List", controls: ["Layout", "Columns · Stacked · Inline", "Columns", "One · Two", "Style", "Card · Divided · Striped · Plain"], registry: ["description-list"] },
    { title: "Edit in place", controls: [], registry: ["description-list"] },
    { title: "Compact summary", controls: [], registry: ["description-list"] }
  ],
  registry: ["description-list"],
  props: [
    {
      rows: [
        { name: "items", type: "DescriptionItem[]", description: "{ label, value?, hint?, copy?, action?, edit?, mono?, wide?, id? }." },
        { name: "layout", type: "\"columns\" | \"stacked\" | \"inline\"", default: "\"columns\"", description: "Label beside the value (above it under 30rem of container width), label above value, or label left and value right." },
        { name: "columns", type: "1 | 2", default: "1", description: "Two columns of pairs from 36rem of container width up." },
        { name: "variant", type: "\"divided\" | \"striped\" | \"card\" | \"plain\"", default: "\"divided\"", description: "Hairlines between pairs, alternating rows, a bordered card with the title in its header, or nothing." },
        { name: "title / description / headerAction", type: "ReactNode", description: "Heading, a muted line under it and a control beside it." },
        { name: "headingLevel", type: "2 | 3 | 4", default: "3", description: "Level of the title heading." },
        { name: "empty", type: "ReactNode", default: "\"Not set\"", description: "Shown in muted ink for a missing value." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "Side panels and cards, or a details page." }
      ]
    },
    {
      title: "DescriptionItem",
      rows: [
        { name: "copy", type: "boolean | string", description: "true copies the value (a string or number); a string copies that text, e.g. the full secret behind a masked value." },
        { name: "action", type: "ReactNode", description: "A trailing link or small button (\"Change\", \"Manage\")." },
        { name: "edit", type: "{ value, onSave, validate?, required?, placeholder?, multiline? }", description: "Edit in place with Editable: Enter saves, Escape restores, a message from validate keeps it open." },
        { name: "hint", type: "ReactNode", description: "A muted line under the value." },
        { name: "mono", type: "boolean", description: "Monospace value for IDs, keys and hashes; long ones break anywhere." },
        { name: "wide", type: "boolean", description: "Spans both columns in a two-column list." }
      ]
    }
  ],
  handles: [
    "Renders a real <dl> with a <div> per pair, so screen readers announce terms and their descriptions.",
    "Reflows by its own container's width (container queries), so the same list works in a page, a side panel and a card.",
    "Draws the hairlines per pair in two columns so the rows of both columns line up.",
    "Marks a missing value with the empty text and offers no copy button for it.",
    "Copies with a check that pops once and announces \"Copied <label>\".",
    "Breaks long IDs and URLs anywhere instead of overflowing on a phone."
  ],
  states: [
    { state: "First render", moves: "Everything in place", timing: "none" },
    { state: "Copied", moves: "The copy icon turns into a check that pops in, then back", timing: "180ms pop, 1.4s hold" },
    { state: "Editing", moves: "The value becomes a field in the same box (Editable)", timing: "none" },
    { state: "Reduced motion", moves: "The check appears without the pop", timing: "none" }
  ],
  worksWith: [
    { slug: "editable", title: "Editable", note: "Used by it: inline edit of a value." },
    { slug: "badge", title: "Badge", note: "Pairs with it: status values." },
    { slug: "card", title: "Card", note: "Alternative: free-form content rather than pairs." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Pairs are dt and dd inside a div, the grouping HTML allows in a dl. Copy buttons are named \"Copy <label>\" and a status region announces the copy. An edited value is a button named \"Edit <label>: <value>\" that turns into a labelled field; errors are tied to it with aria-describedby. Row actions should carry the label in their name (\"Change owner\"), since \"Change\" alone repeats down the list."
      ]
    }
  ],
  whenToUse: ["Showing the fields of one record: a run, a customer, a key, a setting."],
  whenNotToUse: ["Many records with the same fields: use a [Data table](/docs/data-table).", "A form people fill in from scratch: use [Input](/docs/input) fields."]
};

export default meta;
