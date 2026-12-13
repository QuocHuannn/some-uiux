import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dotted-map",
  title: "Dotted Map",
  description: "A flat dotted world map with live markers, flowing arcs between points, tooltips and keyboard focus. One SVG path for the land, crisp at any size.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [],
  examples: [
    {
      title: "Agents online by region",
      controls: [
        "Dots",
        "Round Square",
        "Graticule"
      ],
      registry: [
        "dotted-map"
      ],
    },
    {
      title: "Latency to the nearest edge",
      controls: [
        "Animate the flow"
      ],
      registry: [
        "dotted-map"
      ],
    },
    {
      title: "Hero background",
      controls: [],
      registry: [
        "dotted-map"
      ],
    }
  ],
  registry: [
    "dotted-map"
  ],
  props: [
    {
      rows: [
        {
          name: "markers",
          type: "{ id, lat, lng, label?, description?, live?, value?, color? }[]",
          default: "[]",
          description: "Points on the map. A label gives a tooltip and a focusable button; live adds a pulse; value scales the size (by area)."
        },
        {
          name: "arcs",
          type: "{ from, to, color?, bend? }[]",
          default: "[]",
          description: "Curves between marker ids or [lat, lng] pairs, bowing north."
        },
        {
          name: "flow",
          type: "boolean",
          default: "true",
          description: "A dash flows along each arc. Off with reduced motion."
        },
        {
          name: "flowDuration",
          type: "number",
          default: "2.6",
          description: "Seconds for a dash to cross a typical arc; longer arcs take longer."
        },
        {
          name: "selected / onSelect",
          type: "string / (marker) => void",
          description: "The pressed marker and the click or Enter handler."
        },
        {
          name: "showLabels",
          type: "boolean | \"selected\"",
          default: "false",
          description: "Write each marker's label beside it (from the sm breakpoint up; the selected marker always shows its name), or only the selected marker's."
        },
        {
          name: "projection",
          type: "\"equal-earth\" | \"equirectangular\"",
          default: "\"equal-earth\"",
          description: "Equal Earth keeps areas true and looks rounder."
        },
        {
          name: "crop",
          type: "[west, south, east, north]",
          default: "[-180, -58, 180, 84]",
          description: "Show a region; west above east crosses the antimeridian."
        },
        {
          name: "columns",
          type: "number",
          default: "128",
          description: "Dots across the map."
        },
        {
          name: "dotSize",
          type: "number",
          default: "0.5",
          description: "Dot size as a share of the grid pitch, 0.2 to 1."
        },
        {
          name: "shape",
          type: "\"circle\" | \"square\"",
          default: "\"circle\"",
          description: "Dot shape."
        },
        {
          name: "color / dotOpacity",
          type: "token | CSS colour / number",
          default: "\"foreground\" / 0.28",
          description: "Dot colour and opacity. Tokens follow the theme."
        },
        {
          name: "markerColor",
          type: "token | CSS colour",
          default: "\"primary\"",
          description: "Default colour for markers and arcs."
        },
        {
          name: "graticule",
          type: "boolean",
          default: "false",
          description: "Lines every 30 degrees."
        },
        {
          name: "renderer",
          type: "\"auto\" | \"svg\" | \"canvas\"",
          default: "\"auto\"",
          description: "SVG draws every dot as one path; canvas takes over above 6,000 dots."
        },
        {
          name: "paused / label",
          type: "boolean / string",
          default: "false / \"World map\"",
          description: "Hold the motion; the accessible name."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "Tab reaches each labelled marker; arrow keys, Home and End move between them; Enter or Space selects."
        },
        {
          name: "Motion",
          type: "-",
          description: "Pulses and flows are CSS only, paused offscreen and in hidden tabs, and off with reduced motion. Nothing redraws unless the data changes."
        },
        {
          name: "Data",
          type: "-",
          description: "Land from Natural Earth 1:110m (public domain), the same 4.8 KB bitmap as the globe."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Where things are: agents or users online by region, edge locations, offices, with a tooltip and a click per point.",
    "Routes between places, like latency to the nearest edge or hand-offs between regions, as calm flowing arcs.",
    "A quiet hero background for a product that runs worldwide."
  ],
  whenNotToUse: [
    "Turning the world or zooming into streets: the globe turns: use [Agent Activity Globe](/docs/agent-globe).",
    "Exact numbers per region: a table is easier to compare: use [Data Table](/docs/data-table)."
  ]
};

export default meta;
