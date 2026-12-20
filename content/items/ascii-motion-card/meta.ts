import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ascii-motion-card",
  title: "ASCII Motion Card",
  description: "An editorial card whose cover is a live field of monospace characters. Four patterns (rolling waves, contour lines, sonar rings and falling rain) are drawn from a glyph atlas baked once per size, the brightest crests take a phosphor tint, a soft glow follows the pointer and a click sends out a ripple. It caps itself at 30 frames a second, pauses offscreen and in hidden tabs, and holds one still frame under reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: ["Feature or changelog cards", "Blog and docs covers", "Empty states with some life", "Developer tool marketing"],
  examples: [{ title: "ASCII Motion Card", controls: ["Tone", "Surface"], registry: ["ascii-motion-card"] }],
  registry: ["ascii-motion-card"],
  props: [
    {
      rows: [
        { name: "title / description", type: "string", description: "The card's heading and a line under it." },
        { name: "preset / defaultPreset / onPresetChange", type: "\"wave\" | \"topography\" | \"pulse\" | \"rain\"", default: "\"wave\"", description: "The pattern, controlled or uncontrolled; the switcher under the text sets it." },
        { name: "tone", type: "\"emerald\" | \"cobalt\" | \"amber\" | \"mono\"", default: "\"emerald\"", description: "Tint of the brightest crests, a deeper shade on the adaptive plate in light mode; mono keeps them neutral." },
        { name: "surface", type: "\"studio\" | \"adaptive\"", default: "\"studio\"", description: "A dark plate in both themes, or the theme's muted surface with ink in the foreground colour." },
        { name: "paused / defaultPaused / onPausedChange", type: "boolean", default: "false", description: "The pause button's state, controlled or uncontrolled." },
        { name: "badge", type: "string", description: "Label in the plate's corner; defaults to the pattern name." },
        { name: "cell / speed / fps", type: "number", default: "13 / 1 / 30", description: "Glyph height in px (9 to 28), speed (0 to 3) and the frame cap (15 to 60)." },
        { name: "interactive", type: "boolean", default: "true", description: "Pointer glow and click ripples." },
        { name: "showControls", type: "boolean", default: "true", description: "The pause button and the pattern switcher." },
        { name: "seed, stageClassName, footer, className", type: "-", description: "Pattern seed, the plate's height class (default h-60), content beside the switcher, and the card's class." }
      ]
    }
  ],
  handles: [
    "Draws a grid of characters from a glyph atlas baked once per size and theme, so each frame is a run of image copies rather than text layout.",
    "Offers four patterns: rolling ribbon waves, moving contour lines, sonar rings from the centre and columns of falling rain.",
    "Brightens the field around the pointer (an idle focus wanders when there is none) and sends a ring outward on click or tap.",
    "Tints the brightest crests in emerald, cobalt, amber or plain white on a dark studio plate; the adaptive surface follows the theme and takes a deeper shade of the tone in light mode.",
    "Caps drawing at 30 frames a second, stops offscreen, in hidden tabs and while paused, and shows one composed frame under reduced motion (with no pause button).",
    "Switches pattern with the kit Segmented Control, so arrow keys move between them."
  ],
  states: [
    { state: "First render", moves: "One composed frame", timing: "none" },
    { state: "Running", moves: "The pattern moves and the idle focus drifts", timing: "30fps, only on screen" },
    { state: "Pointer", moves: "The glow follows the pointer, then wanders off two seconds after it stops", timing: "eased each frame" },
    { state: "Click", moves: "A ring of brighter glyphs travels out and fades", timing: "1.8s" },
    { state: "Pattern change", moves: "The new pattern draws from the same moment", timing: "none, at once" },
    { state: "Reduced motion", moves: "One still frame; no ripples; the pause button is hidden", timing: "0ms" }
  ],
  worksWith: [
    { slug: "ascii-field", title: "ASCII Field", note: "Shares its glyph atlas approach: the field is a full background, this is a card with its own patterns." },
    { slug: "segmented-control", title: "Segmented Control", note: "Installed with it. The pattern switcher." },
    { slug: "dither-field", title: "Dither Field", note: "Another textured background for a hero rather than a card." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "- The canvas is decorative (aria-hidden). The title and description carry the meaning.",
        "- The pause button is a toggle (aria-pressed) with a fixed name; the switcher is a radio group with arrow keys."
      ]
    }
  ],
  whenToUse: ["A card that should feel alive and technical without a photo or illustration: a feature, a release, a docs entry."],
  whenNotToUse: [
    "A full-bleed background behind a hero: use [ASCII Field](/docs/ascii-field).",
    "Dense dashboards, where motion pulls attention away from the data."
  ]
};

export default meta;
