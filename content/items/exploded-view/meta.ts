import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "exploded-view",
  title: "Exploded View",
  description:
    "A product screen taken apart by scrolling. The screen tips back and turns, its layers drift apart in depth with an upright label on a thin line for each, then every layer in turn rises out of the stack while a caption explains it, and at the end everything folds back into a single upright screen. The sample is a four-layer delivery tracker; pass any markup as layers.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Launch pages showing the parts a screen is made of", "A design system page that shows surface, content and overlay as separate parts", "A case study about craft and hierarchy"],
  examples: [
    { title: "Exploded View", controls: [], registry: ["exploded-view"] },
    { title: "Your own layers", controls: ["onStopChange"], registry: ["exploded-view"] },
  ],
  registry: ["exploded-view"],
  props: [
    {
      rows: [
        { name: "title / description", type: "string", default: '"How the tracking screen stacks" for the sample', description: "Heading and intro beside (or above) the stage. Beside your own layers nothing is written for you." },
        {
          name: "layers",
          type: "ExplodedLayer[]",
          default: "SAMPLE_LAYERS",
          description: "Listed from the lowest layer up. Each one is { id, name, body, art, detail? }; art is any markup laid out at `size`, shown as a picture only, so put what matters in name and body.",
        },
        { name: "captions", type: "{ assembled, reassembled }", default: "SAMPLE_CAPTIONS", description: "Title and body for the two closed stops, the first and the last." },
        { name: "size", type: "[width, height]", default: "[300, 600]", description: "Design size of every layer in px. The stage scales it to fit, flat and separated." },
        { name: "length", type: "number", default: "0.8", description: "Scroll per stop as a share of the frame height. More gives each layer longer in focus." },
        { name: "onStopChange", type: "(stop) => void", description: "Fires when the stop nearest the scroll changes: 0 assembled, 1 to n the layers, n + 1 back together." },
        { name: "SAMPLE_LAYERS / SAMPLE_CAPTIONS / SAMPLE_SIZE", type: "exports", description: "The courier-tracking sample." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of layers or captions is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Scrolling happens inside the block's own frame, so it works on a page, in a docs card or in a dialog",
    "A spring trails the scroll position: the stack eases after a wheel flick and turns back smoothly when you reverse",
    "Labels never tilt: the block works out where each layer's edge lands on screen with the very maths the 3D transform uses, and pins the label's line there",
    "Labels are pushed apart in their column, so they never overlap even with six layers",
    "The scale is fitted to the stage twice, for the flat screen and for the open stack with its labels, and blended between",
    "The layer in focus lifts a little out of the stack; the rest fade back and their outlines turn dashed",
    "Below 520px of stage width the notes under the label names are hidden",
  ],
  states: [
    { state: "Assembled", moves: "Flat screen, upright, no labels", timing: "first stop" },
    { state: "Opening", moves: "Screen tips back and turns, layers part, then the labels appear one after another from the lowest layer", timing: "follows the scroll through a spring" },
    { state: "Layer in focus", moves: "Layer rises, outline in the primary colour, others fade; caption slides in from the scroll direction", timing: "300ms caption" },
    { state: "Closing", moves: "Labels fade, layers meet, the screen stands back up", timing: "last stop" },
    { state: "Reduced motion", moves: "Snaps from stop to stop: flat at both ends, fully open for each layer; captions only fade", timing: "160ms fade" },
  ],
  worksWith: [
    { slug: "zoom-into-ui", title: "Zoom Into UI", note: "Goes into one screen instead of apart." },
    { slug: "phone-scroll-story", title: "Phone Scroll Story", note: "Steps through whole scenes of an app." },
    { slug: "device-frame", title: "Device Frame", note: "The same screen, still and framed." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Tab reaches the scrolling frame, a named region; while it has focus every scrolling key works, so the keyboard drives the story just like a wheel. The 3D stage is only a picture (aria-hidden and inert). A visually hidden ordered list repeats each layer's name and text for screen readers.",
        'The stop buttons sit in a group named Stops, are named after the stop, and the current one has aria-current="step". Each new stop is read once from a polite region; nothing is read on load.',
      ],
    },
    {
      title: "Motion",
      paragraphs: ["Per frame, the spring's value goes straight into inline styles: one transform for the group, a depth and an opacity for each layer, and a position for each label. A React update happens only on a new nearest stop, and nothing but transforms and opacity ever animates."],
    },
  ],
  whenToUse: ["Explaining how one screen is put together, layer by layer.", "A showpiece section where the build quality of a UI is the message."],
  whenNotToUse: ["Teaching a flow across several screens: use [Phone Scroll Story](/docs/phone-scroll-story).", "Content people must read or click inside the screen: the layers are pictures here."],
};

export default meta;
