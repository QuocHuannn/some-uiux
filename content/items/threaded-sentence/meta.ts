import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "threaded-sentence",
  title: "Threaded Sentence",
  description:
    "A headline whose underlines continue as coloured cords into a picture below it. Every marked word has its own cord, which slips through the gaps in the text and becomes one part of the drawing. Point at a word or tap it to set its part in motion, or point at a part to light up its word. Text and drawing are plain data.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["The first screen of a landing page", "Explaining how the parts of a product hang together", "A short story with one drawing"],
  examples: [
    { title: "Threaded Sentence", controls: [], registry: ["threaded-sentence"] },
    { title: "A house that runs on the sun", controls: ["Time of day", "Noon Evening Night Still"], registry: ["threaded-sentence"] },
  ],
  registry: ["threaded-sentence"],
  props: [
    {
      title: "ThreadedSentence",
      rows: [
        { name: "text", type: "string", default: "required", description: "\"Hoist the [sail] in the [wind|flag].\" A word in brackets is the part with that id, or with the id behind the bar. A word without a part stays plain text." },
        { name: "picture", type: "ThreadedPicture", default: "required", description: "{ width, height, parts }. Its size in its own units, and its parts from back to front." },
        { name: "value / defaultValue", type: "string | null", default: "- / null", description: "The part that is held in motion, by id. Controlled or not. Pointing at another word goes before it." },
        { name: "onValueChange", type: "(value: string | null) => void", description: "A word or a part was pressed, or let go with a second press or Escape." },
        { name: "draw", type: "boolean", default: "true", description: "Draw it once when it comes into view. false: it is there from the start." },
        { name: "as", type: "\"p\" | \"h1\" | \"h2\" | \"h3\"", default: "\"p\"", description: "The element of the sentence." },
        { name: "paper", type: "string", default: "var(--background)", description: "What it lies on, for the small gap between a thread and the letters. Inside a card pass var(--card)." },
        { name: "className / textClassName", type: "string", description: "The size and the font of the text come from textClassName." },
      ],
    },
    {
      title: "ThreadedPart",
      rows: [
        { name: "id", type: "string", default: "required", description: "What the word in brackets names. A part no word names is drawn without a thread." },
        { name: "color", type: "string", default: "required", description: "Any CSS colour: of the part, its thread and the underline." },
        { name: "paths", type: "{ d, width?, color?, fill? }[]", default: "required", description: "SVG path data, drawn one after the other. The thread arrives where the first line starts, so begin there. fill makes a flat shape, 0 to 1 opaque." },
        { name: "move", type: "{ by, amount, origin?, seconds? }", description: "by: swing (degrees), turn (degrees per second), shift ([x, y]) or grow ([x, y] as a share)." },
        { name: "follow", type: "string", description: "Rides on that part: the flag goes where the boat goes, and keeps its own move." },
        { name: "also", type: "string[]", description: "Parts that are stirred along with it." },
      ],
    },
  ],
  handles: [
    "Each thread looks for its own gap between the words, line by line, and looks again when the width, the font or the text changes.",
    "Marked words may wrap: each line of them is underlined, and the thread leaves from the last one.",
    "The end of a thread stays tied to its part while the part moves.",
    "A new picture or a new text after the first one is simply there; it is not drawn a second time.",
    "On a phone a tap holds a part in motion and a second tap lets it go. Pointing with a mouse is enough on a desk.",
  ],
  states: [
    { state: "First time in view", moves: "The underlines run out of the text one after the other and draw the picture", timing: "1.7s each, 0.26s apart" },
    { state: "Pointing at a word", moves: "The other threads fade, a bump runs along the thread and the part starts to move", timing: "400ms, then as long as it is pointed at" },
    { state: "Pointing at a part", moves: "It moves at once and the bump runs up to its word", timing: "400ms" },
    { state: "Leaving", moves: "The part swings out and stands where it stood; what turns goes on to where it began", timing: "about 1s" },
    { state: "Out of view", moves: "Nothing runs", timing: "none" },
    { state: "Reduced motion", moves: "The picture is there from the start. Pointing fades the others, nothing moves", timing: "0ms" },
  ],
  worksWith: [
    { slug: "button", title: "Button", note: "Under it, for the one thing to do next." },
    { slug: "inline-object-headline", title: "Inline Object Headline", note: "Objects inside the line instead of under it." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The sentence reads as one sentence; its marked words are buttons that say whether they are held. The picture shows what the words already say and is hidden from screen readers.",
        "Tab goes from word to word and moves its part, Enter or Space holds it, Escape lets go and stops the motion.",
      ],
    },
    {
      title: "Drawing your own",
      paragraphs: [
        "Draw with single lines, about 6 units wide in a picture 560 wide, and give each part one colour. Start the first line of a part at its top or on the side its word is on: that is where the thread comes in. Three to six parts read best.",
      ],
    },
  ],
  whenToUse: ["One sentence can say what the product is made of, and each part of it can be drawn."],
  whenNotToUse: ["The words are links to pages: a button that looks like a link would mislead.", "Marking a word without a picture: use [Marked Heading](/docs/marked-heading).", "A diagram people have to work with: use [Diagram Viewer](/docs/diagram-viewer)."],
};

export default meta;
