import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sticker-peel",
  title: "Sticker Peel",
  description: "A board of die-cut stickers you can rearrange. Pull a sticker by its edge and the paper folds back along a real crease, backing side up; pull past halfway, tug fast or carry it off and it comes away, follows the hand and presses down where you let go. Enter lifts the focused sticker, arrow keys slide it, Enter presses it down and Escape sends it home.",
  section: "Components",
  category: "Effects",
  usedFor: ["Profile pages where people arrange earned badges", "A launch or brand page that lets visitors play with the marks", "Reward screens that hand out stickers to place"],
  examples: [
    { title: "Sticker Peel", controls: ["Layout", "Line them up Start over"], registry: ["sticker-peel", "button"] },
    { title: "Badge shelf", controls: [], registry: ["sticker-peel"] },
    { title: "Edge cases", controls: ["Case", "Twelve stickers Narrow Steep tilt"], registry: ["sticker-peel", "segmented-control"] },
  ],
  registry: ["sticker-peel"],
  props: [
    {
      title: "StickerPeel",
      rows: [
        { name: "items", type: "StickerItem[]", description: "The stickers, in paint order. Each starts at its own x, y and tilt." },
        { name: "placements", type: "Record<string, StickerSpot>", description: "Controlled spots by id, { x, y, tilt } with x and y as fractions of the board. New values from the host make the stickers slide over to them." },
        { name: "onPlacementsChange", type: "(placements) => void", description: "Called once a sticker is pressed down somewhere new, with the spot of every sticker. Store it to keep the arrangement; it works with or without placements." },
        { name: "label", type: "string", default: '"Sticker board"', description: "Accessible name of the board (a labelled group)." },
        { name: "instructions", type: "string", description: "Screen-reader description on every sticker, naming the pointer and keyboard paths. Translate it with the other strings." },
        { name: "formatStatus", type: "(action: \"lift\" | \"stick\" | \"return\", label: string) => string", description: "Text announced in the polite status after a user lifts, presses down or sends home a sticker." },
        { name: "children", type: "ReactNode", description: "Drawn on the board under the stickers: a printed plate, a texture, a frame." },
        { name: "className / style", type: "string / CSSProperties", description: "On the board. Give it a size (height or aspect ratio) and a surface here." },
      ],
    },
    {
      title: "StickerItem",
      rows: [
        { name: "id", type: "string", description: "Stable id, the key in placements." },
        { name: "label", type: "string", description: "Accessible name of the sticker, for example \"Night owl badge\"." },
        { name: "face", type: "ReactNode", description: "The printed artwork inside the paper border. Give it fixed dimensions; assistive tech skips it, so the label is what gets read." },
        { name: "x / y", type: "number", description: "Starting centre as fractions of the board, 0 to 1. Keep it inside the board; stickers are kept inside whenever they are pressed down." },
        { name: "tilt", type: "number", default: "0", description: "Starting tilt in degrees. A sticker keeps its tilt while carried." },
        { name: "cut", type: "\"circle\" | \"square\" | \"capsule\"", default: '"square"', description: "Outline of the die cut. Circles peel from the rim point nearest the hand, squares and capsules from the nearest corner." },
      ],
    },
  ],
  handles: [
    "The crease is the perpendicular bisector between the grabbed edge point and where the hand has pulled it, leaning at most 35° from that edge's outward direction, so a peel stays a small, tidy corner",
    "The flat part of the face is clipped to one side of the crease, and the backing is the same outline mirrored across it, so the fold lands exactly where the paper turns over; a shaded strip runs along the bend and a soft shadow falls under the flap",
    "With a mouse, the corner closest to the cursor rises 7px; switch corners and the raised one settles before its neighbour rises",
    "It comes off when the crease passes the middle of the sticker, on a tug faster than 1.3px/ms, or after a pull of about 90px; once free it grows by 3%, gains a soft shadow and trails the hand on a critically damped spring",
    "Carried past the board edge it resists on a rubber band, and it is pressed down inside the board, measured with its tilted box",
    "Placements are fractions of the board, so the arrangement scales with the container and survives resizes; the most recently touched sticker sits on top",
    "One rAF loop for the board, written to transforms and clip paths only; it sleeps when every spring is at rest",
  ],
  states: [
    { state: "Resting", moves: "Stickers flat at their spots", timing: "-" },
    { state: "Hover (mouse)", moves: "The nearest corner lifts a few px; leaving lays it flat", timing: "Critically damped spring" },
    { state: "Peeling", moves: "The crease follows the hand, backing side up, shade at the bend", timing: "Paper trails the hand slightly" },
    { state: "Let go while peeling", moves: "The paper lies back down with no bounce", timing: "Critically damped spring" },
    { state: "Carried", moves: "Lifted 3% with a shadow, follows the hand, rubber band at the edges", timing: "Critically damped spring" },
    { state: "Pressed down", moves: "Lands where it is (nudged inside the board) and the shadow fades", timing: "Critically damped spring" },
    { state: "Keyboard carry", moves: "Lifted; arrow keys slide it 8px (48px with Shift)", timing: "Glide spring" },
    { state: "Reduced motion", moves: "No hover lift or peel: a press lifts the sticker straight away and it tracks the pointer exactly; keyboard moves and drops are instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "holo-card", title: "Holo card", note: "Another tactile surface for a profile or a reward screen." },
    { slug: "button", title: "Button", note: "A reset or a tidy-up action next to the board, through controlled placements." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Screen readers meet a named group holding one focusable control per sticker: role=button, announced as a \"sticker\" through aria-roledescription, named by its label, marked aria-pressed while it is held, and described by one shared line about the pointer and keyboard. The printed artwork is hidden from them.",
        "Enter or Space lifts the focused sticker, arrow keys slide it, Enter or Space presses it down and Escape sends it back where it was lifted. Tabbing away from a carried sticker presses it down where it is. Focus never moves, so the sticker you work with keeps the ring.",
        "A polite status announces each lift, press and return made by the user.",
      ],
    },
  ],
  whenToUse: ["A single hands-on moment on a page: badges on a profile, marks on a product launch, stickers handed out on a reward screen.", "Collections of about a dozen stickers or fewer, where the arrangement is personal and not meaningful."],
  whenNotToUse: [
    "Order that carries meaning: use [Sortable](/docs/sortable).",
    "Notes people read and edit: use a list or cards instead.",
    "Busy work screens: it is for play, not for entering data.",
  ],
};

export default meta;
