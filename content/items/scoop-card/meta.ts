import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "scoop-card",
  title: "Scoop Card",
  description:
    "A card with a round object resting in a scoop of its edge: a product photo, a coin, a face. Lift the object and the edge clings to it, springs closed and settles; put it back and the edge gives way again. Fill, hairline and shadow follow the edge.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Product cards where the photo should feel like a thing you could pick up",
    "A reward, a gift or a voucher the reader takes from the card",
    "A profile or host card with a face set into its side",
  ],
  examples: [
    { title: "Scoop Card", controls: [], registry: ["scoop-card"] },
    { title: "The object leaves", controls: [], registry: ["scoop-card", "button"] },
    { title: "On any edge", controls: ["Edge", "Top End Bottom Start", "Along the edge", "How deep"], registry: ["scoop-card", "segmented-control", "slider"] },
  ],
  registry: ["scoop-card"],
  props: [
    {
      rows: [
        { name: "object", type: "ReactNode", description: "The round thing in the scoop. It is cut to a circle and fills it. Pass null and it leaves and the edge closes; pass it again and it comes back." },
        { name: "size", type: "number (px)", default: "88", description: "Diameter of the object." },
        { name: "side", type: "\"top\" | \"bottom\" | \"start\" | \"end\"", default: "\"top\"", description: "The edge it rests in. start and end follow the reading direction." },
        { name: "position", type: "number, 0 to 1", default: "0.5", description: "Where along the edge. It stops short of the corners by itself. On an edge hardly longer than the scoop it stays in the middle and the corners beside it get tighter; leave at least size + 2 × gap." },
        { name: "sink", type: "number, 0 to 1", default: "0.5", description: "How much of the object is inside the card." },
        { name: "gap", type: "number (px)", default: "8", description: "Space between the object and the edge around it." },
        { name: "fillet", type: "number (px)", default: "14", description: "Radius of the curves that lead into the scoop." },
        { name: "radius", type: "number (px)", default: "20", description: "Radius of the card's corners." },
        { name: "liftOn", type: "\"object\" | \"card\" | \"none\"", default: "\"object\"", description: "What lifts the object: pointing at it, or anywhere on the card. Keyboard focus counts as pointing. On touch it is up while the finger is down." },
        { name: "lifted", type: "boolean", description: "Lifted or not, when you hold the state. Wins over liftOn." },
        { name: "onLiftedChange", type: "(lifted: boolean) => void", description: "Called when pointing or focus would lift the object or put it back." },
        { name: "liftBy", type: "number (px)", default: "just clear of the edge", description: "How far the object lifts." },
        { name: "border", type: "boolean", default: "true", description: "A hairline along the outline." },
        { name: "shadow", type: "\"none\" | \"sm\" | \"lg\"", default: "\"sm\"", description: "Depth under the card, following the scoop." },
        { name: "className / style / …div props", type: "string / CSSProperties", description: "On the card. It keeps a margin on the side of the object for the part that sticks out, so with start or end set the width on a wrapper and not on the card. --su-scoop-depth holds the depth of the scoop for your padding; --su-scoop-fill and --su-scoop-line set the colours; --su-scoop-page is the colour around the card, used only before the outline is drawn." },
      ],
    },
  ],
  handles: [
    "Three arcs that meet without a corner, drawn as one path, so hairline and shadow follow the scoop in every current browser.",
    "The scoop's circle is the object's circle plus the gap, so the space is even all round at any size or depth.",
    "Can be turned round at any moment: the object and the edge keep their speed when the pointer leaves halfway.",
    "Reserves room outside the card for the part of the object that sticks out.",
    "The area that lifts the object stays put while the object moves, so it does not flicker at the rim.",
    "Mirrors in right-to-left pages.",
  ],
  states: [
    { state: "At rest", moves: "Nothing; no script runs", timing: "-" },
    { state: "Lifted", moves: "Object rises clear of the edge; the edge closes after it, swells a little and settles", timing: "Two springs, about 450ms" },
    { state: "Put back", moves: "Object drops in; the edge gives way a little too far and comes back", timing: "Two springs, about 450ms" },
    { state: "object is null", moves: "Object rises further and fades; the edge closes", timing: "About 450ms" },
    { state: "Reduced motion", moves: "Every change lands at once", timing: "None" },
  ],
  worksWith: [
    { slug: "notch-frame", title: "Notch Frame", note: "Several things of any shape along the edges of one large surface." },
    { slug: "corner-badge", title: "Corner Badge", note: "A badge or avatar in the corner, in CSS alone." },
    { slug: "avatar", title: "Avatar", note: "A face to rest in the scoop." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The object is read before the card's own content. Give a photo an alt text when it says something the card does not, and leave it empty otherwise. The object can be a button: focus lifts it like the pointer does.",
        "An object that has left is out of reach of the keyboard and of screen readers. Say what happened in a status line, as the second example does.",
      ],
    },
    {
      title: "Before JavaScript",
      paragraphs: ["In server HTML the card is a plain rounded box and the object has a ring in the page colour, which looks close to the scoop until the outline is drawn. It prints that way too."],
    },
  ],
  whenToUse: ["One round thing is what the card is about, and picking it up means something."],
  whenNotToUse: [
    "Long lists: a row of scoops is hard to scan. Use a plain [Avatar](/docs/avatar) or a thumbnail.",
    "Square pictures or wide controls on the edge: use [Notch Frame](/docs/notch-frame).",
  ],
};

export default meta;
