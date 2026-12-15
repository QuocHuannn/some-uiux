import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tree-table",
  title: "Tree Table",
  description:
    "A table whose rows nest. Branches open and close with indent guides, parents carry tri-state checkboxes, sorting reorders siblings inside their parent so the hierarchy never breaks, and children can load the first time a branch opens, with a loading row and a retry row when the load fails. The keyboard follows the treegrid pattern.",
  section: "Components",
  category: "Data display",
  usedFor: ["Cloud spend or usage grouped by team, service and resource", "File and folder sizes in a repository or a bucket", "Org charts and budgets with numbers per level", "Clusters, regions and nodes loaded on demand"],
  examples: [
    { title: "Tree Table", controls: ["Selection", "On Off"], registry: ["tree-table"] },
    { title: "Load on open", controls: ["Loads", "Succeed · Fail once · Fail"], registry: ["tree-table"] },
    { title: "Deep and large", controls: ["Rows", "40 · 1,000 · Empty", "Max depth", "3 · 8"], registry: ["tree-table"] },
  ],
  registry: ["tree-table"],
  props: [
    {
      title: "TreeTable",
      rows: [
        { name: "rows", type: "TreeTableRow<T>[]", description: "Top level rows: { id, data, children?, hasChildren? }. Leave children undefined and set hasChildren to load them on first open." },
        { name: "columns", type: "TreeTableColumn<T>[]", description: "{ id, header, cell(data, context), sortValue?, width?, align?, hideBelow? }. The first shown column holds the tree. width is a grid track (\"120px\", \"minmax(0, 2fr)\"); hideBelow hides the column while the table is narrower than that many px." },
        { name: "label", type: "string", description: "Accessible name of the table. Required." },
        { name: "expanded / defaultExpanded / onExpandedChange", type: "string[]", default: "[]", description: "Ids of open rows, controlled or not. Rows opened from outside that still need children fetch them." },
        { name: "selectable", type: "boolean", default: "false", description: "Adds a checkbox column with select all in the header. Checking a parent checks everything under it." },
        { name: "selected / defaultSelected / onSelectedChange", type: "string[]", default: "[]", description: "Selected ids. Parents are added or removed to match their children, so the list is always consistent." },
        { name: "sort / defaultSort / onSortChange", type: "{ columnId, direction } | null", default: "null", description: "A sortable header cycles ascending, descending and off. Siblings sort inside their parent." },
        { name: "loadChildren", type: "(row) => Promise<TreeTableRow<T>[]>", description: "Loads the children of a row with hasChildren on first open. A rejection shows a Couldn't load row with Retry. Children that arrive under a checked parent start checked." },
        { name: "rowLabel", type: "(data) => string", default: "the row id", description: "Names a row for its checkbox (\"Select api-prod\") and for announcements." },
        { name: "onRowActivate", type: "(row) => void", description: "A row without children was clicked or got Enter. Parent rows toggle instead." },
        { name: "maxHeight", type: "number | string", description: "Caps the height; the header stays pinned while the body scrolls." },
        { name: "emptyState", type: "ReactNode", default: "\"Nothing to show\"", description: "Shown when there are no rows." },
        { name: "className / ref", type: "string / Ref<HTMLDivElement>", description: "On the bordered root." },
      ],
    },
    {
      title: "collectExpandableIds",
      rows: [{ name: "(rows, loaded?)", type: "string[]", description: "Ids of every row whose children are known, for an Expand all button outside the table." }],
    },
  ],
  handles: [
    "Tri-state selection: a parent is checked when every known child is, mixed when some are; select all in the header and Cmd or Ctrl+A on a row",
    "Sorting keeps the hierarchy: siblings sort inside their parent and rows glide to their new place",
    "Lazy children: a loading row with a spinner and skeleton cells, then the children rise in; a failed load leaves a Couldn't load row with Retry, also reachable with Enter on the parent",
    "Focus never gets lost: when the focused row disappears because its parent closed, focus moves to the nearest visible ancestor",
    "Deep trees: indent guides run through each ancestor, and the guide of the branch under the pointer or focus darkens",
    "Thousands of rows: only rows near the view animate, and opening more than 120 rows at once skips the entrance",
    "Narrow screens: columns with hideBelow drop out, and the tree column truncates instead of pushing the table wider",
    "Right-to-left pages: guides, indent and chevrons mirror, and Left and Right arrows swap meaning",
  ],
  states: [
    { state: "Open a branch", moves: "Children rise 6px and fade in one after another; rows below glide down", timing: "180ms, 18ms stagger (8 max)" },
    { state: "Close a branch", moves: "Children go; rows below glide up into the space", timing: "glide, 410ms" },
    { state: "Sort", moves: "Rows glide to their new order; the arrow fades in and turns for descending", timing: "glide, 410ms" },
    { state: "Loading", moves: "Spinner in place of the chevron and in the loading row; skeleton cells pulse", timing: "until settled" },
    { state: "Expand all", moves: "The double chevron swaps with a quarter turn", timing: "180ms" },
    { state: "Reduced motion", moves: "No glides or entrances; rows appear and move at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "data-table", title: "Data Table", note: "Flat rows with filters, paging and virtualisation." },
    { slug: "tree-view", title: "Tree View", note: "A tree without columns, for navigation and pickers." },
    { slug: "file-tree", title: "File Tree", note: "Files with git status, for a code view." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The rows are one Tab stop (roving tabindex). Up and Down move between visible rows, Home and End go to the first and last, Page Up and Page Down move ten rows. Right opens a row or moves to its first child; Left closes it or moves to its parent. * opens every sibling. Space selects, Enter toggles a parent, retries a failed load or activates a leaf, and Cmd or Ctrl+A selects every row (the select all checkbox clears it again).",
        "Header buttons (Expand all, the sortable headers) and the select all checkbox are ordinary Tab stops before the rows.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The table is a treegrid: rows carry aria-level, aria-posinset, aria-setsize, aria-expanded and aria-selected, and sortable headers carry aria-sort. Row checkboxes are named from rowLabel and report the mixed state for partly selected parents.",
        "Loading, failures, selection changes, sorting and expand all are announced through a polite live region.",
      ],
    },
  ],
  whenToUse: ["Numbers that roll up through a hierarchy: spend, sizes, budgets, capacity.", "A nested list where readers compare columns across levels, select whole branches or load deep levels on demand."],
  whenNotToUse: [
    "A flat list with filters, paging or tens of thousands of rows: use [Data Table](/docs/data-table).",
    "A tree with one column, such as navigation or a picker: use [Tree View](/docs/tree-view).",
  ],
};

export default meta;
