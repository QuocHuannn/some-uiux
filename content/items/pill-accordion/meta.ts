import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pill-accordion",
  title: "Pill Accordion",
  description:
    "A column of frosted pills that each grow into a card. Open one and it swells to fit its story, pushing the pills below it down, while its label steps aside and the text settles in; paddles beside the column step to the previous or next card and a close button folds it back. One card at a time, focus moves into the card and back to its pill, Escape closes, and the paddles keep focus at either end.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "A feature or place tour laid over a full-bleed picture that changes with the open card",
    "Plan details, product specs or FAQ answers where each answer is a short paragraph",
    "Stops on a route, steps of a story, or rooms of a space, browsed one at a time with the paddles",
  ],
  examples: [
    { title: "Pill Accordion", controls: [], registry: ["pill-accordion"] },
    { title: "Plan details", controls: [], registry: ["pill-accordion"] },
  ],
  registry: ["pill-accordion"],
  props: [
    {
      rows: [
        { name: "items", type: "{ id: string; label: string; content: ReactNode; icon?: ReactNode }[]", description: "The pills in order. content sizes its card up to 400px wide; icon replaces the plus." },
        { name: "value / defaultValue", type: "string | null", default: "null", description: "Id of the open card, controlled or uncontrolled. null shows every item as a pill." },
        { name: "onValueChange", type: "(id: string | null) => void", description: "Called on open, close and every paddle step. Use it to change a backdrop, as the first example does." },
        { name: "label", type: "string", description: "Accessible name of the list." },
        { name: "previousLabel / nextLabel / closeLabel", type: "string", default: '"Previous" / "Next" / "Close"', description: "Names of the paddles and the close button. Name what they move through: \"Next stop\"." },
        { name: "className / style", type: "string / CSSProperties", description: "The root's class and style. Card widths follow the root's width (it is a size container)." },
      ],
    },
  ],
  handles: [
    "The pill grows between the measured box of its label and the measured box of its card, so cards fit their text with no fixed heights",
    "The label leaves at once and comes back only after the card has mostly shrunk, so it never spills over the card; the text arrives once the card has room",
    "Opening moves focus into the card and closing moves it back to the pill, in the same commit as the pill turns inert, so focus cannot fall to the page",
    "The paddles turn aria-disabled at either end instead of disabled, so pressing Next on the last card keeps focus where it is",
    "Escape anywhere inside closes the open card without closing an enclosing dialog",
    "Covered pills leave the Tab order and closed cards are inert",
  ],
  states: [
    { state: "Pill", moves: "Frosted pill with a plus and a label", timing: "-" },
    { state: "Opening", moves: "Pill grows to the card, label fades and shrinks, text rises in", timing: "450ms, text after 150ms" },
    { state: "Closing", moves: "Text drops out fast, card shrinks, label returns", timing: "150ms text, 450ms size, label after 200ms" },
    { state: "Paddle step", moves: "One card shrinks while the next grows", timing: "450ms" },
    { state: "Reduced motion", moves: "Cards switch size at once; only opacity changes", timing: "150ms" },
  ],
  worksWith: [
    { slug: "accordion", title: "Accordion", note: "The everyday stack of collapsible sections, several open at once if you like." },
    { slug: "morphing-dialog", title: "Morphing Dialog", note: "A card that grows into a full dialog." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each pill is a button with aria-expanded and aria-controls pointing at its card, a group named by the pill's label. Focus lands on the card when it opens, so a screen reader reads the story straight away; the paddles then read their names and stay put, and each step announces the new card's label and position politely.",
        "Over a picture, keep the glass readable: the pills use the theme background at 70% with a blur. Check contrast against the brightest part of your image.",
      ],
    },
  ],
  whenToUse: ["Three to eight short stories, read one at a time, where the motion and the glass add a sense of place."],
  whenNotToUse: [
    "Long answers, nested content, forms or several sections open at once: use [Accordion](/docs/accordion).",
    "Settings or anything people scan side by side: use a list or a table.",
  ],
};

export default meta;
