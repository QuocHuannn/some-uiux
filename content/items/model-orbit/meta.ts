import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "model-orbit",
  title: "Model Orbit",
  description: "Model logos orbiting your agent. A beam links the hub to the model in use; on a hand-over a spark runs along the ring to the next one.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "Model switching story",
    "Multi-model agent hero",
    "Provider hand-over demo",
    "Active model display"
  ],
  examples: [
    {
      title: "Model Orbit",
      controls: [
        "Pause the orbit Still ring"
      ],
      registry: [
        "model-orbit"
      ],
    }
  ],
  registry: [
    "model-orbit"
  ],
  props: [
    {
      rows: [
        {
          name: "models",
          type: "{ name, model?, icon? }[]",
          default: "Atlas, Nova, Lumen, Fern, Gale, Deepline",
          description: "2–8 models on the ring; logos via modelIcon, otherwise initials."
        },
        {
          name: "active",
          type: "string",
          description: "The model in use, by name (controlled). Changing it plays the hand-over."
        },
        {
          name: "onActiveChange",
          type: "(name) => void",
          description: "Called on a click or an automatic hand-over."
        },
        {
          name: "cycle",
          type: "number",
          default: "3.6",
          description: "Seconds on each model before handing over by itself. 0 turns it off."
        },
        {
          name: "spin",
          type: "number",
          default: "64",
          description: "Seconds per turn of the ring. 0 holds it still. Hover holds it too."
        },
        {
          name: "hub / hubLabel",
          type: "ReactNode / string",
          default: "a hub mark / \"Agent\"",
          description: "The agent's tile in the middle, and its name for the label."
        },
        {
          name: "caption",
          type: "ReactNode | false",
          default: "the active model",
          description: "The pill under the hub."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"lg\" | number",
          default: "\"md\"",
          description: "Max width: 280, 380, 480 or px. Everything scales with the container."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Hold the ring and the automatic hand-over."
        },
        {
          name: "Hand-over",
          type: "-",
          description: "The old beam lets go, a spark runs along the ring to the next model, then its beam draws out from the hub and the chip lights up."
        },
        {
          name: "Motion",
          type: "-",
          description: "CSS only (transform, opacity, stroke-dashoffset). Pauses offscreen, in hidden tabs and on paused; prefers-reduced-motion shows a still ring with the active link."
        }
      ]
    }
  ],
  handles: [
    "Seats two to eight `models` evenly on a ring around a hub tile, with logos picked from each `model` or `name`.",
    "Links the hub to the active model with a beam that draws out from the hub and carries a streak of traffic.",
    "Hands over by itself every `cycle` seconds (3.6 by default, 0 stops it): the old beam lets go, a spark runs along the ring and the next beam draws out.",
    "Follows your agent when `active` is set, and reports each change, from a click or from the cycle, through `onActiveChange`.",
    "Turns the ring once every `spin` seconds (64 by default, 0 holds it still) while each logo counter-rotates to stay upright, and hover stops the turn.",
    "Makes every model a button with `aria-pressed`, and shows the active name in a pill under the hub unless `caption` is false."
  ],
  states: [
    {
      state: "First render",
      moves: "The first model is active and its beam draws out",
      timing: "none"
    },
    {
      state: "Ring turn",
      moves: "The ring turns slowly in a loop that runs on its own",
      timing: "none"
    },
    {
      state: "Chip becomes active",
      moves: "The chip scales up with a coloured ring while the others dim",
      timing: "280ms, ease out"
    },
    {
      state: "Hub glow",
      moves: "The glow behind the hub fades in for the new model",
      timing: "280ms, ease out"
    },
    {
      state: "Hand-over",
      moves: "The old beam retracts, a spark crosses the ring, then the new beam draws out, as one sequence",
      timing: "none"
    },
    {
      state: "Offscreen, hidden tab or paused",
      moves: "The turn, the traffic and the automatic hand-over stop",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The ring is still and the active link stays drawn",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "model-picker",
      title: "Model picker",
      note: "Feeds it: pass the picker's value to `active` and the orbit follows the choice."
    },
    {
      slug: "model-reel",
      title: "Model reel",
      note: "Sibling illustration: it lists the same providers as a flat strip."
    },
    {
      slug: "agent-avatar",
      title: "Agent avatar",
      note: "Pairs with it: pass an avatar as `hub` to put a named agent in the middle."
    }
  ],
  notes: [],
  whenToUse: [
    "Showing that your agent switches between models, with the active one linked to the hub.",
    "Feature sections about routing or fallback between providers."
  ],
  whenNotToUse: [
    "A static list of supported models: use [Model Reel](/docs/model-reel).",
    "Browsing and connecting integrations on an orbit: use [Orbit Logos](/docs/orbit-logos)."
  ]
};

export default meta;
