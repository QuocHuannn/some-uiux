import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "folder-stack",
  title: "Folder Stack",
  description:
    "A folder with its photos showing over its edge. Rest the mouse on it or press it and the frosted front drops open while the photos lift and spread like a hand of cards; the photo under the pointer or focus lifts and its neighbours make room. Press a photo and it flies out of the hand into a preview over the stage, then back into its place when you close it.",
  section: "Components",
  category: "Media",
  usedFor: ["Showing what an album, a shoot or a project folder holds at a glance", "Photo attachments on a message or a post", "A playful reveal on a portfolio, an empty state or a hero"],
  examples: [{ title: "Folder Stack", controls: ["Hover", "Open on hover", "Folder", "Preview"], registry: ["folder-stack", "switch"] }],
  registry: ["folder-stack"],
  props: [
    {
      rows: [
        { name: "items", type: "FolderStackItem[]", default: "required", description: "Each photo is { id, src, alt, title? }. Only maxVisible of them fan out, yet the count under the folder includes every one. title (or else alt) names the photo's button and the preview." },
        { name: "label", type: "string", default: "required", description: "The caption beneath the folder, also used in its button's name." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "- / false / -", description: "Pass open to own the state; onOpenChange fires for hover, press and Escape." },
        { name: "openOnHover", type: "boolean", default: "true", description: "A resting mouse opens it and leaving closes it, except after a press. On touch screens and from the keyboard it opens with a press." },
        { name: "onPreview", type: "(item | null) => void", description: "The photo now in the preview, or null as it closes." },
        { name: "maxVisible", type: "number", default: "5", description: "Most photos in the hand; three to seven read best." },
        { name: "unit", type: "string", default: "\"photos\"", description: "Word after the count, e.g. \"files\" or \"sketches\"." },
        { name: "--folder-stack-height", type: "CSS length", default: "380px", description: "Height of the stage (set it on className or a parent); the preview fits inside it." },
      ],
    },
  ],
  handles: [
    "Every pose is a CSS transform in folder widths eased on spring curves, so a pointer that comes and goes during a move just turns the cards around from their current spot, and the folder scales with its container (42% of its width, 148 to 216px)",
    "Photos leave the middle first and the outer ones follow, 35ms apart; the front drops on a slightly bouncy curve and everything tucks back on a damped one",
    "A press on a folder that hover opened pins it open instead of shutting it under the pointer; a second press closes it",
    "The preview flies from the photo's place and angle in the hand to the middle of the stage and back on close, behind a blurred scrim; the photo's own card waits hidden until it lands back",
    "A photo that disappears while previewed closes the preview and hands focus to the folder",
  ],
  states: [
    { state: "Folder opens", moves: "Front drops toward you, photos rise and fan out from the middle", timing: "spring, 35ms stagger" },
    { state: "Photo under pointer or focus", moves: "Lifts and grows a little; neighbours step aside", timing: "spring" },
    { state: "Preview", moves: "Photo flies to the centre over a blurred scrim; closing flies it back", timing: "spring" },
    { state: "Reduced motion", moves: "Every pose and the preview change at once; only the scrim appears", timing: "0ms" },
  ],
  worksWith: [
    { slug: "fan-stack", title: "Fan Stack", note: "A decorative hand of any content, without the folder or the preview." },
    { slug: "lightbox", title: "Lightbox", note: "Full-size viewing for a larger set." },
    { slug: "cover-flow", title: "Cover Flow", note: "A depth rail for a few more pictures, one at a time." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The folder is one button: its name carries the label and how many photos it holds, aria-expanded says whether it is open, and aria-controls links it to the photo list. Until the folder opens that list is inert, so photos showing over the rim cannot be tabbed to.",
        "Once open, Tab and the Left and Right arrows (Home and End too) move through the photos, each a button named \"Preview\" and its title. Enter or Space opens the preview: a dialog labelled by the title whose close button takes focus and keeps it. The first Escape shuts the preview and puts focus back on that photo; a second one shuts the folder with focus on its button.",
      ],
    },
  ],
  whenToUse: ["Three to seven photos that belong together: an album, attachments, a project's assets.", "Places where opening a folder should feel tactile."],
  whenNotToUse: ["File managers and long lists people scan: use a table or a grid.", "Files without pictures.", "A hand of arbitrary cards with no preview: use [Fan Stack](/docs/fan-stack)."],
};

export default meta;
