import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "elastic-slider",
  title: "Elastic Slider",
  description:
    "A single value slider made of something that gives. The thumb swells under the finger, the track stretches like rubber past either end and springs back with the speed you let go at, a value tag hangs off the thumb and sways with its speed, and marks act as detents the thumb clicks into. It lies flat or stands up.",
  section: "Components",
  category: "Forms",
  usedFor: ["Volume, brightness and other media levels", "Playback speed with detents at the common rates", "Settings that should feel physical on touch screens", "A playful single value in onboarding or a showcase"],
  examples: [
    { title: "Elastic Slider", controls: ["Detents", "On Off", "State", "Default Disabled"], registry: ["elastic-slider"] },
    { title: "Ranges and formats", controls: ["Format", "Long Short"], registry: ["elastic-slider"] },
    { title: "Vertical", controls: [], registry: ["elastic-slider"] },
  ],
  registry: ["elastic-slider"],
  props: [
    {
      rows: [
        { name: "label", type: "ReactNode", description: "Visible label above the track; it also names the thumb. Required." },
        { name: "value / defaultValue", type: "number", default: "min", description: "The value, clamped to min…max and kept on the step grid." },
        { name: "onValueChange", type: "(value) => void", description: "Every change, each step of a drag included." },
        { name: "onValueCommit", type: "(value) => void", description: "Once a drag is released, a key changes the value or a mark label is clicked." },
        { name: "min / max / step", type: "number", default: "0 / 100 / 1", description: "Range and grid. min equal to max shows a locked, full slider that still answers keys with a bump." },
        { name: "largeStep", type: "number", default: "a tenth of the range", description: "PageUp, PageDown and Shift with an arrow move this far." },
        { name: "marks", type: "(number | { value, label? })[]", description: "Detents: a dragged thumb clicks into each one within 7px and holds until pulled away. Labels print under the track and are clickable." },
        { name: "formatValue", type: "(value) => string", default: "en-US, step decimals", description: "The readout, the value tag and aria-valuetext." },
        { name: "hideValue", type: "boolean", default: "false", description: "Hides the readout beside the label. The tag over the thumb still shows while dragging or using keys." },
        { name: "orientation", type: "\"horizontal\" | \"vertical\"", default: "\"horizontal\"", description: "\"vertical\" stands the track up: up raises the value, the tag sits beside the thumb (on the other side near the page edge) and mark labels stand at the start side." },
        { name: "length", type: "number | string", default: "180", description: "Length of a vertical slider. A horizontal one fills its width." },
        { name: "startIcon / endIcon", type: "ReactNode", description: "16px glyphs at either end (start is the bottom of a vertical slider), mirrored in right-to-left pages. The one on the side pulled past its limit is pushed outward with the band." },
        { name: "name", type: "string", description: "Adds a hidden input for forms." },
        { name: "disabled", type: "boolean", description: "Dims the slider and ignores pointer and keys." },
        { name: "id / className", type: "string", description: "On the root." },
      ],
    },
  ],
  handles: [
    "Dragging past either end: the band stretches (up to 26px) and thins with growing resistance, the end icon is pushed out, and both spring back with a bounce at the release speed",
    "Grabbing the thumb keeps it under the finger; pressing the track pulls the thumb over on a spring while the pointer keeps moving it",
    "Detents: the thumb snaps into a mark, its tick pops, and a touch device gives a short vibration",
    "A key press at a limit bumps the band toward the press so the key visibly lands on something",
    "Long values: the tag holds inside the component at both ends instead of overflowing it, and the label steps back where the tag would cover it",
    "Touch: a drag along the track moves the thumb, a swipe across it still scrolls the page",
    "A value set from outside (a reset button) springs the thumb from wherever it is drawn",
  ],
  states: [
    { state: "Dragging", moves: "The thumb swells to 1.28 and follows 1:1; the band thickens a little", timing: "glide spring" },
    { state: "Past a limit", moves: "The band stretches away from its anchored end and thins; the thumb and icon ride its end", timing: "per frame" },
    { state: "Release", moves: "The thumb settles on the grid with the hand's speed; the stretch springs back with a bounce", timing: "critically damped thumb, bouncy band" },
    { state: "Value tag", moves: "Grows in from 0.85 over the thumb, trails it on a soft spring and sways up to 11°; lingers 0.7s after release", timing: "glide in, 100ms out" },
    { state: "Detent", moves: "The thumb glides into the mark and its tick pops to 2.1× and back", timing: "360ms, ease out" },
    { state: "Reduced motion", moves: "No stretch, sway or glide: the thumb jumps, the tag fades", timing: "0ms" },
  ],
  worksWith: [
    { slug: "slider", title: "Slider", note: "The plain version for dense forms and ranges." },
    { slug: "ruler-slider", title: "Ruler Slider", note: "When the exact number matters more than the feel." },
    { slug: "scrub-input", title: "Scrub Input", note: "A compact number for inspectors, dragged or typed." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The thumb is one Tab stop with role slider. Arrows move one step, Shift with an arrow and PageUp or PageDown move a large step, Home and End go to the ends. The value tag shows while the thumb has keyboard focus.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The thumb is named by the visible label and reads its value through aria-valuetext, so a format such as \"1.5×\" or \"64%\" is spoken as shown. The readout and tag are hidden from screen readers to avoid reading the value twice.",
        "In a right-to-left page the slider mirrors: the fill grows from the right, the start icon sits on the right, and ArrowLeft moves toward the end (ArrowUp and ArrowDown keep their meaning). A vertical slider keeps up as more and only swaps the sides of its tag and mark labels.",
      ],
    },
  ],
  whenToUse: ["A single value where the feel of the control is part of the product: media, playful settings, touch-first screens.", "A value with a few common stops (speeds, presets) that should be easy to land on."],
  whenNotToUse: [
    "A range with two thumbs, or a dense settings form: use [Slider](/docs/slider).",
    "A precise number the reader needs to read and land exactly: use [Ruler Slider](/docs/ruler-slider) or [Number Field](/docs/number-field).",
  ],
};

export default meta;
