import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "editable",
  title: "Editable",
  description: "Text that turns into a field in place: click, Enter or F2 to edit, Enter to save, Escape to restore.",
  section: "Components",
  category: "Forms",
  usedFor: ["Rename an agent or a project", "Edit a title on a detail page", "Change a value in a settings list", "Inline notes and descriptions"],
  examples: [{ title: "Editable", controls: [], registry: ["editable"] }],
  registry: ["editable"],
  props: [
    {
      rows: [
        { name: "label", type: "string", description: "What the value is. Names the text (\"Edit Agent name: …\") and the field. Required." },
        { name: "value / defaultValue / onValueChange", type: "string", default: "\"\"", description: "The saved text; onValueChange fires on save, not per keystroke." },
        { name: "onDraftChange", type: "(draft) => void", description: "Every keystroke while editing." },
        { name: "editing / defaultEditing / onEditingChange", type: "boolean", default: "false", description: "Whether the field is open." },
        { name: "activation", type: "\"click\" | \"dblclick\"", default: "\"click\"", description: "What a click on the text does. Enter and F2 always open it." },
        { name: "submitOnBlur", type: "boolean", default: "true", description: "Leaving the field saves; false restores instead." },
        { name: "validate", type: "(draft) => string | null", description: "A message keeps the field open and marked invalid." },
        { name: "required", type: "boolean", default: "false", description: "Refuses an empty value with \"<label> can't be empty\"." },
        { name: "multiline / maxRows", type: "boolean / number", default: "false / 6", description: "A textarea that grows with the text; Enter saves, Shift+Enter breaks the line." },
        { name: "trim / maxLength", type: "boolean / number", default: "true", description: "Trim spaces on save; most characters." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\" | \"xl\"", default: "\"md\"", description: "Text size; the field matches it so nothing jumps. xl suits a page title." },
        { name: "placeholder", type: "string", default: "\"Empty\"", description: "Muted text when the value is empty." },
        { name: "renderValue", type: "(value) => ReactNode", description: "Draws the saved value (\"$25\"); the field still edits the plain text." },
        { name: "hideIcon / readOnly / disabled", type: "boolean", default: "false", description: "No pencil on hover; show without the edit affordance; dimmed." },
        { name: "onCancel / name / id", type: "-", description: "Escape restored the text; hidden form input; id of the field." }
      ]
    }
  ],
  handles: [
    "Shows the value as a button that keeps the text's own type and spacing, with a pencil on hover and focus (always on touch screens).",
    "Swaps in a field at the same spot and size, selects the text, and grows a single-line field with what you type.",
    "Saves on Enter or blur, restores on Escape (without closing an enclosing dialog), and returns focus to the text after a key.",
    "Keeps the field open with an inline message when validate or required refuses the draft on Enter; leaving the field with a refused draft restores the saved value.",
    "Trims on save, respects maxLength, and only calls onValueChange when the text actually changed."
  ],
  states: [
    { state: "First render", moves: "Nothing. The text paints as text", timing: "none" },
    { state: "Hover / focus", moves: "A faint fill and the pencil fade in", timing: "120ms, ease out" },
    { state: "Editing", moves: "The field replaces the text in place with a focus ring", timing: "none, at once" },
    { state: "Invalid", moves: "The ring turns red and the message appears under the field", timing: "none" },
    { state: "Reduced motion", moves: "No fades", timing: "none" }
  ],
  worksWith: [
    { slug: "input", title: "Input", note: "Alternative: a plain Input when the field should always look like a field." },
    { slug: "save-state", title: "Save state", note: "Pairs with it: show Saving and Saved after onValueChange." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The value is a real button named \"Edit <label>: <value>\" with aria-keyshortcuts, so it is in the tab order and says what it does. The field carries the same label, aria-invalid and the message through aria-describedby. Focus goes back to the button after Enter or Escape; after a blur it stays where the user moved it."
      ]
    }
  ],
  whenToUse: ["Values people change now and then, read far more often: names, titles, a budget in a details list."],
  whenNotToUse: ["Forms filled in one go: use [Input](/docs/input) fields with a Save button.", "Rich text: use the post or prompt editor."]
};

export default meta;
