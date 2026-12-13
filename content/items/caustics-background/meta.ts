import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "caustics-background",
  title: "Caustics Background",
  description: "A hero on the floor of a pool. A web of caustic light drifts across the water, clicks drop rings that bend the light, and the headline and buttons cast soft shadows that wobble on the floor below.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["Landing hero", "Waitlist or CTA band", "A calm, touchable backdrop for a launch", "Section divider with depth"],
  examples: [
    { title: "Caustics Background", controls: ["Density", "Low Medium High", "Speed", "1× 2× Still", "Colours", "Pool Dusk Sand", "Rings Shadows Pause"], registry: ["caustics-background", "button"] },
    { title: "Waitlist band", controls: [], registry: ["caustics-background", "button", "input"] },
  ],
  registry: ["caustics-background"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "Content drawn above the water. The root is relative and isolated; size it with className (min-h, w-full)." },
        { name: "color", type: "string", default: "pool floor", description: "The floor: a theme token, a CSS variable or any CSS colour. Default a pale mint (chart-3 into the background) in light mode and a deep teal in dark. It is also the root's background, so copy contrast is checked against it." },
        { name: "light", type: "string", default: "caustic light", description: "The colour of the light web. Default the page background in light mode (white light) and a bright teal in dark." },
        { name: "density", type: "\"low\" | \"medium\" | \"high\" | number", default: "\"medium\"", description: "Size of the light cells: low is wider (about 210px), high is finer (about 105px)." },
        { name: "speed", type: "number", default: "1", description: "Drift speed, up to 4. 0 holds a still floor (and turns the rings off)." },
        { name: "intensity", type: "number", default: "1", description: "Brightness of the light web, 0 to 1.5." },
        { name: "interactive", type: "boolean", default: "true", description: "A click or tap that is not on a link, button or field drops a ring; a quick pointer pass leaves a wake of small rings. One ring drops by itself when the background first shows." },
        { name: "shadows", type: "boolean", default: "true", description: "Elements marked data-shadow cast a soft shadow on the floor, 16px right and 30px down, that sways and bends with the rings." },
        { name: "mask / focus", type: "BgMask / BgFocus", default: "\"none\" / \"none\"", description: "Fade mask and quiet zone, as on every background." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the water. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "ShadowText", type: "{ children: string, as?, className? }", description: "A heading whose words each cast a shadow (data-shadow=\"text\" per word), so the shadow follows the text wherever it wraps." },
        { name: "data-shadow", type: "\"text\" | \"box\"", description: "Put data-shadow=\"box\" on a button or card to cast its rounded box; data-shadow=\"text\" on a single word or line to cast its glyphs." },
        { name: "Motion", type: "WebGL2", description: "One fragment shader on the shared Shader Canvas: two layers of drifting cells for the light, up to 12 rings that bend it, a blurred mask of the content for the shadow. Draws at up to 1.5× DPR; the loop stops offscreen, in hidden tabs, when paused and with reduced motion." },
      ],
    },
  ],
  handles: [
    "Draws a bright web of caustic light over a theme-coloured floor, with a fainter, finer web drifting underneath for depth.",
    "Drops a ring on a click or tap (never on links, buttons or fields) that spreads out as a bright band with a dim one beside it and bends the light it crosses, plus a wake of small rings behind a quick pointer pass.",
    "Casts soft shadows of the headline words and marked buttons or cards on the floor, swaying with the water and bent by passing rings, and redraws them on resize, content changes and when web fonts land.",
    "Follows light and dark through theme tokens, re-reading the colours when the theme changes, and uses the floor colour as the root background so copy contrast holds before the first frame.",
    "Stops offscreen, in hidden tabs and when paused; with reduced motion it shows one still, well-formed floor and drops no rings.",
    "Survives a lost GPU context and shows a CSS gradient of the same colours where WebGL2 is missing.",
  ],
  states: [
    { state: "Drift", moves: "The light web drifts and reshapes", timing: "continuous" },
    { state: "First on screen", moves: "One ring drops near the top right", timing: "after 0.6s, fades over 4s" },
    { state: "Click or tap", moves: "A ring spreads and fades, bending the light and the shadows", timing: "4s" },
    { state: "Quick pointer pass", moves: "Small rings in the pointer's wake", timing: "one per 70ms" },
    { state: "Paused / offscreen / hidden tab", moves: "The water holds", timing: "none" },
    { state: "Reduced motion", moves: "A still floor with its shadows, no rings", timing: "0ms" },
    { state: "No WebGL2", moves: "A soft CSS gradient in the same colours", timing: "none" },
  ],
  worksWith: [
    { slug: "mesh-gradient", title: "Mesh Gradient", note: "A softer shader backdrop on the same Shader Canvas when the scene needs no light web or touch." },
    { slug: "topo-background", title: "Topo Background", note: "Another touchable backdrop, drawn in lines instead of light." },
    { slug: "extruded-text", title: "Extruded Text", note: "A tactile headline over the water; keep it short." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The water is decorative: aria-hidden and pointer-transparent, so the content above keeps every click and focus. The rings listen on the root and ignore links, buttons and fields.",
        "Keep body copy at foreground or foreground/80 on the default floor: the light web brightens the floor, so a muted colour can fall below 4.5:1 where the light crosses it. With prefers-reduced-motion the floor is still and does not react.",
        "Each background is one WebGL context; browsers keep around sixteen, so use one per view rather than one per card.",
      ],
    },
  ],
  whenToUse: ["One calm, striking backdrop for a hero or a CTA band, where a touch of play invites the visitor to stay."],
  whenNotToUse: [
    "Behind long reading or dense UI: moving light under text draws the eye.",
    "Repeated in cards or list rows: each instance is a GPU context.",
    "A still, quiet texture: use [Grain Texture](/docs/grain-texture) or [Grid Pattern](/docs/grid-pattern).",
  ],
};

export default meta;
