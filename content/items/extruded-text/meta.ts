import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "extruded-text",
  title: "Extruded Text",
  description: "Solid 3D type with no WebGL: each letter is a short stack of layers in theme tones, lit from where the pointer is. The extrusion swings away from the light, and letters sink like keycaps under the pointer and press in on a click or tap.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["Launch or hero headline", "A keyboard or hardware themed page", "A big word on an empty state", "Event or campaign title"],
  examples: [
    { title: "Extruded Text", controls: ["Layers", "8 12 16", "Length", "Short Medium Long", "Base", "Follow the pointer Pause"], registry: ["extruded-text"] },
    { title: "Shortcuts launch hero", controls: [], registry: ["extruded-text"] },
  ],
  registry: ["extruded-text"],
  props: [
    {
      rows: [
        { name: "text", type: "string", default: "required", description: "The words. Split into user-perceived characters, so accents and emoji stay whole; words never break inside." },
        { name: "as", type: "\"div\" | \"span\" | \"p\" | \"h1\" … \"h6\"", default: "\"div\"", description: "Element to render. Use a heading tag when the words are a title: screen readers get them as plain text." },
        { name: "depth", type: "number", default: "12", description: "Layers behind each letter, 6 to 16. More layers give a smoother side and cost more DOM (layers × letters)." },
        { name: "length", type: "number (em)", default: "0.2", description: "How far the extrusion reaches at rest. A pointer flick can stretch it to 1.35× for a moment." },
        { name: "color", type: "string", default: "\"foreground\"", description: "The letter faces: a theme token, a CSS variable or any CSS colour. The side tones are mixed from it and the background, lighter near the face in light mode and darker in dark." },
        { name: "accent", type: "string", description: "A colour for the deepest layer only, like a coloured base under grey keys." },
        { name: "interactive", type: "boolean", default: "true", description: "The light follows the pointer and letters dip and press. false gives a still 45° extrusion." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the light at rest. It also rests offscreen, in hidden tabs and with prefers-reduced-motion; a press still sinks the key." },
        { name: "className / style / …", type: "HTML attributes", description: "On the root. Size the type with className (text-[64px], font weight, tracking)." },
        { name: "Motion", type: "springs, transform only", description: "Two springs on requestAnimationFrame: the light (slightly under-damped, so a flick swings past and settles) and one per key (critical, no wobble). The loop sleeps as soon as both settle." },
      ],
    },
  ],
  handles: [
    "Draws each letter as a column of layers in tones mixed from the face colour and the background, so light and dark themes both read as solid type.",
    "Points the extrusion away from the pointer anywhere on the page, shortening it when the pointer is right over the word instead of flipping, with a spring that carries a fast flick past its target.",
    "Sinks the letters near the pointer a little and presses the one under a click or tap all the way, folding its column into the base.",
    "Writes transforms straight onto each layer and skips unchanged letters, and only listens to the pointer while the word is on screen in a visible tab.",
    "Keeps the words readable to screen readers as plain text, with the layers hidden, and lets you render a heading with as.",
    "Re-measures the letters on resize and when web fonts land.",
  ],
  states: [
    { state: "Rest", moves: "Extrusion to the bottom right at 45°", timing: "none" },
    { state: "Pointer moves", moves: "The extrusion swings away from the pointer and the letters under it dip", timing: "spring, about 0.4s to settle" },
    { state: "Press a letter", moves: "The key sinks into its base, and rises on release", timing: "spring, about 0.15s" },
    { state: "Pointer leaves the page / touch ends", moves: "The light returns to rest", timing: "spring" },
    { state: "Offscreen / hidden tab / paused", moves: "Rest pose, no listeners on the pointer", timing: "none" },
    { state: "Reduced motion", moves: "Still 45° extrusion; a press sinks the key at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "aurora-text", title: "Aurora Text", note: "Colour moving inside the letters instead of depth; pick one effect per view." },
    { slug: "caustics-background", title: "Caustics Background", note: "A bold word over moving light; keep the extrusion short so the two do not compete." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The root holds the words once as screen-reader text; the layered letters are aria-hidden, so the heading is read once and in order. The letters are not focusable and do nothing on press: the keycap dip is feedback, not an action, so never use it as a button.",
        "Every layer is plain text in theme colours. In forced-colours mode the layers are hidden and only the face shows.",
      ],
    },
    {
      title: "Cost",
      paragraphs: [
        "Each letter renders depth + 1 spans: a 14-letter headline at 12 layers is about 180 spans. Keep it to one short headline per view, and lower depth for long words or small sizes where the side is barely visible.",
      ],
    },
  ],
  whenToUse: ["One short, bold headline that should feel physical: a launch, a keyboard or hardware story, a campaign title."],
  whenNotToUse: [
    "Body copy, long headings or small type: the side layers blur letters below about 32px.",
    "Text that must stay selectable: the layers make the visible text unselectable (screen readers still read it).",
    "Colour or shimmer emphasis inside running text: use [Aurora Text](/docs/aurora-text) or [Shimmer Text](/docs/shimmer-text).",
  ],
};

export default meta;
