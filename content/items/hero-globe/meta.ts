import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "hero-globe",
  title: "Hero Globe",
  description:
    "A dotted globe in WebGL2 for a marketing hero: thousands of land dots on a lit sphere with a rim glow, markers that pulse, labels that follow them round, and drag with inertia or arrow keys to spin it. Colours come from the theme. It pauses offscreen and in hidden tabs, rests at a set longitude with reduced motion, and shows a CSS sphere where WebGL2 is missing.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "A hero or a \"where we run\" section for a global API or a multi-region product",
    "Regions, offices or edge locations on a map that feels alive",
    "A quiet moving backdrop beside a headline",
  ],
  examples: [
    { title: "Hero Globe", controls: ["Auto-spin", "Labels", "Dots", "14k"], registry: ["hero-globe"] },
    { title: "In a hero", controls: [], registry: ["hero-globe", "button"] },
    { title: "Flat", controls: ["Shading", "Edge fade"], registry: ["hero-globe"] },
  ],
  registry: ["hero-globe"],
  props: [
    {
      title: "HeroGlobe",
      rows: [
        { name: "markers", type: "HeroGlobeMarker[]", default: "[]", description: "{ id, location: [lat, lon], label?, size? }. Latitude and longitude in degrees, north and east positive. size is the disc diameter in sphere radii (default 0.06)." },
        { name: "longitude", type: "number (deg)", default: "10", description: "The longitude facing the viewer at first and after Home." },
        { name: "tilt", type: "number (deg)", default: "18", description: "Positive shows more of the north. Drag and the Up and Down keys tilt within ±50°." },
        { name: "speed", type: "number (deg/s)", default: "8", description: "Auto-spin; 0 for none. Stops while the globe has focus, and never runs with reduced motion." },
        { name: "dots", type: "number", default: "14000", description: "Lattice dots on the whole sphere; land shows about a third of them. More is finer and costs a little more per frame." },
        { name: "labels", type: "boolean", default: "true", description: "Each labelled marker gets a chip that follows it and hides on the far side." },
        { name: "pulse", type: "boolean", default: "true", description: "A ring that pulses out of each marker. Off with reduced motion and while paused." },
        { name: "scale", type: "number", default: "1", description: "Size of the sphere in its square: 1 makes it 80% of the height. Above 1 it crops, useful when the globe runs off the bottom of a hero." },
        { name: "dotColor / surfaceColor / glowColor / markerColor", type: "string (CSS colour)", description: "Any CSS colour, tokens included, resolved in the globe's own context and read again when the theme changes. Defaults: the foreground at 78%, a 5% wash of the foreground, the accent (--su-accent, else --primary) at 35%, the accent. A transparent surface shows only dots." },
        { name: "label", type: "string", default: "\"Globe\"", description: "Accessible name of the globe control." },
        { name: "paused", type: "boolean", default: "false", description: "Stop spinning and pulsing. Drag and keys still turn it." },
        { name: "shading", type: "number (0–1)", default: "1", description: "1 lights the sphere. 0 draws it flat: the body is one colour, the dots and markers keep their strength up to the rim, and there is no rim glow or halo. Values in between mix the two. Give a flat globe an opaque surfaceColor." },
        { name: "dotFade", type: "number (0–1)", default: "0", description: "Thins the land dots towards the rim over this share of the radius, so a flat globe keeps some depth. 0 for none." },
        { name: "className", type: "string", description: "On the root, a square that fills its width up to 560px." },
      ],
    },
  ],
  handles: [
    "Ray-casts the sphere per pixel and finds the nearest of thousands of Fibonacci-lattice dots, so the dots stay round and evenly spaced at any size and the whole globe is one draw call.",
    "Draws markers as instanced discs measured over the curved surface (they foreshorten towards the rim) and culls the ones behind the globe.",
    "Places DOM labels with the same projection as the marker shader, writing their transform straight to the style each frame, and hides them on the far side.",
    "Carries a drag's speed on release and lets it glide out; on touch only horizontal drags turn it, so the page still scrolls.",
    "Runs its frame loop only while something moves and the globe is on screen in a visible tab; a prop, theme or size change draws one frame.",
    "Caps the canvas at 2× device pixels, survives a lost WebGL context (it rebuilds when the browser restores it) and shows a CSS sphere where WebGL2 is missing.",
  ],
  states: [
    { state: "Spinning", moves: "Globe turns east, marker rings pulse", timing: "speed deg/s, 2.4s pulse" },
    { state: "Dragging", moves: "Follows the pointer; tilt with mouse or pen", timing: "Live" },
    { state: "Released", moves: "Glides on with the drag's speed, then auto-spin resumes", timing: "380ms half-life" },
    { state: "Key turn", moves: "Eases 15° (Shift 45°) or 10° of tilt", timing: "520ms ease-out" },
    { state: "Focused", moves: "Auto-spin stops so the value holds still", timing: "Until blur" },
    { state: "Reduced motion", moves: "Rests at the set longitude, no pulse, no glide; drag and keys jump", timing: "0ms" },
    { state: "Flat (shading 0)", moves: "Same spin and pulses; body, dots and markers unlit, no rim glow or halo", timing: "As above" },
    { state: "No WebGL2", moves: "A soft CSS sphere in the theme colours (a flat disc when shading is below 0.5); labels still placed", timing: "Static" },
  ],
  worksWith: [
    { slug: "integrations-section", title: "Integrations Section", note: "A marketing section to follow it with." },
    { slug: "icon-cloud", title: "Icon Cloud", note: "The same kind of 3D moment for integrations instead of places." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The canvas is decoration. The globe's accessible part is a round slider over the sphere: its value says which longitude faces you and how far it is tilted, Left and Right turn it 15° (Shift for 45°, Page Up and Page Down too), Up and Down tilt it, and Home turns it back. Its description lists every labelled marker, so the places are not only on the picture.",
        "Auto-spin stops while the globe has focus, so the value a screen reader hears does not change under it, and never runs with prefers-reduced-motion; the pulse and the glide after a drag are off too. It is all one frame loop, stopped offscreen and in hidden tabs.",
      ],
    },
    {
      title: "Credits",
      paragraphs: ["The renderer, shaders and land map are adapted from an open-source globe renderer (MIT; see THIRD_PARTY_NOTICES.md), rewritten for WebGL2 with theme colours, marker pulses and labels, and no dependency."],
    },
  ],
  whenToUse: [
    "A hero for a product whose story is \"everywhere\": regions, edge locations, a global team.",
    "You want real 3D with lighting and a smooth spin, not a flat map.",
  ],
  whenNotToUse: [
    "Live traffic with data panels: use [Agent Activity Globe](/docs/agent-globe).",
    "Exact positions people need to read: use a map or a table; the globe is a mood, not a chart.",
  ],
};

export default meta;
