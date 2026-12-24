import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "mesh-gradient",
  title: "Mesh Gradient",
  description:
    "A flowing mesh of up to ten colour spots, drawn on the GPU: each spot drifts on its own path, the field bends with a soft wave distortion and a swirl, and every pixel blends all the colours by distance, so there are never hard edges. Theme colours by default, mixed into the page background so copy stays readable in light and dark. Optional grain, a CSS fallback, a still frame with reduced motion.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["Landing page hero", "Sign-in or onboarding backdrop", "Card and workspace covers", "Pricing or launch section"],
  examples: [
    {
      title: "Mesh Gradient",
      controls: ["Palette", "Theme Warm Mono", "Strength", "Distortion", "Swirl", "Grain", "Quiet zone", "Center Band None", "Pause"],
      registry: ["mesh-gradient"],
    },
    {
      title: "Card covers",
      controls: [],
      registry: ["mesh-gradient"],
    },
  ],
  registry: ["mesh-gradient", "shader-canvas"],
  props: [
    {
      rows: [
        { name: "colors", type: "string[]", default: "[\"var(--su-brand, var(--chart-1))\", \"background\", \"chart-5\", \"chart-4\", \"var(--su-brand, var(--chart-1))\"]", description: "1 to 10 colours, one per spot: theme tokens, CSS variables or CSS colours. They follow the theme." },
        { name: "strength", type: "number", default: "0.65", description: "How much of each colour shows, 0 to 1. Below 1 it is mixed into the page background: pastel in light mode, deep in dark mode." },
        { name: "distortion", type: "number", default: "0.8", description: "Organic wave distortion, 0 to 1." },
        { name: "swirl", type: "number", default: "0.1", description: "Vortex around the centre, 0 to 1." },
        { name: "grain", type: "number", default: "0", description: "Grain on the edges between colours, 0 to 1." },
        { name: "grainOverlay", type: "number", default: "0", description: "Film grain over the whole field, 0 to 1. Draws at up to 2× pixel ratio so the grain stays crisp." },
        { name: "speed", type: "number", default: "0.6", description: "Time multiplier; 0 holds a still frame." },
        { name: "frame", type: "number", default: "0", description: "Time in ms: pick a different still, or give several gradients on one page different starts." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the motion. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "fit / scale / rotation / offsetX / offsetY", type: "ShaderSizing", default: "\"cover\" / 1 / 0 / 0 / 0", description: "Placement of the mesh in the box." },
        { name: "mask / focus", type: "BgMask / BgFocus", default: "\"none\" / \"none\"", description: "Fade mask and quiet zone, as on every background." },
        { name: "maxPixelCount", type: "number", default: "1,500,000", description: "Pixel budget per frame. The field is smooth, so it is drawn at 1× and scaled up invisibly unless grain is on." },
        { name: "ref", type: "Ref<ShaderCanvasHandle>", description: "The Shader Canvas handle (setFrame, setUniforms…)." },
        { name: "children / className / style", type: "-", description: "Content drawn above the gradient; size the root and give it a background colour (shown in the quiet zone)." },
      ],
    },
  ],
  handles: [
    "Blends every spot into every pixel with an inverse-distance weight, after a two-step wave distortion strongest in the centre and a swirl that grows with distance, so the field stays smooth at any size.",
    "Mixes each colour into var(--background) with color-mix, so one palette of tokens reads as pastel in light mode and deep in dark mode, and changes with the theme without a re-render.",
    "Draws at 1× pixel ratio and a 1.5 megapixel budget (a smooth field upscales invisibly), 2× when grain is on.",
    "Paints a CSS approximation of its first frame (one radial blob per colour at the spot's starting place) before WebGL is ready and wherever it is missing.",
    "Sits in the background frame every background shares: aria-hidden drawing layer, fade mask, quiet zone behind centred copy.",
  ],
  states: [
    { state: "Flowing", moves: "Spots drift and the field bends", timing: "continuous, about a 25 s cycle at speed 0.6" },
    { state: "Before the first frame / no WebGL2", moves: "CSS radial blobs at the spots' starting places", timing: "none" },
    { state: "Offscreen / hidden tab / paused", moves: "The frame holds", timing: "none" },
    { state: "Reduced motion", moves: "A still frame at `frame`", timing: "0ms" },
  ],
  worksWith: [
    { slug: "shader-canvas", title: "Shader Canvas", note: "The WebGL mount underneath; use it for your own shader." },
    { slug: "aurora", title: "Aurora", note: "Three CSS colour fields: lighter on the CPU, less fluid." },
    { slug: "grain-gradient", title: "Grain Gradient", note: "A grainy, printed take on a gradient with distinct shapes." },
    { slug: "grain-texture", title: "Grain Texture", note: "Grain over the mesh as a CSS layer, when you want it everywhere on the page." },
  ],
  notes: [
    {
      title: "Readability",
      paragraphs: [
        "At the default strength of 0.65, text in the foreground colour has at least 5:1 contrast against each default theme colour in light and dark (the field only blends between them). From about 0.75 the amber and green tokens drop below 4.5:1 in dark mode: put copy on a backing (bg-background/70), keep it large, or use focus=\"center\" to fade the mesh behind a centred block.",
      ],
    },
  ],
  whenToUse: [
    "A hero, sign-in or launch section that should feel premium and alive without a picture.",
    "Covers that must match the theme: several gradients from the same tokens with different `frame` values.",
  ],
  whenNotToUse: [
    "Behind dense UI, tables or long text: the moving colour competes with the content.",
    "Pages that already run several WebGL canvases: share one, or use [Aurora](/docs/aurora).",
  ],
};

export default meta;
