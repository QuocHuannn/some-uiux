import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "inline-edit",
  title: "Inline Edit",
  description: "Rename in place when the save goes to a server and can fail. The text becomes a field without moving, with the caret where you clicked; Enter saves optimistically, a spinner and then a drawn check follow the request, and a rejected save rolls the text back with the reason and Try again.",
  section: "Components",
  category: "Forms",
  usedFor: ["Rename an agent, a project or a run", "Edit a page title saved to the backend", "Inline descriptions on a detail page", "Rename rows of a list without opening a dialog"],
  examples: [
    { title: "Inline Edit", controls: ["Next save", "Succeeds Fails", "State", "Default Disabled"], registry: ["inline-edit"] },
    { title: "In a list", controls: [], registry: ["inline-edit"] },
  ],
  registry: ["inline-edit"],
  props: [
    {
      rows: [
        { name: "value", type: "string", description: "The saved value. A new value from outside replaces the text unless it is being edited or saved. Required." },
        { name: "onSave", type: "(next) => void | Promise", description: "Persists the new value. A promise shows the saving state; a rejected one rolls the text back. Required." },
        { name: "label", type: "string", description: "What the value is, e.g. \"Project name\". Names the text, the field and the messages. Required." },
        { name: "validate", type: "(next) => string | null", description: "A message keeps the field open and marked invalid; it clears as soon as the draft is fixed." },
        { name: "multiline", type: "boolean", default: "false", description: "Wraps and grows in height. Enter saves, Shift+Enter breaks the line." },
        { name: "variant", type: '"title" | "body"', default: '"title"', description: "18px semibold for names and headings, 13.5px for descriptions." },
        { name: "as", type: '"span" | "p" | "div" | "h1" | "h2" | "h3"', default: '"span"', description: "The element around the text, so a title stays a heading." },
        { name: "placeholder", type: "string", description: "Muted text when the value is empty." },
        { name: "maxLength / disabled / className", type: "-", description: "Most characters; no editing and muted; classes for the wrapper." },
      ],
    },
  ],
  handles: [
    "The caret lands on the clicked character; Enter or Space on the text selects it all, ready to retype",
    "The field takes the exact place and type of the text, and a single line grows with what you type",
    "Optimistic save: the new text shows at once, with a spinner until the promise settles",
    "A rejected save: the last saved value rolls back in, the message quotes what failed, and Try again reopens the field with it",
    "Escape rolls the draft back without closing an enclosing dialog; leaving the component saves, switching windows does not",
    "Whitespace is collapsed and trimmed on save, without a jump; an unchanged value does not call onSave",
    "Saves that overlap: only the last one updates the text",
    "IME composition: Enter that ends a composition does not save",
    "Long names: truncated with an ellipsis while showing, scrolled inside the field while editing",
  ],
  states: [
    { state: "Hover / focus", moves: "A faint fill and the pencil fades in (always shown on touch)", timing: "120ms, ease out" },
    { state: "Editing", moves: "The soft focus ring of Input around the text; Save and Cancel pop in", timing: "180ms, spring" },
    { state: "Saving", moves: "A small spinner in place of the buttons", timing: "until the promise settles" },
    { state: "Saved", moves: "A check draws itself, then fades back to the pencil", timing: "180ms draw, 1.8s hold" },
    { state: "Failed", moves: "The saved text rolls in from above, the alert icon pops, the message folds open", timing: "180ms, ease out" },
    { state: "Reduced motion", moves: "No roll, pop, draw or fold: states change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "editable", title: "Editable", note: "When the change is local or saved with a form: activation choices, F2, required and a character limit." },
    { slug: "save-state", title: "Save state", note: "When several fields share one save status in a header." },
    { slug: "toast", title: "Toast", note: "Report a failed save on a screen where the field may be out of view." },
  ],
  notes: [
    {
      title: "Inline Edit or Editable",
      paragraphs: [
        "Both turn text into a field in place. Editable saves at once to your state, with activation options (click, double click, F2), required and maxLength checks and a renderValue for formatted text. Inline Edit is for a value saved over the network: it shows the request (saving, saved, failed), rolls back a rejected save and offers Try again. Pick Editable when onValueChange cannot fail, Inline Edit when onSave can.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The text is a button named \"<label>: <value>\" and described as \"Activate to edit\". The field carries the same label, aria-invalid and the message. Saving, saved and a failed save are announced in a polite live region, and focus returns to the text after Enter or Escape.",
      ],
    },
  ],
  whenToUse: ["Names and short fields that are read far more often than they change, saved one at a time to a server."],
  whenNotToUse: [
    "Several fields that must be saved together: use a form with [Input](/docs/input) fields and a Save button.",
    "A local value with no request behind it: use [Editable](/docs/editable).",
  ],
};

export default meta;
