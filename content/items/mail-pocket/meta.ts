import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "mail-pocket",
  title: "Mail Pocket",
  description:
    "An envelope with a card tucked inside. Press it and the card slides up out of the pocket with a slight tilt; press again and it slips back in. On a hover device the card peeks out a little while the pointer is over it. The envelope takes its colour from a theme token and shades itself from that colour, the card holds any picture or short text, and the whole thing is one disclosure button.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Revealing an invitation, a gift card or a thank-you note at the end of a flow",
    "A playful empty state or a welcome message with a picture inside",
    "A referral or reward page where the reveal is the moment",
  ],
  examples: [{ title: "Mail Pocket", controls: ["Envelope", "Accent Chart 3 Primary"], registry: ["mail-pocket"] }],
  registry: ["mail-pocket"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "The card face, about 224 × 144px: a picture, an illustration or a short note. No links or buttons inside, since it sits in a button." },
        { name: "label", type: "string", description: "Accessible name of the envelope, such as \"Postcard from Ines\"." },
        { name: "open / defaultOpen", type: "boolean", default: "false", description: "Card out, controlled or uncontrolled." },
        { name: "onOpenChange", type: "(open: boolean) => void", description: "Called on every press. Call preventDefault in onClick to stop the change." },
        { name: "color", type: "string", default: '"var(--chart-1)"', description: "Envelope colour, any CSS colour. The lit front and the flap are mixed from it, so a theme token stays on theme." },
        { name: "disabled", type: "boolean", description: "Keeps the card where it is and dims the envelope." },
        { name: "className / style / …", type: "ButtonHTMLAttributes", description: "Passed to the button. aria-describedby is joined with the card's own description." },
      ],
    },
  ],
  handles: [
    "A real button with aria-expanded: Enter and Space open and close it, and screen readers hear the state.",
    "While the card is out, the button is described by the card, so its text or the picture's sr-only description is read with the name.",
    "The card slides and tilts with CSS transforms on the kit glide curve, so a press during the slide reverses from where it is.",
    "The hover peek only exists on devices with hover; a tap on a phone never leaves the card half out.",
    "The envelope colour sits in one --su-mp variable; the front sheet and the flap are color-mix blends of it, lighter towards the light.",
  ],
  states: [
    { state: "Closed", moves: "Card inside, top edge showing in the V", timing: "static" },
    { state: "Hover (closed)", moves: "Card lifts 8px", timing: "--su-dur-glide, glide" },
    { state: "Open", moves: "Card rises 68px and tilts 5°", timing: "--su-dur-glide, glide" },
    { state: "Close", moves: "Card slides back in", timing: "--su-dur-glide, glide" },
    { state: "Disabled", moves: "Nothing moves; envelope at 50%", timing: "—" },
    { state: "Reduced motion", moves: "Card jumps between in and out", timing: "0ms" },
  ],
  worksWith: [
    { slug: "confetti", title: "Confetti", note: "A burst when the card comes out for a reward." },
    { slug: "emboss-surface", title: "Emboss Surface", note: "A pressed seal on the card face." },
  ],
  notes: [
    {
      title: "Style",
      paragraphs: [
        "An expressive object for a moment of delight, not a container for content people need to read or act on. Put the information that matters next to it in plain text, as the example does with its hint line.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The card face is inside the button, so give a picture an sr-only description or keep the text short; it is read as the description once the card is out.",
      ],
    },
  ],
  whenToUse: ["A single reveal on a celebration, welcome or reward screen."],
  whenNotToUse: [
    "Dense data UI and lists of messages: an inbox needs rows, not envelopes.",
    "Content with links, forms or actions: open a Dialog or a Popover instead.",
    "Anything people must find quickly: the card is hidden until pressed.",
  ],
};

export default meta;
