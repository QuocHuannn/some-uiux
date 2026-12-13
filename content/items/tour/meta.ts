import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tour",
  title: "Tour",
  description: "A product tour: the page dims around one element at a time while a card beside it explains it, with Back, Next and a step count.",
  section: "Components",
  category: "Overlays",
  usedFor: ["First-run onboarding", "Announce a new feature in place", "Walk through a settings page", "Explain an agent dashboard"],
  examples: [{ title: "Tour", controls: [], registry: ["tour"] }],
  registry: ["tour"],
  props: [
    {
      rows: [
        { name: "steps", type: "TourStep[]", description: "{ target?, title, description?, content?, side?, align?, padding? }. target is a selector, a ref or a function; leave it out for a centred card." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean", default: "false", description: "Whether the tour runs." },
        { name: "step / defaultStep / onStepChange", type: "number", default: "0", description: "The current step, 0-based." },
        { name: "onComplete", type: "() => void", description: "Done on the last step." },
        { name: "onSkip", type: "(step) => void", description: "Ended early with the close button or Escape." },
        { name: "dismissible", type: "boolean", default: "true", description: "Escape and the close button end the tour; false keeps it until Done." },
        { name: "spotlightPadding / spotlightRadius", type: "number", default: "6 / 10", description: "Room around the target and the corner radius of the spotlight, px." },
        { name: "side / align (per step)", type: "\"top\" | \"bottom\" | \"left\" | \"right\" / \"start\" | \"center\" | \"end\"", default: "\"bottom\" / \"center\"", description: "Where the card prefers to sit; it flips and stays on screen, and left or right fall back to below on narrow screens." },
        { name: "labels", type: "{ next?, back?, done?, close? }", description: "Button words." }
      ]
    }
  ],
  handles: [
    "Runs on a modal native dialog: the page behind is inert, Tab stays in the card, Escape ends the tour.",
    "Dims everything but the target with a rounded spotlight, or the whole page for a step without a target.",
    "Scrolls each target into view only when it is not fully visible, smoothly unless motion is reduced.",
    "Follows scrolling in any scroller, window resizes and size changes of the target and the card.",
    "Starts focus on Next, keeps it there step to step, reads each step in a polite live region, and gives focus back when the tour ends.",
    "Goes back and on with ArrowLeft and ArrowRight as well as the buttons."
  ],
  states: [
    { state: "First render", moves: "Nothing; the tour is closed", timing: "none" },
    { state: "Open", moves: "The dim and the card fade in, already in place", timing: "180ms, ease out" },
    { state: "Next / Back", moves: "The spotlight and the card glide to the new target; the active dot widens", timing: "280ms, ease in-out" },
    { state: "End", moves: "The tour fades out", timing: "120ms, ease out" },
    { state: "Reduced motion", moves: "No glide and no smooth scroll; steps jump", timing: "none" }
  ],
  worksWith: [
    { slug: "dialog", title: "Dialog", note: "Same native modal under it; use a Dialog for a single message." },
    { slug: "popover", title: "Popover", note: "Alternative: one hint next to a control without dimming the page." },
    { slug: "button", title: "Button", note: "Used by it: Back, Next and the close button." }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The tour is a modal dialog labelled by the step title and described by its description. Because it is a native modal, the page behind is inert to the mouse, the keyboard and screen readers. Focus stays on Next as you move through the steps and a polite live region reads \"Step 2 of 5\" and the new title; the dots are decoration (the step count is text). Focus returns to the element that opened the tour."
      ]
    }
  ],
  whenToUse: ["A short first-run walk through three to six places on a page that people have not seen."],
  whenNotToUse: ["Help people need again later: put it in the page or a [Popover](/docs/popover).", "Long tutorials: use a docs page or a checklist."]
};

export default meta;
