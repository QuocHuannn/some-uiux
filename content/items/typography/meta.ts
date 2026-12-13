import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "typography",
  title: "Typography",
  description: "The type scale as the components use it: every size, weight, line height and tracking class, counted from the component files, with specimens.",
  section: "Docs",
  category: "",
  usedFor: ["Type scale", "Font sizes and weights"],
  examples: [],
  registry: [],
  props: [],
  handles: [],
  states: [],
  worksWith: [],
  notes: [
    {
      title: "Fonts",
      paragraphs: [
        "One system font stack for text and one for code. some-uiux sets neither on its own: it inherits your page font, and `font-mono` is Tailwind’s, so setting `--font-sans` and `--font-mono` in your theme restyles everything. The stacks below are what this site uses."
      ]
    },
    {
      title: "The scale",
      paragraphs: [
        "Components set sizes with arbitrary values such as `text-[13px]`, not a named scale. These are the sizes used 10 or more times across the component files, in order. The weight and line height shown are the ones each size is most often paired with, and the specimen renders at exactly those values.",
        "Sentence Numbers Code",
        "22 rows22 rows",
        "Compact Default Roomy",
        "Columns"
      ]
    },
    {
      title: "Rare sizes",
      paragraphs: [
        "Sizes used fewer than 10 times. Most are a half pixel away from a step above."
      ]
    },
    {
      title: "Tailwind steps",
      paragraphs: [
        "A few components use Tailwind’s named sizes. Each one lands on a size the arbitrary values already cover."
      ]
    },
    {
      title: "Line height and tracking",
      paragraphs: [
        "Line height is set with Tailwind’s numeric and named classes, tracking mostly with `tracking-tight` and em values. These are the most used."
      ]
    },
    {
      title: "Where it is ad hoc",
      paragraphs: [
        "Related: [Color](/docs/color) for the colour tokens and [Theming](/docs/theming) for dark mode."
      ]
    }
  ],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
