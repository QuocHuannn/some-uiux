import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "outcome-button",
  title: "Outcome Button",
  description:
    "A button that widens on hover or focus to say what a press will do: Send, to 214 people. The room it needs is kept free, so nothing beside it moves. On touch screens and phones, where there is no hover, the outcome is always there on a second line.",
  section: "Components",
  category: "Actions",
  usedFor: ["Send and publish, with the number of people", "Delete and archive, with how much goes", "Pay and order, with the amount"],
  examples: [
    { title: "Outcome Button", controls: [], registry: ["outcome-button"] },
    { title: "Clearing out photos", controls: [], registry: ["outcome-button"] },
    { title: "Paying for the week", controls: [], registry: ["outcome-button"] },
  ],
  registry: ["outcome-button"],
  props: [
    {
      title: "OutcomeButton",
      rows: [
        { name: "children", type: "ReactNode", default: "required", description: "What it does, one or two words." },
        { name: "outcome", type: "ReactNode", default: "required", description: "What a press leads to: how many, how much, where to, until when. It is part of the button’s name." },
        { name: "align", type: "\"start\" | \"end\"", default: "\"start\"", description: "The edge that stays put while it widens. Use end where the button closes a row." },
        { name: "open", type: "boolean", default: "false", description: "Keep the outcome in view." },
        { name: "wrapperClassName", type: "string", description: "Classes for the box that holds the room." },
        { name: "…button props", type: "ButtonProps", description: "variant, size, icon, loading, disabled, onClick and the rest." },
      ],
    },
  ],
  handles: [
    "It takes one press on every device. On touch the outcome is there before the finger is.",
    "Passing over it does not open it: hover waits 90 ms.",
    "The outcome can change while it is open, and the room follows.",
    "It is CSS alone, so it works before the page has loaded its scripts.",
  ],
  states: [
    { state: "Hover, focus", moves: "The button widens, then the outcome fades in", timing: "280ms" },
    { state: "Leave", moves: "The outcome fades out while it narrows", timing: "280ms" },
    { state: "Touch, or a window under 640px", moves: "Two lines, always open", timing: "none" },
    { state: "Reduced motion", moves: "Opens at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "two-step-button", title: "Two-Step Button", note: "When the press itself needs a second thought." },
    { slug: "consequences", title: "Consequences", note: "When there is more to say than one line." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["The outcome is in the button’s text at all times, so a screen reader reads “Send, to 214 people” without opening anything. Keep it true: work it out from the same data the action uses."] },
  ],
  whenToUse: ["The label alone does not say how far the action reaches.", "There is free room beside the button, as at the end of a card or a row."],
  whenNotToUse: ["The outcome must be read before pressing: set open, or use [Consequences](/docs/consequences).", "Tight toolbars, where the room kept free would look like a gap: use a [Tooltip](/docs/tooltip)."],
};

export default meta;
