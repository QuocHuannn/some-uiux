import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "transfer-list",
  title: "Transfer List",
  description:
    "Two lists side by side for choosing a set from a longer one: who gets access, which columns show, which regions a job runs in. Each side has search, select-all and Shift ranges; a double-click or Enter moves rows across, moves glide and are read out, a limit on the chosen side explains itself when it is reached, and focus stays where it was as rows leave. On phones the lists stack with the move buttons between them.",
  section: "Components",
  category: "Forms",
  usedFor: ["Granting access to people or groups", "Choosing visible columns, fields or widgets", "Assigning regions, queues or tags to a job"],
  examples: [
    { title: "Transfer List", controls: [], registry: ["transfer-list"] },
    { title: "Limit and custom rows", controls: ["Search", "On · Off", "State", "Default · Disabled"], registry: ["transfer-list"] },
  ],
  registry: ["transfer-list"],
  props: [
    {
      rows: [
        { name: "items", type: "TransferItem[]", description: "{ id, label, description?, keywords?, disabled? }. Both lists keep this order." },
        { name: "value / defaultValue / onValueChange", type: "string[]", default: "[]", description: "The chosen ids, in the order of `items`." },
        { name: "titles", type: "[string, string]", default: "[\"Available\", \"Chosen\"]", description: "Names of the two lists; also used in button names and announcements." },
        { name: "searchable", type: "boolean", default: "true", description: "A search field in each list (label, description and keywords, accents ignored)." },
        { name: "max", type: "number", description: "The most the chosen side holds; moves past it stop with a sentence saying how many stayed behind." },
        { name: "renderItem", type: "(item) => ReactNode", description: "Row content instead of label and description." },
        { name: "emptyText", type: "[ReactNode, ReactNode]", description: "What an empty list says, per side." },
        { name: "height", type: "number", default: "240", description: "List height in px; rows scroll inside." },
        { name: "announce", type: "boolean", default: "true", description: "Reads each move out politely." },
        { name: "disabled / id / name / aria-*", type: "", description: "id names the group through FormField's label; name submits one hidden input per chosen id." },
        { name: "filterTransferItems / moveIds / rangeIds", type: "pure functions", description: "Search, a move with the limit applied, and a Shift range." },
      ],
    },
  ],
  handles: [
    "Arrow keys move within a list, Home and End jump, Space checks, Shift+arrows and Shift+click check the range from the row last checked (going back toward it shrinks the range), Ctrl or Cmd+A checks every visible row; ArrowDown from the search field enters the list.",
    "Enter or a double-click moves the checked rows, or the focused one when none are checked.",
    "When rows leave a list, focus lands on the row now in their place; when the list empties, or the move came from a button that turns off, focus follows the moved rows to the other side.",
    "A limit stops a move part-way and says how many stayed behind; the counter and a line under the lists turn amber when the chosen side is full.",
    "Disabled rows show but can't be checked or moved; very long labels truncate on one line.",
    "Moved rows fold in and out of their lists; reduced motion swaps them at once.",
  ],
  states: [
    { state: "Checked row", moves: "A primary tint and a filled check", timing: "120ms, ease out" },
    { state: "Move", moves: "Rows fold out of one list and into the other", timing: "180ms out, 410ms in, glide" },
    { state: "Full", moves: "Counter and note turn amber; the buttons toward the full side turn off", timing: "none" },
    { state: "Empty list / no match", moves: "A centred sentence in the list", timing: "none" },
    { state: "Disabled", moves: "Dimmed; nothing can be checked or moved", timing: "none" },
    { state: "Reduced motion", moves: "Rows appear and leave without the fold", timing: "0ms" },
  ],
  worksWith: [
    { slug: "combobox", title: "Combobox", note: "Alternative: a few choices from a list, as tags in one field." },
    { slug: "checkbox", title: "Checkbox", note: "Alternative: a short list where every option fits on screen." },
    { slug: "form-field", title: "Form Field", note: "Gives it a label, a hint and an error line." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The control is a group named by its label. Each side is a listbox with aria-multiselectable, named by its title, with one row in the Tab order (roving tabindex) and aria-selected for checked rows; disabled rows stay reachable with aria-disabled. The four move buttons carry full names (“Move checked to Shown”). Each move is announced in a polite live region, including how many stayed behind at the limit.",
      ],
    },
  ],
  whenToUse: ["Choosing a set of a dozen or more items where seeing both what is in and what is out matters."],
  whenNotToUse: ["A handful of choices: use a [Checkbox](/docs/checkbox) group or a multiple [Combobox](/docs/combobox).", "Ordering the chosen items: use a sortable list."],
};

export default meta;
