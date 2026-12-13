import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "feature-split",
  title: "Feature Split",
  description: "Rows of text beside a picture or a live component, alternating sides. Each row can add a checklist, a stat and a link. On phones the media sits under the text.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [],
  examples: [
    {
      title: "Feature Split",
      controls: [],
      registry: [
        "feature-split"
      ],
    }
  ],
  registry: [
    "feature-split"
  ],
  props: [
    {
      rows: [
        {
          name: "rows",
          type: "FeatureRow[]",
          description: "{ eyebrow?, title, text, checklist?, stat?: { value, label }, link?, media }. Titles key the list."
        },
        {
          name: "media",
          type: "ReactNode | MediaFrameProps",
          description: "Live content, or { src, srcDark?, alt, aspect?, video? } in a lazy, fixed-aspect frame. A video loads only when someone presses Play."
        },
        {
          name: "start",
          type: "\"left\" | \"right\"",
          default: "\"right\"",
          description: "The side of the first row's media; the rest alternate."
        },
        {
          name: "spacing",
          type: "\"default\" | \"tight\"",
          default: "\"default\"",
          description: "Section padding: 64 / 96px (phone / desktop), or 40 / 56px inside a page or a frame."
        },
        {
          name: "eyebrow / title / lead",
          type: "ReactNode",
          description: "An optional section heading above the rows."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Two to four key features, each with its own screenshot, video or live demo.",
    "Pages that back a claim with a checklist or one number per feature."
  ],
  whenNotToUse: [
    "Many small features: a grid reads faster: use [Feature Grid](/docs/feature-grid)."
  ]
};

export default meta;
