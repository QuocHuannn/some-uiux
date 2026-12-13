import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ascii-image",
  title: "ASCII Image",
  description: "A photo drawn in text characters from the element's own monospace font: denser characters for darker tones, dithered so the tone holds, in the text colour or the photo's own colours. The real image keeps its alt text, and the print develops from the top the first time it is seen.",
  section: "Components",
  category: "Effects",
  usedFor: ["Team or speaker portraits", "Developer-tool landing art", "Terminal-style hero", "Profile cards"],
  examples: [
    {
      title: "ASCII Image",
      controls: ["Photo", "Portrait Fox", "Characters", "ASCII Blocks Braille Dots", "Cell", "6px 10px 16px", "Colour", "Text colour Photo colours", "Replay"],
      registry: ["ascii-image"],
    },
    { title: "Styled with classes", controls: [], registry: ["ascii-image"] },
  ],
  registry: ["ascii-image"],
  props: [
    {
      rows: [
        { name: "src / alt", type: "string / string", description: "The photo and its text alternative, kept on a real img. Same-origin or CORS-enabled for the effect; anything else shows the plain photo." },
        { name: "charset", type: "\"ascii\" | \"blocks\" | \"braille\" | string", default: "\"ascii\"", description: "A preset or your own characters in any order: they are measured in the font and sorted by how much ink they cover. Up to 256." },
        { name: "size", type: "number", default: "12", description: "Cell height in CSS px; the width is one character of the font. At least 4." },
        { name: "color", type: "\"ink\" | \"source\"", default: "\"ink\"", description: "ink: every character in the root's text colour. source: each in its cell's colour from the photo." },
        { name: "contrast", type: "number", default: "1", description: "Tone contrast around mid-grey; 1 keeps the photo's tones." },
        { name: "intro", type: "number (s)", default: "1.2", description: "Seconds for the print to develop from the top the first time it is in view. 0, or reduced motion, shows it at once." },
        { name: "className", type: "string", description: "On the root. Size it here (e.g. aspect-[4/5] w-80); its font, text colour and background style the print. Default font-mono, text-foreground, bg-background." },
        { name: "...img", type: "ImgHTMLAttributes", description: "Passed to the img (loading defaults to \"lazy\"; pass \"eager\" above the fold), with onLoad and onError still called." },
      ],
    },
  ],
  handles: [
    "Prints the photo in characters of the root's font, cropped like object-cover, one character per cell.",
    "Sorts any characters by measured ink and dithers between neighbours with a 4×4 ordered pattern, so even three characters hold the photo's tones.",
    "Puts the densest characters on the darkest parts, or on the brightest on a dark page, so the photo never reads as a negative.",
    "Colours the characters in the text colour, or each in its cell's colour from the photo.",
    "Redraws on resize, theme change, a font class or style change and when web fonts arrive.",
    "Keeps the real img for its alt text and size, pulses softly while loading, and shows the plain photo when it can't be read.",
  ],
  states: [
    { state: "Loading", moves: "The frame pulses softly", timing: "2s loop (none with reduced motion)" },
    { state: "First time in view", moves: "The print develops from the top, row by row", timing: "1.2s" },
    { state: "Ready", moves: "Characters fade in over the hidden photo", timing: "300ms" },
    { state: "Can't read the photo", moves: "The plain photo shows instead", timing: "300ms" },
    { state: "Reduced motion", moves: "The full print at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "halftone-background", title: "Halftone Background", note: "Another print of a picture, as round dots behind a whole section." },
    { slug: "decode-text", title: "Decode Text", note: "A name that decodes under an ASCII portrait suits a terminal-style team page." },
  ],
  notes: [
    {
      title: "Accessibility and performance",
      paragraphs: [
        "The img stays in the page with its alt text and is only made transparent; the characters are drawn on an aria-hidden canvas, so screen readers read the photo once.",
        "The print is drawn once per size, theme, font and setting, from a glyph atlas built in the root's font; only the first develop animates, and only once it is a quarter in view.",
      ],
    },
  ],
  whenToUse: ["Portraits, product shots or art in a developer-tool, terminal or retro look, where the photo's mood matters more than its detail."],
  whenNotToUse: [
    "A photo people need to recognise in detail: show the photo.",
    "Text that must be read: the characters are a texture, not copy.",
  ],
};

export default meta;
