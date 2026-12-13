import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "led-matrix",
  title: "LED Matrix",
  description: "A dot-matrix display on a crisp canvas: a still pattern, a frame animation, text that scrolls through, or a level meter. Lit cells come on at once and fade like phosphor, with a soft glow. It ships a 5 × 7 font, a loader, pulse, wave and snake, and holds still offscreen, in a hidden tab and under reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: ["Status display", "Loader", "Ticker or message board", "Audio level meter", "Timer or counter"],
  examples: [
    { title: "LED Matrix", controls: ["Shape", "Circle Square", "Glow", "Auto On Off", "Paused"], registry: ["led-matrix"] },
    { title: "Scrolling text", controls: ["Message", "Online Queue Done", "Speed", "Slow Normal Fast"], registry: ["led-matrix"] },
    { title: "Level meter and timer", controls: [], registry: ["led-matrix"] },
  ],
  registry: ["led-matrix"],
  props: [
    {
      title: "LedMatrix",
      rows: [
        { name: "rows / cols", type: "number", description: "The grid. The element is exactly cols × (size + gap) − gap wide; the glow spills outside it without taking space." },
        { name: "pattern", type: "Frame (number[][])", description: "One still frame, cells 0 to 1. Smaller frames are centred, bigger ones cropped." },
        { name: "frames / fps / loop", type: "Frame[] / number / boolean", default: "– / 12 / true", description: "An animation. Without loop it stops on the last frame." },
        { name: "levels", type: "number[]", description: "A level meter: one column per level, lit from the bottom, the top rows brightest. Takes over from pattern and frames." },
        { name: "paused", type: "boolean", default: "false", description: "Hold the current frame. It also holds offscreen and in a hidden tab." },
        { name: "stillFrame", type: "number", default: "0", description: "The frame shown under reduced motion. Pick one that reads on its own." },
        { name: "size / gap", type: "number", default: "8 / 2", description: "Cell size and spacing in px." },
        { name: "shape", type: "\"circle\" | \"square\"", default: "\"circle\"", description: "Round LEDs or square pixels." },
        { name: "color / offOpacity / brightness", type: "string / number / number", default: "currentColor / 0.12 / 1", description: "Lit colour (the text colour by default, so a text-* class sets it), how visible an unlit cell is, and a dimmer for every cell." },
        { name: "glow / persistence", type: "boolean | \"auto\" / number", default: "\"auto\" / 90", description: "A soft halo on lit cells (auto: only for a light ink, where a halo reads as light; a dark ink on a light page stays sharp), and how many ms a cell takes to fade out after it goes dark (0 is instant)." },
        { name: "onFrame", type: "(index) => void", description: "Called with each frame shown." },
        { name: "label", type: "string", description: "What the display says (role=\"img\"). Keep it in step with the meaning: the message, the time." },
      ],
    },
    {
      title: "Frames",
      rows: [
        { name: "textFrame", type: "(text, { gap, monospace, space }) => Frame", description: "A line in the 5 × 7 font (A–Z, 0–9, . , : ! ? - + % / ' °). monospace keeps every character 5 wide, for clocks." },
        { name: "marqueeFrames", type: "(text, cols, rows?) => Frame[]", description: "Text that scrolls right to left through the window, from off the right edge until it has left." },
        { name: "vuFrame", type: "(levels, rows, cols?) => Frame", description: "The level meter as a frame, to combine with your own drawing." },
        { name: "loader / pulse / wave / snake / digits", type: "Frame[]", description: "Ready-made 7 × 7 animations and the digits 0 to 9." },
        { name: "glyph / fitFrame / emptyFrame", type: "functions", description: "One character, a frame placed in a grid, and a blank frame." },
      ],
    },
  ],
  handles: [
    "Draws on a canvas at the device pixel ratio, each cell on a device pixel, so dots stay round and sharp.",
    "Runs one rAF loop only while something moves on screen; a still pattern stops once its cells have faded.",
    "Holds the frame offscreen, in a hidden tab and when paused; shows stillFrame without fading under reduced motion.",
    "Reads its colour from the theme and repaints when it changes.",
  ],
  states: [
    { state: "First render", moves: "The first frame, at once", timing: "none" },
    { state: "Next frame", moves: "New cells light at once, cells that go dark fade out", timing: "persistence, 90ms" },
    { state: "Level changes", moves: "Columns rise at once and fall back softly", timing: "persistence, 90ms" },
    { state: "Offscreen, hidden tab or paused", moves: "Holds the current frame", timing: "none" },
    { state: "Reduced motion", moves: "One still frame (stillFrame); meter columns change without fading", timing: "0ms" },
  ],
  worksWith: [
    { slug: "waveform", title: "Waveform", note: "Bars for recorded audio." },
    { slug: "bar-visualizer", title: "Bar Visualizer", note: "An agent's listening, thinking and speaking states as bars." },
  ],
  notes: [],
  whenToUse: [
    "A small status display with character: a loader, a ticker, a counter or a meter in a retro dot look.",
    "A level meter that should read as hardware rather than as a chart.",
  ],
  whenNotToUse: [
    "Body text or anything people must read quickly: use real text.",
    "Audio bars for a voice: use [Waveform](/docs/waveform) or [Live Waveform](/docs/live-waveform).",
  ],
};

export default meta;
