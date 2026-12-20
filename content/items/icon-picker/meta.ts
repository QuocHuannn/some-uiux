import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "icon-picker",
  title: "Icon Picker",
  description:
    "Choose an icon for a project, a label, a shortcut or a status. A field opens a grid of about 200 curated icons in groups, searchable by name and by meaning (money finds coins and wallet, deploy finds rocket), with recently used icons on top and a preview row naming the icon under focus. The arrow keys move through the whole grid, across group headers; pass your own set with your own names, groups and search words.",
  section: "Components",
  category: "Forms",
  usedFor: ["Icons for projects, workspaces, boards and saved views", "Label and status sets in trackers and inboxes", "Shortcuts, bookmarks and navigation items people configure"],
  examples: [
    { title: "Icon Picker", controls: [], registry: ["icon-picker"] },
    { title: "Own set and inline", controls: ["Layout", "Field, own set · Inline panel", "State", "Default · Invalid · Disabled"], registry: ["icon-picker"] },
  ],
  registry: ["icon-picker"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "string | null", description: "The icon's name (“calendar-clock”); null when cleared." },
        { name: "icons", type: "IconEntry[]", default: "DEFAULT_ICONS", description: "{ name, label?, group?, tags?, icon }. Groups show in the order they first appear." },
        { name: "clearable", type: "boolean", default: "true", description: "Clear in the panel footer once something is chosen." },
        { name: "persist", type: "string", description: "localStorage key for recently picked icons. Without it they last for the session." },
        { name: "recentLimit / height", type: "number", default: "16 / 264", description: "How many recent icons to keep; grid height in px." },
        { name: "placeholder / size / disabled / invalid", type: "", description: "Trigger text, 28/32/36px, dimmed, red ring." },
        { name: "trigger", type: "ReactNode", description: "Trigger content instead of the icon and its name." },
        { name: "id / name / aria-*", type: "string", description: "id goes on the trigger for FormField or <label for>; name submits the icon name." },
        { name: "IconPickerPanel", type: "component", description: "The grid alone, with onSelect and onClear, for a sidebar or a dialog." },
        { name: "searchIcons / pushRecent", type: "pure functions", description: "Search with ranking, and the recent list update." },
      ],
    },
  ],
  handles: [
    "Search by name, label, group and meaning; names that start with the query come first, and the count is read out.",
    "ArrowDown from the search enters the grid; Enter in the search picks the first result.",
    "In the grid the arrow keys move by cell and by row, carrying across group headers; Home and End go to the row's ends (Ctrl or Cmd for the grid's), Page keys jump four rows, Enter or Space picks, typing a letter returns to the search, ArrowUp from the first row too.",
    "Recently picked icons lead the grid, newest first, kept in localStorage when `persist` is set.",
    "The preview row names the icon under the pointer or the focus, with its stored name.",
    "Picking or clearing closes the popover and returns focus to the field.",
  ],
  states: [
    { state: "Empty", moves: "A dashed square and the placeholder in the field", timing: "none" },
    { state: "Open", moves: "The grid fades in under the field with the search focused", timing: "120ms, ease out" },
    { state: "Selected", moves: "The chosen cell keeps a primary tint and ring", timing: "120ms" },
    { state: "No match", moves: "A centred sentence suggesting a meaning to search for", timing: "none" },
    { state: "Disabled / invalid", moves: "Dimmed / red ring", timing: "none" },
    { state: "Reduced motion", moves: "The popover appears without the fade", timing: "0ms" },
  ],
  worksWith: [
    { slug: "emoji-picker", title: "Emoji Picker", note: "Alternative: emoji instead of line icons." },
    { slug: "popover", title: "Popover", note: "Used by it: the grid opens in a Popover." },
    { slug: "saved-views", title: "Saved Views", note: "Pairs with it: an icon per saved view." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The trigger is a button named by its label and the chosen icon. The grid is a listbox of options grouped under their headers, with one cell in the Tab order (roving tabindex); each cell is named by its label and marks the chosen one with aria-selected. The search field controls the grid, and the number of results is read out politely.",
      ],
    },
    {
      title: "Bundle size",
      paragraphs: [
        "The default set imports each icon by name, so a bundler keeps only those (about 200) and never the whole icon library. Pass your own `icons` to ship fewer.",
      ],
    },
  ],
  whenToUse: ["People pick an icon to recognise something they made: a project, a label, a view."],
  whenNotToUse: ["Emoji or reactions: use the [Emoji Picker](/docs/emoji-picker).", "A fixed status with meaning (success, warning): use the kit's status tones, not a free choice."],
};

export default meta;
