import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "mood-slider",
  title: "Mood Slider",
  description:
    "How was it, answered with one face instead of five. Pull its smile up or down, or slide along the track, until it looks the way you feel; the word for it changes along the way. A real range input underneath, and nothing chosen until you choose.",
  section: "Components",
  category: "Forms",
  usedFor: ["A check-in after a day, a lesson or a stay", "A diary entry", "One friendly question at the end of something"],
  examples: [
    { title: "Mood Slider", controls: [], registry: ["mood-slider"] },
    { title: "Nothing chosen yet", controls: [], registry: ["mood-slider"] },
    { title: "A week at a glance", controls: ["Day"], registry: ["mood-slider"] },
  ],
  registry: ["mood-slider"],
  props: [
    {
      title: "MoodSlider",
      rows: [
        { name: "label / hideLabel", type: "ReactNode / boolean", default: "required / false", description: "The question, on screen or for screen readers only." },
        { name: "moods", type: "string[]", default: "\"Rough\" to \"Great\"", description: "A word for every step, lowest first. Three to seven work well." },
        { name: "value / defaultValue / onValueChange", type: "number | null / number | null / (step) => void", default: "- / null / -", description: "The chosen step, from 0. Told once per answer, when the smile is let go." },
        { name: "prompt / unsetText", type: "string / string", default: "\"Pull the smile until it fits\" / \"Not answered\"", description: "In place of the word, and what is read out, until something is chosen." },
        { name: "size", type: "number", default: "148", description: "The face in px." },
        { name: "name / disabled / className", type: "string / boolean / string", description: "Sends the step with a form, and nothing while nothing is chosen. A form that is reset brings the first answer back." },
        { name: "--su-mood-low / -mid / -high", type: "CSS variables", default: "blue / peach / yellow", description: "The colours the face passes through. Its features are drawn in dark brown, so keep them light." },
      ],
    },
  ],
  handles: [
    "Until someone answers, the face is grey and the answer empty: a face already smiling would answer for them.",
    "Let go between two steps and it settles on the nearer one. Escape puts it back, and a mere tap on the face answers nothing.",
    "No red and no green. A bad day is not an error.",
    "On a phone only the smile and the track take the finger; the rest of the face scrolls the page.",
  ],
  states: [
    { state: "Pulling", moves: "Mouth, eyes, brows, colour and tilt follow the hand", timing: "with the hand" },
    { state: "Letting go", moves: "The face springs to the nearest step and blinks", timing: "about 450ms" },
    { state: "Another word", moves: "It settles into place", timing: "180ms" },
    { state: "Reduced motion", moves: "Follows the hand; everything else changes at once, no blink", timing: "0ms" },
  ],
  worksWith: [
    { slug: "score-survey", title: "Score Survey", note: "When the answer has to be a number, with a reason." },
    { slug: "rating", title: "Rating", note: "Stars, for reviews that others read." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["A native range input carries the question and reads out the word for each step. The first key takes the middle, so it can be chosen like any other step."] },
  ],
  whenToUse: ["The question is how someone feels, and a few steps are enough."],
  whenNotToUse: ["Results are compared over time or between teams: use [Score Survey](/docs/score-survey).", "A complaint or a serious subject: ask in plain words."],
};

export default meta;
