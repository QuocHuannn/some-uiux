import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "gradient-mesh",
  title: "Gradient Mesh",
  description:
    "An editor for soft mesh backgrounds. A base colour carries a few colour points, each a soft elliptical glow; drag a point or nudge it with the arrow keys, double-click (or New point) to add one, widen or narrow its reach, recolour it or the base from the swatches (or any colour), add grain, shuffle a fresh design, and let the points drift on a loop that comes back to its start. The canvas is painted with exactly the CSS that Copy CSS gives you; Save PNG draws the same design 2400px wide.",
  section: "Components",
  category: "Media",
  usedFor: ["Letting people design their own cover, banner or team space backdrop", "Wallpaper, cover and social image makers", "Brand or theme settings pages"],
  examples: [{ title: "Gradient Mesh", controls: ["Saved", "Export"], registry: ["gradient-mesh", "button", "slider", "switch"] }],
  registry: ["gradient-mesh"],
  props: [
    {
      rows: [
        { name: "points", type: "MeshPoint[]", default: "four sample points", description: "{ color, x, y, spread?, id? }: hex colour, position as fractions from the top left, reach 0.15 to 1.2 (0.6). Painted in order, later on top. The editor owns them after mount." },
        { name: "base", type: "string", default: "\"#ede3cc\"", description: "Starting hex colour under every point." },
        { name: "palette", type: "MeshSwatch[]", default: "MESH_PALETTE (8)", description: "{ name, color } swatches; names are read out and describe the points. A custom colour input is always there." },
        { name: "grain / drift / loopSeconds", type: "number / boolean / number", default: "0.25 / false / 18", description: "Starting grain (0 to 1), whether points drift, and how long one drift loop takes." },
        { name: "maxPoints", type: "number", default: "7", description: "Most points, 2 to 8; a mesh keeps at least two." },
        { name: "label", type: "string", default: "\"Gradient mesh\"", description: "Names the editor group." },
        { name: "onChange", type: "(value: GradientMeshValue) => void", description: "{ base, grain, drift, points } whenever the design settles: on drop, on each key step, and after colour, grain, drift, shuffle and point count changes. Not on every drag frame." },
        { name: "onExport", type: "(kind: \"css\" | \"png\", output: string | Blob) => void", description: "After Copy CSS (the text) or Save PNG (the image). The editor still copies and downloads itself." },
      ],
    },
  ],
  handles: [
    "Each point is a radial-gradient ellipse with a smoothstep falloff over the base, and the grain is an SVG turbulence tile mixed in with the overlay blend mode, so the copied CSS renders the same picture as the canvas",
    "Drift moves every point on its own whole-number loop (and breathes its reach a little), so the motion closes on itself; it pauses offscreen and in hidden tabs, and the time step is capped at 64ms",
    "A dragged point follows the pointer and leaves the drift until it is dropped; the drop is one change for onChange",
    "Handles have a 44px hit area; removing the focused point hands focus to the point that takes its place",
    "Square on narrow containers, 16:9 from 640px; points are stored as shares of the width and height, so a design carries over between the two",
    "Save PNG draws the same gradients on a 2400px canvas and adds matching grain; the Copy and Save buttons change their own text to say it worked or failed",
  ],
  states: [
    { state: "Drift on", moves: "Points circle on seamless loops and breathe their reach", timing: "18s loop" },
    { state: "Point selected", moves: "Its dot grows and gets a ring; the swatches now colour it", timing: "120ms" },
    { state: "Copy / Save", moves: "Button reads Copied / Saved (or failed), then returns", timing: "1.8s" },
    { state: "Reduced motion", moves: "Drift is off and its switch disabled; edits apply instantly", timing: "0ms" },
  ],
  worksWith: [
    { slug: "mesh-gradient", title: "Mesh Gradient", note: "A ready animated GPU mesh to use as a page background." },
    { slug: "color-picker", title: "Color Picker", note: "Picking one exact colour." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The whole editor is one labelled group. Its canvas has the img role and a name that lists the base, every point's colour and the grain, and stays current. Each point is a button with the role description \"draggable point\", a name with its number, colour, position and reach, and aria-pressed when selected; aria-describedby points at a short key guide.",
        "New point adds one from the keyboard (it walks around the centre and takes focus). On a point: arrows nudge it by 1% (10% with Shift, 0.25% with Alt), + and − (or the brackets) change its reach, Delete removes it, Escape returns to the base. The swatches are a radio group named for what they colour, with one tab stop; the custom colour input and Remove are named for their target. Adds, removes, moves, colours, copies and saves are read out politely.",
      ],
    },
  ],
  whenToUse: ["Someone is designing a background they will keep.", "A creative tool with blurred colour fields people tune themselves, exported as CSS or PNG."],
  whenNotToUse: ["A gradient nobody edits: use [Mesh Gradient](/docs/mesh-gradient) or plain CSS.", "Choosing a single colour: use [Color Picker](/docs/color-picker)."],
};

export default meta;
