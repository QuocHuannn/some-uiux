import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pill-picker",
  title: "Pill Picker",
  description: "One property shown as a small pill that opens a search: status, priority, owner, labels or a date. Pick one or several, create a missing option from what you typed, or jump to a date with quick picks, all without leaving the keyboard.",
  section: "Components",
  category: "Forms",
  usedFor: ["Issue properties", "Inline row edits", "Popover forms", "Due dates", "Labels"],
  examples: [
    {
      title: "Pill Picker",
      controls: ["Size", "28px 24px", "Create labels"],
      registry: ["pill-picker"],
    },
    {
      title: "Dates",
      controls: [],
      registry: ["pill-picker"],
    }
  ],
  registry: ["pill-picker"],
  props: [
    {
      rows: [
        { name: "label", type: "string", description: "The property the pill sets. It names the pill (\"<label>: <value>\") and the search (\"Search <label>\")." },
        { name: "kind", type: "\"options\" | \"date\"", default: "\"options\"", description: "A searchable list of options, or a date with quick picks over a calendar." },
        { name: "options", type: "PillOption[]", description: "{ value, label, icon?, supportingText?, keywords?, disabled? }. Search looks at the label, the supporting text and the keywords." },
        { name: "value / onChange", type: "string[] or Date | null", description: "The chosen values (a single one unless multiple), or the date." },
        { name: "multiple", type: "boolean", default: "false", description: "Keeps the menu open and toggles each pick. The pill reads the first label plus +N." },
        { name: "onCreate", type: "(text) => void", description: "Offers a Create row for typed text that matches no option." },
        { name: "icon", type: "ReactNode", description: "The pill's glyph while the chosen option brings none." },
        { name: "emptyText", type: "string", default: "label", description: "The pill's text while nothing is chosen." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"md\"", description: "24 or 28px tall." },
        { name: "iconOnly", type: "boolean", default: "false", description: "Only the glyph while empty, for tight rows." },
        { name: "searchPlaceholder / noMatchText / loading", type: "string / string / boolean", description: "Placeholder of the search, the text when nothing matches, and a loading row." },
        { name: "presets / min / max / now", type: "{ label, date }[] / Date", description: "Dates only: the quick picks (Today, Tomorrow, Next week, In two weeks by default), the allowed range, and what counts as today." },
        { name: "lateIsWarning", type: "boolean", default: "false", description: "Dates only: a day in the past reads in red." },
        { name: "open / onOpenChange / align / disabled", type: "boolean / (open) => void", description: "Control the menu, its alignment, and switch the pill off." }
      ]
    }
  ],
  handles: [
    "Shows one property as a small pill, announced as the property and its value, for example Priority: High.",
    "Opens a search right under the pill; arrows, Home and End move the highlight while focus stays in the field, and Enter picks.",
    "Closes on a pick for single choice; for multiple choice it stays open, toggles each row and sums up as first label +N.",
    "Lets people create a label or tag straight from the search when it does not exist yet.",
    "For dates: quick picks above a calendar, a Clear button, and an overdue date in red.",
    "Escape closes only the picker, so a surrounding dialog or popover stays open."
  ],
  states: [
    { state: "First render", moves: "Nothing", timing: "none" },
    { state: "Open and close", moves: "The menu fades in under the pill and back out", timing: "120ms ease out" },
    { state: "Pill hovered", moves: "The fill darkens one step", timing: "120ms ease out" },
    { state: "Moving in the list", moves: "The highlight jumps to the row", timing: "none" },
    { state: "Reduced motion", moves: "The menu shows and hides at once", timing: "0ms" }
  ],
  worksWith: [
    { slug: "issue-chip", title: "Issue Chip", note: "Its status ring makes a good status option icon." },
    { slug: "priority-bars", title: "Priority Bars", note: "The icon for priority options." },
    { slug: "combobox", title: "Combobox", note: "The labelled form field with the same search behaviour." }
  ],
  notes: [],
  whenToUse: [
    "A strip of properties under a title, each one a compact pill with its own search.",
    "Quick edits inside a list row or a small popover form, where a full select is too heavy."
  ],
  whenNotToUse: [
    "A labelled field in a settings form: use [Combobox](/docs/combobox).",
    "Filtering a list with counts per option: use [Filter Chips](/docs/filter-chips)."
  ]
};

export default meta;
