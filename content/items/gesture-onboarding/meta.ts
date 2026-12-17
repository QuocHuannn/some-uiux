import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "gesture-onboarding",
  title: "Gesture Onboarding",
  description:
    "A first-run tour that teaches touch gestures by making people perform them. Every step shows a tiny piece of app on a stage, a delivery list, a chat, a to-do list or a notes grid, while a touch dot acts out the gesture over and over. Doing it for real finishes the step and the scene reacts: the list syncs, a thumbs up pops, the task slides away, the note opens in a preview.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["First launch of a touch-first app whose gestures nobody would discover alone", "Introducing a fresh gesture in an update, with a safe sandbox to try it", "A help screen people can reopen from settings"],
  examples: [{ title: "Gesture Onboarding", controls: ["Auto-advance", "On Off", "Pause hints"], registry: ["gesture-onboarding", "segmented-control"] }],
  registry: ["gesture-onboarding"],
  props: [
    {
      rows: [
        { name: "steps", type: "GestureStep[]", default: "DEFAULT_GESTURE_STEPS", description: "Ordered steps: { id, gesture: \"pull\" | \"double-tap\" | \"swipe\" | \"hold\", label, title, description, prompt, success, keys }. keys explains the keyboard route and is read out with the practice area. Three to five steps feel right." },
        { name: "defaultStep", type: "number", default: "0", description: "Index of the step shown first." },
        { name: "autoAdvance", type: "boolean", default: "true", description: "After a success, slide on by itself 1.5 s later. Moving manually in that window cancels it." },
        { name: "hintSpeed", type: "number", default: "1", description: "Pace of the touch-dot demonstration; at 0 the dot freezes mid-gesture." },
        { name: "paused", type: "boolean", default: "false", description: "Freezes every demonstration mid-gesture; real gestures keep working." },
        { name: "labels", type: "Partial<GestureOnboardingLabels>", description: "Words on screen: skip, back, next, finish, again, doneTitle and doneLine(tried, total)." },
        { name: "label", type: "string", default: "\"Gesture tour\"", description: "Name of the carousel for assistive technology." },
        { name: "onStepComplete", type: "(step: GestureStep, index: number) => void", description: "Runs one time per step, at the moment its gesture succeeds. Save it so the tour is not shown again." },
        { name: "onComplete", type: "() => void", description: "Runs when the closing summary appears, after the final step or after Skip tour." },
        { name: "className / style", type: "-", description: "On the root card." },
      ],
    },
  ],
  handles: [
    "Drives each demonstration from the clock alone, looping without a seam: the dot appears, presses, acts out the move while the target follows, lets go and disappears before the target comes to rest",
    "Gives the scene to the person's finger as soon as they touch it, and restarts the demonstration 2.5 s after they stop",
    "Reacts like the real thing: the delivery list stretches elastically and syncs a new row in; a thumbs up pops where you tapped; the task tracks your finger and leaves at your release speed while the rows below close up; the note sinks as a ring fills, then rises into a preview",
    "Glides between steps on a single spring with no overshoot and a hint of depth on the neighbours, so quick Next taps never wobble",
    "Animates a scene only while its step is showing on screen in a visible tab, and idles when nothing moves",
  ],
  states: [
    { state: "Demonstration", moves: "Touch dot acts out the gesture on the scene", timing: "2.8s loop" },
    { state: "Gesture done", moves: "Scene reacts; the prompt becomes a tick and the success line", timing: "spring" },
    { state: "Auto-advance", moves: "Slides on to the following step", timing: "1.5s after success" },
    { state: "Summary", moves: "Every step marked Tried or Skipped; Start over resets", timing: "spring" },
    { state: "Reduced motion", moves: "Demonstrations hold one pose; results appear immediately; steps switch without gliding", timing: "instant" },
  ],
  worksWith: [
    { slug: "tour", title: "Tour", note: "Highlights controls inside your actual app." },
    { slug: "onboarding-checklist", title: "Onboarding Checklist", note: "For setup tasks instead of gestures." },
    { slug: "swipe-actions", title: "Swipe Actions", note: "A production swipe row the tour could teach." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The outer section carries aria-roledescription carousel. Steps are groups described as slides and named like \"2 of 4: Double tap\"; only the visible one is interactive, the rest are inert. The progress bar is a tablist driven by arrows, Home and End, and a finished step's tab adds \", done\" to its name.",
        "In every step the practice area is a focusable button whose description holds the instruction and the keyboard route: Down arrow, Enter or Space syncs the list; two presses of Enter or Space send the thumbs up; Right arrow, Enter or Space ticks the task off; holding Enter or Space fills the ring and Escape closes the preview. A polite live region reads step changes, successes and the summary. Success is shown by a tick, a new line of text and a tick in the progress bar, never by colour only.",
        "When the tour slides on by itself with focus inside the step, focus lands on the next practice area or on the summary heading; Skip tour also sends focus to that heading. The touch dot, ripples, ring and thumbs-up pops are hidden from assistive technology.",
      ],
    },
    {
      title: "Touch",
      paragraphs: ["The delivery list keeps the drag to itself, so pulling it leaves the page where it is; the task row lets vertical scrolling through (pan-y); the chat bubble disables double-tap zoom; the note suppresses the long-press menu. Everything on the stages is sample data and nothing happens for real."],
    },
  ],
  whenToUse: ["Teaching three to five gestures that stay hidden in a touch-first product, each tied to something people will need soon."],
  whenNotToUse: [
    "Highlighting controls inside your own app: use [Tour](/docs/tour).",
    "Desktop apps driven by a mouse, where every action already has a button: show those buttons.",
  ],
};

export default meta;
