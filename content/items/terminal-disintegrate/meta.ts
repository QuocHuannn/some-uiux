import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "terminal-disintegrate",
  title: "Terminal Disintegrate",
  description:
    "Text-mode screens drawn from box-drawing glyphs that burn into drifting embers and settle back together as the next screen. It is a scrubber: drag across it, or use the arrow keys, and the debris flies forwards or backwards along the same paths, so a screen can be pulled apart and put back at any speed. Left alone it sweeps through every screen and back until someone takes over. Give it any number of screens as plain lines of text.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Hero sections for developer tools, CLIs and infrastructure products",
    "Before and after views of a system, a queue or a dashboard",
    "Release notes and changelog headers with a text-mode look",
    "Loading and idle screens for terminals, kiosks and status walls",
  ],
  examples: [
    { title: "Terminal Disintegrate", controls: ["Look", "Phosphor Card Inverse", "Sweep", "Play on its own"], registry: ["terminal-disintegrate"] },
    { title: "Two screens in a hero", controls: [], registry: ["terminal-disintegrate"] },
  ],
  registry: ["terminal-disintegrate"],
  props: [
    {
      title: "TerminalDisintegrate",
      rows: [
        { name: "screens", type: "{ label, lines }[]", description: "The screens in order, each as rows of monospaced text. Frames, rules and light shades (─ │ ╭ ░ ·) are inked lighter than words and solid blocks, so structure recedes behind content. Rows shorter than the widest are padded." },
        { name: "autoPlay", type: "boolean", default: "true", description: "Sweeps to the last screen and back, resting at each end, opening with the first screen assembling from embers. Stops for good on a drag, a key, focus on it or Pause. With reduced motion it starts paused." },
        { name: "sweep", type: "number", default: "8000", description: "Milliseconds one sweep from the first screen to the last takes." },
        { name: "hold", type: "number", default: "900", description: "Milliseconds the sweep rests at each end." },
        { name: "turbulence", type: "number", default: "22", description: "Pixels of curling sway on embers in flight." },
        { name: "scorch", type: "number", default: "0.45", description: "Share of embers (0–1) that flicker into spark glyphs mid-flight." },
        { name: "chrome", type: "boolean", default: "true", description: "The screen counter, the progress rail along the start edge and the hint. The Play button stays whenever auto-play is on." },
        { name: "label", type: "string", default: '"Terminal screens"', description: "Accessible name of the scrubber." },
        { name: "hint", type: "string", default: '"Drag or use the arrow keys"', description: "Bottom line of the chrome. Empty hides it." },
        { name: "className / style", type: "string / CSSProperties", description: "On the frame. Its text colour is the glyph colour and its background shows behind them; set the height here (440px by default)." },
      ],
    },
  ],
  handles: [
    "Every ember has a fixed path from its seed, so scrubbing backwards replays the same flight in reverse and the screens always land exactly",
    "On a wide frame the screens alternate left and right of centre, so the debris crosses the frame; on a narrow one they share the middle",
    "The frame loop runs only while something moves, stops off screen and in a background tab, and picks up the theme's colours when they change",
    "Glyphs are sized to fit the frame (6–16px cells) and re-laid out when it resizes",
  ],
  states: [
    { state: "Opening", moves: "The first screen gathers from embers flying in from all round, centre first", timing: "2000ms" },
    { state: "Change", moves: "Columns peel off with the wind into curling embers that flicker into sparks, then gather into the next screen", timing: "follows the scrub" },
    { state: "Scrub", moves: "The view eases towards where the drag or key put it", timing: "smoothing 12% a frame" },
    { state: "Sweep", moves: "To the last screen and back, resting at each end", timing: "sweep 8000ms, hold 900ms" },
    { state: "Reduced motion", moves: "No embers or opening: neighbouring screens cross-fade under the scrub; auto-play starts paused", timing: "follows the scrub" },
  ],
  worksWith: [
    { slug: "typewriter-terminal", title: "Typewriter Terminal", note: "A terminal that types its lines out instead." },
    { slug: "ascii-image", title: "ASCII Image", note: "Pictures turned into glyphs." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The frame is a slider: the arrow keys move by small steps, Page Up and Page Down by larger ones, Home and End to the first and last screen, and the number keys 1–9 straight to that screen. The Play button is a separate Tab stop.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The slider is named by label and reads its position as the screen (\"2 of 3, Latency\"). The canvas is hidden from screen readers; the text of the screen on show sits after the slider as plain preformatted text, so it can be read line by line.",
        "Auto-play stops once focus reaches the slider and can be paused with its button, which meets the pause rule for moving content.",
      ],
    },
  ],
  whenToUse: [
    "A decorative showpiece for a product with a terminal or text-mode personality, where a few screens tell a short story.",
  ],
  whenNotToUse: [
    "Real terminal output people need to read or copy: show it as text in a code block.",
    "Dense data that changes live: the screens are drawn once per change of content, not per tick.",
  ],
};

export default meta;
