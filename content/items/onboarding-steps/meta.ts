import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "onboarding-steps",
  title: "Onboarding Steps",
  description: "A first-run card that completes itself one task at a time: a count and a ring in the header, rows with a Start button that read Checking and then Verifying, a green check that pops, and each finished row folding into a Completed group while the rest glide up. The last task turns the header into an all-set state with a dashboard button.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["First-run card on a dashboard", "Workspace setup", "Trial activation", "Getting started panel"],
  examples: [
    { title: "Onboarding Steps", controls: ["Nothing completed yet", "Completed group open"], registry: ["onboarding-steps"] },
    { title: "All set", controls: ["Restart"], registry: ["onboarding-steps"] },
  ],
  registry: ["onboarding-steps"],
  props: [
    {
      rows: [
        { name: "tasks", type: "{ id, title, subtitle? }[]", default: "three first-run rows", description: "The open tasks in order, each with a Start button that runs the checking and verifying beats." },
        { name: "completed", type: "{ id, title }[]", default: "two done rows", description: "Tasks already done when the card mounts, so the header can open at 2 of 5." },
        { name: "title", type: "string", default: "\"Get started\"", description: "The header while tasks are left; the all-set header replaces it." },
        { name: "onTaskComplete", type: "(id) => void", description: "Fires as each task joins the Completed group, in the order they finish." },
        { name: "onComplete", type: "() => void", description: "Fires once, when the last task joins the group." },
        { name: "onReset", type: "() => void", description: "The Reset link puts every row back as it mounted, then fires this." },
        { name: "onDashboard / dashboardLabel", type: "() => void / ReactNode", default: "\"Go to dashboard\"", description: "The action in the all-set header." },
        { name: "completedOpen / defaultCompletedOpen / onCompletedOpenChange", type: "boolean / boolean / (open) => void", default: "true", description: "The Completed group, controlled or not. Its chevron turns as it opens." },
        { name: "className", type: "string", description: "Merged onto the card, for its width and placement." },
      ],
    },
  ],
  handles: [
    "Runs each Start through a Checking and a Verifying beat before the check lands, so finishing a task feels earned.",
    "Ignores a second press on a running row instead of queueing it, and lets two rows run at once, each on its own beats.",
    "Folds finished rows into a collapsible Completed group while the rows below glide up into place.",
    "Keeps the count and the ring in step with the Completed group and announces the count politely.",
    "Morphs the header into an all-set state with a dashboard action once nothing is left, and resets to how it mounted from the Reset link.",
  ],
  states: [
    { state: "Start pressed", moves: "The button gives way to Checking, then a shimmering Verifying", timing: "600ms per beat" },
    { state: "Task done", moves: "A green check pops, holds, then the row folds into Completed and the rest glide up", timing: "280ms hold, 180ms fold" },
    { state: "Group open or closed", moves: "The chevron turns and the group opens or folds", timing: "180ms, ease out" },
    { state: "All set", moves: "The header swaps to the all-set state with a check", timing: "pop spring" },
    { state: "Reduced motion", moves: "Quick fades only; no pop, shimmer or glide", timing: "120ms beats" },
  ],
  worksWith: [
    { slug: "progress", title: "Progress", note: "The ring in the header." },
    { slug: "onboarding-checklist", title: "Onboarding Checklist", note: "A checklist the person completes elsewhere in the app." },
    { slug: "setup-wizard", title: "Setup Wizard", note: "One full-screen flow, one step at a time." },
  ],
  notes: [],
  whenToUse: [
    "A first-run card where each task finishes in front of the person, with a visible checking step.",
    "Onboarding where finished steps should gather in a Completed group the person can fold away.",
  ],
  whenNotToUse: [
    "A checklist completed elsewhere, with steps that unlock each other: use [Onboarding Checklist](/docs/onboarding-checklist).",
    "A flow that takes over the screen one step at a time: use [Setup Wizard](/docs/setup-wizard).",
  ],
};

export default meta;
