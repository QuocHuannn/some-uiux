import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "action-button",
  title: "Action Button",
  description: "One button that morphs through a run: Run, then working with a spinner, then a done check, then back. The width follows the label, the icon crossfades and the check pops; it never swaps for another element. For a milestone, it can burst confetti from its own edges when it succeeds and show a failed label before it goes back.",
  section: "Components",
  category: "Actions",
  usedFor: [],
  examples: [
    {
      title: "Action Button",
      controls: [],
      registry: [
        "action-button"
      ],
    },
    {
      title: "Celebrate",
      controls: ["Outcome", "Issued Fails"],
      registry: ["action-button", "segmented-control"],
    }
  ],
  registry: [
    "action-button"
  ],
  props: [
    {
      rows: [
        {
          name: "children / icon",
          type: "ReactNode",
          description: "The idle label and its icon, e.g. Run with a play glyph."
        },
        {
          name: "workingLabel / doneLabel",
          type: "ReactNode",
          default: "\"Working\" / \"Done\"",
          description: "The label while it runs (with a spinner) and once it is done (with a check)."
        },
        {
          name: "onAction",
          type: "() => unknown",
          description: "Runs on click. While it runs the button stays focusable, aria-busy, and ignores clicks. Return false or throw to go back to idle at once."
        },
        {
          name: "state / onStateChange",
          type: "\"idle\" | \"working\" | \"done\"",
          description: "Control it yourself, for a run that lives elsewhere (a queue, a server push)."
        },
        {
          name: "doneFor",
          type: "number",
          default: "1600",
          description: "How long Done shows before it eases back, ms; 0 keeps it."
        },
        {
          name: "celebrate",
          type: "boolean | { colors?: string[]; pieces?: number; cooldown?: number }",
          default: "false",
          description: "Each time the run reaches done, confetti leaves from points around the button's outline, outward and upward, and the button gives a small kick. 48 pieces by default, at most one burst a second, in the confetti item's colours. Nothing is drawn with reduced motion; the check and the label still say it worked."
        },
        {
          name: "failedLabel",
          type: "ReactNode",
          description: "Shown in place of the label after a failure, for doneFor ms or until the next press, and announced. Without it a failure goes straight back to idle, as before."
        },
        {
          name: "variant / size",
          type: "Button's",
          default: "\"primary\" / \"md\"",
          description: "The same looks and sizes as Button."
        },
        {
          name: "Motion",
          type: "-",
          description: "The label width eases to the next label (180ms, ease out), the icon crossfades (120ms), the label settles with a 4px rise, and the check pops on Done (the motion lib's confirm). Reduced motion: instant."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A button that starts a run and should show how it went in place: Run evals, Sync now, Deploy.",
    "A toolbar or card action where a toast for every run would be noise."
  ],
  whenNotToUse: [
    "Actions that cannot be undone: make them hold to confirm: use [Hold Button](/docs/hold-button).",
    "Long runs with steps to watch: use [Progress](/docs/progress)."
  ]
};

export default meta;
