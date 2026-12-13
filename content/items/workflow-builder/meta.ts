import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "workflow-builder",
  title: "Workflow Builder",
  description: "An editable canvas for agent workflows: trigger, agent, tool and condition steps, drag to link them, and an inspector with each step's config. Problems show on the step and next to the field. It works with mouse, trackpad, touch and keyboard.",
  section: "Blocks",
  category: "Operations",
  usedFor: [],
  examples: [
    {
      title: "Workflow Builder",
      controls: [
        "`Pick a step, press 2 to add an agent, C to link, or drag from a step's right-hand dot. Ctrl + scroll or pinch zooms.`"
      ],
      registry: [
        "workflow-builder"
      ],
    }
  ],
  registry: [
    "workflow-builder"
  ],
  props: [
    {
      rows: [
        {
          name: "value / defaultValue / onChange",
          type: "Workflow / Workflow / (workflow, issues) => void",
          default: "empty",
          description: "{ nodes, edges }. A node is { id, kind: \"trigger\" | \"agent\" | \"tool\" | \"condition\", title, x, y, config }; an edge is { id, from, port: \"out\" | \"yes\" | \"no\", to }. onChange runs after each edit (a drag reports once, when it ends) with what is still wrong."
        },
        {
          name: "config",
          type: "Record<string, string>",
          description: "trigger: type (manual, schedule, webhook, event) and schedule. agent: model, prompt. tool: tool, args (JSON text). condition: expression."
        },
        {
          name: "models / tools",
          type: "string[]",
          default: "built-in lists",
          description: "What the inspector offers for agent and tool steps."
        },
        {
          name: "onRun",
          type: "(workflow) => void",
          description: "Shows a Run button. It is disabled while there are problems."
        },
        {
          name: "mobileBelow",
          type: "number",
          default: "720",
          description: "Below this container width the inspector opens in a bottom Sheet. Tap a picked step again, or Edit."
        },
        {
          name: "storageKey / label / className",
          type: "string",
          description: "storageKey remembers the divider between canvas and inspector. Give the root a height: the builder fills it."
        },
        {
          name: "validate(workflow)",
          type: "Issue[]",
          description: "The same checks the builder runs, for your own save button: no trigger, a second trigger, a step nothing leads to, a branch without a link, a missing model, tool or instruction, arguments that are not JSON."
        },
        {
          name: "Links",
          type: "rules",
          description: "One link per output. Nothing links to itself, into a trigger, twice or in a loop, and the builder says why when a link is refused."
        },
        {
          name: "Pan and zoom",
          type: "pointer",
          description: "Drag the background to pan. Mouse: Ctrl + wheel zooms at the cursor. Trackpad: pinch zooms, two fingers pan. Touch: pinch and one-finger pan. A plain wheel only moves the canvas while it has focus, so the page still scrolls past it."
        },
        {
          name: "Keyboard",
          type: "canvas",
          description: "Arrows pick a step, Shift + arrows pan. 1 to 4 add a trigger, agent, tool or condition next to the picked step. C then arrows then Enter links. Enter edits, Delete removes, + - 0 zoom and fit. Links can also be removed in the inspector."
        },
        {
          name: "--su-accent",
          type: "CSS",
          default: "indigo",
          description: "The selected step and the link you are drawing follow --su-accent. Kind is shown by icon and label, and red is only for problems."
        },
        {
          name: "a11y",
          type: "listbox",
          description: "The canvas is a listbox of steps named by kind, title, links and problems. Changes are announced in a status line. Moving and drawing links by pointer also work with the keys above. Reduced motion removes the transitions."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Letting people build or edit an agent workflow themselves: a trigger, agents, tools and conditions, linked.",
    "An automation editor where the person must see what is wrong before they can run it."
  ],
  whenNotToUse: [
    "Showing a running team of agents, view only: use [Agent Graph](/docs/agent-graph).",
    "A fixed list of steps an agent plans to take: use [Agent Plan](/docs/agent-plan).",
    "Following when each step of a run happened: use [Trace Waterfall](/docs/trace-waterfall)."
  ]
};

export default meta;
