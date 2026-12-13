import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pixel-wave",
  title: "Pixel Wave",
  description: "Changes one view of a card into the next through a single field of pixel dots that starts where the person pressed: Pay becomes Paid, Run becomes Passed. The old view dissolves cell by cell as the new one forms under it, with a dithered edge rather than a circle. Reduced motion crossfades.",
  section: "Components",
  category: "Effects",
  usedFor: [],
  examples: [
    {
      title: "Pixel Wave",
      controls: [],
      registry: [
        "pixel-wave"
      ],
    },
    {
      title: "Tones",
      controls: [
        "Tone",
        "Accent Success Spectrum"
      ],
      registry: [
        "pixel-wave"
      ],
    }
  ],
  registry: [
    "pixel-wave"
  ],
  props: [
    {
      rows: [
        {
          name: "view",
          type: "string",
          description: "The key of the view on show. A new key plays the wave from the old view to children; the same key never plays."
        },
        {
          name: "children",
          type: "ReactNode",
          description: "The current view. It is live and interactive from the first frame; the leaving copy above it is inert."
        },
        {
          name: "tone",
          type: "\"accent\" | \"success\" | \"spectrum\" | [string, string, string]",
          default: "\"accent\"",
          description: "The colours of the leading edge: a tone, or three CSS colours or variables from light to deep."
        },
        {
          name: "origin",
          type: "\"press\" | \"center\" | { x, y }",
          default: "\"press\"",
          description: "Where the wave starts: the last press inside (or the focused control on Enter or Space), the centre, or a point in the box's px."
        },
        {
          name: "cell",
          type: "number",
          default: "6",
          description: "Dot pitch in px, 4 to 10."
        },
        {
          name: "holdSize",
          type: "boolean",
          default: "false",
          description: "Keeps the box at the taller of the two views after the wave, so both states share one frame. While a wave runs the box always holds the taller one."
        },
        {
          name: "disabled",
          type: "boolean",
          default: "false",
          description: "Swaps views at once, with no wave and no crossfade."
        },
        {
          name: "onSettled",
          type: "(view: string) => void",
          description: "Called when the old view is gone."
        },
        {
          name: "...div props",
          type: "HTMLAttributes<HTMLDivElement>",
          description: "On the box, which is also the canvas and the clip: the wave never paints outside it."
        }
      ]
    }
  ],
  handles: [
    "Plays a wave of pixel dots from the old view to the new one whenever view changes, starting where the person pressed.",
    "Keeps the new view live from the first frame, so a press during the wave lands on the view the card is in.",
    "Holds the taller of the two views while it plays, so nothing under the card jumps.",
    "Keeps the leaving view's state (a spinner, typed fields) until the wave is over.",
    "Crossfades instead under reduced motion."
  ],
  states: [
    {
      state: "First render, same key",
      moves: "Nothing",
      timing: "none"
    },
    {
      state: "New view",
      moves: "The press turns to dots, the seam crosses the card, the last dots settle",
      timing: "720ms in all (120ms, 420ms, 180ms)"
    },
    {
      state: "Reduced motion",
      moves: "A plain crossfade, no dots",
      timing: "120ms"
    }
  ],
  worksWith: [
    { slug: "logo-cloud", title: "Logo Cloud", note: "Its cycle swaps logos with this wave." },
    { slug: "button", title: "Button", note: "The press that starts the wave." }
  ],
  notes: [],
  whenToUse: [
    "A rare, meaningful change of state in one card: paid, deployed, all tests passed.",
    "Swapping a tile's content in place without moving what is around it."
  ],
  whenNotToUse: [
    "Frequent or small changes such as a count or a toggle: use [Animated Number](/docs/animated-number) or a plain swap.",
    "Moving between pages or large panels."
  ]
};

export default meta;
