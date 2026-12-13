import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "inline-object-headline",
  title: "Inline Object Headline",
  description: "A display headline with small things set between its words (photos, glyph tiles, faces) that pop in the first time it scrolls into view. The objects can be toggles the visitor presses, and the last word can swap together with its own object.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Landing page hero", "Pick what you have", "Product with many inputs", "Team or community intro"],
  examples: [
    { title: "Inline Object Headline", controls: ["Pressable objects", "Replay pop"], registry: ["inline-object-headline"] },
    { title: "End word swap", controls: [], registry: ["inline-object-headline"] },
  ],
  registry: ["inline-object-headline"],
  props: [
    {
      rows: [
        { name: "parts", type: "(string | HeadlineObject)[]", description: "Words and objects in reading order. An object is { node, label?, shape?, tilt?, onPress?, pressed? }." },
        { name: "object.shape", type: "\"tile\" | \"round\" | \"bare\"", default: "\"tile\"", description: "A rounded square, a circle for faces, or no box at all for cut-out art." },
        { name: "object.tilt", type: "number", default: "0", description: "A small turn in degrees, so the objects look placed by hand." },
        { name: "object.onPress / pressed", type: "() => void / boolean", description: "Turns the object into a toggle button named by its label. Once one is pressed, the others show as dashed empty slots with a plus." },
        { name: "swap", type: "{ items, value?, onValueChange?, interval?, className? }", description: "A slot at the end whose word changes together with its object. Controlled with value, or it moves on every interval ms (2400) while in view." },
        { name: "as", type: "\"h1\" | \"h2\" | \"h3\" | \"p\"", default: "\"h1\"", description: "The element, for the right heading level." },
        { name: "objectSize", type: "string", default: "\"0.86em\"", description: "Object size against the type, so it scales with the font." },
        { name: "pop", type: "boolean", default: "true", description: "Pop the objects in the first time the headline is in view. false shows them in place." },
      ],
    },
  ],
  handles: [
    "Sets objects in the line of type at the height of the letters, so the headline wraps like text at every width.",
    "Pops the objects in once, one after another from the first, when the headline first comes into view; the server markup is already the final state.",
    "Makes objects toggle buttons when they get onPress: pressed ones keep their tile, the rest turn into dashed slots with a plus.",
    "Swaps the last word with its object on a timer while in view, or from your value, and reads every word once to assistive tech.",
    "Keeps the heading readable as plain words; decorative objects are hidden from screen readers.",
  ],
  states: [
    { state: "First in view", moves: "Objects grow from 0.8 with a small turn, one after another", timing: "pop spring, 40ms apart, once" },
    { state: "Word swap", moves: "The old word and object lift out, the new pair rises in", timing: "180ms out, 280ms in, ease out" },
    { state: "Press", moves: "The object toggles; unpressed ones become dashed slots", timing: "180ms, ease out" },
    { state: "Server, reduced motion", moves: "Objects in place, first swap word shown", timing: "none" },
  ],
  worksWith: [
    { slug: "word-rotate", title: "Word Rotate", note: "A changing word with no object." },
    { slug: "display-heading", title: "Display Heading", note: "The plain display headline for the same spot." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The heading reads as its words. Objects without onPress are decoration and carry aria-hidden.",
        "Pressable objects are buttons with aria-pressed, named by their label, so give every pressable object a label.",
        "The swap slot exposes all of its words once, as a list; the copy that moves is hidden.",
      ],
    },
  ],
  whenToUse: [
    "A landing headline with a few small pictures, glyphs or faces between the words.",
    "A headline where visitors tap the objects to choose (ingredients, tools, teammates), or whose last word cycles with a picture.",
  ],
  whenNotToUse: [
    "One changing word and nothing else: use [Word Rotate](/docs/word-rotate).",
    "A plain headline on an app screen, where motion is a distraction.",
  ],
};

export default meta;
