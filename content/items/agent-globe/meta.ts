import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-globe",
  title: "Agent Activity Globe",
  description: "A dotted globe with an arc for every run, tool call and hand-off between regions, next to live runs, spend and tokens per region.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [],
  examples: [
    {
      title: "Agent Activity Globe",
      controls: [
        "Pause the globe"
      ],
      registry: [
        "agent-globe"
      ],
    }
  ],
  registry: [
    "agent-globe"
  ],
  props: [
    {
      rows: [
        {
          name: "regions",
          type: "{ id, name, lat, lon, live? }[]",
          default: "10 cloud regions (demo)",
          description: "Points on the globe. live > 0 makes the point pulse and shows in the list."
        },
        {
          name: "stats",
          type: "Record<rangeId, Record<regionId, { runs, spend, tokens }>>",
          default: "demo",
          description: "Totals for the panel. Selecting a region filters them."
        },
        {
          name: "events",
          type: "{ id, from, to, kind?, color?, agent?, what? }[]",
          default: "demo feed",
          description: "Append as things happen: each new id flies as an arc; the last five show under Latest."
        },
        {
          name: "ranges / range / onRangeChange",
          type: "{ id, label }[] / string / (id) => void",
          default: "1h, 24h, 7d",
          description: "The time range switch; controlled or not."
        },
        {
          name: "title / description",
          type: "string",
          default: "\"Agent activity\"",
          description: "The header."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Hold the globe and the demo feed."
        },
        {
          name: "AgentGlobe",
          type: "component",
          description: "The globe alone: regions, events, selected, onSelect, spin (deg/s, default 6), initialView, label."
        },
        {
          name: "Interaction",
          type: "-",
          description: "Drag to turn it (a throw keeps spinning, then settles); hover holds the drift; click a point or a row to fly there; arrow keys turn it, Escape clears."
        },
        {
          name: "Motion",
          type: "-",
          description: "One 2D canvas, device pixel ratio capped at 2, one rAF loop that stops offscreen and in hidden tabs. Reduced motion draws a still globe with recent links."
        },
        {
          name: "Data",
          type: "-",
          description: "Land from Natural Earth 1:110m (public domain), shipped as a 4.8 KB bitmap."
        },
        { name: "Sample data", type: "-", description: "The sample shows only while none of regions, stats, events or ranges is given. Pass one, and what is missing is left out." },
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Showing where runs, tool calls and hand-offs happen across regions, beside live runs, spend and tokens per region.",
    "Status or landing pages for products that run agents in several regions."
  ],
  whenNotToUse: [
    "Single-region products: the globe adds motion without information.",
    "Exact numbers per region: a table is easier to compare: use [Data Table](/docs/data-table)."
  ]
};

export default meta;
