import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "snap-sketch",
  title: "Snap Sketch",
  description:
    "A small drawing board for reviews, planning calls and walkthroughs. Strokes swell with pen pressure (or with slowness for a mouse or a finger) and taper at each end. A laser tool paints a streak that thins and vanishes on its own. Finish a wobbly oval, box, triangle or straight stroke and it eases into a tidy version of itself; Keep mine brings your original line back.",
  section: "Components",
  category: "Forms",
  usedFor: ["Quick boxes, arrows and circles during a review that should come out neat", "Pointing at parts of a screen while presenting, without leaving marks behind", "A try-it-yourself drawing demo on a landing page"],
  examples: [{ title: "Snap Sketch", controls: ["Pen", "Fine Medium Bold", "Start over"], registry: ["snap-sketch", "segmented-control"] }],
  registry: ["snap-sketch"],
  props: [
    {
      rows: [
        { name: "title", type: "string", default: "\"Sketch\"", description: "Card heading; the board borrows it as its name." },
        { name: "hint", type: "string", default: "\"Draw a rough shape and lift the pen: it tidies itself.\"", description: "Grey line under the heading. Pass \"\" for none." },
        { name: "colors", type: "{ id: string; label: string; value: string }[]", default: "Graphite, Indigo, Coral", description: "Swatches in the tool rail, any CSS colour or var(--token). The first swatch starts selected." },
        { name: "defaultTool", type: "\"pen\" | \"laser\"", default: "\"pen\"", description: "Which tool is active at first. The rail, or the P and L keys, switch it." },
        { name: "defaultSnap", type: "boolean", default: "true", description: "Whether finished shapes get tidied. The rail or the S key flips it." },
        { name: "strokeWidth", type: "number", default: "3.5", description: "Line width in CSS px at medium pressure, measured on a 700px board. Marks are stored relative to the board, so they grow and shrink with it." },
        { name: "smoothing", type: "number", default: "0.4", description: "Lag between pointer and nib: 0 follows exactly, 1 glides far behind." },
        { name: "trailMs", type: "number", default: "900", description: "Milliseconds before a laser streak has fully faded." },
        { name: "intro", type: "boolean", default: "true", description: "A short self-drawn sample on first appearance: a triangle and an oval straighten out, a stroke links them, and the laser circles the oval. Touching the board or pressing a key there ends it. Leave it off for boards that load saved work." },
        { name: "paused", type: "boolean", default: "false", description: "No animation at all: tidying is instant and the laser draws a dot with no streak. Drawing keeps working." },
        { name: "onChange", type: "(items: SketchItem[]) => void", description: "Runs whenever the set of marks changes: a new mark, a tidy, Keep mine, undo or clear. Each item carries id, shape, colour id, width and its centreline points, with x spanning 0 to 1000 across the board." },
        { name: "className / style", type: "-", description: "On the root card." },
      ],
    },
  ],
  handles: [
    "Moves the nib toward the pointer a few times per frame and rewrites only the live stroke's outline, so React re-renders when a mark lands rather than while it is drawn",
    "Spots straight strokes (snapping to flat, upright or diagonal when nearly so), round and oval loops, boxes (squared up when nearly level), three-cornered and four-cornered loops; anything else keeps its hand-drawn look",
    "Pairs every sampled point of your stroke with a point on the neat outline and pulls them together with a slightly bouncy spring, so the shape settles like an object; Keep mine plays it backwards",
    "Thins the laser streak toward its tail and lets it fade without help; the laser never adds a mark",
    "Works without a pointer: arrows steer a cursor and Space or Enter starts and ends a line",
  ],
  states: [
    { state: "Drawing", moves: "Ink follows a step behind and swells or thins", timing: "every frame" },
    { state: "Lifting on a rough shape", moves: "The stroke straightens into its neat version; a chip offers Keep mine", timing: "spring, about 0.5s" },
    { state: "Keep mine", moves: "The neat shape loosens back into your stroke", timing: "same spring" },
    { state: "Laser", moves: "A streak that narrows and fades behind the dot", timing: "900ms" },
    { state: "Reduced motion or paused", moves: "The sample appears finished; tidying is instant; the laser is a lone dot", timing: "instant" },
  ],
  worksWith: [
    { slug: "signature-pad", title: "Signature Pad", note: "For signing rather than sketching." },
    { slug: "ai-whiteboard", title: "AI Whiteboard", note: "Notes, frames, connectors and an endless canvas." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is named by its heading. Its drawing area takes focus as an application region (aria-roledescription \"sketch board\"); the region's description combines the key help with a plain-language list of the marks by shape. The SVG artwork itself is not exposed to screen readers.",
        "Keys on the board: arrows steer the cursor (two at once for diagonals, Shift to creep), Space or Enter begins a line and Space or Enter again finishes it, Escape throws away an unfinished line, P selects pen, L selects laser, S switches tidying, and Ctrl or Command with Z removes the newest mark. The rail is a vertical toolbar with a single tab stop and arrow, Home and End movement; tools, swatches and the tidy switch report their state with aria-pressed. Undo and Clear stay operable on an empty board and say there is nothing to do.",
        "A polite live region reports tidies, Keep mine, undo, clear, tool switches and keyboard pen moves; the self-drawn sample stays silent. If the tidy chip closes while its button is focused, focus returns to the board.",
      ],
    },
    {
      title: "Touch",
      paragraphs: ["Fingers draw on the board itself (touch-action: none there), while the card header, its margins and the rest of the page keep scrolling. On phones, keep the board card-sized."],
    },
  ],
  whenToUse: ["Rough sketches and pointing during a review, a plan or a lesson, where neat shapes beat a perfect hand."],
  whenNotToUse: [
    "Collecting a signature: use [Signature Pad](/docs/signature-pad).",
    "Notes, frames, connectors, zoom and shared editing: use [AI Whiteboard](/docs/ai-whiteboard).",
  ],
};

export default meta;
