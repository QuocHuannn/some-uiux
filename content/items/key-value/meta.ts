import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "key-value",
  title: "Key Value",
  description: "Rows of keys and values for environment variables, request headers or metadata. Add and remove from the keyboard, paste a .env block to fill many rows, flag duplicates and your own checks, mask secrets, and switch to editing it all as text.",
  section: "Components",
  category: "Forms",
  usedFor: ["Environment variables for an agent, a sandbox or a deploy", "Headers sent with a webhook or a tool call", "Metadata and labels on a run, a dataset or a document", "Query parameters or template variables"],
  examples: [{ title: "Key Value", controls: [], registry: ["key-value"] }],
  registry: ["key-value"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "{ key, value }[]", default: "one empty row", description: "The pairs, in order. Empty rows are kept." },
        { name: "keyLabel / valueLabel", type: "string", default: "\"Key\" / \"Value\"", description: "Column headers, also used in each field's name (\"Key 2\", \"Value for MODEL\")." },
        { name: "keyPlaceholder / valuePlaceholder / addLabel", type: "string", default: "\"KEY\" / \"value\" / \"Add row\"", description: "Field placeholders and the add button's text." },
        { name: "minItems / maxItems", type: "number", default: "0 / none", description: "Remove turns off at min; add and paste stop at max, with \"3 of 12\" beside the button." },
        { name: "allowDuplicateKeys", type: "boolean", default: "false", description: "Duplicates are flagged \"Duplicate key\" at once unless allowed." },
        { name: "validateKey / validateValue", type: "(…) => string | null", description: "Your checks; a message flags the field once it has been left." },
        { name: "formatKey", type: "(key) => string", description: "Rewrites keys as typed and pasted. envKey (exported) makes UPPER_SNAKE names." },
        { name: "sensitive", type: "boolean | (key) => boolean", default: "false", description: "Masks the value with a show/hide toggle per row, for all rows or the ones this returns true for." },
        { name: "textMode", type: "boolean", default: "false", description: "An \"Edit as text\" switch to edit every row as KEY=value lines and back." },
        { name: "pasteMultiple", type: "boolean", default: "true", description: "Several pasted lines (or one A=B line into an empty row) fill rows." },
        { name: "emptyText", type: "ReactNode", default: "\"Nothing here yet\"", description: "Shown with no rows." },
        { name: "disabled / readOnly", type: "boolean", default: "false", description: "Dimmed / fields you can read and copy, without add or remove." },
        { name: "name", type: "string", description: "Submits a JSON object of the pairs through a hidden input." },
        { name: "aria-label / aria-labelledby", type: "string", description: "Names the group." }
      ]
    }
  ],
  handles: [
    "Enter in a key moves to its value; Enter in a value moves to the next key, adding a row after the last; Shift+Enter is a new line inside a value.",
    "Backspace in an empty key of an empty row removes the row and moves to the value above.",
    "Pasting several lines of KEY=value, key: value or tab-separated pairs into a key fills that many rows; quotes are stripped, # comments and export are skipped, and anything past maxItems is left out and announced.",
    "Flags duplicate keys at once and your validateKey / validateValue messages once a field has been left, under the row and tied to its fields.",
    "Masks secret values with a show/hide toggle per row; values otherwise grow up to six lines.",
    "Removing a row moves focus to the row that takes its place, or to the add button when none is left; adds and removals are announced.",
    "Edit as text shows every row as KEY=value lines; edits there update the rows live."
  ],
  states: [
    { state: "Empty", moves: "A dashed box with the empty text and the add button", timing: "none" },
    { state: "Row added", moves: "The row appears and its key takes focus", timing: "none" },
    { state: "Invalid", moves: "The field's ring turns red and the message shows under the row", timing: "180ms, ease out" },
    { state: "Secret", moves: "Dots instead of the value; the eye shows it", timing: "none" },
    { state: "Text mode", moves: "The rows give way to one monospace text area", timing: "none" },
    { state: "Read-only", moves: "No add or remove buttons; fields can be selected and copied", timing: "none" }
  ],
  worksWith: [
    { slug: "secret-field", title: "Secret Field", note: "Alternative: a single read-only key to reveal and copy." },
    { slug: "json-inspector", title: "JSON Inspector", note: "Alternative: read nested data rather than edit flat pairs." },
    { slug: "tags-input", title: "Tags Input", note: "Alternative: plain labels with no values." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The editor is a group named by its label; rows are list items. Every field has its own name (\"Key 2\", \"Value for MODEL\") because the column headers are visual only. Errors are tied to both fields of their row with aria-describedby and aria-invalid. The remove buttons are named after their key, and the reveal toggles are pressed buttons."
      ]
    }
  ],
  whenToUse: ["Flat pairs people type, paste or tweak: env vars, headers, metadata."],
  whenNotToUse: ["Nested data: edit JSON in a [Code Block](/docs/code-block) or read it in a [JSON Inspector](/docs/json-inspector).", "A fixed set of known settings: give each one its own field."]
};

export default meta;
