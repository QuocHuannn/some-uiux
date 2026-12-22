import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "inline-testimonials",
  title: "Inline Testimonials",
  description:
    "Customer quotes woven into a paragraph. The people you mention carry their face in the line; press one and the text parts under that line to unfold what they said, right where you were reading. Press another and the quote moves to them. The lines around it keep their breaks, and nothing floats over the page.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["The paragraph under a hero, with the proof inside it", "An about or pricing page that would rather tell than show a wall of cards", "A case study that names the people it talked to"],
  examples: [{ title: "Inline Testimonials", controls: [], registry: ["inline-testimonials"] }],
  registry: ["inline-testimonials"],
  props: [
    {
      rows: [
        { name: "text", type: "string", default: "required", description: "The paragraph, with {{id}} where a person is named. Punctuation that touches a name stays with it at the end of a line." },
        { name: "testimonials", type: "InlineTestimonial[]", default: "required", description: "Each is { id, name, short?, role, quote, photo?, href?, linkLabel? }. short is what the line calls them; initials stand in for a missing photo; href adds a link after the role." },
        { name: "open / defaultOpen / onOpenChange", type: "string | null / string | null / (id | null) => void", default: "- / null / -", description: "The person whose quote is open." },
        { name: "className", type: "string", description: "Type size, line height and width come from here, such as \"text-xl leading-8\"; faces and quotes scale with the type." },
      ],
    },
  ],
  handles: [
    "Finds the last word of the line you pressed in and opens the quote after it, so no line above or below breaks differently.",
    "Finds the place again when the column changes width or a web font arrives.",
    "Swaps the words and slides the pointer when the next person is on the same line; folds one and unfolds the other when they are not.",
    "Works the same with a finger, a mouse and a keyboard: a press, never a hover.",
  ],
  states: [
    { state: "Open", moves: "The text parts and the quote unfolds under the line", timing: "glide (about 410ms)" },
    { state: "Another person, same line", moves: "The words change and the pointer slides over", timing: "glide (about 410ms)" },
    { state: "Close", moves: "The quote folds and the text closes up", timing: "fast (120ms)" },
    { state: "Reduced motion", moves: "The quote is there or gone at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "testimonials", title: "Testimonials", note: "Many quotes at once, as a masonry grid." },
    { slug: "hover-card", title: "Hover Card", note: "A small card over the page for a mention." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Every name is a button that says whether its quote is open and points at it; the paragraph still reads as one sentence. The quote comes right after its line in reading order, as a blockquote with its author. Escape closes it and puts focus back on the name.",
      ],
    },
    {
      title: "Writing it",
      paragraphs: ["Let the sentence say what each person got out of it, and let the quote add what only they could say. Two or three people in a paragraph is enough."],
    },
  ],
  whenToUse: ["Two to four quotes that back up something you are saying right now."],
  whenNotToUse: ["More quotes than sentences: use [Testimonials](/docs/testimonials).", "Mentions in a chat or comment: use [Hover Card](/docs/hover-card)."],
};

export default meta;
