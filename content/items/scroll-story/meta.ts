import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "scroll-story",
  title: "Scroll Story",
  description:
    "A features section that reads like a short walkthrough. The text for each step scrolls by while a product card stays put, and the card is scrubbed by the scroll instead of being swapped: in the sample editor the waveform grows as the upload runs, the transcript fills in behind a moving playhead, and filler words get struck out as their slice of audio fades and the running time ticks down. Pass your own card and drive it from three or more CSS custom properties.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Walking a visitor through a product in three to five steps", "A feature whose value is a process you can watch", "Replacing a carousel of screenshots on a product page"],
  examples: [
    { title: "Scroll Story", controls: [], registry: ["scroll-story"] },
    { title: "Your own card", controls: ["onStepChange"], registry: ["scroll-story"] },
  ],
  registry: ["scroll-story"],
  props: [
    {
      rows: [
        { name: "steps", type: "ScrollStoryStep[]", default: "SAMPLE_STEPS", description: "{ id, label, title, body } per step. label is the short name next to the counter." },
        {
          name: "renderProduct",
          type: "(step) => ReactNode",
          default: "the interview editor, for the sample",
          description:
            "Your card. It gets the current step index, and its styles can read --su-s0, --su-s1, … (one per step, 0 to 1 as that step plays) in calc(), so it animates without re-rendering. Your own steps without a card read as text alone.",
        },
        {
          name: "frameText",
          type: "(progress) => Record<string, string>",
          description: 'Text that changes every frame (a percentage, a clock). Return { key: text } and put data-su-text="key" on the element; progress runs from 0 to the number of steps.',
        },
        { name: "label", type: "string", default: '"Interview editor walkthrough"', description: 'Name of the section for screen readers; the scroll box adds ", scroll to read".' },
        { name: "onStepChange", type: "(index) => void", description: "Fires when the step being read changes." },
        { name: "SAMPLE_STEPS", type: "ScrollStoryStep[]", description: "Upload, transcript and trim for the sample editor." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of steps or renderProduct is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Each step plays over the first 72% of its scroll and then holds, so a reader who stops mid-paragraph sees a finished picture",
    "Scroll position goes through a spring before it reaches the card, so wheel notches and flicks ease and a change of direction keeps momentum",
    "Per frame only CSS custom properties and a couple of text nodes are written; React renders when the step changes",
    "Wide containers (768px and up) put the text on the left and the card in a fixed right column; narrower ones pin the card at the top and run the text beneath it",
    "The up and down buttons jump a step back or forward and stay focusable at either end",
  ],
  states: [
    { state: "Upload", moves: "Bars grow from left to right while the percentage climbs", timing: "scrubbed by scroll" },
    { state: "Transcript", moves: "Lines fade up one after another as a playhead crosses the waveform", timing: "scrubbed by scroll" },
    { state: "Trim", moves: "Filler words are struck through in turn, their bars fade to red and the running time counts down", timing: "scrubbed by scroll" },
    { state: "Step change", moves: "The step's text brightens, the others dim; the counter and its bar update", timing: "280ms fade" },
    { state: "Reduced motion", moves: "Each step appears finished as soon as you reach it; no spring and no in-between frames", timing: "instant" },
  ],
  worksWith: [
    { slug: "phone-scroll-story", title: "Phone Scroll Story", note: "The same idea inside a phone, with whole screens swapped per scene." },
    { slug: "zoom-into-ui", title: "Zoom Into UI", note: "A drill-down into one screen instead of a sequence." },
    { slug: "feature-grid", title: "Feature Grid", note: "The rest of the features, without the walkthrough." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        'The scroll box takes focus and is named, so the keyboard can move it. The card is decorative (aria-hidden); the step text carries the content, and the step being read has aria-current="step". A step change is read once from a polite region with its number and title.',
        "The up and down buttons are named Previous step and Next step and use aria-disabled at the ends, so focus is never dropped.",
      ],
    },
  ],
  whenToUse: ["Explaining a product as a short sequence the visitor controls.", "A process that is more convincing when you watch it happen."],
  whenNotToUse: ["One before-and-after comparison: a single image or a slider says it faster.", "Steps inside a phone app: use [Phone Scroll Story](/docs/phone-scroll-story)."],
};

export default meta;
