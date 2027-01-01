import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "gift-unwrap",
  title: "Gift Unwrap",
  description:
    "A wrapped present that holds your content: a voucher, a code, a photo. Pull an end of the ribbon and the bow slips undone, the lid comes off and the content rises out of the tissue paper. Let go too early and the bow pulls itself tight again. A button under it opens it too, and wraps it again.",
  section: "Components",
  category: "Effects",
  usedFor: ["A gift card, a voucher or a code from one person to another", "A reward at the end of something: a streak, a year, a finished course", "An announcement to a team or a family that is worth opening"],
  examples: [
    { title: "Gift Unwrap", controls: [], registry: ["gift-unwrap"] },
    { title: "Not before the day", controls: ["It is the day"], registry: ["gift-unwrap", "switch"] },
    { title: "Papers and ribbons", controls: [], registry: ["gift-unwrap"] },
  ],
  registry: ["gift-unwrap"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "What is in the box, at the size it has anywhere else. It is inert and out of sight until the present is open." },
        { name: "label", type: "string", description: "What this is: \"Noor's present\". Names the group and is read out when it is unwrapped or wrapped." },
        { name: "open / defaultOpen", type: "boolean", default: "false", description: "Whether it is open: controlled, or at first. A change from the page plays the whole move, and can turn round halfway." },
        { name: "onOpenChange", type: '(open, by: "drag" | "tap" | "button") => void', description: "The knot was pulled open, the present was tapped, or the button was pressed. With `open` set, leave it false to refuse: the bow ties itself again." },
        { name: "openLabel / closeLabel", type: "string", default: '"Unwrap it" / "Wrap it again"', description: "The button under the present. `closeLabel={null}` leaves it out once the present is open." },
        { name: "footer", type: "ReactNode", description: "Beside the button once it is open." },
        { name: "paper", type: "string", default: "a deep var(--chart-1)", description: "Colour of the paper: any CSS colour, or a mix of theme colours." },
        { name: "pattern", type: '"plain" | "dots" | "stripes" | "check" | "sprigs"', default: '"dots"', description: "What is printed on the paper." },
        { name: "patternColor", type: "string", default: "ribbon and paper mixed", description: "Colour of the print." },
        { name: "ribbon", type: "string", default: "a pale var(--chart-4)", description: "Colour of the ribbon. Its shade and its sheen are worked out from it." },
        { name: "tag", type: "string", description: "A few words on a paper tag at the bow: \"For Noor\". A long one is squeezed a little; more than about 22 letters are cut on the paper and still read out in full." },
        { name: "confetti", type: "number", default: "0", description: "Pieces thrown up as the lid comes off, in the colours of the present. 20 to 40 is plenty." },
        { name: "size", type: "number", default: "by the content, 215 to 338", description: "Width of the box in px. It gets smaller where there is no room." },
        { name: "className", type: "string", description: "On the whole." },
      ],
    },
  ],
  handles: [
    "The ribbon is a simulated rope. An end hangs slack until it is taut; from there every pixel takes ribbon out of the bow, faster from the loop on that side. Either end can be pulled, in any direction",
    "Once the knot gives, both ends are one ribbon. It stays in the hand until you let go, then falls and turns over",
    "Let go before that, press Escape or lose the touch, and the ribbon runs back in and the loops fill again. Nothing is called",
    "Box, lid and bow are solid: one light from the top left, folds in the paper, a shadow under the lid. All of it is SVG, so it is sharp at any size and is there before the page runs",
    "The place the content needs is kept from the start, so the page does not move. Open, the content stands in front of the box at its own size and nothing cuts it off",
    "A tap on the present opens it as well. By touch, up and down on the box still scrolls the page; the ribbon takes the finger for itself",
    "Opening and wrapping are one move that runs both ways: it can be turned round at any point",
    "Nothing moves by itself: the bow nods once when a mouse comes over it. At rest, off screen and in a hidden tab nothing runs",
  ],
  states: [
    { state: "Wrapped", moves: "One nod as the mouse arrives", timing: "About 700 ms" },
    { state: "Pulling", moves: "The end stays under the finger, the loops slip smaller", timing: "1:1" },
    { state: "Let go early", moves: "The ribbon runs back, the loops fill", timing: "About 500 ms" },
    { state: "Pressed or tapped", moves: "An end is pulled for you", timing: "460 ms" },
    { state: "Opening", moves: "Bands run off, the lid pops up and comes to lean behind the box, the content rises and grows to its size", timing: "About 1.2 s" },
    { state: "Being wrapped", moves: "The same way back, then the bow is tied", timing: "About 1 s" },
    { state: "Reduced motion", moves: "Open and wrapped at once, no confetti. An end still follows the hand", timing: "-" },
  ],
  worksWith: [
    { slug: "scratch-reveal", title: "Scratch Reveal", note: "For a code or a prize on a flat card." },
    { slug: "veil-reveal", title: "Veil Reveal", note: "A cloth over something that is already in its place." },
    { slug: "ribbon-button", title: "Ribbon Button", note: "The sender's side: a bow on the button that sends the gift." },
    { slug: "confetti", title: "Confetti", note: "For a bigger burst, from onOpenChange." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The button under the present opens it and wraps it again, says which it will do, and tells assistive tech whether the content is shown (aria-expanded). With `closeLabel={null}` it leaves once pressed, and the focus moves to the content. Pulling and tapping are extras for the pointer.",
        "Until the present is open the content is inert and hidden: it cannot be focused, selected, found or read out. It can be reached from the moment it is opened, a second before it has risen, and is inert again as soon as wrapping starts. If the content had the focus when it is wrapped, the focus moves to the button.",
        "The state is announced politely after a pull, a tap or a press. The drawing is hidden from assistive tech; the words on the tag are not.",
      ],
    },
    {
      title: "It is a wrapper, not a lock",
      paragraphs: ["The content is in the page from the start. For a code that must not be found early, render the children only once they may be seen."],
    },
    {
      title: "Room",
      paragraphs: ["The lid stays inside the component, so a card round it can have `overflow: hidden`. The ribbon goes where the hand takes it and falls past the button; there a parent that clips cuts it off.", "It is made for something the size of a card. The box keeps its size: round content taller than a screen it stands alone in the middle, far from its button."],
    },
  ],
  whenToUse: ["One present, from someone or for something, opened once.", "Content that is a thing in itself: a card, a ticket, a picture."],
  whenNotToUse: [
    "Hiding a number or a picture that is part of the page: use [Veil Reveal](/docs/veil-reveal).",
    "An action, like sending or publishing: use [Ribbon Button](/docs/ribbon-button).",
    "Something people open every day: the move takes more than a second.",
  ],
};

export default meta;
