import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "multi-select",
  title: "Multi Select",
  description: "Pick several values while the field stays one readable line. The first picks show as chips that open their slot on a spring, the rest roll into a +N count, and the checklist under it has Select all, an optional limit, search for long lists and groups. Works on its own or inside a Form Field.",
  section: "Components",
  category: "Forms",
  usedFor: ["Review areas, labels or categories on a form", "Reviewers or recipients with a limit", "Notification channels in settings", "Filters in a dense toolbar where chips would wrap"],
  examples: [
    { title: "Multi Select", controls: ["Chips", "1 2 3", "Size", "Medium Small Large", "State", "Default Invalid Disabled"], registry: ["multi-select"] },
    { title: "In a Form Field", controls: ["Limit", "Up to 3 No limit"], registry: ["multi-select", "form-field"] },
  ],
  registry: ["multi-select"],
  props: [
    {
      rows: [
        { name: "label / hideLabel", type: "string / boolean", description: "The field's visible label. Leave it out inside a Form Field, which brings its own; hideLabel keeps it for screen readers only." },
        { name: "options", type: "MultiSelectOption[]", description: "{ value, label, description?, group?, keywords?, disabled? }. Options with the same group sit under one header; keywords match the search without being shown." },
        { name: "value / defaultValue / onValueChange", type: "string[]", default: "[]", description: "Controlled or not. The value keeps the options' order, whatever order things were picked in." },
        { name: "placeholder", type: "string", default: '"Select options"', description: "Muted field text while nothing is picked." },
        { name: "maxVisible", type: "number", default: "2", description: "Picks shown as chips before the rest roll into +N. Chips shrink and truncate before the field ever grows." },
        { name: "max", type: "number", description: "Most that can be picked. Other rows dim, a further pick is refused and announced, the panel shows \"2 of 3 chosen\" and Select all is hidden." },
        { name: "selectAll", type: "boolean | string", default: "true", description: "A Select all row at the top of the list with a mixed state; a string sets its text. Ctrl or Cmd+A does the same." },
        { name: "searchable / emptyText", type: 'boolean | "auto" / ReactNode', default: '"auto"', description: "A search field at the top of the panel, on by default above ten options; it matches label, description and keywords ignoring case and accents." },
        { name: "description", type: "ReactNode", description: "A muted line under the field, tied to it with aria-describedby (outside a Form Field)." },
        { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "28, 32 or 36px, the same scale as Input and Select." },
        { name: "name", type: "string", description: "Submits each pick with a form, one hidden input per value." },
        { name: "disabled / invalid", type: "boolean", default: "false", description: "Inside a Form Field both come from the field (its error marks the control invalid)." },
        { name: "id / aria-describedby / aria-required", type: "string / boolean", description: "Land on the field; Form Field passes them automatically, and useFormField fills them in for a MultiSelect deeper inside it." },
      ],
    },
  ],
  handles: [
    "Each chip sits in a slot whose width opens and closes on the glide curve, so its neighbours travel with it; the +N count rolls like an odometer, up as you add and down as you remove.",
    "The field never grows: chips shrink and truncate, and a long pick reads in full in the list and to screen readers.",
    "Select all picks every enabled option and shows a dash while only some are picked; disabled options keep their state through Select all and Clear.",
    "A limit dims the rest of the list, refuses a further pick with a polite announcement and counts \"2 of 3 chosen\" in the panel footer.",
    "The clear button in the field removes every pick and returns focus to the field; Backspace on the closed field removes the last one.",
    "Checks draw themselves only for picks made now; rows already picked when the panel opens show their check at once.",
    "The panel is a positioned layer: it flips above the field near the bottom of the window, follows scroll, and is never clipped by a card.",
  ],
  states: [
    { state: "First render", moves: "Nothing", timing: "none" },
    { state: "Open", moves: "The panel fades in; opened by pointer it also grows from 96% toward the field", timing: "120ms fade, glide spring" },
    { state: "Pick", moves: "The row's check draws itself; a new chip opens its slot and pops in; +N rolls", timing: "180ms draw; glide (410ms) slot; 280ms roll" },
    { state: "Remove", moves: "The chip's slot closes as it fades; +N rolls down", timing: "120ms, ease out" },
    { state: "Chevron", moves: "Turns over while open", timing: "glide" },
    { state: "Reduced motion", moves: "Chips, counts and checks change at once; the panel just appears", timing: "0ms" },
  ],
  worksWith: [
    { slug: "form-field", title: "Form Field", note: "Label, required marker, hint and error line, wired through useFormField." },
    { slug: "chip-group", title: "Chip Group", note: "When there are few enough options to show them all as chips." },
    { slug: "combobox", title: "Combobox", note: "For avatars, typing to add new values, or a dialog on phones." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Down, Up, Enter or Space open the list; Backspace on the closed field removes the last pick. Open: arrows, Home, End, PageUp and PageDown move, letters type ahead (or go to the search field), Enter or Space toggle, Ctrl or Cmd+A picks or clears all, Escape closes and keeps focus on the field, Tab closes and moves on.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The field is a combobox named by its label plus the picks (\"Focus areas, Motion, Accessibility, 2 selected\"); the panel is a multi-select listbox with aria-selected on each option, announced through aria-activedescendant so focus never leaves the field or the search. Select all is the first option and says how many are picked. Refusals, clears and search counts go to a polite live region.",
      ],
    },
  ],
  whenToUse: ["Several values from a list of about five to a few hundred, where the field should stay one line."],
  whenNotToUse: [
    "A handful of options people switch often: show them all with [Chip Group](/docs/chip-group).",
    "Values people type that may not exist yet: use [Tags Input](/docs/tags-input) or [Combobox](/docs/combobox) in tags mode.",
    "One value: use [Morph Select](/docs/morph-select) or [Select](/docs/select).",
  ],
};

export default meta;
