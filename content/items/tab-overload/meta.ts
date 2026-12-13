import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tab-overload",
  title: "Tab Overload",
  description: "A small stack of overlapping browser windows for a 4:3 feature or bento card. Point at a window and it comes forward; left alone, the highlight drifts from one to the next.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "Bento card art",
    "Feature card visual",
    "Too many tabs story",
    "4:3 hero tile"
  ],
  examples: [
    {
      title: "Tab Overload",
      controls: [
        "Windows",
        "3 4 5",
        "Highlight",
        "Pointer First Second Third",
        "Accent",
        "Cycle on its own Paused"
      ],
      registry: [
        "tab-overload"
      ],
    }
  ],
  registry: [
    "tab-overload"
  ],
  props: [
    {
      rows: [
        {
          name: "windows",
          type: "string[]",
          default: "[\"Docs\", \"Inbox\", \"Board\", \"Logs\"]",
          description: "Tab titles, one window each (2 to 5)."
        },
        {
          name: "active",
          type: "number",
          description: "Highlight this window (0-based) and ignore the pointer and the cycle."
        },
        {
          name: "onActiveChange",
          type: "(index: number | null) => void",
          description: "The pointer moved onto a window, or left (null)."
        },
        {
          name: "cycle",
          type: "boolean",
          default: "true",
          description: "Drift the highlight from window to window while nobody hovers."
        },
        {
          name: "interval",
          type: "number",
          default: "2600",
          description: "Milliseconds each window stays highlighted (at least 900)."
        },
        {
          name: "color",
          type: "string",
          default: "\"#6366f1\"",
          description: "Accent of the highlighted window: a theme token, a CSS variable or any CSS colour."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Stops the cycle. It also stops offscreen and in hidden tabs."
        },
        {
          name: "label",
          type: "string",
          description: "The accessible description. Default names the windows."
        },
        {
          name: "className",
          type: "string",
          description: "On the root, which is a 4:3 box that fills its card. Sizes use container units, so it scales with the card."
        },
        {
          name: "Motion",
          type: "-",
          description: "Transitions only (transform, shadow, colour; 420 ms) and one timer per cycle step: no frame loop. Reduced motion: no cycle and no transitions, one window highlighted."
        }
      ]
    }
  ],
  handles: [
    "Draws two to five overlapping browser windows from `windows`, each with three dots, a tab title and a few lines of fake page, laid out in a diagonal cascade so every tab label stays visible.",
    "Brings the window under the pointer to the front, raising it slightly and tinting its border, shadow, tab edge and first line in the accent.",
    "Drifts the highlight from window to window every `interval` milliseconds (2600 by default, 900 at the least) while nobody hovers, and `cycle` set to false turns that off.",
    "Takes control of the highlight with `active`, and tells you which window the pointer entered, or null on leaving, through `onActiveChange`.",
    "Colours the highlight with `color`, which accepts a theme token such as \"primary\" or \"chart-1\", a CSS variable or any CSS colour.",
    "Fills a 4:3 box and sizes everything in container units, so it scales with its card, and reads as one image with a `label` that defaults to the window titles."
  ],
  states: [
    {
      state: "First render",
      moves: "The second window is up front",
      timing: "none"
    },
    {
      state: "Window comes forward",
      moves: "It lifts, scales up and its shadow and border take the accent",
      timing: "280ms, ease out"
    },
    {
      state: "Tab label and first line",
      moves: "Their colour moves to the accent",
      timing: "280ms, ease out"
    },
    {
      state: "Drift",
      moves: "The highlight moves to the next window on its own every `interval`",
      timing: "none, at once"
    },
    {
      state: "Offscreen, hidden tab or paused",
      moves: "The drift stops",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The drift stops and the colour and lift changes land at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "feature-grid",
      title: "Feature grid",
      note: "Pairs with it: the 4:3 shape fits a bento cell in a feature grid."
    },
    {
      slug: "feature-split",
      title: "Feature split",
      note: "Pairs with it: it can sit in the visual half beside the copy."
    },
    {
      slug: "run-pulse",
      title: "Run pulse",
      note: "Sibling illustration: it uses the same pause and reduced motion gate."
    }
  ],
  notes: [],
  whenToUse: [
    "A feature or bento card about juggling too many windows, tabs or tools: the one you point at comes forward.",
    "A quiet 4:3 drawing that fits a card grid next to Tool Beam and Prompt to Team."
  ],
  whenNotToUse: [
    "A full-width hero: it is drawn small and scales with its card, so keep it in a card.",
    "Showing real connections between tools: use [Tool Beam](/docs/tool-beam)."
  ]
};

export default meta;
