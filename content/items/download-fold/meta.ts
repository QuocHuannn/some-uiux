import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "download-fold",
  title: "Download Fold",
  description:
    "A download link drawn as a small folded document. Pressed, it fetches the file itself so it can show real progress: the page tilts, a ring fills on its corner badge, a percentage counts up and Cancel appears underneath. When the file is saved the card becomes a short receipt with the name, type and size, then resets; a failure turns it into Try again. Other origins and modified clicks fall back to the plain link.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Handbooks, reports and exports offered as a single file on a page",
    "Invoices, statements and certificates where a confirmation of the save matters",
    "Generated files that take a few seconds to arrive, so people see it is working and can stop it",
  ],
  examples: [
    { title: "Download Fold", controls: ["Connection", "Fast line Slow line"], registry: ["download-fold"] },
    { title: "Real file", controls: [], registry: ["download-fold"] },
  ],
  registry: ["download-fold"],
  props: [
    {
      rows: [
        { name: "href", type: "string", default: "required", description: "The file's URL. Same-origin URLs are fetched with progress; any other origin opens as a normal download link." },
        { name: "filename", type: "string", default: "required", description: "The saved file name. It is also the card's title, and its extension gives the type in the receipt." },
        { name: "detail", type: "string", description: "Second line while idle, such as \"PDF · 18 pages\". Defaults to the file type." },
        { name: "trackProgress", type: "boolean", default: "true", description: "Fetch the file to show progress. Turn off for very large files: the fetched file is held in memory before it is saved, while the native link streams to disk." },
        { name: "simulate", type: "number", description: "Demos and tests only: play a transfer of this many ms without fetching." },
        { name: "onSaved", type: "(file: Blob) => void", description: "Called with the fetched file after it is handed to the browser." },
        { name: "receiptMs", type: "number", default: "4000", description: "How long the receipt stays before the card is ready again, ms." },
        { name: "...rest", type: "AnchorHTMLAttributes", description: "Passed to the link. An `onClick` that calls preventDefault keeps the component from starting." },
      ],
    },
  ],
  handles: [
    "Progress is real: the response body is read in chunks against Content-Length. Without a length the ring spins until the file arrives instead of inventing a percentage.",
    "Cancel (or Escape on the card or Cancel) aborts the request and puts focus back on the card, since the Cancel button itself disappears; a run that ends while Cancel has focus does the same.",
    "A failure while the browser is offline says so on the card and in the announcement.",
    "A second press while loading does nothing (the link is aria-disabled), so the file is never fetched twice.",
    "Ctrl, Cmd, Shift and Alt clicks, cross-origin URLs and `trackProgress={false}` leave the browser's own download behaviour alone.",
    "The object URL made for the save is revoked after 30 seconds; the request is aborted and the frame loop cancelled on unmount.",
    "The card keeps one width in every state, so the page around it never shifts. Only transform and opacity animate.",
  ],
  states: [
    { state: "Idle", moves: "The page leans slightly and straightens a little on hover", timing: "410ms glide" },
    { state: "Downloading", moves: "The page tilts the other way, the badge ring fills, the percentage counts, Cancel rises in", timing: "410ms tilt, 120ms ring steps" },
    { state: "Unknown size", moves: "The badge ring spins at a quarter", timing: "1s per turn" },
    { state: "Saved", moves: "Badge turns green with a check; title and line swap to the receipt", timing: "180ms, resets after 4s" },
    { state: "Failed", moves: "Badge turns red; the title reads Try again", timing: "180ms" },
    { state: "Reduced motion", moves: "No tilt, no spin, no text rise; states swap at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "file-result", title: "File Result", note: "For files an agent is still writing inside a conversation." },
    { slug: "receipt-card", title: "Receipt Card", note: "The bill a Download Fold can save as a PDF." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is a real link with `download`, named \"Download <file>\" (\"Try downloading <file> again\" after a failure); its second line is tied with aria-describedby. A polite status reads the start, the save, a cancel or a failure, not every percentage.",
        "The percentage pill is hidden from assistive technology because the status already says what is happening; while loading the link reports aria-disabled.",
      ],
    },
  ],
  whenToUse: ["One file that people download on purpose, where knowing it worked is worth a moment of feedback."],
  whenNotToUse: [
    "Files of hundreds of megabytes: set `trackProgress={false}` or use a plain link, so the browser streams to disk.",
    "Lists of many files: use [Upload Queue](/docs/upload-queue)-style rows or a table with a download column.",
  ],
};

export default meta;
