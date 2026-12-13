import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "column-browser",
  title: "Column Browser",
  description: "A hierarchy laid out in side-by-side columns: pick a row and its children open in the next column, so the whole path stays in view. A selected leaf can show a detail column, and the arrow keys walk down a column and across to the next.",
  section: "Components",
  category: "Navigation",
  usedFor: ["Projects, agents and their runs", "Picking a document or dataset to attach", "Workspaces, folders and files", "Any three-to-five level hierarchy people drill into"],
  examples: [
    { title: "Column Browser", controls: ["Preview", "On Off", "Path bar", "On Off", "Data", "Projects Empty"], registry: ["column-browser", "badge", "button", "status-dot"] },
    { title: "Pick a source", controls: [], registry: ["column-browser", "button"] },
  ],
  registry: ["column-browser"],
  props: [
    {
      rows: [
        { name: "items", type: "ColumnBrowserNode[]", default: "required", description: "Nodes with id, label, and optional icon, trailing, children and disabled. A node with a children array (even empty) is a branch." },
        { name: "aria-label", type: "string", default: "required", description: "Name of the browser; also names the first column." },
        { name: "value / defaultValue", type: "string[]", description: "Ids from a root down to the selected row, controlled or not. Ids that do not resolve are dropped from the end." },
        { name: "onValueChange", type: "(path: string[], node) => void", description: "The new path and the selected node (null when the path is empty)." },
        { name: "onOpen", type: "(node, path) => void", description: "Enter or a double-click on a row." },
        { name: "preview", type: "(node, path) => ReactNode", description: "A detail column after the last column when the selected row is a leaf. Return null for none." },
        { name: "pathBar", type: "boolean", default: "false", description: "A strip under the columns with the selected path; each earlier step selects its level." },
        { name: "columnWidth", type: "number", default: "208", description: "Column width in px. In a narrow container a column takes at most three quarters of its width, and the selected column shares the width with the detail column. Without `preview` the last column fills the rest of the row." },
        { name: "height", type: "number | string", default: "288", description: "Height of the columns; each column scrolls on its own." },
        { name: "emptyLabel", type: "ReactNode", default: '"Empty"', description: "Shown in the column of a branch with no children." },
        { name: "empty", type: "ReactNode", default: '"Nothing here yet."', description: "Shown when items is empty." },
        { name: "className", type: "string", description: "Extra classes on the frame." },
      ],
    },
  ],
  handles: [
    "Deep paths: the newest column scrolls into view inside the browser, never the page",
    "Long labels: truncated with an ellipsis",
    "Many rows: each column scrolls on its own and keeps the focused row in view",
    "A branch with no children: its column shows the empty label",
    "Disabled rows: shown and announced as unavailable, skipped by the arrow keys, never selected, and without a chevron",
    "A path that no longer resolves (a row was removed) is cut back to the last row that exists",
    "Narrow screens: columns shrink to three quarters of the width and scroll sideways; a selected leaf and its detail column share the width so both read in full",
    "Resizing (a rotated phone, a narrowed window) scrolls the selection back into view",
    "Long labels show a tooltip only when they are cut off",
    "No data: the frame shows your empty text",
  ],
  states: [
    { state: "Hover", moves: "A light fill under the row", timing: "120ms, ease out" },
    { state: "Selected", moves: "Rows on the path get a grey fill and a medium label; the current row fills with the primary colour while the browser has focus", timing: "120ms, ease out" },
    { state: "New column", moves: "Fades in, and the strip scrolls to show it", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "Columns appear at once; scrolling jumps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "tree-view", title: "Tree View", note: "The same data as an indented tree, when width is short and depth matters less." },
    { slug: "breadcrumb", title: "Breadcrumb", note: "The path of the selected row above a page, outside the browser." },
    { slug: "status-dot", title: "Status Dot", note: "Run state at the end of a row." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The browser is one Tab stop, on the selected row (or the first row when nothing is selected). Up and Down move within a column and select as they go, so the next column follows. Right moves into the first child of a branch; Left goes back to the parent row. Home and End jump to the first and last row of the column, and typing letters moves to the next row whose label starts with them.",
        "Enter runs onOpen (and selects the row first); Space selects without opening. A double-click opens too.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Every column is a listbox named after the row that opened it (the first takes the browser's name), and each row is an option with aria-selected on the path. Branch rows add how many items they hold; disabled rows are aria-disabled and say they are unavailable. The detail column is a region named after the selected row, and the path bar is a navigation landmark whose last step has aria-current.",
        "Selection is not shown by colour alone: rows on the path also get a medium-weight label.",
      ],
    },
  ],
  whenToUse: ["People drill into a hierarchy level by level and want to see where they came from.", "A picker over nested sources, where the leaf needs a quick detail before it is chosen."],
  whenNotToUse: [
    "Hierarchies people open many branches of at once: use [Tree View](/docs/tree-view).",
    "Files from a repository with git status: use [File Tree](/docs/file-tree).",
    "Flat lists or tables with sorting: use [Data Table](/docs/data-table).",
  ],
};

export default meta;
