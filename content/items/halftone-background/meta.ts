import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "halftone-background",
  title: "Halftone Background",
  description: "A picture printed as a rotated screen of dots, like a newspaper photo: a lit sphere, or any image of yours. A loupe under the pointer prints finer, and the print sweeps in the first time it comes into view.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["Editorial hero", "Print or design tool landing", "Team or speaker card", "Section divider with texture"],
  examples: [
    {
      title: "Halftone Background",
      controls: ["Subject", "Sphere Photo", "Cell", "Fine Default Coarse", "Angle", "45° 15° 0°", "Colour", "Loupe"],
      registry: ["halftone-background"],
    },
    { title: "Portrait card", controls: [], registry: ["halftone-background"] },
  ],
  registry: ["halftone-background"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the print. The root is relative and isolated; size it with className." },
        { name: "src", type: "string", description: "An image to print, same-origin or served with CORS headers. Without one, or if it can't be read, a sphere lit from the upper left is printed." },
        { name: "cell", type: "number", default: "9", description: "Distance between dots in px, before density (never below 4)." },
        { name: "angle", type: "number", default: "45", description: "Screen angle in degrees; 45 is the classic print angle." },
        { name: "loupe", type: "boolean", default: "true", description: "A loupe under the pointer, or under a finger while it drags, that prints at a 2.2× finer screen. Vertical scrolling still works on touch." },
        { name: "intro", type: "boolean", default: "true", description: "The print sweeps in diagonally the first time it is mostly in view. Off with reduced motion." },
        { name: "at / radius", type: "[number, number] / number", default: "[0.7, 0.48] / 0.34", description: "The sphere's centre and radius as fractions of the box. Below 768px wide the default sits higher and smaller, above centred copy." },
        { name: "clear", type: "boolean", default: "true", description: "Keeps the dots out from under your content (its lines of text, buttons and media) as one soft shape round the copy, so it stays readable on the print." },
        { name: "label", type: "string", description: "A text alternative when the picture is content (a portrait, a product): the box is announced as an image with this label. Without it the print is decorative and hidden from assistive tech." },
        { name: "density", type: "\"low\" | \"medium\" | \"high\" | number", default: "\"medium\"", description: "Scales the screen: denser is finer." },
        { name: "color", type: "string", default: "\"foreground\"", description: "Ink: a theme token, a CSS variable or any CSS colour. Light ink on a dark page prints the light, not the shade, so the picture never reads as a negative." },
        { name: "mask / focus", type: "BgMask / BgFocus", default: "\"none\" / \"none\"", description: "Fade mask and a quiet zone behind your content, as on every background." },
        { name: "intensity", type: "number", default: "1", description: "Ink amount, 0 to 1.5." },
        { name: "paused", type: "boolean", default: "false", description: "Skips the sweep, and the loupe jumps instead of gliding." },
        { name: "className / style", type: "-", description: "On the root." },
        { name: "Motion", type: "-", description: "Canvas. The print is drawn once per size, theme and image and copied; only the loupe redraws while it moves, and nothing runs offscreen or in a hidden tab. Reduced motion: no sweep, the loupe jumps." },
      ],
    },
  ],
  handles: [
    "Prints a lit sphere, or any same-origin image cropped to cover the box, as a rotated screen of dots sized by the tone.",
    "Follows light and dark: dark ink prints the shade, light ink prints the light.",
    "Shows a loupe under the pointer, or a dragging finger, that prints the same picture at a finer screen and glides after the hand.",
    "Sweeps the print in diagonally the first time it is mostly in view.",
    "Keeps the dots out from under your text, buttons and media, with a soft edge, and follows the content as it wraps.",
    "Redraws when the box resizes, the theme changes or the image loads; falls back to the sphere when the image can't be read.",
    "Stays behind your content: aria-hidden, pointer-transparent, with the shared fade masks and quiet zones; with `label` it is announced as an image instead, for a print that is content.",
  ],
  states: [
    { state: "Waiting to be seen", moves: "Nothing is printed until the box is 30% in view", timing: "none" },
    { state: "Sweep", moves: "Dots grow in along a diagonal front from the top left", timing: "about 1.4s, ease out" },
    { state: "Loupe", moves: "A circle prints finer under the pointer and glides after it; it opens and closes quickly", timing: "80ms lag" },
    { state: "Image loads", moves: "The print switches from the sphere to the image", timing: "instant" },
    { state: "Reduced motion", moves: "The full print at once; the loupe follows without gliding", timing: "0ms" },
  ],
  worksWith: [
    { slug: "dither-field", title: "Dither Field", note: "Dither Field draws light as square ordered-dither cells; Halftone prints round dots on a rotated screen." },
    { slug: "ascii-image", title: "ASCII Image", note: "Another print of a picture, in characters, for a component rather than a background." },
  ],
  notes: [
    {
      title: "Images",
      paragraphs: [
        "The picture is read from a canvas, so it must be same-origin or served with CORS headers. Anything else prints the sphere instead.",
        "Pick a picture with a clear subject and a quiet background: the screen keeps tone and shape, not fine detail.",
      ],
    },
  ],
  whenToUse: [
    "An editorial or print-flavoured hero, a section with texture, or a portrait card with character.",
  ],
  whenNotToUse: [
    "A photo people need to see clearly: show the photo.",
    "Behind long body copy: dots under text hurt reading; keep copy beside the subject or use focus.",
  ],
};

export default meta;
