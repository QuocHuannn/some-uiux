import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "empty-states",
  title: "Empty States",
  description: "Five small animated scenes for empty screens: no runs yet, inbox cleared, no tools, no agents, no results. Title, description and action are optional props.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [
    "First-run run list",
    "Cleared approvals inbox",
    "No tools connected",
    "Empty agent roster",
    "Search with no hits"
  ],
  examples: [
    {
      title: "Empty States",
      controls: [],
      registry: [
        "empty-states"
      ],
    }
  ],
  registry: [
    "empty-states"
  ],
  props: [
    {
      rows: [
        {
          name: "NoRuns / EmptyInbox / NoTools / NoAgents / NoResults",
          type: "components",
          description: "An agent graph waiting for a prompt · an approvals list with nothing waiting · a plug easing toward its socket · empty seats around the lead · a search with nothing under it."
        },
        {
          name: "title / description",
          type: "ReactNode",
          default: "per scene",
          description: "The text under the art. Descriptions are balanced and kept to about 32 characters a line."
        },
        {
          name: "action",
          type: "ReactNode",
          description: "A button or link under the text. Use the same style in every scene on a page."
        },
        {
          name: "compact",
          type: "boolean",
          default: "false",
          description: "Smaller art and text, for panels and cards."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Hold the motion: one quiet loop per scene, and a still frame with reduced motion or offscreen."
        },
        {
          name: "EmptyState",
          type: "{ art, label, …same }",
          description: "The same frame around your own SVG art (viewBox 0 0 160 100, currentColor hairlines)."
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
    "Ships five ready scenes, NoRuns, EmptyInbox, NoTools, NoAgents and NoResults, each a 160 x 100 line drawing with one accent detail and its own default title and description.",
    "Takes `title`, `description` and `action` on every scene, so a button or link sits under the text and any default line can be replaced with your own copy.",
    "Switches to a smaller drawing and tighter padding with `compact`, which fits a panel or a card better than a full page.",
    "Accepts your own drawing through EmptyState with `art` and a required `label`, and wraps it in the same frame, text block and pause handling.",
    "Gives the drawing a `role` of img with the `label` as its accessible name, while the title and description stay normal text.",
    "Freezes every loop with `paused`, and also when the scene is offscreen, the tab is hidden or the visitor prefers reduced motion, leaving the still frame."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Prompt caret (NoRuns)",
      moves: "The caret blinks in a loop that runs on its own",
      timing: "none"
    },
    {
      state: "Check mark (EmptyInbox)",
      moves: "The badge breathes slowly in a loop that runs on its own",
      timing: "none"
    },
    {
      state: "Plug, orbit light and lens",
      moves: "The plug eases toward its socket, a light circles the orbit and the lens scans, each in a loop that runs on its own",
      timing: "none"
    },
    {
      state: "Offscreen, hidden tab or paused",
      moves: "The loops stop where they are",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "All loops are removed and the still frame stays",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: the `action` slot takes a Button for the one next step, such as sending a first prompt."
    },
    {
      slug: "agent-graph",
      title: "Agent graph",
      note: "Pairs with it: show NoRuns until the first run exists, then swap in the live graph."
    },
    {
      slug: "run-pulse",
      title: "Run pulse",
      note: "Sibling illustration: it shares the same pause and reduced motion gate, so both stop together."
    }
  ],
  notes: [],
  whenToUse: [
    "First-run and empty screens: no runs, empty inbox, no tools, no agents, with a title, description and action.",
    "Places where the next step should be obvious and a little friendlier than a blank panel."
  ],
  whenNotToUse: [
    "Content that is loading, not empty: use [Skeleton](/docs/skeleton).",
    "Errors that need the user to act: say what went wrong in text first."
  ]
};

export default meta;
