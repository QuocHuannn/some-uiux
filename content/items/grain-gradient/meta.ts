import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "grain-gradient",
  title: "Grain Gradient",
  description:
    "A grainy, print-like gradient drawn on the GPU in seven animated forms: a rolling wave, drifting dots, truchet tiles, corners, ripples, a blob and a lit sphere. The form is cut into colour bands, softened or hard, with grainy noise on top. Theme colours by default, a CSS fallback, a still frame with reduced motion.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["Changelog or blog header", "Feature card art", "Launch or waitlist hero", "Empty-state backdrop"],
  examples: [
    {
      title: "Grain Gradient",
      controls: ["Shape", "Wave Dots Truchet Corners Ripple Blob Sphere", "Palette", "Theme Ocean Ember", "Softness", "Intensity", "Noise", "Pause"],
      registry: ["grain-gradient"],
    },
    {
      title: "Feature cards",
      controls: [],
      registry: ["grain-gradient"],
    },
  ],
  registry: ["grain-gradient", "shader-canvas"],
  props: [
    {
      rows: [
        { name: "shape", type: "\"wave\" | \"dots\" | \"truchet\" | \"corners\" | \"ripple\" | \"blob\" | \"sphere\"", default: "\"wave\"", description: "The form. wave, dots and truchet are patterns that keep their size in CSS px; the others are fitted to the box." },
        { name: "colors", type: "string[]", default: "[\"var(--su-brand, var(--chart-1))\", \"chart-5\", \"chart-4\"]", description: "1 to 7 colours, banded in order: theme tokens, CSS variables or CSS colours." },
        { name: "colorBack", type: "string", default: "\"background\"", description: "Colour behind the form. \"transparent\" lets the page show through." },
        { name: "strength", type: "number", default: "0.85", description: "How much of each colour shows, 0 to 1. Below 1 it is mixed into the page background, so the same tokens are softer in light mode and deeper in dark mode." },
        { name: "softness", type: "number", default: "0.5", description: "Colour transitions: 0 hard bands, 1 smooth." },
        { name: "intensity", type: "number", default: "0.5", description: "Grainy distortion between bands, 0 to 1." },
        { name: "noise", type: "number", default: "0.25", description: "Speckled noise over the form, 0 to 1." },
        { name: "speed", type: "number", default: "1", description: "Time multiplier; 0 holds a still frame." },
        { name: "frame", type: "number", default: "0", description: "Time in ms: a different still, or a different start for several gradients on one page." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the motion. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "scale / rotation / offsetX / offsetY", type: "number", description: "Placement. Each shape has its own default scale (dots 0.6, ripple 0.5, blob 1.3, sphere 0.85, others 1)." },
        { name: "mask / focus", type: "BgMask / BgFocus", default: "\"none\" / \"none\"", description: "Fade mask and quiet zone, as on every background." },
        { name: "ref", type: "Ref<ShaderCanvasHandle>", description: "The Shader Canvas handle." },
        { name: "children / className / style", type: "-", description: "Content drawn above the gradient; size the root." },
      ],
    },
  ],
  handles: [
    "Builds the grain from simplex noise and three octaves of value noise read from a seeded noise texture, so it is identical on every load and costs a few texture reads per pixel.",
    "Undoes scale and rotation for the grain coordinates, so the grain keeps its size whatever the zoom of the form.",
    "Antialiases band edges with fwidth, even at softness 0.",
    "Mixes each colour into var(--background) by `strength`, so the palette follows light and dark without a re-render.",
    "Paints an angled CSS gradient of the same colours before WebGL is ready and wherever it is missing.",
  ],
  states: [
    { state: "Moving", moves: "The form drifts and the bands shift through the grain", timing: "continuous, slow" },
    { state: "Before the first frame / no WebGL2", moves: "A CSS gradient of the same colours", timing: "none" },
    { state: "Offscreen / hidden tab / paused", moves: "The frame holds", timing: "none" },
    { state: "Reduced motion", moves: "A still frame at `frame`", timing: "0ms" },
  ],
  worksWith: [
    { slug: "shader-canvas", title: "Shader Canvas", note: "The WebGL mount underneath." },
    { slug: "mesh-gradient", title: "Mesh Gradient", note: "Smooth flowing colour with no grain or bands." },
    { slug: "grain-texture", title: "Grain Texture", note: "A CSS grain over any surface, when you want texture without a shape." },
  ],
  notes: [
    {
      title: "Readability",
      paragraphs: [
        "Grain and bands are busy behind text. Put headlines and body copy on a backing (bg-background/80), keep the copy over the calm part of the form (the wave leaves the top free), or use focus to fade the form behind a centred block.",
      ],
    },
  ],
  whenToUse: [
    "A tactile, printed feel for a header, a changelog or feature art.",
    "A set of cards that should look related but not identical: one shape each, the same colours.",
  ],
  whenNotToUse: [
    "Behind long text or dense UI.",
    "A clean, glassy look: use [Mesh Gradient](/docs/mesh-gradient).",
  ],
};

export default meta;
