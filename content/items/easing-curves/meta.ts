import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "easing-curves",
  title: "Easing Curves",
  description:
    "An editor for a cubic-bezier easing. Drag the two handles, move them with the arrow keys or type the four numbers, or start from a CSS keyword or one of the kit's easings. A dot rides the curve on the graph while a ball runs it next to linear, both as real CSS transitions, and the transition comes out as CSS to copy. EasingCompare replays several named curves side by side. Pauses offscreen; still with reduced motion.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Choosing the easing of a drawer, a menu or a page transition",
    "A motion section in a theme editor or a design-token tool",
    "Showing a team the kit's easings and when to use each",
    "Teaching how the control points shape a curve",
  ],
  examples: [
    { title: "Easing Curves", controls: ["Compare with", "linear ease None"], registry: ["easing-curves"] },
    { title: "The kit's easings side by side", controls: ["Duration", "280 ms 800 ms 1.6 s"], registry: ["easing-curves"] },
  ],
  registry: ["easing-curves"],
  props: [
    {
      title: "EasingCurves",
      rows: [
        { name: "value / defaultValue / onValueChange", type: "Bezier", default: "the kit's open-and-close easing", description: "[x1, y1, x2, y2]. x is held to 0..1 (CSS rejects anything else), y to -0.6..1.6, both on a 0.01 grid." },
        { name: "duration / defaultDuration / onDurationChange", type: "number", default: "600", description: "Replay length in ms, from the Duration slider (100 to 2000)." },
        { name: "presets", type: "EasingPreset[]", default: "EASING_PRESETS", description: "{ id, label, value, group? } as toggles with a curve icon, one labelled row per group. The one that matches is pressed. An empty list hides them." },
        { name: "compare", type: "{ label, value } | null", default: "linear", description: "A second ball that runs another curve over the same time." },
        { name: "defaultPaused", type: "boolean", default: "false", description: "Start with the replay stopped." },
        { name: "code / title", type: "boolean / ReactNode", default: 'true / "Easing"', description: "The CSS block with a copy button, and the heading." },
      ],
    },
    {
      title: "EasingCompare",
      rows: [
        { name: "rows", type: "EasingCompareRow[]", default: "linear and the kit's three", description: "{ label, value, note? }. Each row shows the curve, the name, the note and a ball." },
        { name: "duration", type: "number", default: "800", description: "Replay length in ms, the same for every row." },
        { name: "title / defaultPaused", type: "ReactNode / boolean", default: '"Easings" / false', description: "The heading, and whether it starts stopped." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "bezierCss(value)", type: "string", description: "cubic-bezier(0.22, 1, 0.36, 1), or linear for the straight line." },
        { name: "parseBezier(css) / clampBezier(value)", type: "functions", description: "The numbers inside a cubic-bezier() string, and a curve held to the editor's range." },
        { name: "EasingIcon", type: "component", description: "The curve as a small icon, for a menu or a list of presets." },
      ],
    },
  ],
  handles: [
    "Moves a handle by drag; a press elsewhere on the graph brings the nearest handle there and keeps dragging it.",
    "Gives each handle a 2D slider role with both coordinates in its value text: arrows move 0.01, Shift with an arrow 0.1, Home and End put x at 0 and 1, Page Up and Page Down move y by 0.1.",
    "Takes exact numbers in four number fields that step with the arrow keys and commit on Enter or blur.",
    "Replays with CSS transitions only: a dot that rides the curve (across with linear time, up with the easing) and balls in lanes, so the copied CSS is what you saw.",
    "Draws curves that go past 0 or 1. The lanes share one scale that fits the biggest overshoot and wind-up among them, so every ball stays inside its track and all of them start and end level.",
    "Stops the replay offscreen, in a hidden tab and on Pause; with reduced motion everything rests at the end.",
  ],
  states: [
    { state: "Replay", moves: "Dot along the curve, balls along their lanes", timing: "The chosen duration, a 700ms hold, then a 350ms reset" },
    { state: "Drag a handle", moves: "Curve and numbers follow the pointer", timing: "Instant" },
    { state: "Pick a preset", moves: "Handles jump to it; the next replay uses it", timing: "Instant" },
    { state: "Paused", moves: "The current replay ends, no next one", timing: "Until Play" },
    { state: "Reduced motion", moves: "Dot and balls rest at the end, no Pause button", timing: "0ms" },
  ],
  worksWith: [
    { slug: "spring-playground", title: "Spring Playground", note: "The same idea for a spring, with a linear() easing out." },
    { slug: "number-field", title: "Number Field", note: "The exact-value fields under the graph." },
    { slug: "code-block", title: "Code Block", note: "Shows the CSS with a copy button." },
  ],
  notes: [
    {
      title: "The kit's easings",
      paragraphs: [
        "The Kit row holds the three easings every component here uses: Open and close for anything that enters, leaves, opens or closes; Move for something already on screen that moves or resizes; Confirm, a small overshoot, for a rare confirmation. EasingCompare shows them next to linear.",
      ],
    },
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The graph and the lanes are decoration and hidden from screen readers; the curve is in the handles' value text, the number fields and the CSS. The replay is the only continuous motion, it can be paused, and it moves transforms only.",
      ],
    },
  ],
  whenToUse: [
    "Someone is choosing an easing and needs to see it move, not read four numbers.",
    "Documenting a set of easings next to each other.",
  ],
  whenNotToUse: [
    "A spring with bounce and speed: use [Spring Playground](/docs/spring-playground).",
    "Animating your own interface: use the CSS it gives you or the kit's motion tokens.",
  ],
};

export default meta;
