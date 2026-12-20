import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "expressive-slider",
  title: "Expressive Slider",
  description:
    "A single value slider with a character of its own, in three variants. Wave is a row of equaliser bars that swell into a crest at the value. Bubble is a track and thumb with a value bubble that pops up while you drag and leans with your speed. Fluid has no thumb: the whole pill is the control, and its label turns inverse where the fill covers it.",
  section: "Components",
  category: "Forms",
  usedFor: ["Sound and ambience levels in media and wellbeing apps", "Durations and counts where the number should be seen while dragging", "Compact settings rows on touch screens (fluid)", "A playful single value in onboarding or a showcase"],
  examples: [
    { title: "Expressive Slider", controls: ["State", "Default Disabled"], registry: ["expressive-slider"] },
    { title: "In a form", controls: [], registry: ["expressive-slider", "button"] },
  ],
  registry: ["expressive-slider"],
  props: [
    {
      rows: [
        { name: "variant", type: '"wave" | "bubble" | "fluid"', default: '"wave"', description: "wave: bars crest at the value. bubble: a track and thumb with a value bubble. fluid: a thumbless pill." },
        { name: "label", type: "ReactNode", description: "Names the slider. Wave and bubble show it above the control; fluid prints it inside the pill. Required." },
        { name: "value / defaultValue", type: "number", default: "min", description: "The value, clamped to min…max and kept on the step grid." },
        { name: "onValueChange", type: "(value) => void", description: "Every change, each step of a drag included." },
        { name: "onValueCommit", type: "(value) => void", description: "Once a drag is released, or after a key changes the value." },
        { name: "min / max / step", type: "number", default: "0 / 100 / 1", description: "Range and grid. min equal to max shows a locked, full slider." },
        { name: "largeStep", type: "number", default: "a tenth of the range", description: "PageUp, PageDown and Shift with an arrow move this far." },
        { name: "formatValue", type: "(value) => string", default: "en-US, step decimals", description: "The readout, the bubble and aria-valuetext." },
        { name: "hideValue", type: "boolean", default: "false", description: "Hides the readout beside the label, or inside the fluid pill. The bubble still shows while dragging or using keys." },
        { name: "bars", type: "number", default: "32", description: "Wave only: how many bars, 8 to 64." },
        { name: "name", type: "string", description: "Adds a hidden input for forms. A reset of that form puts the slider back to where it started." },
        { name: "disabled", type: "boolean", description: "Dims the slider and ignores pointer and keys." },
        { name: "id / className", type: "string", description: "On the root." },
      ],
    },
  ],
  handles: [
    "Press anywhere on the control to jump there, then keep dragging; the pointer is captured, so the drag holds outside the control",
    "Touch: a sideways drag moves the value, a vertical swipe still scrolls the page",
    "Bubble: the bubble holds inside the component at both ends instead of overflowing it, and the readout beside the label fades while it shows",
    "Fluid: at zero the fill is hidden, so no hairline is left at the edge; the label and value never move, only the fill does",
    "A value set from outside (a reset, another control) glides the drawing there from wherever it is",
    "Inside a fieldset whose content changes as the value moves (a hint that appears), the control keeps its layout and focus",
    "Forced colours (Windows contrast themes): the track or pill gets an outline and the fill and lit bars take the system highlight, so the value stays visible",
  ],
  states: [
    { state: "Wave at rest", moves: "Bars are low except a bell-shaped crest centred on the value; bars up to the value take the primary colour", timing: "—" },
    { state: "Wave dragging", moves: "The crest rises higher and follows the value with a slight wobble", timing: "underdamped spring" },
    { state: "Bubble dragging", moves: "The thumb grows to 1.25; the bubble pops up from the thumb and leans up to 14° against the direction of travel, squashing a little", timing: "glide in, 100ms out; lean on a loose spring" },
    { state: "Bubble release", moves: "The bubble stands upright and lingers 0.7s", timing: "loose spring" },
    { state: "Fluid dragging", moves: "The pill swells to 1.03 while the fill glides to the value", timing: "critically damped spring" },
    { state: "Reduced motion", moves: "No wobble, lean or swell: the drawing jumps to the value, the bubble only fades", timing: "0ms" },
  ],
  worksWith: [
    { slug: "slider", title: "Slider", note: "The plain version for dense forms and ranges." },
    { slug: "elastic-slider", title: "Elastic Slider", note: "A single value that stretches past its ends and clicks into detents." },
    { slug: "ruler-slider", title: "Ruler Slider", note: "When the exact number matters more than the feel." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Each slider is one Tab stop with role slider: the crest area in wave, the thumb in bubble and the whole pill in fluid. Arrows move one step, Shift with an arrow and PageUp or PageDown move a large step, Home and End go to the ends. In bubble, the bubble shows while the thumb is used from the keyboard.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The slider is named by its label and reads its value through aria-valuetext, so a format such as \"25 min\" is spoken as shown. The readout and bubble are hidden from screen readers so the value is not read twice. Nothing is announced on its own.",
        "Wave shows the value by shape as well as colour: the crest stands at the value, so it reads without telling the colours apart.",
        "In a right-to-left page the slider mirrors: the fill grows from the right and ArrowLeft moves toward the end (ArrowUp and ArrowDown keep their meaning). Text inside stays readable.",
      ],
    },
  ],
  whenToUse: ["A single value where the feel of the control is part of the product: sound, ambience, wellbeing and media apps.", "A value people set by eye and want to see while dragging (bubble), or a settings row where a thumb would be clutter (fluid)."],
  whenNotToUse: [
    "A range with two thumbs, marks or a dense settings form: use [Slider](/docs/slider).",
    "A precise number the reader needs to land exactly: use [Ruler Slider](/docs/ruler-slider) or [Number Field](/docs/number-field).",
  ],
};

export default meta;
