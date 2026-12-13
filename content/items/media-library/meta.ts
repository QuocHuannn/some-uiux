import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "media-library",
  title: "Media Library",
  description: "The images and files of a content site in one place: find them, add them, write their alt text with an AI that proposes and the person decides, and see what a delete would break. It is also the picker a post editor opens for a cover image. Controlled: you pass the assets and the async handlers.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Content management",
    "Blog and docs sites",
    "Cover image picker",
    "Alt text review",
    "Asset cleanup"
  ],
  examples: [
    {
      title: "Media Library",
      controls: [
        "View",
        "Grid List",
        "Loading Fail the next call",
        "Reset"
      ],
      registry: [
        "media-library"
      ],
    },
    {
      title: "Search by description, tags and focal point",
      controls: [
        "Fail the next call",
        "Reset"
      ],
      registry: [
        "media-library"
      ],
    },
    {
      title: "As a picker",
      controls: [],
      registry: [
        "media-library"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "media-library"
      ],
    }
  ],
  registry: [
    "media-library"
  ],
  props: [
    {
      rows: [
        {
          name: "assets",
          type: "MediaAsset[]",
          description: "Everything in the library. An asset has id, name, url, kind (image, video, audio, document), size in bytes and updatedAt, and optionally width, height, alt, usage, tags and focal."
        },
        {
          name: "mode",
          type: "\"manage\" | \"pick\"",
          default: "\"manage\"",
          description: "manage opens a detail sheet on click. pick selects a tile and shows a Choose button, and Enter or a double click returns it."
        },
        {
          name: "onPick",
          type: "(asset) => void",
          description: "The person chose an asset in pick mode."
        },
        {
          name: "onUpload",
          type: "(files: File[]) => void | Promise",
          description: "Adds the Upload button. Called with the files that passed accept and maxSize. A rejection shows an error in the dialog."
        },
        {
          name: "accept / maxSize / onReject",
          type: "string / number / (rejections) => void",
          description: "Limits for the upload, with the same syntax as an input. onReject receives the refused files and the reason."
        },
        {
          name: "onDelete",
          type: "(id) => void | Promise",
          description: "Called after the confirm. A rejection keeps the asset and shows the error in the dialog."
        },
        {
          name: "onAltChange",
          type: "(id, alt) => void | Promise",
          description: "The person saved an alt text, typed or accepted from the AI draft."
        },
        {
          name: "onGenerateAlt",
          type: "(asset, signal?) => Promise<string>",
          description: "Returns an AI draft for the alt text. Without it the Write with AI button is hidden. signal aborts when the person asks again or moves on, and a late result is dropped."
        },
        {
          name: "onCopyUrl",
          type: "(asset) => void | Promise",
          description: "Replaces the default copy to the clipboard."
        },
        {
          name: "onSmartSearch",
          type: "(query, signal) => Promise<{ id, reason? }[]>",
          description: "Adds the Describe toggle: search by what is in the picture. Called 400ms after typing stops, best hit first; signal aborts when the person types on. Type and tag filters still apply."
        },
        {
          name: "onSuggestTags",
          type: "(asset, signal?) => Promise<string[]>",
          description: "Adds Suggest tags to the detail sheet. Suggestions are added one by one or all at once, never on their own."
        },
        {
          name: "onTagsChange",
          type: "(id, tags) => void | Promise",
          description: "Makes tags editable. A rejection puts the old tags back and shows the error."
        },
        {
          name: "onFocalChange",
          type: "(id, { x, y }) => void | Promise",
          description: "Adds the focal point editor with 16:9, 1:1 and social card previews. x and y are fractions from 0 to 1."
        },
        {
          name: "view / defaultView / onViewChange",
          type: "\"grid\" | \"list\"",
          default: "\"grid\"",
          description: "The layout, controlled or not."
        },
        {
          name: "selectedId / onSelectedChange",
          type: "string | null",
          description: "The selected tile, controlled or not."
        },
        {
          name: "kinds",
          type: "MediaKind[]",
          description: "Limits the library to these kinds. MediaPicker takes kind for one."
        },
        {
          name: "loading",
          type: "boolean",
          default: "false",
          description: "Shows skeleton tiles."
        },
        {
          name: "MediaPicker",
          type: "open, onOpenChange, assets, kind, selectedId, onPick, onUpload",
          description: "The same library in a dialog; it closes after onPick."
        }
      ]
    }
  ],
  handles: [
    "Shows every image, video, audio file and document as a grid or a list, with search, a type filter and a filter for images that still have no alt text.",
    "Uploads through File Drop with a size and type limit, and tells the person which files were refused and why.",
    "Opens a detail sheet with a preview, size, usage count, copy URL and delete. Delete says how many posts will break before it asks.",
    "Writes alt text with an AI: an async callback you supply returns a draft, the person edits it, accepts it or discards it, and can undo an accepted one. A slow or failed request never replaces what they typed.",
    "Finds a picture by what is in it: the person describes it (people around a table), your search service answers with ids and reasons, and a late answer for an older query is dropped.",
    "Keeps tags per asset as editable chips; an AI suggests more and the person adds the ones they want. Search and the Tag filter use them."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
