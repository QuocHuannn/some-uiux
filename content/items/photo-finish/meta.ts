import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "photo-finish",
  title: "Photo Finish",
  description: "Models race to answer the same prompt. Each lane fills as its answer streams, finishers take their place with a small pop and a rolling time, and when the first two land within 150ms a photo strip opens: a slit sweeps the line and the margin rolls in.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "Race models on one prompt",
    "Live latency comparison",
    "Show who answered first",
    "Call a close finish"
  ],
  examples: [
    {
      title: "Photo Finish",
      controls: [
        "Race",
        "Close Clear winner"
      ],
      registry: [
        "photo-finish"
      ],
    }
  ],
  registry: [
    "photo-finish"
  ],
  props: [
    {
      rows: [
        {
          name: "racersrequired",
          type: "Racer[]",
          default: "required",
          description: "id, name, detail, progress (0 to 1 of the answer), finishedMs once done, and tokens for the line under the lane."
        },
        {
          name: "photoMs",
          type: "number",
          default: "150",
          description: "The first two finishing this close open the photo strip."
        },
        {
          name: "raceKey",
          type: "string | number",
          description: "Change it for a new race: places, the strip and the announcement reset."
        },
        {
          name: "onRacerSelect",
          type: "(id) => void",
          description: "Each lane becomes a button that opens that answer."
        },
        {
          name: "title",
          type: "string",
          default: "\"Race\"",
          description: "The prompt or the round's name."
        },
        {
          name: "placings / isPhotoFinish / winnerOf",
          type: "helpers",
          description: "Finishers by time, the rest by progress, a shared place on a dead heat."
        },
        {
          name: "Motion",
          type: "-",
          description: "Lanes fill on the slow token, ease in-out; a finisher's place pops once with usePlay confirm; times and the margin roll on the Odometer; the strip opens on Fold and the slit sweeps on SPRING.glide. Reduced motion: values at once, the slit already across."
        }
      ]
    }
  ],
  handles: [
    "Fills one lane per model from the progress you pass, and places finishers by time and the rest by progress.",
    "Shares a place on a dead heat and names how far behind the winner each finisher came in.",
    "Pops a finisher's place in once and rolls its time like an odometer, in hundredths of a second.",
    "Opens a photo strip when the first two finish within 150ms, with both bars magnified at the line.",
    "Sweeps a slit across the strip on a spring and rolls the winning margin up from zero beside it.",
    "Resets places, the strip and the announcement when raceKey changes, so a rerun starts clean."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing",
      timing: "none"
    },
    {
      state: "Streaming",
      moves: "Lanes fill",
      timing: "280ms, ease in-out"
    },
    {
      state: "A racer finishes",
      moves: "Its place pops and its time rolls",
      timing: "420ms, ease out, roll"
    },
    {
      state: "Photo finish",
      moves: "The strip opens and the slit sweeps",
      timing: "none fixed: a spring (glide) that settles"
    },
    {
      state: "Reduced motion",
      moves: "Values at once, the slit already across",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "model-arena",
      title: "Model Arena",
      note: "Judging the answers side by side, after the race."
    },
    {
      slug: "model-picker",
      title: "Model Picker",
      note: "Choosing the model for the next message."
    }
  ],
  notes: [],
  whenToUse: [
    "Racing several models on one prompt and showing who answered first, and by how much.",
    "A latency comparison people watch live, where a close finish deserves a second look."
  ],
  whenNotToUse: [
    "Judging the answers side by side and voting: use [Model Arena](/docs/model-arena).",
    "Picking one model for the next message: use [Model Picker](/docs/model-picker)."
  ]
};

export default meta;
