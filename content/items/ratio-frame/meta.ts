import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ratio-frame",
  title: "Ratio Frame",
  description:
    "A compact size panel for exports, canvases and artboards. A small preview frame glides to the current shape, preset ratios carry a glyph of their own shape and preview on hover, and the width and height fields can be scrubbed or typed. With the lock on, changing either side keeps the ratio exact, even across many edits.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Export and download dialogs for images, posters and slides",
    "New canvas or artboard size in an editor",
    "Picking a frame for generated images or video",
  ],
  examples: [{ title: "Ratio Frame", controls: [], registry: ["ratio-frame"] }],
  registry: ["ratio-frame"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "{ width, height }", default: "1600 × 2000", description: "The size in px, controlled or not. Sides are rounded and clamped to min and max." },
        { name: "onValueChange", type: "(size) => void", description: "Every change: a preset, a typed value, each step of a scrub." },
        { name: "presets", type: "{ width, height, label? }[]", default: "1:1, 4:5, 4:3, 3:4, 3:2, 2:3, 16:9, 9:16", description: "Ratio buttons, four to a row. The one matching the current size is pressed. An empty list hides the grid." },
        { name: "linked / defaultLinked / onLinkedChange", type: "boolean", default: "true", description: "The ratio lock." },
        { name: "min / max", type: "number", default: "16 / 8192", description: "Smallest and largest side." },
        { name: "label", type: "string", default: '"Aspect ratio"', description: "Heading of the panel and its accessible name." },
        { name: "announce", type: "boolean", default: "true", description: "Read preset picks and the lock in a polite live region." },
        { name: "className", type: "string", description: "Classes for the panel." },
        { name: "ratioName(width, height)", type: "string", description: "\"16:9\" when the sides reduce to small whole numbers, \"1.85:1\" otherwise." },
      ],
    },
  ],
  handles: [
    "A preset keeps the long side and fits the other one, so a portrait poster switched to 16:9 becomes landscape at the same length instead of shrinking.",
    "The lock remembers the exact fraction (a preset's own, or the sides when it went on), so a dozen scrubs and typed values never drift off 4:5 through rounding.",
    "When one side would pass min or max, the other is brought back so the locked ratio still holds.",
    "Hovering a preset with a mouse previews it in the frame and the readout; leaving puts the current shape back. Touch skips the preview.",
    "The fill scales and the corner marks translate: transform only, on the kit glide spring.",
    "Width and height are the kit's Scrub Input: drag the W or H label, type arithmetic such as 1080*2, arrows step by 1 and Shift by 10.",
  ],
  states: [
    { state: "Preset", moves: "Frame and corners glide to the new shape; the button turns solid", timing: "410ms glide" },
    { state: "Hover preview", moves: "Frame glides to the hovered ratio and back on leave", timing: "410ms glide" },
    { state: "Scrub or type", moves: "Frame follows each change; the other side follows when locked", timing: "410ms glide" },
    { state: "Custom ratio", moves: "No preset pressed; the readout shows the reduced ratio", timing: "—" },
    { state: "Reduced motion", moves: "Frame jumps to each shape", timing: "0ms" },
  ],
  worksWith: [
    { slug: "scrub-input", title: "Scrub Input", note: "The width and height fields." },
    { slug: "image-cropper", title: "Image Cropper", note: "When the ratio crops a picture you already have." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The panel is a labelled section. Presets are toggle buttons named \"Ratio 4:5\" with aria-pressed; the lock is a toggle button \"Lock aspect ratio\". Width and height are spin-button style fields named Width and Height.",
        "A polite status reads a preset pick with the new size (\"16:9, 2400 by 1350\") and the lock (\"Ratio locked at 3:4\"). Scrubs and typing are not announced: the field's own value is.",
        "The preview is decorative and hidden from assistive technology.",
      ],
    },
  ],
  whenToUse: ["Setting an output size where the shape matters as much as the numbers."],
  whenNotToUse: [
    "Cropping an existing picture: use [Image Cropper](/docs/image-cropper).",
    "A single dimension: one [Scrub Input](/docs/scrub-input) is enough.",
  ],
};

export default meta;
