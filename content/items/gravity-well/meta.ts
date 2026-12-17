import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "gravity-well",
  title: "Gravity Well",
  description:
    "A grid of tiles that sags toward the pointer like a stretched sheet with a weight on it. Tiles close to it tip inward, get smaller and darker, and tuck beneath the tiles around them, each on its own loose spring so a quick move leaves a wobble behind. A click, a tap or Space rolls a shockwave out through the grid.",
  section: "Components",
  category: "Effects",
  usedFor: ["A team, cohort or community wall where a little play is welcome", "A landing section that shows breadth at a glance: many avatars, products or icons", "A playful picker, where the shockwave's tile becomes the pick"],
  examples: [{ title: "Gravity Well", controls: ["Columns", "Fit 7 4", "Strength", "0.6 1 1.4"], registry: ["gravity-well", "segmented-control"] }],
  registry: ["gravity-well"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "One tile per child: an img, an avatar, an icon or any small content. Each is wrapped in a square, rounded cell; images fill it with object-fit: cover. Children keep their own semantics and alt text." },
        { name: "columns", type: "number", description: "Fixed column count. Without it, as many columns fit as minTileSize allows." },
        { name: "minTileSize", type: "number", default: "64", description: "With no columns given, tiles never get narrower than this many px." },
        { name: "gap", type: "number", default: "10", description: "Gap between tiles in px." },
        { name: "radius", type: "number", default: "170", description: "Reach of the well in px." },
        { name: "strength", type: "number", default: "1", description: "How hard the well pulls, 0 to 1.5. It also sets how far tiles shrink." },
        { name: "onPulse", type: "(origin: { x: number; y: number }, index: number) => void", description: "A shockwave was sent by a click, a tap, Space or Enter: its origin in px from the grid's top left and the index of the tile nearest to it." },
        { name: "label", type: "string", default: "\"Tiles\"", description: "Accessible name of the grid." },
        { name: "className / style", type: "-", description: "On the root." },
      ],
    },
  ],
  handles: [
    "Lets the well chase the pointer without overshooting, and fades its pull up on entry and down on exit",
    "Gives every tile its own slightly bouncy spring toward where the well wants it: leaning in, but never past the centre, smaller and dimmer the deeper it sits, and stacked under the tiles around it",
    "Rolls up to four shockwaves outward from clicks, taps or keys; each pushes tiles out and back once as its front passes",
    "Keeps every tile in its grid slot and moves it only by transform, opacity and z-index, so the reading and tab order never change",
  ],
  states: [
    { state: "Pointer over the grid", moves: "Tiles around it lean in, shrink and dim", timing: "spring" },
    { state: "Pointer leaves", moves: "The well fades; tiles wobble back into place", timing: "about 0.7s" },
    { state: "Click, tap, Space or Enter", moves: "A shockwave rolls outward, nudging each tile once", timing: "720px/s" },
    { state: "Keyboard", moves: "The well sits on the current tile, shown by a focus ring; arrows move it", timing: "spring" },
    { state: "Reduced motion", moves: "Tiles stay still; only the keyboard ring moves", timing: "instant" },
  ],
  worksWith: [
    { slug: "avatar", title: "Avatar", note: "Ready-made round or square tiles for a people wall." },
    { slug: "photo-grid", title: "Photo Grid", note: "For a collection people need to browse rather than play with." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The grid is a single tab stop: a named group (aria-roledescription \"gravity well\") holding a list of your tiles. Arrows carry the well across tiles, Home and End reach the first and last one, and Space or Enter fires a pulse outward from wherever the well is resting; a focus ring shows that tile. The hint is linked as its description.",
        "The motion adds no meaning: nothing is announced, tiles never leave their slots, and touch keeps vertical page scrolling (touch-action: pan-y), so a sideways drag pulls the well and an up or down swipe scrolls. Pointer focus shows no ring.",
      ],
    },
    {
      title: "Content",
      paragraphs: ["Use a uniform set of 20 to 60 square tiles. Tie onPulse to something that helps, like picking or opening the tile under it, or leave it as a moment of play."],
    },
  ],
  whenToUse: ["A wall of many similar small things where play is the point."],
  whenNotToUse: [
    "Anything people need to read or hit accurately, such as a file picker: keep the grid still.",
    "Large photo collections: use [Photo Grid](/docs/photo-grid) or [Infinite Moodboard](/docs/infinite-moodboard).",
  ],
};

export default meta;
