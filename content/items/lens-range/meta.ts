import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "lens-range",
  title: "Lens Range",
  description:
    "Pick a low and a high value on a comb of fine ticks. Each thumb carries a fisheye that fans the nearby ticks out and makes them taller, gently when idle and more under the pointer or during a drag, while the ticks between the thumbs turn the primary color. Named stops pull a dragged thumb in and pin it to their exact value, and a pill above each thumb lags behind it and merges with the other pill into one span label as the thumbs approach.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Training zones such as a running pace or heart-rate band with named levels",
    "Opening hours, delivery slots and other spans of the day with fixed landmarks",
    "Model context or storage quotas where a few standard sizes deserve a pull",
    "Showcase or settings screens that should feel tactile and exact",
  ],
  examples: [
    { title: "Lens Range", controls: ["Presets", "On Off", "State", "Default Disabled"], registry: ["lens-range"] },
    { title: "Scales and formats", controls: ["Scale", "Hours Tokens Tight"], registry: ["lens-range"] },
  ],
  registry: ["lens-range"],
  props: [
    {
      rows: [
        { name: "label", type: "string", default: "\"Range\"", description: "Heading over the ticks. Doubles as the group's accessible name and as the base of the default thumb names." },
        { name: "value / defaultValue", type: "[number, number]", default: "25%–75% of the scale", description: "Low and high value; they are sorted and clamped to min…max." },
        { name: "onValueChange", type: "(value) => void", description: "Called with every new pair, including each step of a drag." },
        { name: "onValueCommit", type: "(value) => void", description: "Called when an interaction ends: pointer up, a key press or a stop button. A good place for requests." },
        { name: "min / max / step", type: "number", default: "0 / 100 / 1", description: "Scale bounds and grid spacing measured from min. Stops do not have to sit on the grid." },
        { name: "largeStep", type: "number", default: "(max − min) / 10", description: "Jump for PageUp, PageDown and Shift+arrow, rounded to the grid." },
        { name: "minStepsBetweenThumbs", type: "number", default: "0", description: "Minimum gap between the thumbs in grid steps. With 0 they can touch, and the merged pill then shows a single value." },
        { name: "presets", type: "{ value, label }[]", default: "[]", description: "Named stops: a dot on the track, a button underneath, and a pull while dragging. The button sends whichever thumb is nearer. Keep it to a handful." },
        { name: "magnet", type: "number", default: "16", description: "Pull radius of a stop in px. A dragged thumb inside it hangs near the dot and takes the stop's value; 0 switches the pull off but keeps the buttons." },
        { name: "formatValue", type: "(value) => string", default: "en-US, step decimals", description: "Text for the pills, the stop buttons and aria-valuetext. Short strings fit the pills best." },
        { name: "thumbLabels", type: "[string, string]", default: "\"<label>, minimum\" / \"<label>, maximum\"", description: "Screen reader names for the low and high thumb." },
        { name: "name", type: "string", description: "Renders hidden inputs name[0] and name[1] for native form posts." },
        { name: "disabled", type: "boolean", description: "Fades the control to half opacity; pointer, keyboard and stop buttons do nothing." },
        { name: "id / className", type: "string", description: "Applied to the root element." },
      ],
    },
  ],
  handles: [
    "Fisheye per thumb: neighbouring ticks fan out and grow taller but never swap places; idle, hover/focus and drag each have their own strength",
    "Magnetic stops: near a dot the thumb is slowed down, the value equals the stop, and moving on releases it with a short hop; landing on a stop pops its button and, on phones that allow it, buzzes briefly",
    "Pills follow their thumb with a little lag, animate their width when the text changes (switching min/km to min/mi), never leave the component, and merge into one pill such as \"4:50 – 5:30\" rather than overlapping",
    "The low thumb can never pass the high one, and a stop never drags a thumb through its partner; minStepsBetweenThumbs keeps a margin",
    "Pressing an empty spot on the scale moves the closer thumb's value there immediately, and the thumb slides over before tracking the pointer",
    "When both thumbs sit on the same value, the first horizontal movement picks which one moves",
    "On a narrow screen the stop buttons are pushed apart so their text never overlaps; the dots stay exactly on their values",
    "Tick density adapts to the width (one tick per ~7px); a key press against a limit gives the thumb a small push",
    "Touch: horizontal drags move a thumb and vertical swipes keep scrolling; thumbs have a 44px hit area",
  ],
  states: [
    { state: "Idle", moves: "A faint fisheye around both thumbs; ticks between them are tinted", timing: "still" },
    { state: "Hover / keyboard focus", moves: "That thumb's fisheye grows and its ticks get taller", timing: "spring, ~300ms" },
    { state: "Drag", moves: "Strongest fisheye; thumb scales to 1.12 and tracks the pointer; its pill trails", timing: "every frame, lightly underdamped pill" },
    { state: "Held by a stop", moves: "Thumb hangs near the dot, the dot fills, the stop button pops to 1.1", timing: "320ms ease-out" },
    { state: "Pills merging", moves: "Both pills slide into one and their text crossfades to the span", timing: "spring, ~250ms" },
    { state: "Disabled", moves: "50% opacity; no input accepted", timing: "still" },
    { state: "Reduced motion", moves: "Everything jumps to its end state: no lag, pop or slide; stops still snap the value", timing: "0ms" },
  ],
  worksWith: [
    { slug: "slider", title: "Slider", note: "The plain single value or range for dense forms." },
    { slug: "range-histogram-slider", title: "Range Histogram Slider", note: "When the range filters data people should see." },
    { slug: "number-field", title: "Number Field", note: "Beside it, for typing an exact bound." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Focus order: low thumb, high thumb, stop buttons. Arrow keys nudge the focused thumb by one grid step; PageUp, PageDown or Shift+arrow use the large step; Home and End send it as far as it may go. Enter or Space on a stop button moves the closer thumb to that stop.",
        "A thumb focused from the keyboard opens its fisheye just like a hovered one. Mouse focus shows no outline; keyboard focus shows the kit's focus ring.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The root is role=\"group\", named by the label. Both thumbs are role=\"slider\" with their own names; each one's aria-valuemin or aria-valuemax ends where the partner thumb is, and aria-valuetext uses formatValue.",
        "Stop buttons are announced with name and value, for example \"Tempo, 5:00\". Ticks, dots and pills are aria-hidden, because the two sliders already expose everything.",
        "The scale is a number line and runs left to right even on right-to-left pages, matching the kit Slider.",
      ],
    },
  ],
  whenToUse: [
    "Two bounds that people judge against a few landmarks: a pace zone, a delivery slot, a quota tier.",
    "Wide scales where the exact value under a thumb benefits from a magnified, detailed read.",
  ],
  whenNotToUse: [
    "A plain value or range in a dense form: use [Slider](/docs/slider).",
    "A range that filters data people should see: use [Range Histogram Slider](/docs/range-histogram-slider).",
    "A single value with a physical feel: use [Elastic Slider](/docs/elastic-slider); exact typed values: use [Number Field](/docs/number-field).",
  ],
};

export default meta;
