import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "uploader",
  title: "Uploader",
  description: "A drop area with a managed file list under it, in one card. Files held over the card open a seat each, and fly into it when you let go. Every file gets a coloured type badge and a row that tracks its progress and the time left, then settles as uploaded, failed with a Retry, or turned away with the reason. Files go through your own upload function, a few at a time, and the footer keeps the tally.",
  section: "Components",
  category: "Forms",
  usedFor: ["Attaching files to a brief or a support ticket", "Sending a batch of receipts", "Adding documents to a knowledge base", "Handing over assets for review"],
  examples: [
    { title: "Uploader", controls: ["Limits", "At once", "Demo"], registry: ["uploader"] },
    { title: "Types, size and count", controls: [], registry: ["uploader"] },
    { title: "Your own upload", controls: ["Server"], registry: ["uploader"] },
    { title: "Controlled", controls: [], registry: ["uploader"] },
  ],
  registry: ["uploader"],
  props: [
    {
      rows: [
        { name: "onUpload", type: "(file, onProgress, signal) => Promise", default: "simulated", description: "Sends one file. Report 0 to 100 through onProgress, resolve once it is stored, or reject to fail the row with the error's message. Stop when the signal aborts. Without it, a pretend upload runs." },
        { name: "accept", type: "string", description: "The <input accept> syntax, such as \".pdf,image/*\". Filters the picker too." },
        { name: "maxSize", type: "number", description: "In bytes. Bigger files are listed as rejected with the limit in words." },
        { name: "maxFiles", type: "number", description: "How many rows the list can hold, not counting rejected ones. Extra files are rejected." },
        { name: "concurrency", type: "number", default: "3", description: "How many uploads run at the same time; the rest queue in the order they arrived." },
        { name: "items / defaultItems", type: "UploadItem[]", description: "The list, controlled (with onChange) or as a starting point. A row is { id, file, name, size, status, progress, error? }." },
        { name: "onChange", type: "(items) => void", description: "Fires on every change: added, progress, done, failed, retried, removed, cleared." },
        { name: "hint", type: "ReactNode", default: "built from the rules", description: "The drop area's second line, e.g. PDF, Images up to 10 MB, 8 files max." },
        { name: "label", type: "ReactNode", default: "\"Drop files here or browse\"", description: "The drop area's main line at rest. While files hover over it, it counts them: Drop 3 files." },
        { name: "autoplay", type: "boolean", default: "false", description: "Plays a sample drop of four files once the card scrolls into view, for docs and landing pages. onUpload is not called for them, and the live region stays silent." },
        { name: "disabled", type: "boolean", default: "false", description: "Turns off the drop and the picker. A file let go over it is refused, so the browser does not leave the page to open it." },
        { name: "className", type: "string", description: "Goes on the card." },
      ],
    },
  ],
  handles: [
    "Takes a drop anywhere on the card, counts the files held over it (Drop 3 files) and opens a seat for each, up to four.",
    "Starts the uploads on the drop itself; the flight into the seats never holds them back.",
    "Keeps focus in the list: Retry stays on its row, Remove goes to the next row, and Clear goes back to the drop area.",
    "Checks every file against accept, maxSize and the room left under maxFiles, and lists the misfits as rejected rows with the reason instead of dropping them silently.",
    "Runs uploads through your onUpload a few at a time and queues the rest; a rejected promise fails the row, and Retry calls onUpload again.",
    "Estimates the time left from a smoothed rate, so the number does not jump with every progress event.",
    "Aborts an upload when its row is removed or the uploader unmounts, through the AbortSignal it passes to onUpload.",
    "Keeps a footer tally (2 of 4 uploaded, 1 failed) and a Clear that removes finished, failed and rejected rows but leaves running ones alone.",
  ],
  states: [
    { state: "First render", moves: "Nothing; rows passed in items or defaultItems appear as they are", timing: "none" },
    { state: "Files held over the card", moves: "The outline and a faint wash take the ring colour, the icon's sheets fan out, and one empty seat opens per file, as high as the row it will be", timing: "280ms, ease in out; seats 410ms, glide" },
    { state: "Files dropped", moves: "Each badge flies from the pointer into its seat, which is its row; the words come in as it lands", timing: "410ms, glide, 45ms apart" },
    { state: "Files picked, or more than four dropped", moves: "Rows rise in one after another", timing: "180ms each, 45ms apart, 240ms at most per batch" },
    { state: "Progress", moves: "The bar eases to each new value", timing: "280ms, ease in out" },
    { state: "Row removed or cleared", moves: "It folds away", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "No fan, no flight and no rise; seats, rows and bars change at once", timing: "0ms" },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Tab lands on the drop area, and Enter or Space opens the file picker. Tab then walks through each row's Retry and Remove, and the footer's Clear.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The drop area is a button described by the hint, so the accepted types, size and count are heard before picking.",
        "Each running row has a progressbar named after its file. Retry and Remove are named after the file as well, and Remove reads Cancel while the file uploads.",
        "One polite live region reports uploads that finish, fail (and why) or are not added (and why); progress ticks are not read out.",
        "The type badge is decoration, since the file name carries the type, and failed or rejected rows explain themselves in words rather than colour alone.",
      ],
    },
  ],
  worksWith: [
    { slug: "file-drop", title: "File Drop", note: "The drop area and the rows are its parts, so both look alike on one page." },
    { slug: "progress", title: "Progress", note: "The bar inside each running row." },
  ],
  whenToUse: [
    "Several files go up together and people need to see which ones made it, which failed and why.",
    "Uploads talk to your own endpoint or storage and you want progress, retry and cancel handled for you.",
  ],
  whenNotToUse: [
    "Picking a single file that is sent with the form: use [File Drop](/docs/file-drop) on its own.",
    "Attaching files to a chat message: use the attachments in [Chat Composer](/docs/chat-composer).",
  ],
};

export default meta;
