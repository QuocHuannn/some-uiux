import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "color-brush",
  title: "Colour Brush",
  description:
    "A photo printed in black and white with its colours waiting underneath. Move the brush over it and they come back in ragged, dry-brush strokes that stay where you painted. Paint with the mouse, a finger or the arrow keys; past a share you choose, the rest washes in by itself. Show all and Start over do the same without painting.",
  section: "Components",
  category: "Effects",
  usedFor: ["A teaser for a collection, a finish or a place that is about to open", "A museum or local history page with a coloured archive photo", "A small game on a children's or event site"],
  examples: [
    { title: "Colour Brush", controls: [], registry: ["color-brush"] },
    { title: "Something to find", controls: [], registry: ["color-brush"] },
  ],
  registry: ["color-brush"],
  props: [
    {
      rows: [
        { name: "src / alt / width / height", type: "string / string / number / number", default: "required", description: "The colour photo. The black and white print is made from it, so one file is enough." },
        { name: "brush", type: "number", default: "0.13", description: "Radius of the brush as a share of the shorter side, 0.04 to 0.4." },
        { name: "paintOn", type: '"move" | "press"', default: '"move"', description: "move: the mouse paints as it passes over. press: only while its button is held. A finger always paints by dragging." },
        { name: "finishAt", type: "number", default: "0.8", description: "Once this share is painted the rest washes in. 1 leaves it to the hand." },
        { name: "onProgress / onComplete", type: "(share) => void / () => void", description: "The painted share, 0 to 1, a percent at a time (0 again after Start over); and the moment all of it is back." },
        { name: "controls", type: "boolean", default: "true", description: "The line under the photo with the share, Start over and Show all. If you turn it off, offer another way to see the whole photo." },
        { name: "frameClassName / className", type: "string", description: "The photo's frame (default: the photo's own shape) and the root." },
      ],
    },
  ],
  handles: [
    "Paints with a brush of loose hairs turned a little at every dab, so strokes have a dry, uneven edge.",
    "Keeps what was painted when the frame changes size.",
    "Counts the painted share on a small grid and never reads pixels back, so a photo from another origin works.",
    "Lets a finger scroll the page up and down over the photo; a sideways start paints, and then goes anywhere.",
    "Draws only on frames where something was painted, and nothing at rest.",
  ],
  states: [
    { state: "Painting", moves: "Colour appears under the brush", timing: "instant" },
    { state: "Show all, or past finishAt", moves: "Colour washes out from the last stroke", timing: "900ms" },
    { state: "Start over", moves: "The colour fades to the print", timing: "slow (280ms)" },
    { state: "Reduced motion", moves: "Painting is the same; Show all and Start over are instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "compare-slider", title: "Compare Slider", note: "The same photo in two treatments, with a clean edge." },
    { slug: "confetti", title: "Confetti", note: "For the moment onComplete fires." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The photo takes focus: arrow keys paint, Shift with an arrow moves the brush without painting, Space dabs once. Show all is the same result in one press. The photo keeps its alt text from the start, so nothing is hidden from a screen reader, and progress is read out at each quarter.",
      ],
    },
  ],
  whenToUse: ["One picture whose colour is worth a small wait."],
  whenNotToUse: ["Photos people need to judge or buy from at once: show them in colour.", "Hiding text or answers: use [Spoiler Dust](/docs/spoiler-dust)."],
};

export default meta;
