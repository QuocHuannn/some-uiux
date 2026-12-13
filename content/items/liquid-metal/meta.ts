import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "liquid-metal",
  title: "Liquid Metal",
  description:
    "A chrome, liquid-metal material poured over a mark or a shape: bright and dark bands flow across the surface, bend along the edges where the liquid would pool, and split slightly into red and blue at the rims. Use your own SVG or PNG mark, the kit's abstract mark, or a built-in shape. GPU-drawn, a still metallic render with reduced motion, a CSS metal fallback.",
  section: "Components",
  category: "Effects",
  usedFor: ["Product mark in a launch hero", "404 or empty-state art", "Plan or achievement badge", "Splash and loading screens"],
  examples: [
    {
      title: "Liquid Metal",
      controls: ["Shape", "Stack Circle Daisy Diamond Metaballs Fill", "Tint", "Chrome Theme Gold", "Stripes", "Dispersion", "Pause"],
      registry: ["liquid-metal"],
    },
    {
      title: "Plan card",
      controls: [],
      registry: ["liquid-metal"],
    },
  ],
  registry: ["liquid-metal", "shader-canvas"],
  props: [
    {
      rows: [
        { name: "shape", type: "\"stack\" | \"circle\" | \"daisy\" | \"diamond\" | \"metaballs\" | \"fill\"", default: "\"stack\"", description: "Built-in shape when no image is given. stack is the kit's abstract mark (three stacked tiles); fill covers the whole box." },
        { name: "image", type: "string", description: "URL of your own mark: an SVG or a PNG with a transparent background (data URLs work; other origins need CORS). Replaces shape." },
        { name: "colorBack", type: "string", default: "\"transparent\"", description: "Colour around the shape: a theme token, CSS variable or CSS colour." },
        { name: "tint", type: "string", default: "\"#ffffff\"", description: "Tint of the metal by colour burn. White is plain chrome; a token (\"chart-4\") gives tinted metal that follows the theme." },
        { name: "repetition", type: "number", default: "2", description: "Density of the bands, 1 to 10." },
        { name: "softness", type: "number", default: "0.1", description: "Blur between bands, 0 to 1." },
        { name: "dispersion", type: "number", default: "0.3", description: "Red and blue split at the rims, 0 to 1." },
        { name: "distortion", type: "number", default: "0.07", description: "Noise in the bands, 0 to 1." },
        { name: "contour", type: "number", default: "0.4", description: "How hard the edges are (0 to 0.4) and how strongly they bend the flow (0.5 to 1)." },
        { name: "angle", type: "number", default: "70", description: "Direction of the flow in degrees." },
        { name: "scale", type: "number", default: "0.7", description: "Size of the shape in the box, 0.1 to 1." },
        { name: "speed / frame / paused", type: "number / number / boolean", default: "1 / 0 / false", description: "Time multiplier, start time in ms, hold. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "label", type: "string", description: "Accessible name when the mark stands for something; otherwise it is decorative." },
        { name: "ref", type: "Ref<ShaderCanvasHandle>", description: "The Shader Canvas handle." },
        { name: "children / className / style", type: "-", description: "Size the root (it is the canvas box); children are drawn above." },
      ],
    },
  ],
  handles: [
    "Turns a mark into an edge-distance texture once (a Poisson solve at 512 px, a few milliseconds) and caches it per URL, so several copies of a mark cost one solve.",
    "Rasterises SVG marks at 1024 px and samples them with mipmaps, so edges stay clean from icon size to hero size.",
    "Shows a CSS metal gradient masked by the same mark until the texture is ready and wherever WebGL is missing, so the mark is never missing.",
    "Keeps the previous mark on screen while a new one is processed, instead of flashing an empty box.",
    "Writes premultiplied colour, so a transparent colorBack sits cleanly on any page colour.",
  ],
  states: [
    { state: "Flowing", moves: "Bands slide across and bend at the edges", timing: "continuous" },
    { state: "Processing a mark / no WebGL2", moves: "A CSS metal gradient in the mark's shape", timing: "a few ms, or none" },
    { state: "Offscreen / hidden tab / paused", moves: "The frame holds", timing: "none" },
    { state: "Reduced motion", moves: "A still metallic render", timing: "0ms" },
  ],
  worksWith: [
    { slug: "shader-canvas", title: "Shader Canvas", note: "The WebGL mount underneath." },
    { slug: "holographic-sheen", title: "Holographic Sheen", note: "A CSS foil over a card, for a lighter shine." },
    { slug: "mesh-gradient", title: "Mesh Gradient", note: "A calm colour field behind a metal mark." },
  ],
  notes: [
    {
      title: "Marks that work",
      paragraphs: [
        "Solid shapes with a transparent background and strokes of at least 5% of the mark's width. Thin hairlines and text below about 20 px tall turn into noise. Holes in the mark (like the spark in the stack) give the flow edges to bend around.",
        "Use your own mark or an abstract shape. Third-party logos are trademarks of their owners.",
      ],
    },
  ],
  whenToUse: [
    "One hero moment: a product mark, a launch, a 404.",
    "A premium badge on a plan or an achievement.",
  ],
  whenNotToUse: [
    "Many marks on one page: each is a WebGL canvas.",
    "Small UI icons: below about 48 px the flow reads as noise; use the plain icon.",
  ],
};

export default meta;
