import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "file-drop",
  title: "File Drop",
  description: "Drop or pick files, validated by type, size and count, with a row per file for upload progress, retry and remove. The demo only simulates uploads: nothing leaves your browser.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Upload training data",
    "Attach documents",
    "Add images to a prompt",
    "Import a CSV"
  ],
  examples: [
    {
      title: "File Drop",
      controls: [],
      registry: [
        "file-drop"
      ],
    }
  ],
  registry: [
    "file-drop"
  ],
  props: [
    {
      rows: [
        {
          name: "accept",
          type: "string",
          description: "Same syntax as <input accept>: \".pdf,image/*,application/json\"."
        },
        {
          name: "maxSize / maxFiles",
          type: "number",
          description: "Bytes / count. Checked in order type → size → count by validateFiles()."
        },
        {
          name: "multiple",
          type: "boolean",
          default: "true",
          description: "false lets the picker choose one file and caps a drop at one."
        },
        {
          name: "onFiles",
          type: "(files: File[]) => void",
          description: "Files that passed. Never called with an empty list."
        },
        {
          name: "onReject",
          type: "(rejections: { file, reason }[]) => void",
          description: "reason is \"type\", \"size\" or \"count\". A short message is also shown and announced."
        },
        {
          name: "label / hint",
          type: "ReactNode",
          default: "auto",
          description: "Main line and second line. The hint defaults to e.g. \"PDF, PNG up to 10 MB, 5 files max\"."
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description: "Ignores drops and clicks."
        },
        {
          name: "FileItem.name / size",
          type: "string / number",
          description: "Kind icon from the extension; size in bytes."
        },
        {
          name: "FileItem.status",
          type: "\"uploading\" | \"done\" | \"failed\"",
          default: "\"done\"",
          description: "Announced politely when it changes (not every percent)."
        },
        {
          name: "FileItem.progress",
          type: "number",
          description: "0…100 while uploading: \"1.2 MB of 4 MB\" and a bar. Missing: indeterminate."
        },
        {
          name: "FileItem.error / onRetry / onRemove",
          type: "string / () => void",
          description: "Failure text, Retry button (when failed), Remove (Cancel while uploading)."
        },
        {
          name: "FileItem.icon",
          type: "ReactNode",
          description: "Replaces the guessed kind icon."
        },
        {
          name: "announce",
          type: "boolean",
          default: "true",
          description: "The \"Added 2 files\" line under the zone (and each FileItem's status) is a polite live region; turn it off when the caller announces."
        },
        {
          name: "dragPreview",
          type: "number | boolean",
          description: "Paints the drag-over look as if this many files were held over the zone, for a demo that plays by itself."
        },
        {
          name: "leading / timeLeft (FileItem)",
          type: "ReactNode",
          description: "Replace the whole leading tile (e.g. a coloured type badge); a time left shown after the size while uploading, e.g. \"12s left\"."
        }
      ]
    }
  ],
  handles: [
    "Draws a dashed zone that is also a button, so click, Enter or Space opens the file picker and a drop adds files.",
    "Checks each file against accept, maxSize and maxFiles in that order, and reports each rejection as type, size or count through onReject.",
    "Calls onFiles only with files that passed, never with an empty list, and clears the input so picking the same file again still fires.",
    "Builds its hint from the rules, such as PDF, PNG up to 10 MB, and swaps the label to Drop to add while a file is over it.",
    "Counts drag enter and leave events instead of using a flag, so the highlight does not flicker as the pointer crosses the children.",
    "Announces what was added and which files were skipped in an aria-live line, naming up to two and counting the rest, and ships FileItem rows with progress, retry and remove."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The zone paints as it is",
      timing: "none"
    },
    {
      state: "File dragged over",
      moves: "The border and tint take the ring colour with a soft halo, and the label changes to Drop to add",
      timing: "180ms, ease out"
    },
    {
      state: "Icon lift",
      moves: "The upload icon rises 2px and takes full ink while a file is over the zone",
      timing: "280ms, ease out"
    },
    {
      state: "Result message",
      moves: "A new added or rejected message rises in below the zone",
      timing: "180ms, ease out"
    },
    {
      state: "Disabled",
      moves: "The zone dims and the picker and drops are ignored",
      timing: "none, at once"
    },
    {
      state: "Reduced motion",
      moves: "The icon lift and the message rise are off",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "progress",
      title: "Progress",
      note: "Installed with it. A FileItem shows upload progress in a Progress bar, or an indeterminate one without a value."
    },
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. FileItem's retry and remove actions are ghost icon Buttons."
    },
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Installed with it. The icon actions on a FileItem are named with a Tooltip."
    }
  ],
  notes: [],
  whenToUse: [
    "Uploading files with type, size and count checks, and per-file progress, retry and remove."
  ],
  whenNotToUse: [
    "Attaching files to a prompt: use [Chat Composer](/docs/chat-composer)."
  ]
};

export default meta;
