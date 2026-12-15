import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "glass-card",
  title: "Glass Card",
  description:
    "A photo card for one featured person, place or product, with a glass panel along its foot. Under a mouse the card leans toward the pointer and the panel's rim catches a highlight where the pointer is; a press grows the panel upward into a short detail sheet.",
  section: "Components",
  category: "Effects",
  usedFor: ["A featured stay, venue or product", "A host, creator or team member card", "A hero card on a landing page", "A spotlight in a discovery grid"],
  examples: [
    { title: "Glass Card", controls: ["Open", "Tilt", "Off · 6° · 12°"], registry: ["glass-card"] },
    { title: "Edge cases", controls: [], registry: ["glass-card"] },
  ],
  registry: ["glass-card"],
  props: [
    {
      rows: [
        { name: "image / imageAlt", type: "string / string", description: "The photo behind the glass and its alt text; pass an empty alt when the photo is decorative." },
        { name: "title", type: "string", description: "The main line of the panel: a name, a place, a product." },
        { name: "subtitle", type: "ReactNode", description: "A second line under the title, cut with an ellipsis when long." },
        { name: "aside", type: "ReactNode", description: "A small element at the end of the header: a price, a rating, a status." },
        { name: "children", type: "ReactNode", description: "Detail content shown when open: a line of text, a few stats, one or two actions. Without children the card does not open and the header is plain text." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open: boolean) => void", default: "– / false / –", description: "Controlled or uncontrolled open state." },
        { name: "tilt", type: "number", default: "6", description: "Largest lean in degrees under a mouse; 0 turns it off. Touch never tilts." },
        { name: "className / style", type: "-", description: "On the card. Set its width here; it keeps a 4:5 ratio." },
      ],
    },
  ],
  handles: [
    "The header inside the glass is a native button exposing its state (aria-expanded) and the region it reveals (aria-controls); Enter or Space flips it",
    "Mouse and touch users can also tap the photo itself to flip it; controls inside the detail act on their own and leave the card as it is",
    "Escape inside the card closes it and returns focus to the header",
    "The detail is unmounted when closed, so its buttons are never focusable while hidden",
    "Detail taller than the card scrolls inside the panel",
    "Mouse and pen lean the card; touch skips the lean and only toggles",
  ],
  states: [
    { state: "Pointer over", moves: "The card leans toward the pointer and a highlight follows it along the panel's rim", timing: "soft spring, 170/24" },
    { state: "Pointer leaves", moves: "The card settles flat and the highlight fades", timing: "same spring" },
    { state: "Open", moves: "The panel grows upward, the detail fades up, the photo scales up slightly and the shade at the foot deepens", timing: "glide spring; detail 280ms after 80ms" },
    { state: "Close", moves: "The panel folds back to its header", timing: "120ms" },
    { state: "Reduced transparency / no backdrop-filter", moves: "The panel turns solid", timing: "none" },
    { state: "Reduced motion", moves: "No lean; the panel changes size and the detail appears at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "glass-surface", title: "Glass Surface", note: "The material of the panel." },
    { slug: "expandable-card", title: "Expandable Card", note: "Alternative: a dense card on a plain surface that grows for more room." },
    { slug: "parallax-card", title: "Parallax Card", note: "Alternative: depth from layered artwork rather than a glass panel." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Keyboard users open the card with the header button; the press on the photo is only a pointer shortcut. The detail is a labelled region the header points at while it is open.",
        "The panel uses the regular glass material with text in the foreground colour; check your own photos and keep long copy out of the panel. It turns solid when the reader asks for less transparency.",
      ],
    },
  ],
  whenToUse: ["One featured entity over a strong photo, where the picture sells and the details can wait for a press."],
  whenNotToUse: [
    "Dense grids of many cards: lean and glass on every tile get busy. Use a [Card](/docs/card).",
    "Content that needs a full page: link the card to the page instead.",
  ],
};

export default meta;
