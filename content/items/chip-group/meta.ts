import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "chip-group",
  title: "Chip Group",
  description: "Filter chips for facets people toggle often: topics, statuses, languages. A picked chip morphs: a check draws in, the label slides over and the chip's edge follows while its neighbours glide to their new places, across lines too. Single or multiple, a +N more chip that keeps picked chips in view, and hidden inputs for forms.",
  section: "Components",
  category: "Forms",
  usedFor: ["Narrowing a list or a feed by topic", "Status or type filters above a table", "Languages, channels or regions in a settings form", "Picking interests during onboarding"],
  examples: [
    { title: "Chip Group", controls: ["Mode", "Any topic One topic", "Size", "Medium Small"], registry: ["chip-group"] },
    { title: "Uncontrolled in a form", controls: ["State", "Default Disabled"], registry: ["chip-group"] },
  ],
  registry: ["chip-group"],
  props: [
    {
      rows: [
        { name: "options", type: "ChipOption[]", description: "{ value, label, disabled? }. Long labels truncate inside the chip." },
        { name: "value / defaultValue / onValueChange", type: "string[]", default: "[]", description: "Controlled or not. The value always keeps the options' order, whatever order the chips were picked in." },
        { name: "label", type: "string", description: "Accessible name of the group, such as \"Topics\". Required." },
        { name: "multiple", type: "boolean", default: "true", description: "Several chips at once. Single mode swaps the pick, and pressing the picked chip clears it." },
        { name: "maxVisible", type: "number", default: "Infinity", description: "Chips shown before the rest fold behind \"+N more\", which turns into \"Show less\". Chips picked when the set folds stay in view." },
        { name: "size", type: '"sm" | "md"', default: '"md"', description: "28 or 32px tall, 36 or 40 on touch screens." },
        { name: "name", type: "string", description: "Submits each picked value with a form, one hidden input per value." },
        { name: "disabled", type: "boolean", default: "false", description: "The whole group, dimmed and out of the tab order." },
      ],
    },
  ],
  handles: [
    "Picking widens the chip by the check's slot in one layout step, so the row re-flows once; the surface edge, the label and the check catch up on the glide spring while every chip that moved glides from where it was, across lines.",
    "Toggling the same chip again mid-flight turns from where it is drawn, so rapid clicks never snap.",
    "The row's height glides when chips wrap onto a new line or the overflow opens, and returns to auto when it lands.",
    "Chips the overflow reveals rise one after another in reading order; chips that fold away fade before the row closes up.",
    "A chip picked while the set is folded stays in view, so a choice is never hidden behind +N more and unpicking never makes a chip vanish under the pointer.",
    "One tab stop: arrow keys move between chips and the overflow chip with wrap, Home and End jump, Space or Enter toggles; disabled chips are skipped.",
  ],
  states: [
    { state: "First render", moves: "Nothing", timing: "none" },
    { state: "Pick", moves: "The check draws in and scales up from its left edge; the label slides over; the surface edge follows; neighbours glide", timing: "glide spring (410ms); check 280ms, ease out" },
    { state: "Unpick", moves: "The check shrinks away as the label slides back over it; the edge and neighbours glide", timing: "glide spring; check 120ms" },
    { state: "Press", moves: "The chip body dips to 97%", timing: "120ms, ease out" },
    { state: "Show more / less", moves: "Revealed chips rise in with a 40ms stagger; folded chips fade and scale to 90%; the height glides", timing: "180ms in, 120ms out, glide" },
    { state: "Reduced motion", moves: "Chips change at once; nothing glides", timing: "0ms" },
  ],
  worksWith: [
    { slug: "data-table", title: "Data Table", note: "Facet chips above the table, the value feeding its filter." },
    { slug: "filter-chips", title: "Filter Chips", note: "When each filter needs an operator, several fields or a shareable query." },
    { slug: "segmented-control", title: "Segmented Control", note: "Two to four exclusive views, such as Any topic and One topic." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The chips are toggle buttons (aria-pressed) in a group named by `label`, so screen readers say \"Agents, toggle button, pressed\". Selection is shown by the check and the tint, never by colour alone. The overflow chip has aria-expanded; chips that are leaving are hidden from assistive technology and the tab order while they fade.",
      ],
    },
  ],
  whenToUse: ["A handful to a few dozen facets that people switch often and want to see at a glance."],
  whenNotToUse: [
    "Filters with operators, dates or ranges: use [Filter Chips](/docs/filter-chips).",
    "Labels to show or remove rather than toggle: use [Tag](/docs/tag) with TagGroup.",
    "A long list where seeing every option is not the point: use [Multi Select](/docs/multi-select).",
  ],
};

export default meta;
