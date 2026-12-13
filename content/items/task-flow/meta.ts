import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "task-flow",
  title: "Task Flow",
  description: "A task card that branches into subtasks with notes and roles, agents and people. Connectors draw in, the cards settle with a slight tilt, and a cursor drags one subtask into a new slot.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [],
  examples: [
    {
      title: "Task Flow",
      controls: [
        "Task",
        "Report Release Support",
        "Speed",
        "0.5× 1× 2×",
        "Accent",
        "Drag a subtask",
        "Pause Restart"
      ],
      registry: [
        "task-flow"
      ],
    }
  ],
  registry: [
    "task-flow"
  ],
  props: [
    {
      rows: [
        {
          name: "task",
          type: "{ title: string; planner?: FlowAssignee }",
          default: "a pricing report, split by a Planner",
          description: "The task card. `planner` is who splits it; it shows under the title."
        },
        {
          name: "subtasks",
          type: "FlowSubtask[]",
          default: "three subtasks",
          description: "1 to 4 of { title, note?, assignee: { name, kind?, model? } }. `kind` is \"agent\" (rounded badge, model logo) or \"human\" (round badge, initials). Three read best."
        },
        {
          name: "drag",
          type: "boolean",
          default: "true",
          description: "A cursor drags the middle subtask into the last slot (or swaps two); the connectors stay and the cards trade places. Off: no cursor."
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description: "Speed multiplier for every step of the loop."
        },
        {
          name: "color",
          type: "string",
          default: "\"#6366f1\"",
          description: "Accent of the connectors, the task card ring and the lifted card: a theme token, a CSS variable or any CSS colour."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Holds the frame where it is. It also stops offscreen and in hidden tabs, and carries on in place."
        },
        {
          name: "label",
          type: "string",
          description: "The accessible description. Default names the task and its subtasks."
        },
        {
          name: "className",
          type: "string",
          description: "On the root, which fills its container up to 600px. Sizes use container units, so it scales."
        },
        {
          name: "Motion",
          type: "-",
          description: "A task card, connectors that draw in, subtask cards that settle with a slight tilt, roles and notes, then one drag: about 7 seconds a round, a few CSS transitions and one timer per step, no frame loop. It starts on the finished scene, and reduced motion shows that scene and nothing moves."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Explaining how a big task is split between agents and people, in a hero or onboarding section.",
    "A product page that wants to show delegation in a few seconds, without a screenshot."
  ],
  whenNotToUse: [
    "Showing the real subtasks of a run: use [Agent Board](/docs/agent-board).",
    "Showing one prompt becoming a team of agents: use [Prompt to Team](/docs/prompt-to-team)."
  ]
};

export default meta;
