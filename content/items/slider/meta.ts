import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "slider",
  title: "Slider",
  description: "Pick a value or a range by dragging or with the keyboard: steps, marks, a value bubble and Field-style label. The scrub variant turns the whole row into a tactile inspector track with optional step dots and a live rolling odometer readout.",
  section: "Components",
  category: "Forms",
  variants: [
    {
      title: "Slider",
      description: "One value or a range by drag or keyboard, with steps, marks, a value bubble and a Field-style label."
    },
    {
      title: "Scrub Slider",
      description: "The whole row is the track: drag anywhere along the pill and the recessed fill and its vertical notch follow the hand 1:1, step dots light one after another in dotted mode, the row swells a touch on a transform-only spring while pressed, and the value rolls on the odometer with no width shift."
    }
  ],
  usedFor: [
    "Temperature setting",
    "Token limit",
    "Price range",
    "Confidence threshold"
  ],
  examples: [
    {
      title: "Slider",
      controls: [],
      registry: [
        "slider"
      ],
    },
    {
      title: "Scrub slider",
      controls: ["Size", "Sm Md", "Step dots on Width", "Disabled", "Reset"],
      registry: [
        "scrub-slider"
      ],
    },
    {
      title: "Ruler",
      controls: [],
      registry: [
        "slider"
      ],
    }
  ],
  registry: [
    "slider",
    "scrub-slider"
  ],
  props: [
    {
      rows: [
        {
          name: "value / defaultValue",
          type: "number | [number, number]",
          default: "min / [min, max]",
          description: "A number gives one thumb, a pair gives a range."
        },
        {
          name: "onValueChange",
          type: "(value) => void",
          description: "Every change while dragging or pressing keys."
        },
        {
          name: "onValueCommit",
          type: "(value) => void",
          description: "Once per gesture: on release, or after each key press. Good for saving."
        },
        {
          name: "min / max / step",
          type: "number",
          default: "0 / 100 / 1",
          description: "Values snap to the step grid that starts at min."
        },
        {
          name: "largeStep",
          type: "number",
          default: "10 × step",
          description: "PageUp / PageDown jump."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "Track and thumb size; the hit area stays generous, more so on touch screens."
        },
        {
          name: "marks",
          type: "(number | { value, label? })[]",
          description: "Ticks on the track; labelled ones show their label underneath."
        },
        {
          name: "ruler",
          type: "boolean",
          default: "false",
          description: "A graduated scale instead of the track, with a ridged handle: 51 ticks (every fifth taller), or your marks (the labelled ones taller). Ticks up to the value take the primary colour, and those near a hovering mouse or the held handle stretch a little."
        },
        {
          name: "tooltip",
          type: "boolean | \"always\"",
          default: "false",
          description: "Value bubble over the thumb while dragging or focused from the keyboard, or all the time."
        },
        {
          name: "formatValue",
          type: "(v: number) => string",
          default: "String",
          description: "Text for the bubble, the readout and screen readers (aria-valuetext)."
        },
        {
          name: "label / hint",
          type: "ReactNode",
          description: "Field-style label with the value on the right, and a muted line underneath."
        },
        {
          name: "hideValue",
          type: "boolean",
          default: "false",
          description: "Hide the readout next to the label."
        },
        {
          name: "aria-label",
          type: "string",
          description: "Name when there is no label."
        },
        {
          name: "thumbLabels",
          type: "[string, string]",
          default: "[\"Minimum\", \"Maximum\"]",
          description: "Names of the two thumbs in a range."
        },
        {
          name: "name",
          type: "string",
          description: "Hidden inputs for forms: name, or name[0] and name[1] for a range."
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description: "Dims the slider and ignores input."
        },
        {
          name: "ScrubSlider",
          type: "dots?, size?, label, formatValue?, min?, max?, step?, largeStep?, value?, defaultValue?, onValueChange?, onValueCommit?, disabled?, name?",
          default: "dots: false / size: \"md\"",
          description: "Full-row scrubber with a recessed fill, a vertical notch, step dots (true for one per step, or a count), a spring press swell and a rolling odometer readout. Arrows step, PageUp/PageDown take large steps, Home/End go to the ends."
        }
      ]
    }
  ],
  handles: [
    "Picks one number or a from and to pair, decided by whether value or defaultValue is a number or an array, and keeps range thumbs from crossing.",
    "Snaps every value to the step grid that starts at min, so a step of 0.1 gives 0.3 and not 0.30000000000000004.",
    "Moves by pointer drag or a click on the track, picking the closest thumb, and by key: arrows one step, PageUp and PageDown by largeStep, Home and End to the ends.",
    "Calls onValueChange on every change and onValueCommit once per gesture, on release or after each key press.",
    "Shows tick marks with optional labels, a value bubble over the thumb while dragging or on keyboard focus or always, and a readout next to the label that formatValue controls. Near either end the bubble slides inward, so it never leaves the slider's box.",
    "Names each range thumb for screen readers through thumbLabels, and submits one hidden input per thumb when name is set."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The fill and the thumbs paint at their values",
      timing: "none"
    },
    {
      state: "Dragging",
      moves: "The active thumb grows to 110% and rises above the other",
      timing: "120ms, ease out"
    },
    {
      state: "Value bubble",
      moves: "The bubble fades in and rises 4px above the thumb while dragging or focused from the keyboard",
      timing: "120ms, ease out"
    },
    {
      state: "Value change",
      moves: "The fill and the thumb follow the pointer or the key with no easing",
      timing: "none, at once"
    },
    {
      state: "Tick marks",
      moves: "A tick changes colour as the fill passes it",
      timing: "120ms, ease out"
    },
    {
      state: "Disabled",
      moves: "The whole slider dims and takes no input",
      timing: "none, at once"
    },
    {
      state: "Reduced motion",
      moves: "The thumb scale and the bubble change at once",
      timing: "0ms"
    }
  ],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
