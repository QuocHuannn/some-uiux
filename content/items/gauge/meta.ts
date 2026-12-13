import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "gauge",
  title: "Gauge",
  description: "One value in a range, drawn as a ring, a three-quarter arc or a semicircle with the value in the middle. Thresholds set the colour and a status word together, so the zone never rests on colour alone.",
  section: "Components",
  category: "Data display",
  usedFor: ["CPU, memory and disk on a status page", "How much of a context window or quota is used", "A score out of a maximum", "A reading that may not have arrived yet"],
  examples: [
    { title: "Gauge", controls: ["Value", "Shape", "Circle Arc Semicircle", "Size", "Small Medium Large"], registry: ["gauge"] },
    { title: "Thresholds", controls: ["Readings", "Fixed Live"], registry: ["gauge"] },
    { title: "Any range, your own text", controls: [], registry: ["gauge"] },
    { title: "Waiting for a reading", controls: [], registry: ["gauge"] },
  ],
  registry: ["gauge"],
  props: [
    {
      rows: [
        { name: "value", type: "number | null", description: "The reading, held between min and max. null or left out: no reading yet, shown as a sweeping arc and a dash." },
        { name: "min / max", type: "number", default: "0 / 100", description: "The range. Any numbers, negative included." },
        { name: "label / aria-label", type: "ReactNode / string", description: "One is required. The label shows under the gauge and names it for screen readers; aria-label names it without showing text." },
        { name: "variant", type: "\"circle\" | \"arc\" | \"semicircle\"", default: "\"arc\"", description: "A full ring, three quarters open at the bottom, or a half. The box fits the shape, so a semicircle is about half as tall." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\" | number", default: "\"md\"", description: "80, 120 or 160px wide, or your own width. The value text scales with it." },
        { name: "thickness", type: "number", default: "8% of size", description: "Ring thickness in px." },
        { name: "tone", type: "\"accent\" | \"info\" | \"success\" | \"warning\" | \"danger\"", default: "\"accent\"", description: "Colour of the filled arc when no threshold applies. Accent follows --su-accent." },
        { name: "thresholds", type: "{ from, tone, label }[]", description: "Zones from each from value up to the next. The zone sets the tone and shows its label under the value (or under the gauge when it is small). Ticks mark where zones start." },
        { name: "format", type: "(value, fraction) => string", default: "\"72%\"", description: "The centre text. The default shows the percentage of the range." },
        { name: "caption", type: "ReactNode", description: "A short line under the value, such as \"of 128k tokens\". Takes the place of the zone label in the middle; the label then moves under the gauge." },
        { name: "placeholder", type: "string", default: "\"–\"", description: "The centre text while there is no reading." },
        { name: "animateOnMount", type: "boolean", default: "false", description: "Fill from empty when the first reading appears. Skipped with reduced motion." },
      ],
    },
  ],
  handles: [
    "Renders role meter with aria-valuenow, aria-valuemin, aria-valuemax and aria-valuetext that carries the zone, \"78%, High\".",
    "Switches to role progressbar with aria-busy while there is no reading, since a meter needs a value.",
    "Fits the drawing box to the shape, round caps included, so a semicircle does not leave an empty half under it.",
    "Moves the zone label and caption under the gauge at small sizes, where the middle has no room.",
    "Pauses the no-reading sweep while the gauge is off screen.",
  ],
  states: [
    { state: "Value changes", moves: "The arc grows or shrinks to the new value and changes tone", timing: "560ms, ease-out" },
    { state: "First reading (animateOnMount)", moves: "The arc fills from empty", timing: "560ms, ease-out" },
    { state: "No reading", moves: "A short arc sweeps along the track; a dash in the middle", timing: "1.6s loop" },
    { state: "Reduced motion", moves: "Values land at once; no sweep, only the empty track and the dash", timing: "0ms" },
  ],
  worksWith: [
    { slug: "progress", title: "Progress", note: "A bar or a ring for work that finishes, such as an upload. Use the gauge for a level that goes up and down." },
    { slug: "context-window", title: "Context Window", note: "The full breakdown of a model's context, with the gauge as its summary." },
    { slug: "card", title: "Card", note: "A row of gauges in a card for a status panel." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each zone has a word as well as a colour: the word shows next to a coloured dot and is read out with the value. Pick words that say what the zone means for the reader (Normal, High, Critical), not the colour.",
        "The centre text is hidden from screen readers because the same text is in aria-valuetext. When you pass format, the screen reader hears what it returns.",
      ],
    },
  ],
  whenToUse: ["A single level against a known range, read at a glance: load, usage, a score.", "A small set of such levels side by side on a status page."],
  whenNotToUse: [
    "Progress toward finishing a task: use [Progress](/docs/progress).",
    "A value over time: use [Chart](/docs/chart).",
    "Many values to compare with each other: a bar chart reads more precisely than a row of gauges.",
  ],
};

export default meta;
