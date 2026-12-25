import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "scratch-reveal",
  title: "Scratch Reveal",
  description:
    "A foil you rub off with a finger or the mouse to see what is under it: a code, a name, an answer. A plain button under it opens it without scratching, and until it is open the content cannot be reached, selected or read out.",
  section: "Blocks",
  category: "Engagement",
  usedFor: ["A code on a loyalty or holiday card", "A name drawn for a gift exchange", "Flash cards and quiz answers"],
  examples: [
    { title: "Scratch Reveal", controls: [], registry: ["scratch-reveal"] },
    { title: "Who do you buy for?", controls: [], registry: ["scratch-reveal"] },
    { title: "Words for the market", controls: [], registry: ["scratch-reveal"] },
  ],
  registry: ["scratch-reveal"],
  props: [
    {
      title: "ScratchReveal",
      rows: [
        { name: "children", type: "ReactNode", default: "required", description: "What is under the foil. It gives the panel its height." },
        { name: "label", type: "string", default: "required", description: "What this is, for the group and for what is read out." },
        { name: "foilText", type: "string", default: "\"Scratch here\"", description: "Printed on the foil." },
        { name: "openLabel", type: "string", default: "\"Open without scratching\"", description: "The button under it. It is always there." },
        { name: "footer", type: "ReactNode", default: "\"Opened\"", description: "Takes the button’s place afterwards: a date, a condition, a next step." },
        { name: "revealed / defaultRevealed", type: "boolean", description: "Open from outside, or from the start. Closing it again lays a fresh foil." },
        { name: "onReveal", type: "(by: \"scratch\" | \"button\") => void", description: "Called once, when it opens." },
        { name: "brush / finish", type: "number", default: "36 / 0.5", description: "Width of the scratch in px, and the share to rub off before the rest falls away." },
        { name: "panelClassName / className", type: "string", description: "Classes for the panel and for the whole." },
      ],
    },
  ],
  handles: [
    "The foil covers from the first paint, so the answer never flashes by while the page loads.",
    "Sideways strokes scratch; moving up or down over it still scrolls the page.",
    "A change of theme or width prints the foil again and keeps what was rubbed off.",
    "Buttons and links under the foil work once it is open, not before.",
    "It draws only while something moves.",
  ],
  states: [
    { state: "Scratching", moves: "The foil tears along the stroke, flakes fall, the shine follows the hand", timing: "with the hand" },
    { state: "Half rubbed off, or the button", moves: "The rest of the foil fades", timing: "360ms" },
    { state: "Reduced motion", moves: "No flakes; the foil goes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "copy-button", title: "Copy Button", note: "For a code under the foil." },
    { slug: "voucher-drift", title: "Voucher Drift", note: "Where the code is spent." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["Under the foil the content is inert and hidden from screen readers. The button opens it for everyone who cannot or does not want to scratch; focus then moves to what it opened, and that it is open is announced."] },
    { title: "What it does not hide", paragraphs: ["The content is in the page’s source from the start. If looking early would matter, as with a prize of real value, decide the result on your server and fetch it in onReveal."] },
  ],
  whenToUse: ["Finding out is part of the fun, and nothing is lost by opening it."],
  whenNotToUse: ["Anything people need to get on with what they came for: just show it.", "Text that can be covered again, such as spoilers: use [Spoiler Dust](/docs/spoiler-dust).", "Chances and prizes: [Prize Wheel](/docs/prize-wheel) lists the odds."],
};

export default meta;
