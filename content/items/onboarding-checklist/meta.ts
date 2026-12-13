import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "onboarding-checklist",
  title: "Onboarding Checklist",
  description: "A compact card of first-run steps for a dashboard corner: a count and a progress bar, steps that are done, next, available or locked with the reason, a call to action and an optional how-to on each, snooze and dismiss, and a short completion message. Controlled: you own which steps are done.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: [
    "First-run setup steps",
    "Connect your agent steps",
    "Dashboard corner card",
    "Trial activation guide",
    "Locked step reasons"
  ],
  examples: [
    {
      "title": "Onboarding Checklist",
      "controls": [
        "Snooze and dismiss",
        "Complete all",
        "Reset"
      ],
      "registry": [
        "onboarding-checklist"
      ],
    },
    {
      "title": "Completed",
      "controls": [],
      "registry": [
        "onboarding-checklist"
      ],
    }
  ],
  registry: [
    "onboarding-checklist"
  ],
  props: [
    {
      rows: [
        {
          name: "steps",
          type: "{ id, title, description?, cta?, how?, done?, locked? }[]",
          description: "You own `done`. `locked` can be a string: it is shown as the reason. The first step that is neither done nor locked is the current one and opens by itself."
        },
        {
          name: "cta",
          type: "{ label, href?, onClick? }",
          description: "A button, or a link when `href` is set. Fires `onClick` and then `onStepAction(id)`."
        },
        {
          name: "how",
          type: "ReactNode",
          description: "Extra help behind a native How to disclosure inside the open step."
        },
        {
          name: "title / description",
          type: "ReactNode",
          default: "\"Get set up\"",
          description: "The heading and an optional line under it."
        },
        {
          name: "onSnooze / onDismiss",
          type: "() => void",
          description: "Each shows its quiet button. The block never hides itself: set `dismissed` or unmount it."
        },
        {
          name: "dismissed",
          type: "boolean",
          default: "false",
          description: "Renders nothing."
        },
        {
          name: "completeTitle / completeDescription",
          type: "ReactNode",
          description: "The completion message, shown when every step is done."
        }
      ]
    }
  ],
  handles: [
    "Counts done steps for you, shows 3 of 5 beside the title and feeds the same number to a small progress bar.",
    "Opens the first step that is neither done nor locked, follows it as steps finish, and lets people open any other available step.",
    "Renders done steps as struck-through plain rows and locked steps with a lock mark and the reason when `locked` is a string.",
    "Runs a step's call to action as a link when it has an `href`, or a button otherwise, and fires `onStepAction` with the step id in both cases.",
    "Offers an optional How to disclosure inside the open step, plus Remind me later and Dismiss buttons that call `onSnooze` and `onDismiss`.",
    "Swaps the list for a completion message when every step is done, and renders nothing when `dismissed` is true because it never hides itself."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The current step is already open",
      timing: "none"
    },
    {
      state: "Open or close a step",
      moves: "The chevron turns; the panel shows at once",
      timing: "120ms, ease out"
    },
    {
      state: "A step finishes",
      moves: "The row becomes a done row and the next step opens",
      timing: "none"
    },
    {
      state: "All steps done",
      moves: "The check mark pops in on the completion message",
      timing: "280ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The completion check appears without the pop",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "progress",
      title: "Progress",
      note: "Installed with it. It draws the thin bar under the title."
    },
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. Each call to action, Remind me later and Dismiss are its buttons."
    },
    {
      slug: "setup-wizard",
      title: "Setup wizard",
      note: "Pairs with it: the checklist points at the steps, the wizard walks one through."
    }
  ],
  notes: [],
  whenToUse: [
    "A first-run card in a dashboard corner that walks a new user through the steps that matter.",
    "Steps that depend on each other, where a locked step should say why."
  ],
  whenNotToUse: [
    "One flow that takes over the screen, one step at a time: use [Setup Wizard](/docs/setup-wizard).",
    "Showing progress of a single task: use [Progress](/docs/progress)."
  ]
};

export default meta;
