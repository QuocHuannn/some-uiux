import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ribbon-button",
  title: "Ribbon Button",
  description: "The button of a last step, tied up with a bow. Take either end and pull: the loops slip through the knot until it opens, the ribbon comes away in your hand and the work runs. Press it, or use Enter, and it unties itself. If the work fails the bow ties itself again and the reason stands under it.",
  section: "Components",
  category: "Actions",
  usedFor: ["Sending a gift, a card or an invitation", "Publishing, opening or handing over something that was prepared", "The last step of a setup that is worth a moment"],
  examples: [
    { title: "Ribbon Button", controls: ["The shop", "Tie it again"], registry: ["ribbon-button"] },
    { title: "Refused until everything is ready", controls: [], registry: ["ribbon-button", "checkbox"] },
    { title: "States and colours", controls: [], registry: ["ribbon-button"] },
  ],
  registry: ["ribbon-button"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "What it does, beside the bow. A long label is set smaller and gets up to three lines." },
        { name: "onFinish", type: "() => unknown", description: "Runs once the knot is open. A promise keeps the button working. Return false or a reason to refuse; throwing refuses too." },
        { name: "status", type: '"idle" | "working" | "done" | "error"', description: "Controlled state. `onFinish` then only tells you it was untied; leave the status as it is to refuse, and the bow ties itself again, once a promise you return has settled." },
        { name: "defaultStatus", type: "same", default: '"idle"', description: "First state when not controlled." },
        { name: "onStatusChange", type: "(status) => void", description: "Each state the button goes through by itself." },
        { name: "workingLabel / doneLabel", type: "ReactNode", default: '"Working" / "Done"', description: "On the button while it works, and after." },
        { name: "error", type: "string", default: '"That did not work. Try again."', description: "Under the button when it failed without a reason of its own." },
        { name: "hint", type: "ReactNode", description: "Under the button while there is nothing to report. Its room is always kept: the ends of the ribbon hang there." },
        { name: "ribbonColor", type: "string", default: "var(--chart-1)", description: "Any CSS colour. Its darker back is worked out from it." },
        { name: "disabled / className", type: "boolean / string", description: "`className` goes on the whole; it is as wide as its parent, up to 340px." },
      ],
    },
  ],
  handles: [
    "Both ends can be pulled, in any direction. The ribbon hangs slack until it is taut, then every pixel takes ribbon out of the loops, faster on the side you pull. After 88 px the knot gives",
    "Once open the ribbon is loose: it stays in your hand until you let go, then falls and turns over",
    "Let go before that and it springs back with the bow nodding. Escape, a cancelled touch or a lost window does the same and runs nothing",
    "Pressing takes about half a second to untie; Escape in that time calls it off, and so does `disabled`. A key held down counts once",
    "Work that fails draws the ink back under the knot and ties the bow again, so the next try looks like the first",
    "Nothing moves by itself: it nods once when a mouse comes over it, and there is no loop at rest or off screen",
  ],
  states: [
    { state: "Tied", moves: "One nod as the pointer arrives", timing: "About 600 ms" },
    { state: "Pulling", moves: "The end stays under the finger, the loops get smaller", timing: "1:1" },
    { state: "Pressed", moves: "One end is pulled for you", timing: "440 ms" },
    { state: "Open", moves: "Ink runs out from under the knot, the ribbon falls and fades", timing: "460 ms, 700 ms" },
    { state: "Working, then done", moves: "A spinner, then a drawn check", timing: "Until onFinish settles" },
    { state: "Failed", moves: "The ink draws back, the loops fill again", timing: "About 600 ms" },
    { state: "Reduced motion", moves: "A press opens it at once: no ribbon, no sweep. An end still follows the hand", timing: "-" },
  ],
  worksWith: [
    { slug: "slide-to-run", title: "Slide to Run", note: "The sober way to ask for a deliberate gesture." },
    { slug: "arming-switch", title: "Arming Switch", note: "For something dangerous: lift the cover first." },
    { slug: "confetti", title: "Confetti", note: "From onStatusChange, for something really worth it." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is one plain button. The bow is decoration for assistive tech: Enter, Space and a click do the same as pulling an end.",
        "While it works it says busy and takes no second press; working, done and the reason it failed are announced politely. The button is never disabled or replaced on the way, so it keeps the focus.",
      ],
    },
  ],
  whenToUse: ["Something nice that happens once, at the end of some steps."],
  whenNotToUse: ["Buttons pressed every day.", "Anything that destroys or costs a lot: use [Slide to Run](/docs/slide-to-run) or [Arming Switch](/docs/arming-switch).", "Next to a second equal button: a bow says this one is the end."],
};

export default meta;
