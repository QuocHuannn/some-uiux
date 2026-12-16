import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cover-flow",
  title: "Cover Flow",
  description:
    "A rail of pictures seen in depth: one card faces you while the rest turn toward it and step back to either side, each on a soft floor shadow above a faint reflection. Drag it and let go to throw it several cards, swipe sideways on a trackpad, click a side card or use the arrow keys; the picture inside each card slides a little as the rail moves, and the caption follows the card in front.",
  section: "Components",
  category: "Media",
  usedFor: ["Browsing six to twelve pictures one at a time: prints, rooms, collections, album art", "A showcase rail at the top of a gallery or portfolio page", "Picking one visual item from a short set before opening its details"],
  examples: [{ title: "Cover Flow", controls: ["Reflection", "Show reflections", "In front"], registry: ["cover-flow", "switch"] }],
  registry: ["cover-flow"],
  props: [
    {
      rows: [
        { name: "items", type: "CoverFlowItem[]", default: "required", description: "Cards left to right: { id, title, subtitle?, meta?, image, imagePosition?, alt? }; alt falls back to title. Your own extra fields reach renderCaption." },
        { name: "label", type: "string", default: "required", description: "Names the carousel." },
        { name: "index / defaultIndex", type: "number", default: "- / 0", description: "The card in front. Pass index (with onIndexChange) to own it." },
        { name: "onIndexChange", type: "(index: number) => void", description: "Fires with the new centre card: once the rail comes to rest, and mid-drag each time the centre changes." },
        { name: "renderCaption", type: "(item, index) => ReactNode", description: "Your own caption under the rail in place of title, subtitle and meta." },
        { name: "reflection", type: "boolean", default: "true", description: "The faded mirror image under each card." },
      ],
    },
  ],
  handles: [
    "One spring carries the whole rail, so a key, a button, a click on a side card, a throw and a trackpad swipe all move along the same path, and a new input mid-flight turns it from where it is",
    "A throw lands where its release speed carries it (up to four cards); a short, fast throw still advances one card, and beyond either end the rail resists and springs back",
    "Card poses are set in card widths, so the rail scales with its container (cards are 38% of its width, between 136 and 256px) and the first paint already shows the right pose",
    "Sideways trackpad scroll moves the rail directly and settles on a card when the swipe ends; vertical scroll and vertical swipes stay with the page",
    "Cards more than four places away are hidden; the picture in each card drifts against the rail's movement inside its frame",
    "Previous and Next disable at the ends and hand focus to the rail when they do",
  ],
  states: [
    { state: "Rail moves", moves: "Cards slide, turn and scale with distance from the front; pictures drift inside their frames", timing: "spring" },
    { state: "New card in front", moves: "The caption slides in from the direction of travel", timing: "280ms" },
    { state: "Dragged past an end", moves: "The rail stretches less and less, then springs back", timing: "spring" },
    { state: "Reduced motion", moves: "No turn and no drift; the rail jumps between cards; a drag longer than 40px, or a single trackpad swipe, moves exactly one", timing: "0ms" },
  ],
  worksWith: [
    { slug: "lightbox", title: "Lightbox", note: "Open the front picture at full size." },
    { slug: "carousel", title: "Carousel", note: "Slides of any content in a flat row." },
    { slug: "fan-stack", title: "Fan Stack", note: "A decorative hand of cards that fans on hover." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The section is a carousel named by label. The rail is one tab stop (a group whose name says how many pictures there are and that the arrow keys move it); Left and Right step, Home and End jump. Every card is a slide named \"3 of 8: title\", and only the centre card is exposed to assistive technology.",
        "Previous and Next buttons sit under the caption for pointer and switch users. After a move you make, the card now in front is read out in a polite live region; nothing is announced on load.",
      ],
    },
  ],
  whenToUse: ["Six to twelve pictures meant to be seen singly.", "Showcase rails that should feel physical under a drag, a throw or a trackpad swipe."],
  whenNotToUse: ["Slides with text, forms or cards of mixed content: use [Carousel](/docs/carousel).", "Large libraries people scan: use a grid with a [Lightbox](/docs/lightbox)."],
};

export default meta;
