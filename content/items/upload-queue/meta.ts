import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "upload-queue",
  title: "Upload Queue",
  description:
    "A tray of uploads that sends files a few at a time through your own upload function: overall progress and time left in the header, a row per file with its own progress, cancel and retry, and a button that folds it down to the header so people can keep working while files go up.",
  section: "Components",
  category: "Media",
  usedFor: ["Knowledge base uploads", "Dataset and eval-set imports", "Media library uploads", "Bulk attachments", "Recording uploads"],
  examples: [
    { title: "Upload Queue", controls: [], registry: ["upload-queue", "file-drop"] },
    { title: "Docked in an app", controls: ["At once", "1 3 5"], registry: ["upload-queue"] },
  ],
  registry: ["upload-queue"],
  props: [
    {
      title: "useUploadQueue",
      rows: [
        { name: "upload", type: "(file, onProgress, signal) => Promise<R>", default: "required", description: "Sends one file. Call onProgress with 0 to 1, abort the request on signal, resolve when stored, throw an Error with a readable message on failure." },
        { name: "concurrency", type: "number", default: "3", description: "Files sent at once; the rest wait in order." },
        { name: "onDone / onError", type: "(item) => void", description: "Once per file that finishes or fails." },
        { name: "returns", type: "{ items, add, cancel, retry, remove, cancelAll, retryFailed, clear }", description: "items carry status (queued, uploading, done, failed, canceled), progress, speed, error and result." },
      ],
    },
    {
      title: "UploadQueue",
      rows: [
        { name: "queue", type: "UploadQueueState", default: "required", description: "What useUploadQueue returns. Nothing renders while it is empty." },
        { name: "floating", type: "boolean", default: "false", description: "Pin it to the bottom-right of the viewport." },
        { name: "minimized / defaultMinimized / onMinimizedChange", type: "boolean", default: "false", description: "Folded down to the header." },
        { name: "onClose", type: "() => void", description: "Shows a close button once nothing is uploading." },
        { name: "maxListHeight", type: "number", default: "288", description: "The list scrolls past this height, px." },
      ],
    },
  ],
  handles: [
    "Sends files a few at a time in the order they were added, and starts the next one as soon as a slot frees.",
    "Aborts the request through the AbortSignal on cancel, cancel all and when the page unmounts.",
    "Measures overall progress by bytes, not by file count, so one large file does not read as done early.",
    "Smooths the transfer rate before turning it into time left, so the estimate does not jitter.",
    "Keeps a failed file's message on its row with Retry, and offers Retry failed for all of them.",
    "Announces when uploading starts, completes or fails, not every percent.",
  ],
  states: [
    { state: "Queued", moves: "Waiting, empty bar", timing: "instant" },
    { state: "Uploading", moves: "Bar fills; header ring fills by bytes", timing: "follows onProgress" },
    { state: "Done / failed / canceled", moves: "Check / message in red with Retry / greyed with Retry", timing: "announced" },
    { state: "Minimized", moves: "List hidden, header stays", timing: "instant" },
  ],
  worksWith: [
    { slug: "file-drop", title: "File Drop", note: "Pick and validate the files that go into the queue." },
    { slug: "progress", title: "Progress", note: "The bars and the header ring." },
  ],
  notes: [],
  whenToUse: ["Many files, or large ones, that upload while people keep working."],
  whenNotToUse: ["One or two files in a form: [File Drop](/docs/file-drop) rows are enough.", "Files attached to a prompt: use [Chat Composer](/docs/chat-composer)."],
};

export default meta;
