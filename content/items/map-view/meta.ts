import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "map-view",
  title: "Map View",
  description: "Live maps on MapLibre: an agent fleet, region health, route tracking and a location finder, each with a side panel kept in sync with the map. Bring your own tile style.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [],
  examples: [
    {
      title: "Agent fleet",
      controls: [],
      registry: [
        "map-view"
      ],
    },
    {
      title: "Region status",
      controls: [],
      registry: [
        "map-view"
      ],
    },
    {
      title: "Route tracking",
      controls: [],
      registry: [
        "map-view"
      ],
    },
    {
      title: "Location finder",
      controls: [],
      registry: [
        "map-view"
      ],
    }
  ],
  registry: [
    "map-view"
  ],
  props: [
    {
      rows: [
        {
          name: "points",
          type: "{ id, lat, lng, label?, description?, status?, pill?, icon? }[]",
          default: "[]",
          description: "Markers. Each one is a button: status sets the colour (online and alert pulse), pill shows a label such as a price or an ETA instead of a dot."
        },
        {
          name: "routes",
          type: "{ id, coords: [lng, lat][], progress?, color? }[]",
          default: "[]",
          description: "Lines; the travelled share draws solid, the rest dashed."
        },
        {
          name: "selected / onSelect",
          type: "string | null / (id) => void",
          description: "The selection. The camera flies to it (a jump with reduced motion) and the popup opens."
        },
        {
          name: "popup",
          type: "(point) => ReactNode",
          description: "Card above the selected point, in your theme."
        },
        {
          name: "mapStyle",
          type: "URL | style object | { light, dark }",
          default: "OpenFreeMap positron / dark",
          description: "Bring any MapLibre style (MapTiler, Stadia, Protomaps, self-hosted). It follows the page theme."
        },
        {
          name: "padding",
          type: "{ top?, right?, bottom?, left? }",
          default: "24 each",
          description: "Camera padding, e.g. { left: 372 } so points stay clear of a floating panel."
        },
        {
          name: "fit",
          type: "string[]",
          description: "Ids of points to frame together, such as search results. The camera moves when the list or a place in it changes, no closer than selectZoom. Picking a point afterwards still flies there."
        },
        {
          name: "center / zoom / selectZoom",
          type: "[lng, lat] / number / number",
          default: "fit points / 2 / 11",
          description: "Start view (default: fit the points) and the zoom used on select (it never zooms out)."
        },
        {
          name: "controls",
          type: "boolean | { zoom?, compass?, locate? }",
          default: "true",
          description: "Zoom, compass (tap to reset north) and locate, as themed buttons."
        },
        {
          name: "legend",
          type: "ReactNode",
          description: "Bottom-left, e.g. <MapLegend items={[{ color, label }]} />. Hidden on small screens."
        },
        {
          name: "statusColors",
          type: "Record<string, string>",
          default: "online, busy, idle, offline, alert",
          description: "Colours for your own statuses."
        },
        {
          name: "cooperativeGestures",
          type: "boolean",
          default: "true",
          description: "Two fingers to pan and Ctrl or ⌘ to zoom, so the page still scrolls past the map."
        },
        {
          name: "workerUrl",
          type: "string",
          default: "unpkg, same version",
          description: "MapLibre's worker. Copy node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs into public/ and pass its URL if your CSP blocks CDNs."
        },
        {
          name: "MapPanel",
          type: "component",
          description: "title, subtitle, items, selected, onSelect, query, filters, grid, footer. Floats left on desktop; a bottom sheet on phones."
        },
        {
          name: "Install",
          type: "-",
          description: "Needs maplibre-gl 6.x (installed with the block). The block imports maplibre-gl/dist/maplibre-gl.css itself."
        },
        {
          name: "Loading",
          type: "-",
          description: "MapLibre (about 1 MB) loads only when the map nears the viewport; a quiet placeholder holds the space, and a message shows if WebGL is off."
        },
        {
          name: "Tiles",
          type: "-",
          description: "The default OpenFreeMap tiles are free with no key, for demos and small sites. Attribution always shows; for production traffic use your own provider."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Operational maps people work in: where agents or devices are and what they are doing, region health, a delivery on its way, places to pick from.",
    "A list and a map that must stay in step: pick in either and the other follows."
  ],
  whenNotToUse: [
    "A decorative world map or a hero background: no tiles to load: use [Dotted Map](/docs/dotted-map).",
    "Comparing numbers across regions: a table reads faster: use [Data Table](/docs/data-table)."
  ]
};

export default meta;
