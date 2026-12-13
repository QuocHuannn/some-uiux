import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "artifact-canvas",
  title: "Artifact Canvas",
  description: "The panel beside a chat for what the agent made: a document or a piece of code with its versions, a diff against the one before, copy and Apply. On a phone it opens in a bottom sheet.",
  section: "Blocks",
  category: "Chat",
  usedFor: [],
  examples: [
    {
      title: "Artifact Canvas",
      controls: [
        "Open canvas"
      ],
      registry: [
        "artifact-canvas"
      ],
    }
  ],
  registry: [
    "artifact-canvas"
  ],
  props: [
    {
      rows: [
        {
          name: "ArtifactCanvas: artifact",
          type: "Artifact",
          description: "{ id, title, kind: \"code\" | \"document\", language?, filename?, versions }. Each version is { id, content, summary, time? }, oldest first. Documents read #, ##, ### headings, - and 1. lists, **bold** and `code`."
        },
        {
          name: "version / defaultVersion / onVersionChange",
          type: "string (version id)",
          default: "newest",
          description: "The version on screen. Changes compare it with the one before; the first version has nothing to compare."
        },
        {
          name: "tab / defaultTab / onTabChange",
          type: "\"view\" | \"changes\"",
          default: "\"view\"",
          description: "The code or document as it is, or a line diff against the previous version (unified, with changed words marked)."
        },
        {
          name: "applied / onApply",
          type: "string / (version) => void",
          description: "The version id that is applied now, and the callback for the Apply button. Apply is a callback to your app: it writes the file or the page and you set `applied` afterwards."
        },
        {
          name: "onClose",
          type: "() => void",
          description: "Shows a close button."
        },
        {
          name: "ArtifactCard",
          type: "{ artifact, versionId?, active?, onOpen }",
          description: "The reference inside a chat message. One button that opens the canvas."
        },
        {
          name: "ArtifactSplit: chat / canvas / open / onOpenChange",
          type: "ReactNode / ReactNode / boolean / (open) => void",
          description: "Chat and canvas side by side with a draggable divider (canvas 46%, 30 to 70). While open is false only the chat shows."
        },
        {
          name: "ArtifactSplit: onModeChange",
          type: "(mode: \"inline\" | \"sheet\") => void",
          description: "Called when the container is measured and when it crosses mobileBelow. Open the canvas on load only when the mode is inline: in sheet mode it is a modal over the page."
        },
        {
          name: "ArtifactSplit: mobileBelow / storageKey",
          type: "number / string",
          default: "720 / -",
          description: "Below this container width the canvas opens in a bottom Sheet. storageKey remembers the divider."
        },
        {
          name: "a11y",
          type: "section, status",
          description: "The canvas is a named section (title and version). The version list is a popover of buttons with aria-current. Copy is announced politely."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Showing the document or code an agent wrote beside the chat, so it stays out of the message stream.",
    "Letting people compare versions, copy one, or apply it to their file or page."
  ],
  whenNotToUse: [
    "Many files changed at once, or AI edits to accept one by one: use [Inline Diff](/docs/diff).",
    "A code snippet inside a message: use [Code Block](/docs/code-block)."
  ]
};

export default meta;
