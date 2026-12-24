import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ink-fluid",
  title: "Ink Fluid",
  description:
    "A live fluid simulation behind your content. Move the pointer and it stirs soft ink that curls into wisps, drifts on its own momentum and fades within a few seconds. Fresh ink carries a tint that greys as it spreads, and when nobody is touching it a slow stir keeps the water breathing.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["A hero, a sign-in or a quiet-hours screen that wants some life without shipping a video", "An empty or waiting state that rewards curiosity", "A launch page where the pointer itself is part of the show"],
  examples: [
    {
      title: "Ink Fluid",
      controls: ["Density", "Low Medium High", "Speed", "1× 0.5× Still", "Force", "Gentle Medium Strong", "Tint", "Ambient stir", "Pause"],
      registry: ["ink-fluid"],
    },
  ],
  registry: ["ink-fluid"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the ink. The root is relative and isolated; size it and paint its background yourself, because the canvas only adds ink on top." },
        { name: "density", type: "\"low\" | \"medium\" | \"high\" | number", default: "\"medium\"", description: "Simulation detail: medium solves about 112 cells across the shorter edge, and the ink is sampled three times finer. A number is a multiplier from 0.25 to 3." },
        { name: "speed", type: "number", default: "1", description: "Time multiplier, up to 4. 0 holds the last frame." },
        { name: "color", type: "string", default: "\"foreground\"", description: "Colour ink settles to: a theme token, a CSS variable (\"--brand\") or any CSS colour. Follows light and dark." },
        { name: "tint", type: "string", default: "\"var(--su-brand, var(--chart-1))\"", description: "Colour fresh ink starts in. Same forms as color." },
        { name: "tintShare", type: "number", default: "0.7", description: "Share of fresh ink that carries the tint, 0 to 1. As ink ages the coloured part drains into the plain part, so fresh swirls show colour and older ones turn grey." },
        { name: "force", type: "number", default: "0.6", description: "How hard the pointer stirs, 0 to 1." },
        { name: "ambient", type: "boolean", default: "true", description: "A slow stir through the lower half while nobody interacts, starting 1.5s after the last pointer move. Off, the loop sleeps once the ink has faded." },
        { name: "interactive", type: "boolean", default: "true", description: "Lets the pointer stir the ink." },
        { name: "mask", type: "\"radial\" | \"top\" | \"bottom\" | \"edges\" | \"none\"", default: "\"none\"", description: "Where the ink stays visible; it fades out elsewhere." },
        { name: "focus", type: "\"center\" | \"band\" | \"none\"", default: "\"none\"", description: "A quiet zone behind your content. Stacks with mask." },
        { name: "intensity", type: "number", default: "1", description: "How dark the ink gets, 0 to 1.5. Opacity is always capped at 0.42 so copy keeps its contrast." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the last frame. It also holds offscreen and in hidden tabs, and resumes where it left off." },
        { name: "className / style", type: "-", description: "On the root, where you set width, height, fill colour and corner rounding." },
      ],
    },
  ],
  handles: [
    "Solves the fluid on the GPU: vorticity confinement for the curls, a 20-step pressure solve, then advection of velocity and ink, about 30 small passes a frame",
    "Scales both the push and the amount of ink with pointer speed: an unhurried drift barely marks the water, a fast flick blooms",
    "Shades each wisp with a soft light taken from the ink's own slope, so it reads as silk instead of a blur",
    "Falls back to the plain background where WebGL2 or float render targets are missing, and draws one composed still under reduced motion",
  ],
  states: [
    { state: "Pointer moves", moves: "Ink pours in behind it and curls", timing: "every frame" },
    { state: "Left alone", moves: "Ink fades; a slow stir keeps a little motion", timing: "fades in about 3s, stir after 1.5s" },
    { state: "Offscreen, hidden tab, paused, speed 0", moves: "Holds the last frame", timing: "none" },
    { state: "Reduced motion", moves: "One composed frame of three soft swirls; the pointer does nothing", timing: "none" },
  ],
  worksWith: [
    { slug: "spotlight", title: "Spotlight", note: "A lighter pointer effect when a whole simulation is too much." },
    { slug: "water-caustics", title: "Water Caustics", note: "Another water surface, lit from above and calmer." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The canvas sits in an aria-hidden layer that never takes the pointer, so your content stays fully readable and clickable. Ink never gets more than 42% opaque, which keeps copy on top legible in light and dark.",
        "Pointer listeners are passive and the root sets touch-action: pan-y, so touch scrolling always works. Under prefers-reduced-motion it shows one still frame and stops.",
      ],
    },
    {
      title: "Performance",
      paragraphs: ["The loop only runs while the field is on screen in a visible tab. The output canvas is drawn at no more than 1.25 device pixels per CSS pixel and the grids are rebuilt 150ms after a resize settles. Each instance runs its own simulation: keep it to one per page."],
    },
  ],
  whenToUse: ["A hero or a waiting screen where a gentle, playful background helps."],
  whenNotToUse: ["Tables, forms and other dense product screens, where moving ink pulls attention off the data.", "Two or more on the same page; each one runs a full simulation.", "A light that only follows the pointer: use [Spotlight](/docs/spotlight)."],
};

export default meta;
