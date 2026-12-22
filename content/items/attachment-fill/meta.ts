import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "attachment-fill",
  title: "Attachment Fill",
  description:
    "Photo attachments whose upload progress is the photo itself. Each thumbnail starts as a pale grey print and fills with its own colours from the bottom as the file goes up. A failed one turns into a retry button and says why, any can be removed, and an add tile opens the picker. You bring the upload; this draws it.",
  section: "Components",
  category: "Media",
  usedFor: ["A repair, damage or insurance report with photos", "Reviews and listings where people add a few pictures", "A message or comment box with image attachments"],
  examples: [{ title: "Attachment Fill", controls: ["Run it again"], registry: ["attachment-fill"] }],
  registry: ["attachment-fill"],
  props: [
    {
      rows: [
        { name: "attachments", type: "FillAttachment[]", default: "required", description: "Each is { id, name, src?, progress, status?, error? }. progress runs 0 to 1; src can be an object URL made right after picking. Without src the tile shows the file's extension." },
        { name: "attachments[].status", type: '"uploading" | "done" | "failed"', default: "from progress", description: "Set \"failed\" to stop a tile and offer Retry; error says why in a few words." },
        { name: "onAdd", type: "(files: File[]) => void", description: "Shows the add tile and receives what was picked, cut to the room left under max." },
        { name: "onRemove", type: "(id) => void", description: "Shows a remove button on every tile." },
        { name: "onRetry", type: "(id) => void", description: "Makes a failed tile a button. Without it the tile only says Failed." },
        { name: "accept / max / addLabel", type: "string / number / string", default: '"image/*" / - / "Add photo"', description: "What the picker offers, the most files it takes, and the add tile's words." },
        { name: "size", type: "number", default: "76", description: "Side of a tile in px, 56 or more." },
        { name: "summary", type: "boolean", default: "true", description: "The line under the tiles: how many are up, and the reason for each failure." },
        { name: "label", type: "string", default: '"Attachments"', description: "Names the list for screen readers." },
        { name: "disabled / className", type: "boolean / string", description: "Stops adding, removing and retrying (a failed tile then only says Failed); classes for the root." },
      ],
    },
  ],
  handles: [
    "Cuts the colour copy of the picture to the share that has been sent, with a waterline on its edge and the number in the corner.",
    "Moves the tiles after a removed one into the gap, and hands focus to the neighbour's remove button, then to the add tile; a retried tile keeps it.",
    "Shows remove buttons on hover and focus with a mouse, and always on touch, with a finger-sized target.",
    "Lets the same file be picked again after it was removed.",
  ],
  states: [
    { state: "Uploading", moves: "Colour rises from the bottom behind the waterline", timing: "200ms per update" },
    { state: "Done", moves: "The waterline and the number go, the photo is in full colour", timing: "200ms" },
    { state: "Failed", moves: "Grey again with a red ring and Retry; the reason stands in the line below", timing: "instant" },
    { state: "Added / removed", moves: "A new tile pops in; a removed one shrinks and the rest glide up", timing: "base (180ms) / glide" },
    { state: "Reduced motion", moves: "Fill, tiles and gaps change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "upload-queue", title: "Upload Queue", note: "Runs the uploads for a long list, with speed and time left." },
    { slug: "lightbox", title: "Lightbox", note: "To look at a photo in full once it is up." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The tiles are a list. A tile that is going up holds a progress bar named after its file; a finished one reads as uploaded; a failed one is a button that says what to try again and why. Finishes and failures are read out once in a polite live region, and percentages are not.",
      ],
    },
  ],
  whenToUse: ["Up to a dozen photos inside a form, where the picture says more than its file name."],
  whenNotToUse: ["Documents people tell apart by name: use [Uploader](/docs/uploader).", "One profile picture: use [Avatar Upload](/docs/avatar-upload)."],
};

export default meta;
