import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-plan",
  title: "Agent Plan",
  description: "The steps an agent intends to take, checked off live: numbered steps with sub-steps, elapsed times and a progress bar. When the plan changes, new steps fade in, removed ones fade out, moved ones slide and replaced ones are struck through. It can ask for approval before it runs, hands the steps to the person to retitle, drag into a new order, delete or append before anything starts, and collapses to one line.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Show an agent's plan",
    "Approve a plan first",
    "Track step progress",
    "Edit steps before a run",
    "Collapse to one line"
  ],
  examples: [
    {
      title: "Agent Plan",
      controls: [
        "Reset"
      ],
      registry: [
        "agent-plan"
      ],
    },
    {
      title: "From a run",
      controls: [
        "Reset"
      ],
      registry: [
        "agent-plan"
      ],
    },
    {
      title: "Collapsed",
      controls: [],
      registry: [
        "agent-plan"
      ],
    },
    {
      title: "Edit the draft",
      controls: [
        "Start over"
      ],
      registry: [
        "agent-plan",
        "button"
      ],
    }
  ],
  registry: [
    "agent-plan"
  ],
  props: [
    {
      rows: [
        {
          name: "steps",
          type: "PlanStep[]",
          default: "[]",
          description: "The plan, in order: { id, title, detail?, status?, startedAt?, endedAt?, steps?, replacedBy? }. Status is pending, active, done, skipped or failed."
        },
        {
          name: "run",
          type: "AgentRun",
          description: "Read live state from a run: a step whose id matches a task takes its status, times and summary."
        },
        {
          name: "actor",
          type: "string",
          description: "With run: this agent's tasks that are not in steps are added at the end."
        },
        {
          name: "title / goal",
          type: "ReactNode",
          default: "\"Plan\" / -",
          description: "The header and one or two lines on what the plan is for."
        },
        {
          name: "onApprove / onEdit",
          type: "() => void",
          description: "Show Approve plan and Edit plan while nothing has started."
        },
        {
          name: "approval",
          type: "string",
          description: "With run: an approval request id. While it is pending, the buttons resolve it as approved or denied."
        },
        {
          name: "approveLabel / editLabel",
          type: "string",
          default: "\"Approve plan\" / \"Edit plan\"",
          description: "Button text."
        },
        {
          name: "collapsed / defaultCollapsed / onCollapsedChange",
          type: "boolean / boolean / (collapsed) => void",
          default: "false",
          description: "One summary line instead of the list, e.g. “Step 3 of 7: Run the full test suite”. The header toggles it."
        },
        {
          name: "collapsible",
          type: "boolean",
          default: "true",
          description: "Let the header toggle the collapsed view."
        },
        {
          name: "announce",
          type: "boolean",
          default: "true",
          description: "Announce step changes in a polite live region."
        },
        {
          name: "onStepToggle",
          type: "(id, done) => void",
          description: "Opt-in: each step marker becomes a checkbox the reader can tick (a demo, a manual checklist). You update steps. Without it the markers are read-only."
        },
        {
          name: "PlanStepMarker",
          type: "component",
          description: "The step marker on its own (status, n, small), for step lists outside a plan. Takes the step statuses plus waiting, an amber clock for a step that needs a person."
        },
        {
          name: "now",
          type: "() => number",
          default: "Date.now",
          description: "Clock for elapsed times."
        },
        {
          name: "onStepApprove / onStepDecline",
          type: "(id: string) => void",
          description: "A step with gate that is waiting shows Approve and Decline on its card. You set its status: active (or what follows) after approve, \"declined\" to strike it through."
        },
        {
          name: "onStepsChange",
          type: "(steps: PlanStep[]) => void",
          description: "Opt-in editable draft while nothing has started: titles become text fields (Enter or leaving the field saves, Escape undoes), steps move by dragging their handle, with ↑/↓ on the handle or Alt+↑/↓ in a title, the × removes one and Add step appends one. Called with the whole new list after each edit; set steps to it. An empty step is dropped when you leave it."
        },
        {
          name: "labels",
          type: "Partial<AgentPlanLabels>",
          description: "Every word the plan shows, statuses included, for another language or your own wording. Drafts add addStep, removeStep, moveStep, newStep (the placeholder), titleHint and moveHint."
        }
      ]
    }
  ],
  handles: [
    "Lists planned steps with a status of pending, active, done, skipped or failed, and sub-steps with elapsed times under each step.",
    "Reads the same plan from a run, where a task with a matching step id takes over its live state and extra tasks join the end.",
    "Shows a hairline progress bar and a done count such as 2/5, leaving replaced steps out of the total.",
    "Shows Approve plan and Edit plan while nothing has started or an approval is pending, and resolves that approval as approved or denied.",
    "Animates plan changes: new steps fade in, removed ones fade out and moved ones slide to their new place.",
    "Folds to one summary line with collapsed, and turns each marker into a checkbox only when you pass onStepToggle.",
    "Turns a proposed plan into an editable draft with onStepsChange: growing title fields, a drag handle per step with keyboard moves, remove and Add step, focus kept on the step you move and handed to a neighbour when one is removed.",
    "Moves focus to the header when Approve plan or Edit plan leave because the plan started."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "A step is added",
      moves: "It fades in and slides up",
      timing: "280ms, ease out"
    },
    {
      state: "A step is removed",
      moves: "It fades out before it unmounts",
      timing: "180ms, ease out"
    },
    {
      state: "Steps reorder",
      moves: "Rows slide from their old place",
      timing: "280ms, ease out"
    },
    {
      state: "Dragging a draft step",
      moves: "The row lifts with a shadow and follows the pointer; the others slide aside as it passes their middle, and it settles into its slot on release",
      timing: "280ms slide, 180ms settle"
    }
  ],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
