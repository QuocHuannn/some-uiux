import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "choropleth-explorer",
  title: "Choropleth Explorer",
  description:
    "A map of areas coloured by a figure in clear steps: one hue from low to high, or two split at zero for a change. Switch the area (eight countries in the demo) and the metric, and the new colours sweep across the map from west to east. Legend steps light their regions on hover and stay lit when pressed, a ranked list beside the map follows the map both ways, and picking a region glides the camera into it to shade its subregions, such as counties.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Revenue, usage or growth broken down by state, province or territory",
    "Coverage reviews where the counties or districts inside a region tell the real story",
    "Any comparison of neighbouring areas that people recognise by shape, with the ranked numbers beside it",
  ],
  examples: [
    { title: "Choropleth Explorer", controls: [], registry: ["choropleth-explorer"] },
    { title: "One area, controlled zoom", controls: ["Zoom"], registry: ["choropleth-explorer"] },
    { title: "Edge cases", controls: ["Data"], registry: ["choropleth-explorer"] },
  ],
  registry: ["choropleth-explorer"],
  props: [
    {
      rows: [
        { name: "maps", type: "ChoroplethMap[]", default: "required", description: "Areas to switch between; a switch appears with more than one. Each is geography ({ id, name, regionNoun, subregionNoun?, viewBox, regions }) plus data (values by region or subregion id, then by metric id; null is no data) and optional metrics of its own, such as a local currency." },
        { name: "regions", type: "{ id, name, d, children? }[]", default: "per map", description: "Path data in viewBox units. children are { origin: [x, y, unit], shapes } in a local grid, so small regions stay sharp when the camera zooms in. US_STATES (fifty states and DC, counties for eight of them, from public-domain Natural Earth boundaries) ships with the item." },
        { name: "map / defaultMap / onMapChange", type: "string", default: "first map", description: "The area shown, controlled or not." },
        { name: "metrics", type: "{ id, label, headline, format, scale, total? }[]", default: "required", description: "The metric switch. scale \"sequential\" or \"diverging\" (split at zero); total \"sum\" or \"mean\" for the headline over what is in view." },
        { name: "metric / defaultMetric / onMetricChange", type: "string", default: "first metric", description: "The metric shown, controlled or not." },
        { name: "region / defaultRegion / onRegionChange", type: "string | null", default: "null", description: "The region the camera is zoomed into, or null for the whole area. Sync it with the URL to link straight to a region." },
        { name: "title / description", type: "ReactNode", default: "\"Revenue by region\"", description: "Heading and the line under it." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Works out the colour steps for whatever is on screen, from quantiles with round two-digit edges; a change metric gets a second hue below zero, and missing values get their own neutral swatch",
    "Glides a single camera (position and zoom on one spring, no overshoot), so going back halfway simply turns around; the finer areas fade in as it arrives and the rest of the map steps back",
    "Lets the new colours of a metric switch travel over the map left to right in under half a second",
    "Ties the list to the map in both directions: pointing at an area lights up its row and brings it into view within the list without moving the page, and pointing at or tabbing to a row draws an outline around its area",
    "Puts the map and the list side by side from an 820px container, stacked below that with the list scrolling in a fixed height",
  ],
  states: [
    { state: "Metric switch", moves: "Fills sweep west to east; rows glide to their new rank; the headline counts", timing: "340ms fills, up to 420ms of sweep" },
    { state: "Zoom in", moves: "The camera glides to the region; subregions fade in; the rest recede", timing: "spring, about 450ms" },
    { state: "Legend step", moves: "Regions outside the step fade to 22%; pressed keeps it", timing: "180ms" },
    { state: "No detail", moves: "The region is centred; the list explains there is no subregion detail", timing: "spring" },
    { state: "Empty", moves: "A dashed note", timing: "instant" },
    { state: "Reduced motion", moves: "Fills, zoom, counts and reorder are instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "map-view", title: "Map View", note: "Pins, routes and live markers on a tiled map." },
    { slug: "dotted-map", title: "Dotted Map", note: "Locations on a world of dots when geography is the backdrop." },
    { slug: "bar-list", title: "Bar List", note: "A few regions where a ranked bar list says it all." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The map is an image named by the area and the metric; everything it shows can also be reached through the ranked list, which takes a single Tab stop: Up and Down move between rows (outlining the region on the map), Home and End jump to the ends, Enter or Space zooms into a region or pins a subregion. Escape releases a pinned legend step, then a pinned subregion, then zooms back out.",
        "Legend steps are toggle buttons whose names count their regions and give the range. Zooming, switching area or metric and pinning are announced in one polite live region, with the highest region for the new view.",
      ],
    },
    {
      title: "Your own shapes",
      paragraphs: [
        "Pass straight-segment path data in one viewBox per area. Subregions use a local grid placed by [x, y, unit], which keeps them small to store and sharp when zoomed. A region without subregions still zooms and says it has no detail. The sample US geography is simplified from public-domain Natural Earth boundaries in an Albers projection, with Alaska and Hawaii as insets.",
      ],
    },
  ],
  whenToUse: [
    "When the question is how a metric is spread across areas people recognise by shape.",
    "When the areas inside a region deserve a look on the same page.",
  ],
  whenNotToUse: [
    "Places rather than areas (offices, stores, devices): use Map View.",
    "Only a handful of regions, or when size would skew the reading (large empty areas grab the eye ahead of small busy ones): use Bar List or a sorted table.",
    "Geography as ambience behind a story: use Dotted Map or Agent Globe.",
  ],
};

export default meta;
