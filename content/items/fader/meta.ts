import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "fader",
  title: "Fader",
  description:
    "A mixer-style linear control, vertical or horizontal, with an optional motor that drives the cap to a recalled value. Press the track to jump there or grab the cap to move it from where it is, hold Shift for fine moves, Escape to give a drag up, double-click to reset. The fill can grow from a centre (balance, a speed around 1×), a scale of marks sits beside the track, an optional meter shows a live level next to it, and the value can be typed.",
  section: "Components",
  category: "Forms",
  usedFor: ["Mixing voice, music and effects", "Microphone gain with its input level", "Speaking rate or balance around a centre", "Any parameter that reads as a level"],
  examples: [
    { title: "Fader", controls: ["Size", "sm md lg", "Value", "Always On drag Hidden", "Meters", "On Off"], registry: ["fader"] },
    { title: "Horizontal, centred and typed", controls: [], registry: ["fader"] },
    { title: "Motorised recall", controls: [], registry: ["fader"] },
  ],
  registry: ["fader"],
  props: [
    {
      rows: [
        { name: "value / defaultValue", type: "number", default: "the middle of the travel", description: "Controlled value, or the starting one. defaultValue is also what a reset returns to." },
        { name: "onValueChange", type: "(value: number) => void", description: "Every change: while dragging, per key and per wheel notch." },
        { name: "onValueCommit", type: "(value: number) => void", description: "Once per gesture: on release, after a key, a reset or a typed value, or 300ms after the wheel stops." },
        { name: "min / max / step", type: "number", default: "0 / 100 / 1", description: "Values snap to the step grid that starts at min." },
        { name: "largeStep", type: "number", default: "10 × step", description: "PageUp / PageDown and Shift with an arrow." },
        { name: "scale", type: "\"linear\" | \"log\"", default: "\"linear\"", description: "\"log\" spreads a wide range by ratio. Needs min > 0." },
        { name: "anchor", type: "number", default: "min", description: "Where the fill grows from: 0 on a balance, 1 on a 0.5…2× rate." },
        { name: "orientation", type: "\"vertical\" | \"horizontal\"", default: "\"vertical\"", description: "Up raises a vertical fader; a horizontal one fills its width." },
        { name: "size", type: "\"sm\" | \"md\" | \"lg\"", default: "\"md\"", description: "Track 4, 6 or 8px; cap 20×12, 28×16 or 32×20px." },
        { name: "length", type: "number | string", default: "160", description: "Travel of a vertical fader." },
        { name: "marks", type: "(number | { value, label? })[]", description: "A scale beside the track (left of a vertical fader, under a horizontal one); marks inside the fill take the accent." },
        { name: "thumbMarks", type: "number | false", default: "3", description: "Grip lines on the cap; the middle one is darker, the line you read the value from." },
        { name: "valueLabel", type: "\"auto\" | \"always\" | \"hidden\"", default: "\"auto\"", description: "A bubble beside the cap while hovered, dragged or focused; the value on its own line (under a vertical fader, right of a horizontal label); or none." },
        { name: "editable", type: "boolean", default: "false", description: "Type the value: Enter or F2 on the cap, or a double click on the value. Enter applies, Escape cancels, text with no number is refused and the range is announced." },
        { name: "formatValue / parseValue", type: "(v) => string / (text) => number | null", description: "Text for the readout and aria-valuetext (\"−6 dB\"), and how typed text is read (default: the first number, k for thousands)." },
        { name: "motor", type: "boolean", default: "false", description: "A value set from outside (a recalled scene, an agent) drives the cap there. The value, its text and aria-valuenow are the new ones at once; the cap, fill and marks catch up. Moves of your own stay immediate." },
        { name: "level", type: "number (0–1)", description: "A meter beside the track: green to amber to red by height, the unlit part covering it from the top." },
        { name: "wheel", type: "boolean | \"focus\"", default: "\"focus\"", description: "Wheel steps while the cap has focus, whenever the pointer is over the fader (true), or never." },
        { name: "label / aria-label", type: "ReactNode / string", description: "Visible name (it names the slider), or a name for screen readers only." },
        { name: "name", type: "string", description: "Submitted with forms as a hidden input." },
        { name: "disabled", type: "boolean", default: "false", description: "Dims the fader and ignores input." },
      ],
    },
  ],
  handles: [
    "A press on the track jumps to the value under it and keeps dragging; a press on the cap moves it from where it was, with no jump.",
    "Shift moves four times finer at any point of a drag; a pointer gone past an end comes back before the cap does; Escape or a cancelled touch puts the value back.",
    "With motor, a recalled value drives the cap there without overshoot; sent somewhere else on the way, it turns with the speed it has. Grabbing the cap stops it where it is and that becomes the value; Escape sends it on.",
    "A double click or double tap on the cap, Alt+click, and Delete or Backspace reset to defaultValue.",
    "Arrows move one step (up and right raise it), PageUp/PageDown and Shift+arrow ten, Home/End jump; the wheel steps while the cap has focus without scrolling the page.",
    "A role=\"slider\" with aria-orientation, aria-valuetext from formatValue, a visible focus ring on the cap, and a hidden input for forms.",
  ],
  states: [
    { state: "First render", moves: "Nothing; the fill and the cap paint at the value", timing: "none" },
    { state: "Dragging", moves: "The cap follows with no easing and grows to 105%", timing: "120ms, ease out (the scale)" },
    { state: "Value bubble (auto)", moves: "Fades in beside the cap while hovered, focused or dragged", timing: "120ms, ease out" },
    { state: "Motor", moves: "The cap, fill and marks travel to a value set from outside; a hand on the cap or the track takes over", timing: "critically damped spring, about 0.6s" },
    { state: "Level meter", moves: "The unlit cover follows the level you pass, frame by frame", timing: "as fast as you update it" },
    { state: "Disabled", moves: "The fader dims to 50% and takes no input", timing: "none" },
    { state: "Reduced motion", moves: "The bubble appears at once, the cap keeps its size and the motor is there at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "knob", title: "Knob", note: "A rotary control with the same gestures, for dense panels." },
    { slug: "slider", title: "Slider", note: "A form slider, with a range mode." },
    { slug: "mic-selector", title: "Mic Selector", note: "Pick the microphone whose gain the fader sets." },
  ],
  notes: [],
  whenToUse: [
    "Levels people tune by ear: voice, music and effects, a microphone's gain, an output volume.",
    "Mixes that are saved and recalled, or set by an agent, where people should see what moved and take it back.",
    "A row of channels side by side, where vertical faders read like a mixer.",
  ],
  whenNotToUse: [
    "A plain setting in a form, or a from–to range: use [Slider](/docs/slider).",
    "Many parameters in a small space: use [Knob](/docs/knob).",
  ],
};

export default meta;
