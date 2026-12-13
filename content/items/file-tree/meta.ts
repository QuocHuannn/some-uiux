import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "file-tree",
  title: "File Tree",
  description: "Files and folders as a tree you can drive from the keyboard: arrows, Home and End, type a name to jump to it, * to open every sibling folder. Git status letters, one selected file, and Enter or a double-click to open it.",
  section: "Components",
  category: "Data display",
  usedFor: ["Show the files an agent changed", "Browse a project or sandbox", "Pick a file to open", "Explain a repository layout"],
  examples: [
    { title: "File Tree", controls: ["Guides", "On Off", "Order", "Folders first As given"], registry: ["file-tree"] },
    { title: "Changed files", controls: [], registry: ["file-tree"] },
    { title: "Large tree, long names", controls: [], registry: ["file-tree"] },
    { title: "Empty", controls: [], registry: ["file-tree"] },
  ],
  registry: ["file-tree"],
  props: [
    {
      rows: [
        { name: "items", type: "FileTreeNode[]", description: "{ name, children?, id?, icon?, status?, meta?, disabled? }. A node with children (even []) is a folder. The id defaults to the path, names joined with \"/\"." },
        { name: "label", type: "string", default: "\"Files\"", description: "Name of the tree for screen readers." },
        { name: "expanded / defaultExpanded / onExpandedChange", type: "string[] / string[] | \"all\" / (ids) => void", default: "none open", description: "Open folders. Leave out `expanded` for an uncontrolled tree; \"all\" opens every folder on first render." },
        { name: "selected / defaultSelected / onSelect", type: "string | null / (id, node) => void", default: "null", description: "The one selected node. Click, Enter and Space select; the arrow keys only move focus, so a selection that opens a file does not fire on every row you pass." },
        { name: "onOpen", type: "(id, node) => void", description: "A file was opened with Enter or a double-click. Enter on a folder opens or closes it instead." },
        { name: "status", type: "\"A\" | \"M\" | \"D\" | \"R\" | \"U\"", description: "A coloured letter at the end of the row, also read out with the name (\"page.tsx, modified\"). Deleted names are struck through." },
        { name: "meta", type: "ReactNode", description: "Short text before the status letter, such as +18 −6 or a size." },
        { name: "sort", type: "boolean", default: "true", description: "Folders first, then names A–Z with numbers in order. false keeps the order you pass." },
        { name: "guides / indent", type: "boolean / number", default: "true / 14", description: "Vertical lines under open folders, and the indent per level in px." },
        { name: "maxHeight", type: "number | string", description: "Caps the height and scrolls inside; the focused row scrolls into view." },
        { name: "flush", type: "boolean", default: "false", description: "No frame, background or padding, for a tree inside a sidebar or a card." },
        { name: "empty", type: "ReactNode", default: "\"No files yet.\"", description: "Shown when items is empty." },
      ],
    },
  ],
  handles: [
    "Renders a real ARIA tree: role tree, treeitem and group, with aria-level, aria-setsize, aria-posinset, aria-expanded on folders and aria-selected.",
    "Keeps one Tab stop and moves focus inside with Up, Down, Home and End; Right opens a folder or steps into it, Left closes it or steps out to the parent.",
    "Jumps to a name as you type, cycles through names that start with the same letter, and opens every sibling folder with *.",
    "Separates focus from selection: Space and click select, Enter opens a file or toggles a folder, double-click opens a file.",
    "Moves focus to the folder when you close it with the mouse while focus is inside it, so the Tab stop never disappears.",
    "Picks a file glyph from the extension (code, data, docs, image, styles) and shows your own icon when you pass one.",
  ],
  states: [
    { state: "Folder opens or closes", moves: "Chevron turns 90°", timing: "fast; none with reduced motion" },
    { state: "Selected", moves: "Row tint and medium weight", timing: "instant" },
    { state: "Empty folder", moves: "Shows \"Empty\" under it when open", timing: "instant" },
  ],
  worksWith: [
    { slug: "code-block", title: "Code Block", note: "Show the file a reader opens with onOpen." },
    { slug: "diff", title: "Diff", note: "Open a changed file in its diff." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Tab reaches the tree once, on the selected row or the first one. Up and Down move one visible row, Home and End go to the first and last. Right on a closed folder opens it, on an open one moves to its first child. Left on an open folder closes it, anywhere else moves to the parent folder.",
        "Enter on a file selects and opens it, on a folder toggles it. Space selects. * opens every folder next to the focused row. Typing letters moves to the next row whose name starts with them; pause for a moment to start a new search.",
      ],
    },
  ],
  whenToUse: ["The files an agent created or changed, grouped by folder.", "A project or sandbox the reader browses to open one file."],
  whenNotToUse: [
    "A flat list of changed files with their diffs: use [Diff](/docs/diff) and its change summary.",
    "Nested data that is not files, such as a JSON payload: use [JSON Inspector](/docs/json-inspector).",
  ],
};

export default meta;
