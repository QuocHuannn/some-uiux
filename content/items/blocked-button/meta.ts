import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "blocked-button",
  title: "Blocked Button",
  description:
    "A button that is not ready yet, and says why. Instead of going grey and silent it stays focusable, shows the first reason on hover and focus, and when pressed takes you to the field that needs work and carries the reason there. The hint goes the moment it is fixed.",
  section: "Components",
  category: "Actions",
  usedFor: ["The submit button of a short form", "A step that waits for a checklist", "An action this person cannot do right now"],
  examples: [
    { title: "Blocked Button", controls: [], registry: ["blocked-button"] },
    { title: "Closing the shop", controls: [], registry: ["blocked-button"] },
    { title: "Bills to pay", controls: [], registry: ["blocked-button"] },
  ],
  registry: ["blocked-button"],
  props: [
    {
      title: "BlockedButton",
      rows: [
        { name: "blockers", type: "(Blocker | false)[]", default: "required", description: "What is in the way, in the order to fix it: { reason, target? }. Falsy entries are skipped, so conditions can be written inline. An empty list makes it a normal button." },
        { name: "onBlocked", type: "(blocker) => void", description: "Pressed while blocked, with the reason that was shown." },
        { name: "readyText", type: "string", default: "\"Ready\"", description: "Read out when the last reason goes away after a press." },
        { name: "…button props", type: "ButtonProps", description: "variant, size, icon, loading, type, onClick. onClick only runs when nothing is in the way." },
      ],
    },
    {
      title: "Blocker",
      rows: [
        { name: "reason", type: "string", default: "required", description: "What to do about it, as an instruction: \"Add a phone number\"." },
        { name: "target", type: "string | RefObject | () => HTMLElement | null", description: "The control that fixes it. For a group, focus goes to its current control. Without one the reason stays at the button." },
      ],
    },
    {
      title: "useBlockers",
      rows: [
        { name: "attempt()", type: "() => boolean", description: "Call it first in your own click handler: true means blocked, and handled." },
        { name: "controlProps / hint", type: "object / ReactNode", description: "Spread on your button; render next to it. For a submit control that looks different." },
        { name: "blocked / first / list", type: "boolean / Blocker / Blocker[]", description: "What is left." },
      ],
    },
  ],
  handles: [
    "Enter in a field of the form counts as a press, so it also goes to what is missing.",
    "The hint stays until the thing is fixed, focus moves on or Escape is pressed. It never runs out while you read.",
    "It says how many more things come after this one, so nobody is sent back five times without knowing.",
    "A field near the edge of the window is scrolled to the middle first.",
    "A target that is disabled or not on the page is skipped, and the reason shows at the button.",
    "Both states have the same size, so nothing beside it moves.",
  ],
  states: [
    { state: "Blocked", moves: "Dashed edge, quiet label", timing: "180ms" },
    { state: "Hover, focus", moves: "The first reason fades in above it", timing: "300ms delay on hover, none on focus" },
    { state: "Pressed, with a target", moves: "The reason travels from the button to the field", timing: "420ms" },
    { state: "Pressed, without one", moves: "A small shake", timing: "280ms" },
    { state: "Reduced motion", moves: "The reason appears in place", timing: "0ms" },
  ],
  worksWith: [
    { slug: "form-field", title: "Form Field", note: "For the error text that belongs to each field." },
    { slug: "progress-submit", title: "Progress Submit", note: "The same behaviour, with a fill that shows how far you are." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["The button is aria-disabled, not disabled, so it stays in the Tab order and its description holds the reason. A press moves focus to the control and the reason is read after it. Fields still need their own label and error text: the hint is a guide, not a replacement."] },
  ],
  whenToUse: ["The reason is not obvious from the page.", "There is one next thing to do, and it can be named in a few words."],
  whenNotToUse: ["Checks that only the server can make: let people press, then show the errors with [Form Field](/docs/form-field) or [Field Trace](/docs/field-trace).", "Something this person may never do: leave the button out."],
};

export default meta;
