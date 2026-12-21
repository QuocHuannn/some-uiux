import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tab-folders",
  title: "Tab Folders",
  description:
    "A compact tab strip where open tabs can be gathered into coloured folders. Pick several with Shift or Ctrl/Cmd click, or Space from the keyboard, then press Group or Ctrl/Cmd+G: the tabs glide together behind a named chip that folds them away to a count and opens them again. The open tab shows its title, the rest stay icons, and every pick and folder change is announced.",
  section: "Components",
  category: "Navigation",
  usedFor: [
    "Document or file editors with many open tabs that people want to sort by task",
    "Workspaces where a set of views belongs together (a report, its data and its notes)",
    "Agent and research tools that open many sources and need a tidy strip",
  ],
  examples: [{ title: "Tab Folders", controls: [], registry: ["tab-folders"] }],
  registry: ["tab-folders"],
  props: [
    {
      rows: [
        { name: "tabs", type: "FolderTab[]", default: "required", description: "Open tabs in strip order: `id`, `title` and an optional decorative `icon`." },
        { name: "active", type: "string", description: "The open tab (controlled)." },
        { name: "defaultActive", type: "string", default: "first tab", description: "The open tab at first render (uncontrolled)." },
        { name: "onActiveChange", type: "(id: string) => void", description: "Called when a tab is opened by a plain click or Enter." },
        { name: "defaultFolders", type: "TabFolder[]", default: "[]", description: "Folders at first render: `id`, `name`, `tabs` and `collapsed`." },
        { name: "onFoldersChange", type: "(folders: TabFolder[]) => void", description: "Called after a group, fold, open or ungroup. Persist it to restore the strip later." },
        { name: "nameFolder", type: "(tabs: FolderTab[]) => string", default: "first tab's title", description: "Name for a new folder." },
        { name: "children", type: "ReactNode | (active) => ReactNode", description: "The page under the strip; a function receives the open tab's id." },
        { name: "label", type: "string", default: '"Open tabs"', description: "Accessible name of the section and the strip." },
        { name: "announce", type: "boolean", default: "true", description: "Read picks and folder changes in a polite live region." },
        { name: "className", type: "string", description: "Classes for the root." },
      ],
    },
  ],
  handles: [
    "Grouping moves tabs in the DOM; the kit's FLIP glides each tab from where it was to its place in the folder, and the tabs that close the gap slide on the same spring.",
    "A folder folds horizontally by its grid columns (0fr to 1fr), so nothing is measured in script; folded tabs are inert and leave the Tab order.",
    "Shift click picks a range from the last plain or Ctrl click (from the open tab when there was none), skipping tabs already in a folder; Escape clears the pick, from the strip or the Group bar.",
    "Ctrl or Cmd+G is only taken when there is a pick to group (and the Shift form only when focus is in a folder), so the browser's find-next keeps working otherwise.",
    "Focus is handed on whenever its control goes away: Group moves it to the new folder chip, Ungroup to the folder's first tab.",
    "The strip scrolls sideways inside itself when tabs outgrow it, never the page; arrow keys bring the focused tab into view and mirror in right-to-left pages.",
    "Folder colours come from the chart tokens, and the folder chip says its name and tab count, so colour is never the only cue.",
  ],
  states: [
    { state: "Pick", moves: "Picked tabs get a ring; a small bar with the count and Group drops in under the strip", timing: "180ms ease out" },
    { state: "Group", moves: "Picked tabs glide together behind a coloured chip", timing: "410ms glide" },
    { state: "Fold / open", moves: "The folder's tabs fold into the chip, which shows a count, and open again", timing: "410ms glide" },
    { state: "Ungroup", moves: "Tabs glide back to their places in the strip", timing: "410ms glide" },
    { state: "Reduced motion", moves: "Everything changes in place, no glide or fold", timing: "0ms" },
  ],
  worksWith: [
    { slug: "tabs", title: "Tabs", note: "For a fixed set of views that never needs sorting." },
    { slug: "app-shell", title: "App Shell", note: "Put the strip above the main pane." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The strip is a toolbar with one Tab stop: Left and Right move, Home and End jump, Enter opens a tab, Space picks a loose tab for grouping, Ctrl or Cmd+G groups the pick and Ctrl or Cmd+Shift+G ungroups the folder under focus. Escape clears the pick.",
        "Tabs are buttons named by their title; the open one has aria-current=\"page\" and loose ones report their pick with aria-pressed. Each folder is a labelled group whose chip reports aria-expanded, plus an \"Ungroup <name>\" button.",
      ],
    },
  ],
  whenToUse: ["A strip of many open documents or views where people sort them themselves."],
  whenNotToUse: [
    "Three to six fixed sections of one page: use [Tabs](/docs/tabs).",
    "Navigation between pages of an app: use the sidebar in [App Shell](/docs/app-shell).",
  ],
};

export default meta;
