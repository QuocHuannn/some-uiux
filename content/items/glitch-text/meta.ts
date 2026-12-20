import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "glitch-text",
  title: "Glitch Text",
  description:
    "Text with a bad-signal glitch: two tinted copies split left and right in jumping slices, a skew now and then, scanlines through the strokes and a soft glow. Loop it or wake it on hover, and a changed text plays one burst. Pauses offscreen; a still fringe under reduced motion.",
  section: "Components",
  category: "Text Animation",
  usedFor: [
    "A headline with a technical, late-night or retro mood on a landing page or a launch screen",
    "Error and offline pages (404, lost connection) where a little noise says something is wrong",
    "A short status word that changes rarely (link down, reconnecting) and should catch the eye once",
  ],
  examples: [
    { title: "Glitch text", controls: ["Intensity", "Low Medium High", "Trigger", "Loop Hover", "Layers", "Scanlines Glow"], registry: ["glitch-text", "segmented-control", "switch"] },
    { title: "Status that changes", controls: [], registry: ["glitch-text", "button"] },
  ],
  registry: ["glitch-text"],
  props: [
    {
      rows: [
        { name: "text", type: "string", description: "The words. A plain string, because the tinted copies repeat it." },
        { name: "intensity", type: "\"low\" | \"medium\" | \"high\"", default: "\"medium\"", description: "How far the copies split (in em, so it scales with the type) and how often the word skews." },
        { name: "trigger", type: "\"loop\" | \"hover\"", default: "\"loop\"", description: "loop glitches all the time; hover stays clean until the pointer or keyboard focus is on it." },
        { name: "active", type: "boolean", description: "Turns the glitch on with trigger=\"hover\", e.g. while a parent card is hovered." },
        { name: "scanlines", type: "boolean", default: "true", description: "Thin lines that drift through the strokes." },
        { name: "glow", type: "boolean", default: "true", description: "A blurred copy behind the text, in its own colour." },
        { name: "as", type: "\"span\" | \"div\" | \"p\" | \"h1\" … \"h4\"", default: "\"span\"", description: "The element to render, so a headline stays a heading." },
        { name: "className / style / id", type: "string / CSSProperties / string", description: "Font, size and colour come from here: the effect uses currentColor and inherits the font." },
      ],
    },
  ],
  handles: [
    "One piece of text for assistive tech: the copies are aria-hidden and cannot be selected, so copy and paste gives the words once",
    "The split is measured in em, so a 14px label and a 72px headline glitch in proportion",
    "Tints mix back to the text colour where they overlap: multiply on light backgrounds, screen on dark",
    "A new text plays one short burst even in hover mode, then settles",
    "Loops pause when the text scrolls out of view or the tab is hidden",
    "Slices and scanlines are clip-path and background-position changes: no layout work per frame",
  ],
  states: [
    { state: "Loop", moves: "Copies jitter and slice; the word skews briefly once per cycle", timing: "2.6–7s cycle" },
    { state: "Hover (idle)", moves: "Clean text with glow and still scanlines", timing: "instant" },
    { state: "Hover (active)", moves: "Same as loop while the pointer or focus is on it", timing: "while hovered" },
    { state: "Text change", moves: "One skew burst", timing: "600ms" },
    { state: "Offscreen / hidden tab", moves: "Everything paused in place", timing: "instant" },
    { state: "Reduced motion", moves: "A still colour fringe either side of the word", timing: "none" },
  ],
  worksWith: [
    { slug: "split-flap-text", title: "Split-flap Text", note: "A mechanical way to change a word, for boards and timetables." },
    { slug: "led-matrix", title: "LED Matrix", note: "Another display-style surface for retro dashboards." },
    { slug: "error-pages", title: "Error Pages", note: "Pair a glitched title with a calm explanation and one way back." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The element contains the text once; the tinted, glow and scanline copies are decorative and hidden. Keep glitched text short and large: a headline or a status word, never body copy, because the slices make small text harder to read.",
        "Under reduced motion nothing moves: the copies sit still half a split either side, which keeps the look without any flicker. The glitch never flashes the whole area, and its brightness changes stay within the text strokes.",
        "Flashing (WCAG 2.3.1): the slices change brightness up to 9 times a second, but only along the stroke edges. Measured at the high intensity, a two-line title at 200px flashes about 11,000 px², half the general flash limit of 21,824 px². For hero text larger than that, or several looping titles in one view, use the low intensity or the hover trigger.",
      ],
    },
    {
      title: "Colour",
      paragraphs: [
        "The tints are fixed by design, a cool and a warm channel like a misaligned screen. Override them with --su-glitch-a and --su-glitch-b on the element or a parent when your brand needs other channels.",
      ],
    },
  ],
  whenToUse: ["A short, large piece of text where a little noise supports the message: a mood headline, an error page, a rare status change."],
  whenNotToUse: [
    "Body text, labels people must read quickly, or anything in a dense UI: the effect costs legibility.",
    "Text that should feel calm or trustworthy, such as prices or confirmations: use [Text Morph](/docs/text-morph) for a quiet change.",
  ],
};

export default meta;
