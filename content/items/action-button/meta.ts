import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "action-button",
  title: "Action Button",
  description: "One button that morphs through a run: Run, then working with a spinner, then a done check, then back. The width follows the label, the icon crossfades and the check pops; it never swaps for another element.",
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
