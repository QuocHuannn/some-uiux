import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "hold-button",
  title: "Hold Button",
  description: "A button for an action you cannot take back: it only fires after a full press and hold. The fill sweeps with the clock, letting go early draws it back, and a finished hold runs the action and lands on a done state with a check. The matrix variant renders a segmented Bayer-dithered LED bank with a hot leading-edge wave and a live countdown.",
  section: "Components",
  category: "Actions",
  variants: [
    {
      title: "Hold Button",
      description: "The fill sweeps with the clock while held; letting go early draws it back, and a finished hold runs the action and lands on a done state."
    },
    {
      title: "Hold Button Matrix",
      description: "A bank of recessed micro-LED bars on one canvas: segments ignite left to right through a 4\u00d74 Bayer dither, the newly locked bar flashes hot before it cools, a countdown runs in tabular numerals, an early release drains back cell by cell, and a finished hold pops a check and sweeps a one-shot shimmer across the bank within 760ms."
    }
  ],
  usedFor: [],
  examples: [
    {
      title: "Hold Button",
      controls: ["![Hold Button preview]"],
      registry: [
        "hold-button"
      ],
    },
    {
      title: "Hold Button 2",
      controls: [],
      registry: [
        "hold-button"
      ],
    },
    {
      title: "Segmented LED matrix",
      controls: ["Tone", "Danger Primary Amber Emerald", "Size", "Sm Md Lg", "Duration", "Segments", "Simulate failure", "Reset"],
      registry: [
        "hold-button-matrix"
      ],
    }
  ],
  registry: [
    "hold-button",
    "hold-button-matrix"
  ],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "The label, e.g. Hold to refund $240.00."
        },
        {
          name: "onCompleterequired",
          type: "() => unknown",
          default: "required",
          description: "Runs after a full hold; the button is busy while a promise runs. Return false or throw to go back to the start."
        },
        {
          name: "duration",
          type: "number",
          default: "1200",
          description: "How long to hold, ms."
        },
        {
          name: "doneLabel / busyLabel",
          type: "ReactNode",
          description: "The label once done (with a check), and while running (with a spinner). Without doneLabel it returns to the start after the action."
        },
        {
          name: "tone / size",
          type: "\"danger\" | \"primary\" / \"sm\" | \"md\"",
          default: "\"danger\" / \"md\"",
          description: "Red for destructive actions, the accent otherwise; 32 or 36px high."
        },
        {
          name: "hint / describedBy",
          type: "boolean / string",
          default: "true / -",
          description: "The hint under the button (Press and hold for 1.2 seconds...) that the button points aria-describedby at, or the id of your own."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "Hold Space or Enter. Letting go, moving focus away or a cancelled pointer draws the fill back."
        },
        {
          name: "Motion",
          type: "-",
          description: "The fill follows the clock (linear); an early release draws it back in 180ms (ease out); done, the check pops (the motion lib's confirm). Reduced motion: the fill still shows progress, the rest is instant."
        },
        {
          name: "HoldButtonMatrix",
          type: "segments?, holdingLabel?, busyLabel?, doneLabel?, errorLabel?, autoResetMs?, resetKey?, onCancel?, tone?, size?",
          default: "20 / 1600ms",
          description: "The segmented, Bayer-dithered LED variant. tone takes danger, primary, amber or emerald; size sm (36px), md (44px) or lg (48px); resetKey dissolves a done or error state back to idle, right to left; errors reset after 2.4s unless autoResetMs is set."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "An agent action a person must confirm and cannot take back: a refund, a revoke, a deploy, a bulk delete.",
    "A confirm that has to live in a row or a card, where a dialog would be too much."
  ],
  whenNotToUse: [
    "Everyday actions: a plain button is faster: use [Button](/docs/button).",
    "When the person must read terms before agreeing: use [Dialog](/docs/dialog)."
  ]
};

export default meta;
