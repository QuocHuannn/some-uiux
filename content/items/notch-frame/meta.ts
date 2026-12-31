import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "notch-frame",
  title: "Notch Frame",
  description:
    "A card or hero whose outline flows around whatever sits on its edge: a logo in the corner, a menu, a button, a status. Fill, hairline, shadow and photo all follow the same path. Notches slide with their item, merge when they come close, and close up when it leaves.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "A hero photo with the logo, menu and main button set into its edge",
    "An editor canvas whose toolbar docks on any side",
    "A form or panel that makes room for a save bar only while there is something to save",
  ],
  examples: [
    { title: "Notch Frame", controls: [], registry: ["notch-frame"] },
    { title: "A toolbar that docks anywhere", controls: [], registry: ["notch-frame"] },
    { title: "Opens when there is something to say", controls: [], registry: ["notch-frame", "button"] },
  ],
  registry: ["notch-frame"],
  props: [
    {
      title: "NotchFrame",
      rows: [
        { name: "children", type: "ReactNode", description: "Ordinary content, with NotchItems anywhere among it. Leave room in the padding where an item sits, so text does not run under it." },
        { name: "radius", type: "number (px)", default: "24", description: "Radius of the frame's own corners." },
        { name: "gap", type: "number (px)", default: "8", description: "Space between an item and the edge that runs around it." },
        { name: "fillet", type: "number (px)", default: "14", description: "Radius of the curves that lead from the edge into a notch." },
        { name: "border", type: "boolean", default: "true", description: "A hairline along the whole outline, notches included." },
        { name: "shadow", type: "\"none\" | \"sm\" | \"lg\"", default: "\"sm\"", description: "Depth under the frame. It follows the outline too." },
        { name: "backdrop", type: "ReactNode", description: "A photo, gradient or video behind the content, cut to the outline." },
        { name: "className / style / …div props", type: "string / CSSProperties", description: "On the frame: its size and padding. --su-notch-fill and --su-notch-line set the surface and hairline colours; --su-notch-page is the colour around the frame, used only before the outline is drawn." },
      ],
    },
    {
      title: "NotchItem",
      rows: [
        { name: "side", type: "\"top\" | \"bottom\" | \"start\" | \"end\"", default: "\"top\"", description: "The edge it sits on. start and end follow the reading direction." },
        { name: "align", type: "\"start\" | \"center\" | \"end\"", default: "\"center\"", description: "Where along the edge. start and end put it in the corner, and the outline goes round the corner." },
        { name: "position", type: "number, 0 to 1", description: "Where along the edge as a number. Wins over align." },
        { name: "inset", type: "number (px)", default: "0", description: "Space kept from the frame's corners." },
        { name: "open", type: "boolean", default: "true", description: "false closes the notch and hides the item; it stays mounted and cannot be focused. Taking the item out of the tree closes the notch as well." },
        { name: "radius", type: "number (px)", default: "read from the item", description: "Corner radius the notch runs parallel to. Set it for an item without a rounded box of its own, such as a wordmark." },
        { name: "onMove", type: "(spot: { side, position }) => void", description: "Lets a NotchHandle inside move the item. Keep the spot in state and pass it back as side and position; a spot you do not pass back does not move anything." },
        { name: "sides", type: "NotchSide[]", default: "all four", description: "The edges it may be moved to." },
      ],
    },
    {
      title: "NotchHandle",
      rows: [
        { name: "label", type: "string", default: "\"Move\"", description: "The accessible name of the grip." },
        { name: "describe", type: "(spot) => string", default: "\"Top edge, 50%\"", description: "What a screen reader hears after a move by keyboard. Pass your own for other languages." },
        { name: "children", type: "ReactNode", default: "a dotted grip", description: "Your own icon." },
      ],
    },
  ],
  handles: [
    "One path draws everything, in every current browser: no seams between fill, hairline and shadow.",
    "Runs parallel to the item: the notch takes the item's corner radius plus the gap, so the space is even all round.",
    "Merges notches that come close and gives up a corner that has no room left, gradually, without a jump.",
    "Follows size changes of the frame and of every item, and works inside a zoomed or scaled parent.",
    "Items are ordinary elements above the content: links, menus and buttons work as usual.",
    "Mirrors in right-to-left pages.",
  ],
  states: [
    { state: "At rest", moves: "Nothing; no script runs", timing: "-" },
    { state: "Item opens or closes", moves: "The notch grows from the edge or closes, the item goes with it", timing: "Spring, about 350ms" },
    { state: "Item moves along an edge", moves: "Notch and item slide together, merging with others on the way", timing: "Spring, about 350ms" },
    { state: "Item moves to another edge", moves: "One notch closes, another opens", timing: "Spring, about 350ms" },
    { state: "Frame resizes", moves: "Outline redrawn at once", timing: "None" },
    { state: "Reduced motion", moves: "Every change lands at once", timing: "None" },
  ],
  worksWith: [
    { slug: "corner-badge", title: "Corner Badge", note: "One fixed badge in a card's corner, in CSS alone." },
    { slug: "scoop-card", title: "Scoop Card", note: "A round object resting in a card's edge." },
    { slug: "frame", title: "Frame", note: "Straight rules around a page's sections." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Items are read where they stand in the markup, so put a logo first and a save bar after the fields. A closed item is inert; if focus was inside, it goes to the frame. Move it somewhere better in your own handler when you know where, as the third example does.",
        "The grip works by keyboard: arrow keys slide along the edge and go round the corner at its end, an arrow towards another edge jumps there, Home and End go to the ends. Escape during a drag puts the item back.",
      ],
    },
    {
      title: "Before JavaScript",
      paragraphs: [
        "In server HTML the frame is a plain rounded card and each item has a ring in the page colour, so the page reads correctly until the outline is drawn. It prints that way too.",
      ],
    },
  ],
  whenToUse: ["Two or more things belong on the edge of one large surface, or a control on the edge comes, goes or moves."],
  whenNotToUse: [
    "Small cards in a grid: one notch each gets busy. Use [Corner Badge](/docs/corner-badge).",
    "Menus that open over the edge: put the popover in a portal, the frame does not make room for it.",
  ],
};

export default meta;
