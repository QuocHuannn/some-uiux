import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "step-back",
  title: "Step Back",
  description:
    "A window onto one screen of an app that can step back until every screen is in view, hung on a wall in rows, each as long as it really is. Press one and the camera walks up to it. The screens are live, not pictures: a ticked box stays ticked and each keeps its scroll position. Pressing or Escape on the way turns the camera round from where it is.",
  section: "Components",
  category: "Navigation",
  usedFor: ["Moving between the few main screens of an app", "A prototype or a guide where people should see how the pages fit together", "A trip, a course or a story told in 2 to 12 parts"],
  examples: [
    { title: "Step Back", controls: [], registry: ["step-back"] },
    { title: "On a phone", controls: [], registry: ["step-back"] },
    { title: "Driven from outside", controls: ["Screens", "2 5 12"], registry: ["step-back"] },
  ],
  registry: ["step-back"],
  props: [
    {
      title: "StepBack",
      rows: [
        { name: "screens", type: "{ id, label, content }[]", description: "In reading order, made for 2 to 12. label is shown over the screen from afar and names it for screen readers." },
        { name: "value / defaultValue", type: "string", default: "the first", description: "The id of the screen you stand in. A new value while up close shows that screen at once." },
        { name: "onValueChange", type: "(id) => void", description: "Another screen was picked. Before onOpenChange." },
        { name: "open / defaultOpen", type: "boolean", default: "false", description: "True while every screen is in view." },
        { name: "onOpenChange", type: "(open) => void", description: "Asked to step back or to walk up to a screen." },
        { name: "label", type: "string", default: '"All screens"', description: "Names the list of screens, and StepBackButton." },
        { name: "hereLabel", type: "string", default: '"You are here"', description: "Read after the name of the screen you came from, which also has a dot." },
        { name: "className, ...div props", type: "HTMLAttributes<HTMLDivElement>", description: "On the window. It is 36rem high; give it another height here." },
      ],
    },
    {
      title: "StepBackButton and useStepBack",
      rows: [
        { name: "StepBackButton", type: "button props", description: "Steps back. Put it in the header of your screens. Four small squares unless it has children." },
        { name: "useStepBack()", type: "{ open, value, label, stepBack, enter }", description: "For controls of your own inside a screen. enter(id) walks up to a screen; with no id it goes back to the current one." },
      ],
    },
  ],
  handles: [
    "Tries every number of columns and hangs the screens as large as they fit, in rows and in reading order",
    "Shows more of a long page than its window does, starting from where it is scrolled to, so the place you were reading is the place you see from afar",
    "Moves one camera on a spring, so stepping back halfway through walking up, or the other way round, never jumps",
    "Keeps names, buttons and focus rings unscaled over the wall, so they stay sharp and the same size with 2 screens or 12",
    "Uses no transform up close, so fixed and sticky parts of a screen behave as usual, and paints only the screen you are in",
    "Hangs the screens again when the window changes size, a screen is added or removed, or what one shows grows or shrinks",
  ],
  states: [
    { state: "Up close", moves: "Nothing; the screen scrolls as usual", timing: "none" },
    { state: "Stepping back", moves: "The camera pulls away; corners round off; the names come in at the end", timing: "a spring, about 700ms" },
    { state: "Walking up", moves: "The same, the other way", timing: "a spring, about 700ms" },
    { state: "Pointing at a screen", moves: "Its edge darkens", timing: "150ms" },
    { state: "Reduced motion", moves: "The camera cuts from one place to the other", timing: "instant" },
  ],
  worksWith: [
    { slug: "semantic-zoom", title: "Semantic Zoom", note: "For one place with levels inside it, rather than separate screens." },
    { slug: "window-chrome", title: "Window Chrome", note: "A frame to put around it on a marketing page." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "From afar every screen is inert and stands behind a button with its name; the one you came from has aria-current. Up close the other screens are inert and not painted.",
        "Escape steps back, and from afar goes back in to the screen you came from. Arrow keys move between screens by where they hang, Home and End go to the first and last, Enter or Space walks up. An Escape that a dialog or a field inside a screen has used is left alone.",
        "Stepping back moves focus to the button of the screen you left. Walking up moves it to the control that had it there last, else to the screen itself.",
      ],
    },
  ],
  whenToUse: ["A handful of screens that people move between often and can tell apart by their look."],
  whenNotToUse: ["More than about a dozen screens, or screens that all look alike: use a list, or [Command Menu](/docs/command-menu).", "Screens with heavy maps, video or canvases: all of them are mounted at once."],
};

export default meta;
