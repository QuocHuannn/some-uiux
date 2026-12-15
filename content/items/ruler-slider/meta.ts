import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ruler-slider",
  title: "Ruler Slider",
  description:
    "A precise value input shaped like a tape measure. A ruler of ticks slides under a fixed needle: drag it 1:1, flick it and it coasts onto a tick, pull it past an end and it rubber-bands back, or tap a tick to glide it over. The readout rolls each digit as the tape passes.",
  section: "Components",
  category: "Forms",
  usedFor: ["Height, weight and other body measurements", "Budgets and limits picked from a wide scale", "Years, ages and quantities on mobile", "Fine model settings with hundredths"],
  examples: [
    { title: "Ruler Slider", controls: ["State", "Default Disabled"], registry: ["ruler-slider"] },
    { title: "Fine and wide scales", controls: ["Spacing", "6px 10px 16px"], registry: ["ruler-slider"] },
  ],
  registry: ["ruler-slider"],
  props: [
    {
      rows: [
        { name: "label", type: "ReactNode", description: "Visible label above the readout; it also names the control. Required." },
        { name: "value / defaultValue", type: "number", default: "min", description: "The value, always on a tick." },
        { name: "onValueChange", type: "(value) => void", description: "Every tick that passes the needle, during a drag or a coast included." },
        { name: "onValueCommit", type: "(value) => void", description: "Once the tape comes to rest after a drag, a flick, a tap, a key or a scroll." },
        { name: "min / max / step", type: "number", default: "0 / 100 / 1", description: "The range, and the value of one small tick." },
        { name: "majorEvery", type: "number", default: "10", description: "Small ticks between labelled ticks; an even number adds a half tick." },
        { name: "spacing", type: "number (px)", default: "10", description: "Pixels between small ticks. Wider spacing gives finer control." },
        { name: "largeStep", type: "number", default: "one labelled tick", description: "PageUp, PageDown and Shift with an arrow move this far." },
        { name: "formatValue", type: "(value) => string", default: "en-US, step decimals", description: "The readout and aria-valuetext." },
        { name: "formatTick", type: "(value) => string", default: "the decimals the label spacing needs", description: "Tick labels, e.g. a compact 64k." },
        { name: "unit", type: "string", description: "After the readout and spoken with the value (\"172 cm\")." },
        { name: "name / disabled / id / className", type: "string / boolean", description: "Hidden form input, no input, and the root's id and classes." },
      ],
    },
  ],
  handles: [
    "Flicks: the tape coasts with momentum (an exponential slow-down) and lands exactly on the tick the throw projects",
    "A coast that runs into an end hits it on a firm spring and settles there",
    "Pulling past an end: growing resistance (44px at most), then a spring home with the release speed",
    "Grabbing a coasting tape catches it where it is",
    "Taps: a tap away from the needle glides the tapped tick to it; a press under 4px is a tap, not a drag",
    "A horizontal trackpad scroll moves the tape; a vertical one scrolls the page",
    "Long scales: only the labels near the needle are mounted, so a 0–200,000 tape stays light",
    "A value set from outside (a preset button) glides the tape there",
  ],
  states: [
    { state: "Dragging", moves: "The tape follows the pointer 1:1; every passing tick becomes the value and its digit rolls", timing: "per frame" },
    { state: "Coasting", moves: "The tape slows on an exponential curve onto the projected tick", timing: "260ms time constant" },
    { state: "Past an end", moves: "The tape stretches with resistance, then springs home with a slight bounce", timing: "spring" },
    { state: "Key or tap", moves: "The tape glides to the new tick, keeping any speed it had", timing: "critically damped spring, about 200ms" },
    { state: "Readout", moves: "Each digit column slides to its new digit; a fast run retargets instead of restarting", timing: "180ms, ease out" },
    { state: "Reduced motion", moves: "The tape and the digits jump to the new value", timing: "0ms" },
  ],
  worksWith: [
    { slug: "elastic-slider", title: "Elastic Slider", note: "A single value where the feel matters more than the digits." },
    { slug: "number-field", title: "Number Field", note: "To type the exact number instead." },
    { slug: "slider", title: "Slider", note: "For a short range in a dense form." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: ["The tape is one Tab stop with role slider. Arrows move one tick, Shift with an arrow and PageUp or PageDown move one labelled tick, Home and End go to the ends."],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The control is named by the visible label and speaks its value with the unit (\"68.5 kg\"). The rolling readout is hidden from screen readers so the value is not read twice.",
        "The tape is a physical scale and always runs left to right, in right-to-left pages too.",
      ],
    },
  ],
  whenToUse: ["A precise number picked by feel on a touch screen, where a keyboard would be heavier.", "Measurements and quantities that people recognise on a scale."],
  whenNotToUse: ["Two values or a range: use [Slider](/docs/slider) or [Range Histogram Slider](/docs/range-histogram-slider).", "Values people already know exactly and want to type: use [Number Field](/docs/number-field)."],
};

export default meta;
