import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "checklist-tour",
  title: "Checklist Tour",
  description: "Setup tasks and the walkthrough for them in one floating surface. Resting in a corner of your app it is a short task list with a progress ring. Ask it for help and it travels to the control for the next task, becomes a hint beside it and dims the rest of the app, while the control itself keeps working: using it checks the task off and the hint moves along. Closed halfway, the list remembers where it stopped; folded, it is a pill showing how far along you are.",
  section: "Components",
  category: "Overlays",
  usedFor: ["First-run setup", "Activation checklist", "Feature launch walkthrough", "Returning-user resume"],
  examples: [
    { title: "Checklist Tour", controls: ["Start over"], registry: ["checklist-tour"] },
    { title: "Minimised and resumed", controls: [], registry: ["checklist-tour"] },
  ],
  registry: ["checklist-tour"],
  props: [
    {
      rows: [
        { name: "steps", type: "{ id, title, description, target }[]", description: "In order. target is the data-tour value of an element inside the same positioned parent." },
        { name: "completed / defaultCompleted / onCompletedChange", type: "string[] / string[] / (ids) => void", description: "Done step ids. Pass completed to tick steps from your own events (an upload finished in another tab); onCompletedChange reports every new tick." },
        { name: "resumeAt / onSkip", type: "string / (stepId) => void", description: "onSkip gets the open step when someone closes the walkthrough early; store it and pass it back as resumeAt, and the card offers to continue there." },
        { name: "onFinish", type: "() => void", description: "The tour reached its end, by Finish or by the last open step getting done." },
        { name: "title", type: "string", default: "\"Setup checklist\"", description: "The checklist heading, also the pill's label." },
        { name: "corner", type: "\"bottom-right\" | \"bottom-left\"", default: "\"bottom-right\"", description: "The corner of the parent it rests in." },
        { name: "defaultMinimized", type: "boolean", default: "auto", description: "true starts as the pill, false as the card. Left out, it starts as the pill when the parent is under 640px wide and as the card otherwise." },
        { name: "completeOnTargetClick", type: "boolean", default: "true", description: "Pressing the highlighted control ticks its step. Turn it off when the step is done only by a later event, and tick it through completed." },
        { name: "announce", type: "boolean", default: "true", description: "Polite screen reader messages when the hint moves, a task gets checked off or the walkthrough closes. Turn it off when several share a page." },
        { name: "className", type: "string", description: "Class on the surface." },
      ],
    },
  ],
  handles: [
    "Draws the hint, the resting list and the folded pill on a single surface, so opening or closing the walkthrough looks like one object moving, not panels swapping.",
    "Blocks nothing: the framed control works as usual, and using it is what checks the task off.",
    "Moves on by itself after a tick, to the next step that is still open, wrapping round to ones skipped with Next.",
    "Measures the room around the control for every step, takes whichever side fits the hint, and slides it sideways rather than let it cross the app's border.",
    "Follows resizes of the app, the control and its own content without replaying the glide.",
    "Remembers where someone stopped, so the card offers to continue from that step.",
    "Starts folded into the pill on an app narrower than 640px unless you set defaultMinimized, so the card does not cover a phone screen on first load.",
  ],
  states: [
    { state: "Checklist", moves: "A newly ticked row draws its mark while the arc around the header grows by one step", timing: "slow" },
    { state: "Walk me through it, Take me there or Continue", moves: "The card glides and reshapes into the tooltip beside the control; the dim contracts from outside the app onto that control", timing: "glide" },
    { state: "Next or Back", moves: "Tooltip and spotlight glide to the other control together", timing: "glide" },
    { state: "Step done", moves: "Done pops in with a drawn check, then the tooltip glides on to a step still waiting", timing: "slow, then glide after 0.7s" },
    { state: "Skip or finish", moves: "The tooltip glides back into the card; the dim widens past the app's edges and fades", timing: "glide" },
    { state: "Minimise", moves: "The card shrinks into the pill in its corner", timing: "glide" },
    { state: "Reduced motion", moves: "Nothing travels or scales; new shapes fade in where they belong, and Done stays up half as long", timing: "fast" },
  ],
  worksWith: [
    { slug: "tour", title: "Tour", note: "A modal walkthrough with Back and Next, when there is no checklist to come back to." },
    { slug: "onboarding-checklist", title: "Onboarding Checklist", note: "A checklist with calls to action and how-tos, when steps happen on other pages." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Screen readers meet the resting list as a region carrying the checklist's title, and every row ends with a hidden \", done\" or \", to do\", so the check mark is never the only signal. The hint is a dialog titled after the task but with aria-modal off: Tab and the pointer still reach the rest of the app, including the framed control.",
        "Starting, continuing or jumping to a step moves focus to the tooltip's Next; skipping and finishing bring it back to the card's main button; minimising lands on the pill and opening the pill on the card. While Done shows, focus waits on the tooltip, never on the page. Escape skips from anywhere inside the app; ArrowLeft and ArrowRight move through the steps from inside the tooltip (swapped in right-to-left layouts).",
      ],
    },
    {
      title: "Placement",
      paragraphs: [
        "Render it as the last child of the element that holds your targets, and give that element position: relative (and overflow: hidden, so the dim stays inside). On an app under 640px wide it starts as the pill; pass defaultMinimized={false} to show the card anyway, and leave room in that corner if you do. A step whose target is missing shows its tooltip in the corner.",
      ],
    },
  ],
  whenToUse: [
    "Getting a new account to its first useful result, when each task is done with a button already on screen.",
    "Leaving the remaining tasks in reach for days, with the guided version there whenever someone wants it.",
  ],
  whenNotToUse: [
    "Showing someone around once, in order, with nothing to tick off: [Tour](/docs/tour) is lighter.",
    "Tasks done on other pages or through forms: use [Onboarding Checklist](/docs/onboarding-checklist).",
  ],
};

export default meta;
