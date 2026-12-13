import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "file-result",
  title: "File Result",
  description: "A file the agent produced, shown as a card in the conversation: a tile for the file type, the name, size, page count and save location, a thin bar while it is still being written, an error with Try again, and Open and Download once it is ready.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "A generated report in chat",
    "An export ready to download",
    "A file still being written",
    "A failed export with retry"
  ],
  examples: [
    { title: "File Result", controls: [], registry: ["file-result"] }
  ],
  registry: ["file-result"],
  props: [
    {
      rows: [
        { name: "name", type: "string", description: "The file name with its extension; the tile's label and colour come from it." },
        { name: "kind", type: "\"pdf\" | \"sheet\" | \"doc\" | \"slides\" | \"image\" | \"archive\" | \"code\" | \"text\" | \"file\"", default: "from the name", description: "Overrides the kind read from the extension." },
        { name: "size", type: "number", description: "Bytes, shown as KB or MB (1 KB = 1000 bytes)." },
        { name: "meta / location", type: "ReactNode", description: "Extra facts after the size, such as 3 pages / saved to Documents." },
        { name: "status", type: "\"generating\" | \"ready\" | \"error\"", default: "\"ready\"", description: "generating shows a bar along the bottom and hides Open and Download." },
        { name: "progress / progressLabel", type: "number / ReactNode", default: "- / \"Writing the file\"", description: "0 to 1 while generating; leave progress out for an open-ended bar." },
        { name: "error / onRetry", type: "ReactNode / () => void", description: "With status error: the reason, and a Try again button." },
        { name: "href / onOpen", type: "string / () => void", description: "Open as a link or as a button." },
        { name: "downloadHref / onDownload", type: "string / () => void", description: "Download as a link with the download attribute, or as a button." },
        { name: "preview", type: "ReactNode", description: "A 40 by 48 first-page thumbnail in place of the tile." },
        { name: "Accessibility", type: "-", description: "The card is a group named \"File: name\"; while generating it is aria-busy with a named progressbar, the error is an alert, and Download is an icon button named after the file." }
      ]
    }
  ],
  handles: [
    "Shows a tile with the extension, tinted by kind: PDF red, sheets green, docs blue, slides amber, images pink.",
    "Lists the name, a readable size, extra facts like pages or rows, and where the file was saved.",
    "Runs a thin bar along the bottom while the file is written, with real progress when you have it.",
    "Holds Open and Download back until the file is ready, then renders them as links or buttons.",
    "Explains a failure and offers Try again.",
    "Accepts a first-page thumbnail instead of the tile."
  ],
  states: [
    { state: "First render", moves: "Nothing moves", timing: "none" },
    { state: "Generating", moves: "The bar fills, or runs open-ended", timing: "none" },
    { state: "Ready", moves: "Open and Download appear", timing: "none" }
  ],
  worksWith: [
    { slug: "ai-answer", title: "AI Answer", note: "The reply the file arrives with." },
    { slug: "progress", title: "Progress", note: "Draws the bar while the file is written." }
  ],
  notes: [],
  whenToUse: [
    "A file an agent made during a chat turn (a brief, an export, a deck) with Open and Download once it is ready.",
    "A file still being produced, or one that failed and can be retried."
  ],
  whenNotToUse: [
    "Files a person attaches to their own message: use [Chat Composer](/docs/chat-composer).",
    "Browsing a folder of many files: use a file list or table."
  ]
};

export default meta;
