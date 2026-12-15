import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "action-swap",
  title: "Action Swap",
  description: "A button whose label is the state it is in, morphing to the next state on press: Follow to Following, Add to library to Saved, Send invite to Sent. Shared letters stay put while the rest rolls, the width springs, and an async step shows a spinner or a failure that falls back.",
  section: "Components",
  category: "Actions",
  usedFor: ["Follow and Following", "Save to a library, add to a list", "Send an invite, then Sent for a moment", "Install, Installed, Remove"],
  examples: [
    { title: "Action Swap", controls: ["Network", "Online Offline", "Size", "SM MD LG"], registry: ["action-swap"] },
    { title: "Several states", controls: [], registry: ["action-swap", "button"] },
  ],
  registry: ["action-swap"],
  props: [
    {
      rows: [
        { name: "states", type: "ActionSwapState[]", description: "{ id, label, icon?, tone?, pendingLabel?, holdFor? } in order; the first is the start and the last wraps to the first. Required." },
        { name: "tone", type: '"primary" | "secondary" | "success" | "warning"', default: '"primary"', description: "Per state: the Button looks, or a tinted chip with the icon in the status colour." },
        { name: "pendingLabel", type: "string", description: "Per state: shown beside the spinner on the way into it (Saving). Without it the pill folds into a circle around the spinner." },
        { name: "holdFor", type: "number", description: "Per state: ms before it moves on by itself (Sent, then Send invite)." },
        { name: "value / defaultValue / onValueChange", type: "string", description: "The current state id; control it or not." },
        { name: "onAction", type: "(next, current) => void | Promise", description: "Runs on press. A promise shows the working face for at least 450ms; a rejection shows failureLabel, then the current state." },
        { name: "failureLabel", type: "string", default: '"Try again"', description: "Shown with an alert for 1.8s after a failure." },
        { name: "size / disabled / className", type: '"sm" | "md" | "lg" / boolean / string', default: '"md"', description: "Button's sizes. One state or disabled: inert." },
      ],
    },
  ],
  handles: [
    "Letters both labels share at the start or end keep their place; only the changed run leaves and arrives, one letter after another",
    "The width springs to the new label and can be retargeted mid-flight",
    "Presses while working are ignored (aria-busy, still focusable); a fast answer still shows the step",
    "A parent re-render never restarts a holdFor timer",
    "Each new state, the working label and failures are announced",
  ],
  states: [
    { state: "Next state", moves: "Changed letters rise in from 4px, staggered 14ms; the width springs", timing: "180ms, glide spring" },
    { state: "Working", moves: "Spinner in the icon cell; folds into a circle without a pending label", timing: "at least 450ms" },
    { state: "Failed", moves: "Red tint, the alert shakes, then back", timing: "1.8s" },
    { state: "Reduced motion", moves: "Labels and width change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "action-button", title: "Action Button", note: "For a run that reports how it went and returns to the same label." },
    { slug: "toggle-group", title: "Toggle Group", note: "For on and off choices among several options." },
  ],
  notes: [
    {
      title: "Action Swap or Action Button",
      paragraphs: [
        "Action Button runs something and comes back to its own label (Run, Working, Done, Run). Action Swap moves through states that last: the label after the press is the new truth (Following), and the next press moves on again. Pick Action Swap when the button shows a state, Action Button when it shows progress.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: ["A native button named by the current label. The new state is announced politely after each press, so a screen reader hears Following, not just a click."],
    },
  ],
  whenToUse: ["A single control whose label is a lasting state that people change in place."],
  whenNotToUse: ["A two-option setting with no action behind it: use a [Switch](/docs/switch).", "A run with progress: use [Action Button](/docs/action-button)."],
};

export default meta;
