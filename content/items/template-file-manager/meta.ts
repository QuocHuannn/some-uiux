import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-file-manager",
  title: "File Manager",
  description: "A team drive on the App Shell: My files, Shared, Recent, Starred and Trash, a storage meter by file type, folder cards with a path back up, files as a grid or a sortable list, search and a type filter, selection with Shift ranges and bulk actions, uploads with progress per file, a preview that steps with the arrow keys, and a trash with restore, delete forever and Undo.",
  section: "Templates",
  category: "Admin apps",
  usedFor: [
    "Team or company drive",
    "Document library in an admin app",
    "Asset manager for a workspace",
    "Attachments area of a product",
    "Storage and quota page"
  ],
  examples: [
    {
      title: "File Manager",
      controls: [],
      registry: [
        "template-file-manager"
      ],
    }
  ],
  registry: [
    "template-file-manager"
  ],
  props: [
    {
      rows: [
        {
          name: "layout",
          type: "\"page\" | \"fill\"",
          default: "\"page\"",
          description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls."
        },
        {
          name: "embedded",
          type: "boolean",
          default: "false",
          description: "For a page shown inside another page: no second main or aside landmark."
        },
        {
          name: "labelPrefix",
          type: "string",
          description: "Prefixes the shell's landmark names so several previews on one page stay unique."
        },
        {
          name: "Data",
          type: "ITEMS in file-manager-data.tsx",
          description: "Every folder and file as one row with its parent folder, owner, people it is shared with, star and trash state. Text files carry their content, images point at /demo assets. A fictional drive; replace it with yours."
        }
      ]
    }
  ],
  handles: [
    "Shows five real views in the sidebar: My files walks the folders, Shared lists what you share and what others share with you, Recent the files changed in three weeks, Starred what you starred, and Trash what you deleted, with counts.",
    "Keeps the storage meter in the sidebar footer: used of 15 GB, split into documents, images, video and other, with a link to the trash when it holds space. Uploads and deletes move it.",
    "Opens a folder from its card and shows the path above the title to walk back up; search looks through the open folder and every folder in it, and a type filter narrows the files.",
    "Switches the files between a grid of thumbnails drawn from each file (the picture, the shape of a document, a sheet's cells, a waveform) and a list that sorts by name, owner, modified and size.",
    "Selects files with checkboxes, Shift for a range and Cmd or Ctrl on a tile, and offers download (one file as itself, several as a ZIP), move, star and delete for the selection.",
    "Gives every item a menu: preview, download, rename with checks on the name, share with people and a link to copy, move to another folder, star and move to trash. Deleting shows a toast with Undo.",
    "Uploads by dialog or by dropping files on the page, with progress for each file; the files land in the open folder and a file too big for the space left says so.",
    "Previews images, video, audio, notes, sheets, code and PDFs in a dialog with the file's owner, location and access, and steps through the files with the arrow keys."
  ],
  states: [
    {
      state: "Empty folder",
      moves: "The folder shows Upload and New folder in a dashed box; dropping files anywhere also uploads",
      timing: "none"
    },
    {
      state: "No results",
      moves: "Search or the type filter shows what was searched and a button to clear it",
      timing: "none"
    },
    {
      state: "Empty trash",
      moves: "Trash says deleted items wait there until deleted forever; Empty trash turns off",
      timing: "none"
    },
    {
      state: "Uploading",
      moves: "Each file's bar fills in about one to three seconds, then the file appears in the folder",
      timing: "simulated"
    },
    {
      state: "Selection",
      moves: "A bar with the count and the actions rises under the files; Escape clears it",
      timing: "180ms in, 120ms out"
    }
  ],
  worksWith: [
    {
      slug: "app-shell",
      title: "App Shell",
      note: "The frame: sidebar with counts and the storage meter, topbar, breadcrumb and search."
    },
    {
      slug: "data-table",
      title: "Data table",
      note: "The list view: sortable headers, range selection and the bar for the selected files."
    },
    {
      slug: "file-drop",
      title: "File drop",
      note: "The upload dialog and the progress of each file."
    },
    {
      slug: "file-tree",
      title: "File tree",
      note: "The folder picker of the Move dialog."
    }
  ],
  notes: [
    {
      title: "Uploads and downloads",
      paragraphs: [
        "Uploads are simulated in the browser: the file is kept as a blob URL, so it previews and downloads for real until the page reloads. Swap startUploads for your upload call.",
        "Downloads are real: an image, video or audio file comes from its asset, a PDF is written on the fly, and several files or a folder come as one ZIP that keeps the folder paths.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Every card and tile is one button named with the file's type, size, date and star; the checkbox and the menu are their own stops. The selection count, the search results and each upload are announced. The preview steps with the left and right arrows unless a field or a player has focus.",
      ],
    },
  ],
  whenToUse: [
    "A drive or document area in an admin app: folders, a list of files to sort and select, sharing and a trash.",
    "A storage page where people see what takes space and free some."
  ],
  whenNotToUse: [
    "Picking one image for a post or a page: use [Media Library](/docs/media-library).",
    "A code repository's file browser: use [File tree](/docs/file-tree)."
  ]
};

export default meta;
