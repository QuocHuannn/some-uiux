import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pixel-trail",
  title: "Pixel Trail",
  description:
    "A grid of pixels that light up under the pointer, or under a dragging finger, and fade behind it in a short trail. A quick stroke leaves an unbroken line. Put it behind a playful hero, an event page or an empty state; nothing moves until someone draws.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["A playful hero for an event, a studio or a game", "An empty state that rewards moving the pointer", "A section divider people can doodle on"],
  examples: [{ title: "Pixel Trail", controls: ["Pixel", "Fine Medium Coarse", "Shape", "Square Round", "Colour", "Grid Pause"], registry: ["pixel-trail"] }],
  registry: ["pixel-trail"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the field. The root is relative and isolated; size it with className. Pointer moves over the content draw too." },
        { name: "size", type: "number", default: "24", description: "Pixel size in px. density divides it: \"high\" gives smaller pixels." },
        { name: "fade", type: "number", default: "650", description: "Ms a pixel takes to fade. speed divides it." },
        { name: "shape", type: '"square" | "round"', default: '"square"', description: "Square pixels with a hairline gap, or round dots." },
        { name: "grid", type: "boolean", default: "false", description: "A faint resting grid, so the field reads as pixels before anyone moves." },
        { name: "color", type: "string", default: '"primary"', description: 'A theme token ("primary", "foreground", "chart-2"…), a CSS variable ("--brand") or any CSS colour.' },
        { name: "density", type: '"low" | "medium" | "high" | number', default: '"medium"', description: "Smaller pixels as it rises." },
        { name: "speed", type: "number", default: "1", description: "Fade speed multiplier. 0 turns the trail off." },
        { name: "mask / focus", type: "BgMask / BgFocus", default: '"none" / "none"', description: "Where the field fades out, and a quiet zone behind centred content." },
        { name: "intensity", type: "number", default: "1", description: "Overall strength, 0 to 1.5." },
        { name: "paused", type: "boolean", default: "false", description: "Draws nothing. Offscreen and hidden tabs do the same." },
        { name: "className / style", type: "-", description: "On the root." },
      ],
    },
  ],
  handles: [
    "Fills the pointer's path between two events cell by cell, so a fast stroke has no gaps",
    "Keeps only the lit pixels and redraws those, so a large field costs nothing at rest",
    "Stops its frame loop as soon as the last pixel has faded",
    "Follows the theme colour when the theme changes, and stays crisp under zoom",
  ],
  states: [
    { state: "Rest", moves: "Nothing (the grid, if on, is still)", timing: "none" },
    { state: "Pointer or finger moving", moves: "Pixels under the path light up and fade", timing: "fade ms" },
    { state: "Reduced motion", moves: "Pixels light at full strength and switch off whole, with no fade", timing: "fade ms" },
    { state: "Paused, speed 0, offscreen, hidden tab", moves: "Nothing is drawn", timing: "none" },
  ],
  worksWith: [
    { slug: "dot-spotlight", title: "Dot Spotlight", note: "A calmer pointer background for pages that should stay quiet." },
    { slug: "flickering-grid", title: "Flickering Grid", note: "A pixel field that moves on its own." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The field is decoration: it is hidden from screen readers and never takes clicks, so links and buttons on top work as usual.",
        "It only moves in answer to the pointer. Under reduced motion pixels still mark the pointer's path, but they switch off whole instead of fading. Keep body copy on a quiet zone (focus=\"center\") so the trail never sits behind small text.",
      ],
    },
  ],
  whenToUse: ["A playful page where a doodle invites people to move the pointer.", "A short hero or empty state with little text."],
  whenNotToUse: ["Behind forms or long copy: a moving trail pulls the eye from the text.", "A calm product surface: use [Dot Spotlight](/docs/dot-spotlight)."],
};

export default meta;
