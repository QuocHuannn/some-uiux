import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "vector-search",
  title: "Vector Search",
  description: "How retrieval works, on an isometric slab. Pages drop onto it and fold into points that gather by topic, nearby points are linked into an index, a question is lowered into the same space, and a walk over the links finds its nearest pages, ranked by similarity. The data is this site's own docs.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: [],
  examples: [
    {
      title: "Vector Search",
      controls: [
        "Stage",
        "Embed Index Query Rank",
        "Autoplay"
      ],
      registry: [
        "vector-search"
      ],
    }
  ],
  registry: [
    "vector-search"
  ],
  props: [
    {
      rows: [
        {
          name: "docs",
          type: "{ id, title, group, pos: [x, y, z], vec? }[]",
          default: "24 pages of these docs",
          description: "The default is real data: these docs' pages placed from their embeddings (bge-small-en-v1.5, 384d), with hits scored by cosine similarity. Points on the slab: x and z about -1 to 1 (a 2D projection of your vectors), y 0. vec (a short summary of the vector, -1 to 1) draws the inspector's strip."
        },
        {
          name: "groups",
          type: "{ id, label }[]",
          default: "Agents, Forms, Backgrounds, Page blocks",
          description: "Topic labels, placed above each cluster so they never overlap."
        },
        {
          name: "edges",
          type: "[number, number][]",
          default: "2 nearest per doc",
          description: "Links drawn on the plane at the Index stage and walked at Rank."
        },
        {
          name: "queries",
          type: "(string | { text, pos?, hits?, vec? })[]",
          default: "3 queries",
          description: "One per loop. hits are your real nearest docs with scores; without them the nearest in the space are used."
        },
        {
          name: "k",
          type: "number",
          default: "4",
          description: "How many docs come back."
        },
        {
          name: "stage / onStage",
          type: "\"embed\" | \"index\" | \"query\" | \"rank\"",
          description: "Controlled stage, and a callback on every change."
        },
        {
          name: "autoplay / speed / paused",
          type: "boolean / number / boolean",
          default: "true / 1 / false",
          description: "Autoplay starts on a finished Rank so the first frame is never empty. It also stops offscreen and in hidden tabs."
        },
        {
          name: "tabs / inspector",
          type: "boolean",
          default: "true",
          description: "Stage tabs with pause, and the side panel."
        },
        {
          name: "dims / label",
          type: "number / string",
          default: "384 / \"Vector search: …\"",
          description: "Vector size shown in the panel, and the accessible name. Each stage has a one-line text summary; reduced motion shows the ranked result still."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Explaining retrieval (RAG) on a landing page or in onboarding: how your docs become vectors and how a question finds them.",
    "Showing that answers come from your own content, with ranked sources and similarity scores.",
    "Teaching or internal docs about embeddings, clustering and nearest-neighbour search."
  ],
  whenNotToUse: [
    "The real answer UI with citations: use [AI Answer](/docs/ai-answer).",
    "A live dashboard of an index: it is an explainer, not a monitor."
  ]
};

export default meta;
