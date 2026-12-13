import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "export-dialog",
  title: "Export Dialog",
  description: "The save step of an export: a file name with its extension, a destination from recent folders or a folder tree, a format with its own options, and a warning with Keep both before a file is replaced. The export itself is your async callback, with progress, Cancel and the error kept in the dialog for a retry.",
  section: "Components",
  category: "Overlays",
  usedFor: ["Exporting a report, chat or artifact as PDF, Markdown, HTML or CSV", "Saving a transcript or a generated file into workspace folders", "Downloads that need a name and a place before they start"],
  examples: [
    { title: "Export Dialog", controls: ["Next export", "Succeeds Fails"], registry: ["export-dialog", "switch", "select"] },
    { title: "One format, folders open", controls: [], registry: ["export-dialog"] },
  ],
  registry: ["export-dialog"],
  props: [
    {
      rows: [
        { name: "open / onOpenChange", type: "boolean / (open) => void", description: "Controlled. Each opening resets the name, folder and format to the defaults." },
        { name: "onExport", type: "(request, signal) => Promise<void> | void", description: "Runs the export with { name, fileName, format, folder: { id, path }, replaces }. Resolving closes the dialog; a rejection shows its message and keeps it open. Cancel, Escape and × abort the signal." },
        { name: "formats", type: "{ value, label, extension, description? }[]", description: "The Format picker (hidden with one format). The extension shows after the name; the description under the picker." },
        { name: "folders", type: "{ id, name, children?, files?, readOnly? }[]", description: "The folder tree. files feed the replace warning; readOnly folders show a lock and can't be chosen (their writable subfolders can)." },
        { name: "defaultName", type: "string", default: "\"Untitled\"", description: "Without an extension. Selected on open so typing replaces it." },
        { name: "defaultFormat / defaultFolder", type: "string", description: "Format value and folder id selected on open. Default: the first format and the first writable folder, which is also used when defaultFolder is read-only." },
        { name: "recent", type: "string[]", description: "Folder ids in the Where picker. Default: the top-level folders. A folder chosen in the tree is added." },
        { name: "defaultBrowsing", type: "boolean", default: "false", description: "Open the folder tree on open." },
        { name: "title / description / submitLabel", type: "ReactNode / ReactNode / string", default: "\"Export\" / – / \"Export\"", description: "Dialog heading, the line under it, and the submit button (it reads Replace when a file would be replaced, Try again after an error)." },
        { name: "children", type: "ReactNode | (format) => ReactNode", description: "Options under Format; a function gets the chosen format so options can change with it." },
        { name: "indexFolders / fileNameError / splitExtension / freeName", type: "helpers", description: "Exported: a folder index with paths, the name check the field uses, a typed extension split into name and format, and the next free \"name (n)\"." },
      ],
    },
  ],
  handles: [
    "Shows the extension after the name; typing one that matches a format (\"notes.md\") switches to that format when the field is left or the form is submitted, so it never saves as notes.md.md.",
    "Checks the name: empty, a character file systems refuse (/ \\ : * ? \" < > |), a leading dot or over 120 characters, with the message under the field.",
    "Picks a destination from recent folders or a folder tree (Browse), keeps the two in step, and refuses read-only folders.",
    "Warns under Where when the name is already in the folder (\"already in Reports / 2026\"), turns the button into Replace, and offers Keep both, which picks the next free \"name (n)\". A name that only collides once its typed extension is resolved stops at the warning first.",
    "Runs your async export with a busy button and locked fields; Cancel aborts it, a rejection shows its message and the button reads Try again.",
    "On phones it opens as a bottom sheet.",
  ],
  states: [
    { state: "Open", moves: "The dialog fades in from 4px below (a sheet slides up on phones)", timing: "180ms, ease out" },
    { state: "Browse", moves: "The folder tree appears under the picker; the chevron turns", timing: "120ms" },
    { state: "Exporting", moves: "The button shows a spinner and a shimmer; fields lock", timing: "until the callback settles" },
    { state: "Replace / error", moves: "An amber note appears under Where; a red alert above the buttons", timing: "none" },
    { state: "Reduced motion", moves: "No slide, no shimmer, no chevron turn", timing: "none" },
  ],
  worksWith: [
    { slug: "dialog", title: "Dialog", note: "Built on it: focus trap, Escape, backdrop and the phone sheet." },
    { slug: "tree-view", title: "Tree View", note: "Used by it for the folder tree." },
    { slug: "toast", title: "Toast", note: "Confirm the saved file after the dialog closes." },
    { slug: "window-chrome", title: "Window Chrome", note: "Export the artifact a window shows." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- A native modal dialog: focus starts in the name field with the name selected, stays inside, and Escape closes it (aborting an export in flight).",
        "- Every field has a visible label; name errors are tied to the field with aria-describedby and aria-invalid.",
        "- Browse is a disclosure button (aria-expanded, aria-controls) for a WAI-ARIA tree; read-only folders are announced as disabled or refused, and carry a visible \"Read only\" lock.",
        "- The replace warning is text plus a Replace label on the button, not colour alone. Progress is announced in a polite status, an error in an alert.",
      ],
    },
  ],
  whenToUse: ["People choose where a file goes and what it is called before an export starts."],
  whenNotToUse: ["One-click downloads with a fixed name: use a plain button.", "Uploading files into the app: use [File Drop](/docs/file-drop)."],
};

export default meta;
