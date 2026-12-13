import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "model-reel",
  title: "Model Reel",
  description: "Model chips with provider logos drifting past in one or two rows, fading at the edges. Hover holds it.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "Supported models strip",
    "Provider logo marquee",
    "Model-agnostic claim",
    "Landing page footer band"
  ],
  examples: [
    {
      title: "Model Reel",
      controls: [
        "Rows",
        "1 2"
      ],
      registry: [
        "model-reel"
      ],
    }
  ],
  registry: [
    "model-reel"
  ],
  props: [
    {
      rows: [
        {
          name: "models",
          type: "{ name, model?, icon? }[]",
          default: "Atlas, Nova, Lumen, Fern…",
          description: "Chips with provider logos (modelIcon)."
        },
        {
          name: "rows",
          type: "1 | 2",
          default: "1",
          description: "Two rows run in opposite directions, offset by half the list."
        },
        {
          name: "duration",
          type: "number",
          default: "32",
          description: "Seconds for one pass. Hover holds it."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Hold the reel."
        },
        {
          name: "label",
          type: "string",
          default: "\"Works with …\"",
          description: "Accessible description."
        },
        {
          name: "Motion",
          type: "-",
          description: "CSS only (transform, opacity, stroke-dashoffset). Pauses offscreen, in hidden tabs and on paused; prefers-reduced-motion shows a still, composed frame."
        }
      ]
    }
  ],
  handles: [
    "Renders each `models` entry as a pill with a provider logo and the `name`, picking the logo from `model` or from the name.",
    "Runs one row, or two with `rows` set to 2, where the second row goes the opposite way and starts half-way through the list so the rows never line up.",
    "Repeats the list twice in a track and slides it by half, so the loop lands exactly on its start with no jump.",
    "Sets the time for one pass of the list through `duration` in seconds, 32 by default.",
    "Fades both edges with a mask, and holds the track still while the pointer is over it.",
    "Describes itself as one image with `label`, which by default lists the model names, and hides the moving pills from assistive tech."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Drift",
      moves: "The track slides left, or right on row two, in a long loop that runs on its own",
      timing: "none"
    },
    {
      state: "Pointer over it",
      moves: "The track stops where it is",
      timing: "none, at once"
    },
    {
      state: "Offscreen, hidden tab or paused",
      moves: "The track stops where it is",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The animation is removed and one still row shows",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "logo-cloud",
      title: "Logo cloud",
      note: "Pairs with it: use the cloud for a still grid and the reel for the same idea in motion."
    },
    {
      slug: "model-orbit",
      title: "Model orbit",
      note: "Sibling illustration: it shows the same model logos around one agent instead of in a row."
    },
    {
      slug: "model-picker",
      title: "Model picker",
      note: "Pairs with it: the reel names the models that the picker then lets a user choose."
    }
  ],
  notes: [],
  whenToUse: [
    "A calm strip of supported models under a hero, in one or two rows."
  ],
  whenNotToUse: [
    "Letting users pick a model: use [Model Picker](/docs/model-picker).",
    "Showing which model is active right now: use [Model Orbit](/docs/model-orbit)."
  ]
};

export default meta;
