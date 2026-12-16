import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "onboarding-illustration",
  title: "Onboarding Illustration",
  description:
    "A small welcome card for someone's first minutes in a product: a line drawing on top, then a step count, a title and one sentence. Moving to the next step does not swap the picture, it reshapes it: the same nine rounded shapes glide on soft springs from a week grid into a group of people and then an app window. Dots jump to any step, Back and Next sit underneath, the arrow keys work from anywhere in the card, and the last step turns Next into a finish button that can wait on your request.",
  section: "Blocks",
  category: "Account & Settings",
  usedFor: ["A first-run welcome dialog", "Explaining three or four ideas before the first screen", "Introducing a new workspace or team area", "A what's-possible card after sign-up"],
  examples: [
    { title: "Onboarding Illustration", controls: [], registry: ["onboarding-illustration"] },
    { title: "Your own steps", controls: [], registry: ["onboarding-illustration"] },
    { title: "Edge cases", controls: ["Case", "Long text One step"], registry: ["onboarding-illustration", "segmented-control"] },
  ],
  registry: ["onboarding-illustration"],
  props: [
    {
      rows: [
        { name: "steps", type: "OnboardingIllustrationStep[]", default: "three sample steps", description: "{ id, scene, mark?, title, description, label }. scene is \"workspace\", \"collect\", \"people\" or \"plan\", or your own list of up to nine SceneShape boxes; label says what the picture shows for screen readers." },
        { name: "step / defaultStep / onStepChange", type: "number", default: "0", description: "The step shown, 0-based. Out-of-range values are clamped, also when the list gets shorter." },
        { name: "onFinish", type: "() => void | Promise<void>", description: "The last step's button. A promise shows a spinner and a rejection shows its message under the buttons. Left out, the finish is simulated and says so." },
        { name: "onSkip", type: "() => void", description: "Shows Skip in the corner of the picture while there are steps left." },
        { name: "finishLabel", type: "string", default: '"Start now"', description: "Label of the last step's button." },
        { name: "aria-label", type: "string", default: '"Getting started"', description: "Accessible name of the card, a labelled section." },
        { name: "className", type: "string", description: "Applied to the card, which is at most 420px wide." },
      ],
    },
    {
      title: "Scenes",
      rows: [
        { name: "SceneShape", type: "{ x, y, w, h, r, o?, a? }", description: "One rounded rectangle in a 240 × 140 box: position, size, corner radius, opacity (default 1) and how much accent fills it (default 0). Circles and bars are rectangles too." },
        { name: "mark", type: "{ d }", description: "A small glyph over the scene (an add sign, a tick) as a path in the same box. It fades in after the shapes arrive instead of morphing." },
        { name: "ONBOARDING_SCENES", type: "Record<OnboardingSceneId, { shapes, mark? }>", description: "The four built-in scenes, to reuse or adjust." },
      ],
    },
  ],
  handles: [
    "Morphs one picture into the next: every box, corner radius, opacity and accent fill follows its own spring, written straight to the SVG without re-rendering",
    "Pads scenes with fewer shapes, so extra ones grow out of the centre and unused ones shrink into it",
    "Leans the picture a few pixels toward a hovering mouse, and never on touch or with reduced motion",
    "Keeps Back's space on the first step so nothing shifts, and hands its focus to Next before it hides",
    "Turns Next into the finish button in place, so focus stays on it, and shows a spinner or an error while your request runs",
    "Pauses the morph with the tab and caps each frame step, so a hidden tab never makes the shapes jump",
  ],
  states: [
    { state: "Next or Back", moves: "Every shape glides to its new box and colour; the title and sentence settle with a 4px rise", timing: "about 500ms on a soft spring; 180ms text" },
    { state: "Glyph", moves: "The add sign or tick fades in once the shapes are close", timing: "180ms after 280ms" },
    { state: "Mouse hover", moves: "The picture leans up to 4px toward the pointer", timing: "same spring" },
    { state: "Finishing", moves: "The button shows a spinner; the result or error appears below", timing: "while the promise runs" },
    { state: "Reduced motion", moves: "Each scene appears at once; no lean, no glyph fade", timing: "0ms" },
  ],
  worksWith: [
    { slug: "onboarding-steps", title: "Onboarding Steps", note: "The checklist of setup tasks people work through after this welcome." },
    { slug: "dialog", title: "Dialog", note: "Put the card in a dialog for a first-run welcome over the app." },
    { slug: "onboarding-survey", title: "Onboarding Survey", note: "Asks a few questions right after, to shape the first screen." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The picture is an image named by the step's label. The step count, title and sentence sit in a polite live region, so each change is read out. Dots are buttons named after their step, with aria-current on the one shown. Left and Right arrows move between steps whenever focus is inside the card, outside text fields.",
      ],
    },
    {
      title: "Drawing your own scene",
      paragraphs: [
        "Think in nine rounded boxes on a 240 × 140 grid. Keep one big shape in roughly the same place across scenes so the eye has an anchor, give the important shape a = 1 for the accent fill, and leave out what a scene does not need: missing slots fold into the centre.",
      ],
    },
  ],
  whenToUse: [
    "A short welcome of three or four steps, each with a simple idea that a picture helps carry.",
    "First-run dialogs in a workspace, notes or planning product.",
  ],
  whenNotToUse: [
    "Tasks people complete over days, with progress kept: use [Onboarding Steps](/docs/onboarding-steps) or [Onboarding Checklist](/docs/onboarding-checklist).",
    "Questions that shape the workspace: use [Onboarding Survey](/docs/onboarding-survey).",
    "Pointing at parts of the real interface: use [Tour](/docs/tour).",
  ],
};

export default meta;
