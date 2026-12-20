import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "foldable",
  title: "Foldable",
  description:
    "A folded card that opens like a book. The cover turns on its spine in 3D, softening out of focus as it stands up and sharpening as it lies flat, while the page underneath lights up from its shadow. Drag it and the cover follows the hand, flick or let go past halfway and a spring carries it over, tap to turn it; a slider and an Open button under the card do the same from the keyboard. Covered faces are inert and the open spread stays centred.",
  section: "Components",
  category: "Media",
  usedFor: [
    "An invitation, a greeting or a thank-you card that is opened rather than scrolled",
    "A folded map, menu or programme where the inside spread is the point",
    "A playful reveal on a profile or a product page: the outside teases, the inside tells",
  ],
  examples: [
    { title: "Foldable", controls: [], registry: ["foldable"] },
    { title: "Trail map spread", controls: [], registry: ["foldable"] },
  ],
  registry: ["foldable"],
  props: [
    {
      rows: [
        { name: "cover", type: "ReactNode", description: "The outside of the card, shown while it is closed." },
        { name: "insideLeft / insideRight", type: "ReactNode", description: "The two pages of the open spread: the back of the cover and the page under it. To run one drawing across both, render it twice at 200% width, anchored left and right (second example)." },
        { name: "open / defaultOpen", type: "boolean", default: "false", description: "Open or closed, controlled or uncontrolled. A controlled change turns the cover on the spring." },
        { name: "onOpenChange", type: "(open: boolean) => void", description: "Called when the cover comes to rest on the other side, not while it moves." },
        { name: "label", type: "string", description: "Accessible name of the card; the slider is named after it (\"How far … is open\")." },
        { name: "pageWidth", type: "string", default: '"min(15rem, calc((100cqw - 1rem) / 2))"', description: "Width of one page as a CSS length. The default keeps the open spread inside the container on a phone. Height is 7/5 of it." },
        { name: "controls", type: "boolean", default: "true", description: "The slider and the Open/Close button under the card. Turn them off only if you give keyboard users another way to open the card." },
        { name: "openLabel / closeLabel", type: "string", default: '"Open" / "Close"', description: "Labels of the toggle button." },
        { name: "className / style", type: "string / CSSProperties", description: "The root's class and style. The root is a size container." },
      ],
    },
  ],
  handles: [
    "The cover follows a sideways drag 1:1 over one and a half page widths, and a release is projected from the hand's speed to pick the side, then finished on a spring that keeps that speed",
    "A tap turns the card, but taps on links and buttons inside the open card stay theirs",
    "Only sideways drags fold the card; a vertical swipe still scrolls the page on a phone",
    "A lost pointer (the window loses focus, the pointer is cancelled) settles the cover instead of leaving it mid-turn",
    "Faces that are turned away or covered are inert, so Tab only reaches what you can see; a focused control that folds away hands focus to the slider",
    "Every frame writes only transforms and opacity: the soft focus is a blurred copy of the face that fades in, the shading an overlay",
    "The slider and the button follow the cover as it moves, from the hand, the spring or a controlled change",
  ],
  states: [
    { state: "Closed", moves: "Cover on top, page beneath in its shadow", timing: "-" },
    { state: "Turning", moves: "Cover rotates on its spine, blurs most when upright, spread slides to stay centred, page lights up", timing: "spring, about 700ms" },
    { state: "Drag", moves: "Cover follows the hand", timing: "live" },
    { state: "Open", moves: "Both inside pages lie flat, sharp and lit", timing: "-" },
    { state: "Reduced motion", moves: "Tap and button jump to the other side; no blur; drag still follows the hand", timing: "instant" },
  ],
  worksWith: [
    { slug: "page-curl", title: "Page Curl", note: "A short flip book of several pages." },
    { slug: "holo-card", title: "Holo Card", note: "A single card that turns over to show its back." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a group named by label. Keyboard and screen-reader users open it with the slider (arrows, Page Up and Page Down, Home and End) or the Open button; both read the cover's state as Closed, Open or a percentage. Only the visible faces are in the accessibility tree: put the important words on the inside pages as real text, not only in a drawing.",
      ],
    },
    {
      title: "Content on the faces",
      paragraphs: [
        "Each face renders twice, once sharp and once blurred for the turn, so keep faces presentational or idempotent: no effects that must run once, no fixed ids. The blurred copy is inert and hidden from assistive technology.",
      ],
    },
  ],
  whenToUse: ["One card with an outside and an inside, where opening it is part of the experience."],
  whenNotToUse: [
    "Several pages to read in order: use [Page Curl](/docs/page-curl).",
    "Information people need at a glance: show it flat in a card.",
  ],
};

export default meta;
