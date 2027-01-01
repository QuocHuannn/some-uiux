import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "prowling-letters",
  title: "Prowling Letters",
  description:
    "A headline cut out of paper, with a heron standing behind it. It stands still until a pointer comes near. Then it follows with its eye and its head, walks slowly along the line, looks through a gap between the letters, and strikes: the letter rocks on its feet, nudges its neighbours and settles. The letters are cut from your own font, marks included, and the headline stays a real heading.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["The first line of a landing page with some character", "A page that was not found, or a list that is empty", "A short name or a cover"],
  examples: [
    { title: "Prowling Letters", controls: [], registry: ["prowling-letters"] },
    { title: "Page not found", controls: ["Check again"], registry: ["prowling-letters", "button"] },
    { title: "A short name", controls: ["Name", "Tea house Press Café", "Side", "Start Centre End", "Moves"], registry: ["prowling-letters", "segmented-control", "switch"] },
  ],
  registry: ["prowling-letters"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", default: "required", description: "The headline: text, or text with simple inline tags such as em. Letters keep the colour of their tag; a gradient clipped to the text is not followed when a letter moves." },
        { name: "as", type: '"h1" to "h6" | "p"', default: '"h2"', description: "The heading level." },
        { name: "side", type: '"start" | "center" | "end"', default: '"end"', description: "Where it waits behind the first line. start and end follow the reading direction." },
        { name: "word", type: "string", description: "A word it likes best: it waits behind this one. For a word further down it waits above it, on the first line. A word that is not there is ignored." },
        { name: "colors", type: "{ letters?, plumage?, pale?, beak?, eye? }", description: "Tokens, CSS variables or any CSS colour. Left out, the letters take the colour of the text and the bird is mixed from the theme's accent, muted text and chart-4. The dark feathers and the shadows are mixed from plumage and beak." },
        { name: "active", type: "boolean", default: "true", description: "false: a still picture of letters and heron. The pointer is ignored and nothing moves." },
        { name: "greet", type: "boolean", default: "true", description: "Once, when the headline is first on screen, the heron wakes, looks round and tries a letter. It takes just under five seconds. false: it sleeps until someone comes." },
        { name: "onStrike", type: "(letter: string, index: number) => void", description: "The beak has met a letter. index counts the letters from 0, without the spaces." },
        { name: "callLabel", type: "string | null", default: '"Call the heron"', description: "Name of the button that lies over the heron. A press or Enter sends it to a letter nearby. null leaves it out, for example when a button of your own uses call." },
        { name: "ref", type: "{ call(word?) }", description: "call() lets it choose a letter; call(\"word\") sends it to that word." },
        { name: "className / style", type: "-", description: "On the root. Set size, weight, line height and alignment here; the heading takes them over. Above the letters about one line stays free for the heron, so it never covers what stands above the headline." },
      ],
    },
  ],
  handles: [
    "Cuts any letter your font can draw: marks, digits, signs, other alphabets. Scripts that join their letters are cut word by word, emoji stay pictures.",
    "Lines break as in any heading, only between words. A word wider than the box makes the headline smaller instead of breaking.",
    "Finds the gaps and the holes of the letters itself, so the eye always shows when it looks through.",
    "Cuts again when the text, the font, the colours or the width change; the heron walks to its new place.",
    "Goes down behind the lines of a longer headline to reach a letter further below.",
    "Keeps the words readable all the time: the heron is set off from the edge of every letter in front of it, in light and dark, and a letter that is struck pushes its neighbours instead of sliding over them.",
    "Stays inside the page and inside a box that scrolls or clips, so nothing starts to scroll sideways.",
    "Holds still while someone selects the text.",
  ],
  states: [
    { state: "First on screen", moves: "It wakes, looks behind it, takes a few steps, looks through a gap, strikes one letter and goes back", timing: "just under 5s, once" },
    { state: "Pointer near", moves: "The neck goes up, the crest rises, eye and head follow", timing: "about 250ms" },
    { state: "Pointer on the letters, slow", moves: "It stalks along the line, then lowers its head and looks through the nearest gap; if the pointer stays on a letter, it strikes", timing: "2 to 3s" },
    { state: "Pointer on the letters, fast", moves: "It draws back and strikes the letter below the pointer", timing: "150ms back, 75ms out" },
    { state: "Struck letter", moves: "It rocks from corner to corner and pushes the neighbours it meets", timing: "about 1.5s" },
    { state: "Press, tap or call", moves: "It hurries to that letter and strikes", timing: "up to 2s across a wide line" },
    { state: "Pointer rests or leaves", moves: "It loses interest and walks back to its place; later it draws in its neck and sleeps", timing: "2.4s, then 7s" },
    { state: "At rest, asleep, off screen, hidden tab", moves: "Nothing runs", timing: "none" },
    { state: "Reduced motion, or active off", moves: "A still picture: it is bent over a letter it has just tipped", timing: "none" },
    { state: "High contrast mode", moves: "The plain heading", timing: "none" },
  ],
  worksWith: [
    { slug: "button", title: "Button", note: "Below it, for the one thing to do next." },
    { slug: "error-pages", title: "Error Pages", note: "What else a page that was not found should offer." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is one ordinary heading, read and copied as plain text; the drawing is hidden from screen readers. The button over the heron is the keyboard's way to it, one tab stop with a ring. When the button goes while it has the focus, for example with reduced motion switched on, the heading takes the focus. On a phone, tap a letter.",
        "The first show is shorter than five seconds and never repeats. Everything else answers to the pointer, a press or a call.",
      ],
    },
    {
      title: "Capitals in Safari",
      paragraphs: ["Where text-transform: uppercase turns one letter into two, as ß into SS, Safari reports the places of the letters wrongly and they overlap. Write such a headline in capitals yourself."],
    },
    {
      title: "Next to its neighbours",
      paragraphs: [
        "[AI Mascot](/docs/ai-mascot) is a character that reports a status; this heron reports nothing and belongs to one headline. [Threaded Sentence](/docs/threaded-sentence) explains parts with a drawing below the text, [Signal Headline](/docs/signal-headline) and [Waterline Headline](/docs/waterline-headline) change how the type itself is drawn. Here the letters are things that stand in front of someone.",
      ],
    },
  ],
  whenToUse: ["One short headline of two to six words, set at 44 px or more, on a page that can afford a smile."],
  whenNotToUse: ["A page where someone is in trouble or in a hurry: paying, signing in, a failed job.", "More than one on a page.", "To show that something is working: use [AI Mascot](/docs/ai-mascot)."],
};

export default meta;
