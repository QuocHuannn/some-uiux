import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "setup-wizard",
  title: "Setup Wizard",
  description: "A multi-step setup on the Stepper: validation before Next, Back, Skip for optional steps, a review step, a final success state and focus on the step heading. Each step is a form, so Enter in a field moves on. Inline, a finished step folds into one line that keeps its answer. Works in a page or in a dialog.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: [
    "Workspace setup flow",
    "Model and key configuration",
    "Multi-step onboarding",
    "Review then finish form",
    "Resumable setup by URL",
    "Accordion setup where each answer shapes the next step"
  ],
  examples: [
    {
      title: "Setup Wizard",
      controls: ["Review step", "Restart"],
      registry: ["setup-wizard"],
    },
    {
      title: "In a dialog",
      controls: [],
      registry: ["setup-wizard"],
    },
    {
      title: "Inline",
      controls: ["Restart"],
      registry: ["setup-wizard"],
    },
    {
      title: "Fields that keep their own value",
      controls: [],
      registry: ["setup-wizard"],
    }
  ],
  registry: [
    "setup-wizard"
  ],
  props: [
    {
      rows: [
        {
          name: "steps",
          type: "{ id, title, description?, optional?, validate?, summary?, children }[]",
          description: "`validate` returns a message to stay on the step (sync or async). `optional` adds Skip and the stepper's Optional label. `summary` is what the inline layout shows on a finished step's folded row: write what the step settled (\"Every night at 02:30\"), not \"Done\"."
        },
        {
          name: "layout",
          type: "\"stepper\" | \"inline\"",
          default: "\"stepper\"",
          description: "inline: no stepper; every step sits in one column, the open one expanded under its title, finished ones folded to one line with their summary and Edit, later ones greyed out until reached. Best for a few short steps that depend on each other; keep each step shorter than a screen."
        },
        {
          name: "keepMounted",
          type: "boolean",
          default: "false",
          description: "Inline: a step that was opened stays in the page after it folds, hidden and out of reach, so uncontrolled fields still hold what was typed. Ids must then be unique across steps, and effects in a step keep running. By default a folded step is gone."
        },
        {
          name: "review",
          type: "{ title?, description?, children }",
          description: "A screen after the last step. Its Next button reads `finishLabel`."
        },
        {
          name: "success",
          type: "{ title, description?, action? }",
          description: "Shown after `onFinish` resolves. Focus moves to its heading."
        },
        {
          name: "onFinish",
          type: "() => void | Promise<void>",
          description: "Runs on the last screen. The button shows a spinner while it works."
        },
        {
          name: "current / defaultCurrent / onCurrentChange",
          type: "number",
          default: "0",
          description: "Controlled or uncontrolled step index. The review screen is index `steps.length`."
        },
        {
          name: "syncUrl",
          type: "string",
          description: "A query parameter name, e.g. \"step\". Keeps `?step=<id>` in the address bar (replaceState) and reads it on load."
        },
        {
          name: "variant",
          type: "\"card\" | \"plain\"",
          default: "\"card\"",
          description: "Plain drops the border and padding, for a dialog or your own panel."
        },
        {
          name: "finishLabel",
          type: "string",
          default: "\"Finish\"",
          description: "The last button's label."
        }
      ]
    }
  ],
  handles: [
    "Shows one step at a time under a Stepper, horizontal from 34rem of container width and vertical below it, with finished steps clickable to go back.",
    "Runs the step's `validate`, sync or async, on Next, stays put with an alert under the fields when it returns a message, and marks that step with an error.",
    "Submits each step as a form, so Enter in a field moves on, and sends focus to the step heading on every change but the first render.",
    "Marks a step `optional` to show Optional in the stepper and a Skip button, and keeps Back disabled on the first step.",
    "Adds a review screen after the last step with `review`, whose Next button reads `finishLabel`, then awaits `onFinish` with a spinner before the success screen.",
    "Runs controlled with `current` and `onCurrentChange` or on its own, and `syncUrl=\"step\"` keeps ?step=<id> in the address bar and reads it on load.",
    "Lays the steps out inline with `layout=\"inline\"`: a finished row is one button (title, summary, Edit) that reopens the step with its values, and steps not reached yet cannot be jumped to."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The first step paints as it is, with no focus move",
      timing: "none"
    },
    {
      state: "Next or Back",
      moves: "The new step comes in 16px from the side it lies on, the panel settles to its height, and focus moves to the heading. The step takes input from the first frame",
      timing: "280ms ease-out, height 410ms glide"
    },
    {
      state: "Validation fails",
      moves: "An alert with the message drops in and the step stays",
      timing: "180ms ease-out"
    },
    {
      state: "Finish",
      moves: "The button spins while onFinish runs, then the success text comes in like the next step",
      timing: "280ms ease-out"
    },
    {
      state: "Stepper marks",
      moves: "The stepper updates its own marks and lines",
      timing: "none"
    },
    {
      state: "Inline step opens",
      moves: "It unfolds while the one before folds, in one movement; the answer travels from its field to the line and the number becomes a check. It can turn round halfway",
      timing: "410ms glide"
    },
    {
      state: "Reduced motion",
      moves: "Every step is there at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "stepper",
      title: "Stepper",
      note: "Installed with it. It draws the progress, the Optional label and the error mark."
    },
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. Back, Next, Skip and Finish are its buttons, the submit one with the loading state."
    },
    {
      slug: "onboarding-checklist",
      title: "Onboarding checklist",
      note: "Pairs with it: the checklist can link each step to a place in the wizard through syncUrl."
    }
  ],
  notes: [],
  whenToUse: [
    "A setup with several dependent steps, like connecting an account: validate, review, then confirm.",
    "The same flow in a page or inside a dialog.",
    "Inline: a handful of short steps where seeing earlier answers while you fill in the next one helps."
  ],
  whenNotToUse: [
    "A short list of first-run to-dos the user can do in any order: use [Onboarding Checklist](/docs/onboarding-checklist).",
    "Settings the user edits at any time: use [Settings](/docs/settings-layout).",
    "Inline with a step longer than a screen: the expanded step pushes its own Next button out of view, so use the stepper layout."
  ]
};

export default meta;
