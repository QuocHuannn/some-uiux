import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "folder-cascade",
  title: "Folder Cascade",
  description:
    "Filing by drag, the way desktop file managers do it. Drag a file onto a folder and hold: the folder springs open into a menu of its subfolders, and holding over one of those opens the next level beside it, so a file can travel several levels deep in one gesture. Drop on any row to move the file there. A file pressed from the keyboard opens the same cascade as a real menu, with Move here at every level.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Filing uploads, attachments or exports into a folder tree",
    "Moving documents in a drive or knowledge base without opening a dialog",
    "Sorting inbox items into nested categories",
  ],
  examples: [{ title: "Folder Cascade", controls: [], registry: ["folder-cascade"] }],
  registry: ["folder-cascade"],
  props: [
    {
      rows: [
        { name: "root", type: "CascadeFolder", default: "required", description: "{ id, name, folders?, files? }, nested. files are names already inside, listed under the subfolders." },
        { name: "files", type: "{ id, name }[]", default: "required", description: "Files on the desktop, waiting to be filed. A moved file leaves the desktop and shows up in its folder's list." },
        { name: "onMove", type: "(file, path) => void", description: "Called after a drop or Move here, with the folders from the root down to the target." },
        { name: "holdMs", type: "number", default: "400", description: "How long to hold over a folder before it springs open. A bar fills the row while you hold." },
        { name: "label", type: "string", default: '"Desktop"', description: "Name of the desktop area." },
        { name: "emptyState", type: "ReactNode", description: "Shown on the desktop once every file is filed." },
        { name: "announce", type: "boolean", default: "true", description: "Reads each move (\"Moved Alto part.pdf to Choir / Scores / Carols\") politely." },
        { name: "className", type: "string", description: "Classes for the root." },
      ],
    },
  ],
  handles: [
    "Holding over any row for holdMs opens that folder's level; holding over an earlier level (its panel or the desktop folder) folds the deeper ones away again, so a wrong turn is undone without letting go.",
    "A drag starts only after 6px of travel, so a click or tap still opens the menu; the drag ghost is moved straight on the DOM, with no React render per pointer move.",
    "Dropping anywhere that is not a folder, Escape during the drag, a cancelled pointer or lost capture put the file back on the desktop.",
    "When the desktop is narrow, later levels overlap earlier ones by just enough to fit, so three levels still work at 390px.",
    "After a move the folder gives a small bump and the file's own list entry appears in its new folder.",
    "Reduced motion: levels appear without sliding, the hold bar shows without filling, no bump.",
    "On a right-to-left page the desktop mirrors: levels cascade towards the left, the chevrons and hold bar flip, and Left opens a level while Right goes back.",
  ],
  states: [
    { state: "Dragging", moves: "Ghost under the finger; the source dims to 30%", timing: "per pointer move" },
    { state: "Holding over a folder", moves: "A tinted bar fills the row", timing: "holdMs (400ms), linear" },
    { state: "Level opens", moves: "Panel fades in and slides 6px", timing: "180ms, ease out" },
    { state: "Dropped", moves: "File leaves the desktop; the folder bumps to 108% and back", timing: "320ms" },
    { state: "Keyboard menu", moves: "Same panels, with Move here at the top of each", timing: "180ms" },
    { state: "Reduced motion", moves: "Panels and moves appear at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "file-tree", title: "File Tree", note: "To browse and open files in a tree." },
    { slug: "column-browser", title: "Column Browser", note: "Side-by-side columns for browsing a hierarchy at rest." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each file is a button (\"Move Alto part.pdf\") that opens a menu. Every level is a role menu named for the file and folder; items are menuitems. Up and Down move, Home and End jump, typing a letter jumps to the next item starting with it, Right or Enter opens a subfolder and focuses its first item, Left closes the level and returns to its row, and Escape or Tab closes everything with focus back on the file. Move here files it into that level's folder. Escape also closes menus opened with the pointer.",
        "After a keyboard move, focus goes to the next file on the desktop, or to the folder when none is left. The example's Put the files back hands focus to the first file.",
        "Moves are announced in a polite live region. The desktop folder opens the same menu for browsing.",
      ],
    },
  ],
  whenToUse: ["Moving one item at a time into a tree people already know, where a dialog would be heavier than the move."],
  whenNotToUse: [
    "Moving many items at once with selection and bulk actions: use a file manager such as [Template File Manager](/docs/template-file-manager).",
    "Reordering within one list: use [Sortable](/docs/sortable).",
  ],
};

export default meta;
