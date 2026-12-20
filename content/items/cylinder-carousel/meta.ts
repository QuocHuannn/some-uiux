import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cylinder-carousel",
  title: "Cylinder Carousel",
  description:
    "Items stand in an endless loop on the wall of a cylinder: inside it the front item is smallest and the walls grow toward you, outside it the front item is largest. Drag and flick with momentum, swipe on a trackpad, click an item, use the arrows or Previous and Next; an optional auto-roll stops once you take over.",
  section: "Components",
  category: "Media",
  usedFor: [
    "Browsing a small set of visual choices with some delight: palettes, covers, collections, characters",
    "A picker where the front item is the choice (an avatar, a mascot, a theme) and a button confirms it",
    "A showcase strip on a landing page that rolls slowly until someone grabs it",
  ],
  examples: [
    { title: "Cylinder carousel", controls: ["Shape", "Concave Convex", "Motion", "Auto-roll"], registry: ["cylinder-carousel", "segmented-control", "switch"] },
    { title: "Pick a mascot", controls: [], registry: ["cylinder-carousel", "button"] },
  ],
  registry: ["cylinder-carousel"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "One element per item; each is placed in a square cell that scales with its place on the wall." },
        { name: "label", type: "string", description: "Names the carousel for screen readers." },
        { name: "itemLabel", type: "(index: number, count: number) => string", default: "\"3 of 8\"", description: "Names each item; it is also what gets announced. Include the item's name." },
        { name: "variant", type: "\"concave\" | \"convex\"", default: "\"concave\"", description: "Inside the cylinder (front smallest, lifted) or outside it (front largest, raised on an arch)." },
        { name: "itemSize", type: "number", default: "200", description: "Largest item side in px. Items shrink so the row fits narrow containers." },
        { name: "visibleItems", type: "number", default: "5", description: "Items fully in view; one more is half visible at each edge." },
        { name: "minScale", type: "number", default: "0.55", description: "Scale of the smallest item, 0.2 to 0.95." },
        { name: "arc", type: "number", default: "35% of the item size", description: "Curve depth in px between the front and the edge items; 0 lays them in a straight row." },
        { name: "dragSpeed", type: "number", default: "1.5", description: "Items rolled per item width dragged." },
        { name: "snap", type: "boolean", default: "true", description: "Come to rest with an item exactly in front." },
        { name: "autoRotate / autoRotateSpeed", type: "boolean / number", default: "false / 0.4", description: "A slow roll (items per second) until someone drags, presses a key or a button. Adds a Pause button." },
        { name: "defaultIndex / onIndexChange", type: "number / (index: number) => void", default: "0", description: "Item in front at first; called whenever another item reaches the front, during a roll too." },
        { name: "height", type: "number", default: "item size + arc", description: "Stage height in px. The default leaves room for the lifted items." },
        { name: "controls", type: "boolean", default: "true", description: "Previous and Next buttons under the stage (and Pause with autoRotate)." },
        { name: "announce", type: "boolean", default: "true", description: "Says the front item politely after keyboard and button moves. Turn off when many carousels share a page." },
        { name: "className", type: "string", description: "Class on the root." },
      ],
    },
  ],
  handles: [
    "Size, height and spacing come from one perspective projection, so the row reads as a curved surface, not a scaled list",
    "A flick keeps the hand's speed: the roll glides on past the snap point on a soft spring and settles; every way of moving it lands on the same spring",
    "Vertical swipes and the vertical wheel still scroll the page; only sideways movement rolls it",
    "Only the front item is reachable: the others are inert, so Tab and screen readers never land on a half-hidden item",
    "The auto-roll stops for good on the first drag, key or button press, and pauses under the mouse, while focus is inside, offscreen and in a hidden tab",
    "Lost pointer capture, a cancelled touch or a mouse released outside the window end the drag and settle it",
  ],
  states: [
    { state: "Drag", moves: "Wall follows the hand", timing: "1:1 × dragSpeed" },
    { state: "Release / flick", moves: "Glides on with the release speed, settles on an item", timing: "spring, about 1s" },
    { state: "Arrow / button / click", moves: "Rolls one item, or the short way to the clicked item", timing: "spring" },
    { state: "Auto-roll", moves: "Slow continuous roll", timing: "autoRotateSpeed" },
    { state: "Paused", moves: "Settles on the nearest item", timing: "spring" },
    { state: "Reduced motion", moves: "No glide and no auto-roll; moves land at once, drags still follow the hand", timing: "instant" },
  ],
  worksWith: [
    { slug: "cover-flow", title: "Cover Flow", note: "Turning cards on a depth rail, for pictures with captions." },
    { slug: "lens-carousel", title: "Lens Carousel", note: "Another playful rail with a magnifying lens." },
    { slug: "item-carousel", title: "Item Carousel", note: "A plain, scroll-snapping row for many items." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The root is a labelled region with the carousel role description. The stage takes focus (its name says which item is in front) and rolls with the arrow keys, Home and End; Previous and Next do the same for pointer and switch users. Each item is a slide group named by itemLabel; only the front one is reachable, so controls inside it work and the rest stay out of the way.",
        "Keyboard and button moves are announced once the roll settles; drags are not, because the person can see what they are doing. Auto-roll has a Pause button and stops when someone takes control.",
      ],
    },
  ],
  whenToUse: ["Five to fifteen visual items where browsing should feel playful and the front item matters."],
  whenNotToUse: [
    "Many items or items people must compare: use a grid or [Item Carousel](/docs/item-carousel).",
    "Text-heavy cards: the edge items are scaled and curved away, so their text is hard to read.",
  ],
};

export default meta;
