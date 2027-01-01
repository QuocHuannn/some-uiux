import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "light-curtain-text",
  title: "Light Curtain Text",
  description:
    "A headline cut into fine upright slats, with light behind it. When its words change, the light passes through: the slats turn edge on, throw rays upwards and close again with the new words on them. It also opens where the pointer goes, on keyboard focus and once when it is first seen. Between those moments it is ordinary type and nothing runs.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["A landing page whose headline changes with who is reading it", "The title of a programme, a season or a collection that people switch through", "A page in several languages", "One link in large type that should light up"],
  examples: [
    { title: "Light Curtain Text", controls: ["Bakery", "Florist", "Music school"], registry: ["light-curtain-text"] },
    { title: "Any language", controls: ["Language", "English Tiếng Việt العربية 日本語"], registry: ["light-curtain-text"] },
    { title: "Slats and rays", controls: ["Slats", "By size 3 px 8 px 16 px", "Light", "Theme Dawn Sea", "Rays", "Duration", "Let the light through"], registry: ["light-curtain-text"] },
  ],
  registry: ["light-curtain-text"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", default: "required", description: "The headline: text, or text with simple inline tags such as em. When its words change, the light passes and carries the new ones in." },
        { name: "as", type: '"h1" to "h6" | "p" | "div"', default: '"h2"', description: "The element around the text." },
        { name: "start", type: '"view" | "manual"', default: '"view"', description: "view: the light passes once when the headline is first on screen. manual: only through play, a change of words, the pointer or focus." },
        { name: "hold", type: "number", description: "Keeps the light standing at a place across the headline, 0 (where reading starts) to 1. It is a still picture and costs nothing. A new value glides there; left out again, the light goes on from that place to both sides." },
        { name: "duration", type: "number", default: "1500", description: "Time for the light to cross the headline, in ms." },
        { name: "rays", type: "number", default: "1", description: "How far the rays rise over the letters, 0 (none) to 2. At 1 that is about one text size: leave that much room above the headline." },
        { name: "slat", type: "number", description: "Width of a slat in CSS px, 2 to 24. Left out, it follows the text size: 3 for a headline of 60 px, 5 for one of 110." },
        { name: "colors", type: "[near, far]", default: "the theme's accent and --chart-5", description: "The light at the letters, and at the ends of the rays: theme tokens, CSS variables or any CSS colours." },
        { name: "interactive", type: "boolean", default: "true", description: "The slats open under the mouse, and where a finger taps. They close when it rests." },
        { name: "onSettled", type: "() => void", description: "Called when the light has passed and the type is solid again; at once where there is nothing to play, as with reduced motion or without WebGL2." },
        { name: "ref", type: "{ play() }", description: "play() lets the light pass once." },
        { name: "className / style", type: "-", description: "On the root. Set size, weight and line height here; the heading takes them over." },
      ],
    },
  ],
  handles: [
    "Turns each slat once, with the old words on its front and the new ones on its back, so there is never an empty headline.",
    "Starts from where the light stands, or from the side reading starts on: from the right in a right-to-left script.",
    "Hurries when the words change again before it is through, then passes once more for the latest ones.",
    "Reads the headline as the browser laid it out, with wrapping, inline tags and their colours, marks above capitals, emoji, letter spacing, zoom and late web fonts.",
    "Hands back to the plain HTML text when it closes, so the resting headline is as sharp as the rest of the page and costs nothing.",
    "Makes room before new lines show, and keeps old ones in their place until the light has passed them, so no line ever lies across the text below.",
    "Lights up when a link or button around it, or inside it, gets the keyboard's focus.",
  ],
  states: [
    { state: "First on screen", moves: "The light passes once over the words that are already there", timing: "duration, 1.5s" },
    { state: "New words", moves: "Slats turn as the light reaches them and show the new words behind it", timing: "duration" },
    { state: "Pointer over it", moves: "Slats open around it and close when it leaves or rests", timing: "in 90ms, closed after about 1s" },
    { state: "Keyboard focus", moves: "The light passes once", timing: "duration" },
    { state: "Held", moves: "A still picture with the light in one place", timing: "none" },
    { state: "Solid", moves: "Plain text", timing: "none" },
    { state: "Reduced motion, no WebGL2, high contrast mode", moves: "Plain text, and new words are there at once; with reduced motion a held light shows as a still", timing: "none" },
  ],
  worksWith: [
    { slug: "aurora-text", title: "Aurora Text", note: "Colours that drift inside the letters all the time." },
    { slug: "signal-headline", title: "Signal Headline", note: "Words that arrive as coarse blocks and sharpen." },
    { slug: "light-rays", title: "Light Rays", note: "Rays as a background, without a cause in the text." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is one ordinary heading. The new words are in the page at once, whatever the drawing is doing, and can be selected and read aloud. The component does not announce a change: if people need to hear it, say it in a live region.",
        "The light passes once per change and nothing flashes. Under the light the letters are harder to read for about half a second, so do not change the words on a timer.",
        "When the new words need more lines, what stands below makes room first and the light waits for it at the first letter. When they need fewer, it closes up once the light has passed. Each takes about a third of a second. Give the headline a minimum height if nothing should move.",
        "Letters that are filled with a gradient through a transparent colour cannot be drawn: they change at once, without light.",
      ],
    },
  ],
  whenToUse: ["One short headline at 40 px or more whose words change when someone chooses something."],
  whenNotToUse: ["Text people are waiting for: a price, a result, an error.", "Several at once: each uses its own graphics context.", "A word that only needs colour: use [Aurora Text](/docs/aurora-text)."],
};

export default meta;
