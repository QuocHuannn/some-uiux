import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "stepper",
  title: "Stepper",
  description: "Show where someone is in a flow: done, current, upcoming and error steps, horizontal or vertical.",
  section: "Components",
  category: "Navigation",
  usedFor: [
    "Onboarding flow",
    "Deploy pipeline stages",
    "Checkout steps",
    "Setup wizard"
  ],
  examples: [
    {
      title: "Stepper",
      controls: [],
      registry: [
        "stepper"
      ],
    }
  ],
  registry: [
    "stepper"
  ],
  props: [
    {
      rows: [
        {
          name: "steps",
          type: "{ id, title, description?, status?, optional? }[]",
          description: "status overrides the derived one, e.g. \"error\" on a step that failed validation."
        },
        {
          name: "current",
          type: "number",
          description: "0-based. Earlier steps are done, later ones upcoming; pass steps.length when all are done."
        },
        {
          name: "onStepClick",
          type: "(index) => void",
          description: "Makes finished (and failed) steps before current clickable."
        },
        {
          name: "orientation",
          type: "\"horizontal\" | \"vertical\"",
          default: "\"horizontal\"",
          description: "Vertical suits long labels, sidebars and phones."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "24 or 28px markers."
        }
      ]
    }
  ],
  handles: [
    "Shows progress through steps with the current index, so steps before it are done, the one at it is current, and the rest are upcoming.",
    "Takes a status per step to override that, which marks a failed step as error with a red marker and an exclamation mark.",
    "Turns finished and failed steps before the current one into buttons when onStepClick is passed, and leaves later steps unclickable.",
    "Lays out horizontally or vertically, in sm or md, with a title, an optional description and an Optional label per step.",
    "Marks the current step with aria-current step, and reads each step's status aloud (completed, current, not started, has an error).",
    "Draws a connector between markers that fills to the next step once a step is done."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. Markers and connectors paint in their final state",
      timing: "none"
    },
    {
      state: "Step completes",
      moves: "The connector fills toward the next step",
      timing: "280ms, ease in-out"
    },
    {
      state: "Marker status changes",
      moves: "The marker background and ring change colour",
      timing: "280ms, ease out"
    },
    {
      state: "Going back",
      moves: "The connector empties again as the later steps return to upcoming",
      timing: "280ms, ease in-out"
    },
    {
      state: "Reduced motion",
      moves: "The connector fills at once; the marker colours still ease",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Pairs with it: Back and Next Buttons change the current index."
    },
    {
      slug: "progress",
      title: "Progress",
      note: "Pairs with it: Progress shows a percentage inside one step while Stepper shows which step you are in."
    },
    {
      slug: "breadcrumb",
      title: "Breadcrumb",
      note: "Pairs with it: Breadcrumb shows where a page sits in the app, Stepper where a flow stands."
    }
  ],
  notes: [],
  whenToUse: [
    "Showing progress through ordered steps, with done, current, upcoming and error states."
  ],
  whenNotToUse: [
    "Panels the user can visit in any order: use [Tabs](/docs/tabs).",
    "Agents passing work along: use [Agent Handoff](/docs/agent-handoff)."
  ]
};

export default meta;
