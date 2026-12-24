import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "grain-texture",
  title: "Grain Texture",
  description: "A fine print grain for a surface, a soft gradient or a photo, in your theme's ink, still or flickering like film. The riso variant lays a few shapes in spot colours under it: they overprint where they meet, the ink coverage is uneven, and a key line sits slightly out of register.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["Grainy gradient hero", "Newsletter or editorial header", "Photo card with a film look", "Stat card on a soft gradient"],
  examples: [
    {
      title: "Grain Texture",
      controls: ["Variant", "Grain Riso", "Grain", "Fine Medium Coarse", "Inks", "Theme Warm Cool", "Film grain Pause"],
      registry: ["grain-texture"],
    },
    {
      title: "Textured cards",
      controls: [],
      registry: ["grain-texture"],
    },
  ],
  registry: ["grain-texture"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the background. The root is relative and isolated; size it and give it its fill (a colour or a gradient) with className or style." },
        { name: "variant", type: "\"grain\" | \"riso\"", default: "\"grain\"", description: "grain: the texture alone, over whatever fill the root has. riso: five spot-colour shapes kept to the sides, overprinted and out of register, under the grain." },
        { name: "grain", type: "\"fine\" | \"medium\" | \"coarse\"", default: "\"medium\"", description: "Size of a grain." },
        { name: "animated", type: "boolean", default: "false", description: "Film grain: the texture jumps to a new position about 9 times a second." },
        { name: "overlay", type: "boolean", default: "false", description: "Draw the grain over the children instead of behind them, for a photo or media. Lift captions above it with z-20." },
        { name: "inks", type: "string[]", default: "[\"var(--su-brand, var(--chart-1))\", \"chart-5\", \"chart-4\"]", description: "Riso spot colours: theme tokens, CSS variables or CSS colours. Shapes take them in turn." },
        { name: "misregister", type: "number", default: "3", description: "How far the riso key line is printed out of register, in px (0 to 12)." },
        { name: "seed", type: "number", default: "9", description: "The grain pattern and the riso layout." },
        { name: "density", type: "\"low\" | \"medium\" | \"high\" | number", default: "\"medium\"", description: "How many strong specks the grain has." },
        { name: "color", type: "string", default: "\"foreground\"", description: "Ink of the dark grain and the key line: a theme token, a CSS variable or any CSS colour. Light specks always use the background colour." },
        { name: "intensity", type: "number", default: "1", description: "Overall strength, 0 to 1.5." },
        { name: "mask / focus", type: "BgMask / BgFocus", default: "\"none\" / \"none\"", description: "Fade mask and quiet zone, as on every background. Grain is usually wanted everywhere, so the mask defaults to none." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the film grain. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "className / style", type: "-", description: "On the root." },
        { name: "noiseTile(kind, seed, density)", type: "(…) => Promise<string>", description: "The seeded noise tile as a blob URL (white with alpha, 128 px), made once and shared, for masking your own layers with the same grain. Browser only." },
      ],
    },
  ],
  handles: [
    "Draws a 128 px noise tile once per seed on a canvas after mount (never during render), shares it across every instance on the page, and uses it as a CSS mask over a layer in the ink colour, so the grain follows light and dark with no JS.",
    "Adds light specks in the background colour as well as dark ones, so the grain reads on mid tones and photos too.",
    "Flickers like film with a stepped transform of the grain layer, about 9 frames a second.",
    "Goes behind the content (on a fill or a gradient) or over it (on a photo).",
    "In the riso variant, places five shapes to the sides in spot colours that multiply where they overlap (screen in dark mode), masks them with a clumpy coverage tile and prints an outline a few px out of register.",
    "Hides itself in forced-colours mode.",
  ],
  states: [
    { state: "Still", moves: "Grain at rest", timing: "none" },
    { state: "Film grain", moves: "The grain jumps between 8 positions", timing: "0.9s loop, stepped" },
    { state: "Before hydration", moves: "The plain fill; the grain appears once the tile is drawn", timing: "one frame" },
    { state: "Offscreen / hidden tab / paused", moves: "The film grain holds", timing: "none" },
    { state: "Reduced motion", moves: "Still grain", timing: "0ms" },
  ],
  worksWith: [
    { slug: "halftone-background", title: "Halftone Background", note: "Halftone prints a picture as a screen of dots; Grain Texture adds noise to a surface you already have." },
    { slug: "aurora", title: "Aurora", note: "Grain over soft colour fields hides banding and gives them a printed feel." },
    { slug: "dither-field", title: "Dither Field", note: "Ordered dither renders light as a pattern; grain is random and quiet." },
  ],
  notes: [
    {
      title: "Legibility and accessibility",
      paragraphs: [
        "The texture is decoration in an aria-hidden layer with pointer events off. In the riso variant the shapes keep to the sides; use focus=\"center\" so they fade behind a centred headline.",
        "Grain lowers the contrast of small text a little. Keep body copy on a calm backing (bg-background/85) when the grain goes over the content.",
        "The film grain is a transform on one layer; it pauses offscreen, in hidden tabs and with `paused`, and does not run with prefers-reduced-motion.",
      ],
    },
  ],
  whenToUse: [
    "A soft gradient or a flat colour field that looks too digital, or shows banding.",
    "An editorial, printed or handmade feel: a newsletter, a changelog, a community page.",
  ],
  whenNotToUse: [
    "Dense UI with small text, tables or charts: noise costs legibility there.",
    "A picture printed as dots: use [Halftone Background](/docs/halftone-background).",
  ],
};

export default meta;
