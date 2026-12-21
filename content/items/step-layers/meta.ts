import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "step-layers",
  title: "Step Layers",
  description:
    "Steps drawn as an isometric stack of plates beside a numbered list. The active step's plate lifts out of the stack, takes an accent tint and shows its name; the list marks it as the current step and opens its note. Pick a step in the list or click its plate, and walk the list with the arrow keys. Best when the steps really are layers: parts of a build, levels of a system, boxes in a stack.",
  section: "Components",
  category: "Navigation",
  usedFor: [
    "Explaining the layers of a product or an architecture, one at a time",
    "A short assembly or setup guide whose parts stack on each other",
    "A landing-page section that walks through three to five tiers",
  ],
  examples: [{ title: "Step Layers", controls: [], registry: ["step-layers", "button"] }],
  registry: ["step-layers"],
  props: [
    {
      rows: [
        { name: "steps", type: "{ id, label, description?, mark? }[]", description: "Two to five steps; the first is the top plate. Extra steps are ignored. mark is a 16px glyph printed on the plate (the step number when left out)." },
        { name: "index / defaultIndex", type: "number", default: "0", description: "The active step, controlled or uncontrolled. Clamped to the steps there are." },
        { name: "onIndexChange", type: "(index: number) => void", description: "Called when the list, a plate or the keyboard picks another step." },
        { name: "label", type: "string", default: '"Steps"', description: "Accessible name of the list." },
        { name: "className", type: "string", description: "Class of the outer grid." },
      ],
    },
  ],
  handles: [
    "The list is an ordered list of buttons with aria-current=\"step\" on the active one and a single tab stop; arrows, Home and End move the step and the focus together. Left and Right follow the reading direction, so in RTL Left moves forward.",
    "The active step's note is linked with aria-describedby and folds open on the kit fold, so the list never jumps.",
    "The stack is a picture of the list (aria-hidden): plates are clickable for pointer users, and nothing in it takes focus.",
    "Plates are real 3D-turned boxes (rotateX 54.7°, rotateZ 45°) with two slabs underneath for thickness, so the lift reads as depth at any theme.",
    "A controlled index from outside (the example's Next button) lifts the plate and opens the note the same way a click does.",
    "Two columns from 640px, stacked on a phone; the stack is 280px wide and never scrolls sideways at 390px.",
  ],
  states: [
    { state: "Active step", moves: "Plate lifts 10px and grows 2.5%; tint fades in", timing: "370ms ease-out" },
    { state: "Step change", moves: "Old plate settles, new plate lifts; note folds", timing: "370ms; --su-dur-glide fold" },
    { state: "Reduced motion", moves: "Plates and notes switch at once; tint and lift stay", timing: "0ms" },
  ],
  worksWith: [
    { slug: "stepper", title: "Stepper", note: "Use Stepper for a form wizard with validation between steps." },
    { slug: "isometric-grid", title: "Isometric Grid", note: "The same 30° geometry as a background." },
  ],
  notes: [
    {
      title: "Style",
      paragraphs: [
        "An expressive explainer, not a wizard. The plates hold one word each; the explanation lives in the list. For a process people must complete, use Stepper.",
      ],
    },
  ],
  whenToUse: ["Three to five layers or tiers explained one at a time, where the stacking itself carries meaning."],
  whenNotToUse: [
    "Dense data UI or long processes: more than five steps do not fit the stack.",
    "Form wizards that validate and submit: use Stepper or a flow.",
    "Steps with no order in space: a plain list or tabs reads faster.",
  ],
};

export default meta;
