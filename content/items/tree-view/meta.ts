import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tree-view",
  title: "Tree View",
  description: "Any nested data as a tree you drive with the keyboard: one or many selected rows, tri-state checkboxes, disabled nodes, and children that load the first time a branch opens.",
  section: "Components",
  category: "Data display",
  usedFor: ["A knowledge base or docs outline", "Tool and permission scopes with checkboxes", "Agents, teams or resources grouped by owner", "Large hierarchies fetched one level at a time"],
  examples: [
    { title: "Tree View", controls: [], registry: ["tree-view"] },
    { title: "Checkboxes", controls: ["Clear", "Allow all"], registry: ["tree-view"] },
    { title: "Multiple selection", controls: ["Pause selected"], registry: ["tree-view"] },
    { title: "Load on open", controls: ["Loads", "Succeed Fail"], registry: ["tree-view"] },
  ],
  registry: ["tree-view"],
  props: [
    {
      rows: [
        { name: "items", type: "TreeViewNode[]", default: "required", description: "Nodes with id, label, and optional icon, description, trailing, children, hasChildren and disabled." },
        { name: "label", type: "string", default: "required", description: "Name of the tree for screen readers." },
        { name: "selectionMode", type: '"none" | "single" | "multiple"', default: '"single"', description: "One selected row, many (Shift and Cmd/Ctrl extend, Ctrl+A selects all), or browse only." },
        { name: "selected / defaultSelected", type: "string[]", description: "Selected ids, controlled or not." },
        { name: "onSelectedChange", type: "(ids: string[]) => void", description: "The new selection, in tree order." },
        { name: "checkable", type: "boolean", default: "false", description: "A checkbox on every row, tri-state on branches. Space and a click check; selection is off." },
        { name: "checked / defaultChecked", type: "string[]", description: "Checked ids. A checked branch checks everything under it." },
        { name: "onCheckedChange", type: "(ids: string[]) => void", description: "Every fully checked node, branches included, in tree order." },
        { name: "expanded / defaultExpanded", type: 'string[] / string[] | "all"', description: "Open branches, controlled or not." },
        { name: "onExpandedChange", type: "(ids: string[]) => void", description: "Called when a branch opens or closes." },
        { name: "loadChildren", type: "(node) => Promise<TreeViewNode[]>", description: "Fetches the children of a node with hasChildren the first time it opens. A rejection shows a retry row." },
        { name: "onAction", type: "(id, node) => void", description: "Enter or double-click on a row." },
        { name: "guides", type: "boolean", default: "true", description: "Vertical lines under open branches." },
        { name: "indent", type: "number", default: "16", description: "Indent per level in px." },
        { name: "maxHeight", type: "number | string", description: "Cap the height and scroll inside." },
        { name: "flush", type: "boolean", default: "false", description: "No frame, background or padding, for a tree inside a sidebar or card." },
        { name: "empty", type: "ReactNode", default: '"Nothing here yet."', description: "Shown when items is empty." },
      ],
    },
  ],
  handles: [
    "Deep trees: rows indent per level with a guide line under each open branch",
    "Long labels: truncated with the full text in a tooltip",
    "Disabled nodes: focusable and announced, but never selected, checked or opened",
    "Tri-state checkboxes: a branch is checked, unchecked or mixed from its enabled children",
    "A branch checked before its children load passes the check down when they arrive",
    "Children loading: a spinner in place of the chevron, aria-busy, and a polite announcement",
    "A failed load: an error row with Try again; Enter or Right on the branch retries",
    "An empty branch shows Empty; an empty tree shows your empty text",
    "Hundreds of rows inside maxHeight, with type-to-find to jump",
    "Focus that stays on screen when its parent closes: it moves up to the nearest open ancestor",
  ],
  states: [
    { state: "Hover", moves: "A light fill under the row", timing: "120ms, ease out" },
    { state: "Selected", moves: "A stronger fill and a medium label", timing: "120ms, ease out" },
    { state: "Open / close", moves: "The chevron turns 90°; children fade in 3px from above", timing: "120ms / 180ms, ease out" },
    { state: "Checked / mixed", moves: "The box fills with the accent and shows a tick or a dash", timing: "120ms, ease out" },
    { state: "Loading", moves: "A spinner replaces the chevron", timing: "linear loop" },
    { state: "Reduced motion", moves: "No fade or turn; the spinner stands still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "file-tree", title: "File Tree", note: "The same keyboard model, tuned for files with git status." },
    { slug: "json-inspector", title: "JSON Inspector", note: "For nested data that is a JSON payload." },
    { slug: "button", title: "Button", note: "Bulk actions for the selected or checked rows." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Tab reaches the tree once, on the first selected row or the first row. Up and Down move one visible row, Home and End go to the first and last. Right on a closed branch opens it, on an open one moves to its first child. Left on an open branch closes it, anywhere else moves to the parent. * opens every branch next to the focused row. Typing letters moves to the next row whose label starts with them.",
        "Enter runs onAction and opens or closes a branch. Space selects the row, or checks it in a checkable tree. With multiple selection, Space toggles one row, Shift+Up and Shift+Down extend from the anchor, Shift+Space selects from the anchor to the focused row, Ctrl+Shift+Home and End select to the first or last row, and Ctrl+A selects every visible row.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The tree follows the WAI-ARIA tree pattern: role tree with aria-multiselectable when many rows can be selected, and treeitems with aria-level, aria-setsize, aria-posinset and aria-expanded. Selection is aria-selected; a checkable tree uses aria-checked with mixed on partly checked branches. A row's name is its label; its description is read after it.",
        "Loading and failed loads are part of the row's name and announced in a polite live region, so screen reader users hear when children arrive.",
      ],
    },
  ],
  whenToUse: ["Data with a real hierarchy that people open level by level.", "Choosing several items, or whole groups, from a hierarchy."],
  whenNotToUse: [
    "Files and folders from a repository: use [File Tree](/docs/file-tree), which has file glyphs and git status.",
    "A flat list or a table with sorting and columns: use [Data Table](/docs/data-table).",
    "Two or three levels of site navigation: use [Sidebar](/docs/sidebar).",
  ],
};

export default meta;
