import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "film-gradient",
  title: "Film Gradient",
  description:
    "Slow sweeps of light under a fine film grain, like a still from a dark cinema reel: a diagonal halo, curtain folds, a falling veil or a horizon ribbon, each on a loop that comes back to its start with no seam. Colours come from your theme tokens, on a dark or light ground. WebGL2 with a WebGL1 fallback, a 2D still without WebGL, one still frame under reduced motion.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["Cinematic hero", "Event or premiere page", "Portfolio cover", "Sign-in side panel"],
  examples: [
    { title: "Film Gradient", controls: ["Preset", "Halo Drape Veil Ribbon", "Tone", "Auto Dark Light", "Grain", "Warp", "Pause"], registry: ["film-gradient"] },
    { title: "Monochrome panel", controls: [], registry: ["film-gradient"] },
  ],
  registry: ["film-gradient"],
  props: [
    {
      rows: [
        { name: "preset", type: "\"halo\" | \"drape\" | \"veil\" | \"ribbon\"", default: "\"halo\"", description: "The shape of the light: a lens-shaped diagonal band, vertical curtain folds, a veil falling the other way with a thin bright edge, or horizon bands split by a glowing ribbon." },
        { name: "tone", type: "\"auto\" | \"dark\" | \"light\"", default: "\"auto\"", description: "auto puts the light on the theme's background, so it is dark in dark mode and light in light mode. dark and light keep one look on either theme, using whichever of background and foreground is darker or lighter." },
        { name: "hues", type: "[string, string]", default: "per preset (chart tokens)", description: "Two theme tokens, CSS variables or CSS colours the light is mixed from: its body, then its lit edge. Halo uses chart-3 and chart-4, drape brand and chart-5, veil brand and chart-3, ribbon chart-5 and chart-4; brand is --su-brand, or chart-1 when the theme does not set it." },
        { name: "colors", type: "[string, string, string, string]", description: "Replaces the whole ramp, ground to brightest crest. Overrides hues and tone; the grain goes gentler when the first colour is light." },
        { name: "grain", type: "number", default: "0.38", description: "Film grain strength, 0 to 1. Even at 0 a sub-step dither keeps the gradient free of banding." },
        { name: "staticGrain", type: "boolean", default: "false", description: "Holds the grain still, like a print. Otherwise it changes 24 times a second while the light moves." },
        { name: "loopDuration", type: "number", default: "12", description: "Seconds for one loop, 4 to 120, before speed. The light ends exactly where it began." },
        { name: "speed", type: "number", default: "1", description: "0 to 4. 0 holds a still frame." },
        { name: "warp / scale / angle", type: "number / number / number", default: "1 / 1 / 0", description: "How far the light bends and breathes (0–2.5), the size of the shapes (0.4 close to 3 far), and a turn of the whole field in degrees." },
        { name: "interactive", type: "boolean", default: "false", description: "The light leans a little toward a mouse or pen and eases back when it leaves. Touch scrolls the page instead. Off under reduced motion." },
        { name: "mask / focus", type: "BgMask / BgFocus", default: "\"none\" / \"none\"", description: "Fade the edges, or clear a quiet zone behind your content, as on every background." },
        { name: "paused", type: "boolean", description: "Holds the current frame." },
        { name: "children / className / style", type: "ReactNode / string / CSSProperties", description: "Content drawn above it, and the box." },
      ],
    },
  ],
  handles: [
    "Draws on the GPU at the device pixel ratio (capped at 2), with grain sized in CSS pixels so it looks the same on every screen; WebGL1 when WebGL2 is missing, and a 2D still with a grain tile when there is no WebGL at all.",
    "Moves only on screen, in a visible tab, not paused and without reduced motion; otherwise it holds one composed frame and stops its frame loop.",
    "Re-reads its theme colours when the theme changes, and paints the ground colour under the canvas so a resize never flashes the page through.",
    "Hands its WebGL context back when it unmounts and rebuilds after a lost context, so a page of examples does not run out of contexts.",
  ],
  states: [
    { state: "First render", moves: "The ground colour fills the box, then the first frame draws", timing: "one frame" },
    { state: "Playing", moves: "The light drifts and breathes round its loop; the grain shimmers", timing: "loopDuration ÷ speed per loop, grain at 24 fps" },
    { state: "Pointer over it (interactive)", moves: "The field leans toward the pointer and eases back after it leaves", timing: "eased, about 0.4s" },
    { state: "Reduced motion, paused or offscreen", moves: "One still frame with still grain", timing: "none" },
    { state: "No WebGL", moves: "A 2D still: the ground, two soft pools of light and a grain tile", timing: "none" },
  ],
  worksWith: [
    { slug: "grain-gradient", title: "Grain Gradient", note: "Bright banded shapes with speckled grain, in seven patterns." },
    { slug: "mesh-gradient", title: "Mesh Gradient", note: "Smooth flowing colour with no grain." },
    { slug: "grain-texture", title: "Grain Texture", note: "Just the grain, over anything." },
  ],
  notes: [
    {
      title: "Readability",
      paragraphs: [
        "The light crosses the box, so text placed straight on it changes contrast as it moves. Put copy on a solid or frosted card, as the examples do, or use focus to clear a zone behind it.",
      ],
    },
    {
      title: "Cost",
      paragraphs: [
        "Every pixel runs the shader each frame. Use one per page, as the hero or a single panel, and let it pause offscreen, which it does on its own. For several small tiles, set speed to 0 for still frames, or use Grain Gradient.",
      ],
    },
  ],
  whenToUse: [
    "A dark, cinematic backdrop for a hero, an event page or a cover, where the light itself is the decoration.",
    "A quiet moving panel beside a sign-in form or a quote.",
  ],
  whenNotToUse: [
    "More than one on a page: it is a full-screen shader, and two moving lights compete.",
    "Behind long body text.",
    "Bright, graphic colour bands: use [Grain Gradient](/docs/grain-gradient) or [Dither Gradient](/docs/dither-gradient).",
  ],
};

export default meta;
