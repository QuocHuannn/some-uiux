import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "customer-galaxy",
  title: "Customer Galaxy",
  description:
    "Your whole customer base on one canvas. Each customer is a dot whose size is what they spend a month and whose colour says whether that spend is new, growing, flat or shrinking. Ungrouped, the dots turn slowly in a two-armed spiral; pick a grouping and they spring into one round cluster per tier, market or trend, with the biggest spenders in the middle. A panel beside it totals whatever you are looking at, down to a single customer.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: ["A revenue or customer-success page that shows where spend sits and where it is slipping", "An all-hands slide on the shape of the customer base", "Spotting which tier or market carries the shrinking accounts"],
  examples: [
    { title: "Customer Galaxy", controls: [], registry: ["customer-galaxy"] },
    { title: "Your own book and groupings", controls: ["onSelectCustomer"], registry: ["customer-galaxy"] },
  ],
  registry: ["customer-galaxy"],
  props: [
    {
      rows: [
        { name: "customers", type: "GalaxyCustomer[]", default: "1,600 sample customers", description: "{ id, name, spend, tier, market, trend, since }. trend is new, growing, flat or shrinking. A few thousand stay smooth." },
        {
          name: "groupings",
          type: "{ id, label, key?, order? }[]",
          default: "All, Tier, Market, Trend",
          description: "The switch above the map. key(customer) names the cluster; leave it out for the spiral. order fixes the cluster order; otherwise the biggest spend comes first.",
        },
        { name: "defaultGrouping", type: "string", default: "first grouping", description: "Grouping id on first render." },
        { name: "title / description", type: "string", default: '"Who spends what"', description: "The header; the customer count is added after the description." },
        { name: "formatMoney", type: "(n) => string", default: "compact US dollars", description: "Every amount on the map, in the panel and in announcements." },
        { name: "onSelectCustomer", type: "(customer | null) => void", description: "Fires when a customer is picked on the map or in the panel, and with null when cleared." },
        { name: "buildCustomers / SAMPLE_*", type: "exports", description: "A seeded generator for sample books, and the sample customers and groupings." },
      ],
    },
  ],
  handles: [
    "Dots move on a per-dot spring towards their target, so regrouping reads as a flock moving rather than a cut",
    "Clusters are packed sunflower-style by area: each dot sits at the radius that holds the area of the dots before it, biggest first",
    "In the spiral, inner dots turn faster than outer ones, so the arms wind slowly without ever repeating",
    "Dots are drawn as one path per colour and fade state, so 1,600 of them stay cheap; hit testing is a plain distance check",
    "Plain wheel and trackpad scrolling keep moving the page; only pinch or Ctrl + wheel zooms. Touch scrolls the page until you zoom in",
    "Theme colours are read from the chart tokens at run time and re-read when the theme changes",
    "The loop stops when nothing moves, when the block is off screen and when the tab is hidden",
  ],
  states: [
    { state: "Spiral", moves: "Dots drift around the core", timing: "continuous, slow" },
    { state: "Regroup", moves: "Dots spring into clusters, the camera refits", timing: "about 0.8s" },
    { state: "Cluster picked", moves: "Camera eases onto it; other clusters fade; the panel lists its five biggest customers", timing: "about 0.5s" },
    { state: "Customer picked", moves: "Ring around the dot, camera closes in, details in the panel", timing: "about 0.5s" },
    { state: "Reduced motion", moves: "No drift; dots and camera jump straight to where they go", timing: "instant" },
  ],
  worksWith: [
    { slug: "revenue-globe", title: "Revenue Globe", note: "Where the money comes from during one day." },
    { slug: "data-table", title: "Data Table", note: "The same customers as rows to sort and act on." },
    { slug: "segmented-control", title: "Segmented Control", note: "The grouping switch." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The map is one focusable application with a spoken summary and its keys in the description: Left and Right go from cluster to cluster (biggest first), Up and Down step through the customers of the picked cluster, + and − zoom, 0 or Home fits everything, and Escape backs out one step at a time.",
        "Everything the map shows is also in the panel as buttons: one per cluster (or per trend when ungrouped, which highlights it), then the five biggest customers of the picked cluster. Names carry the amounts and the share that is shrinking. Choices are read from one polite region.",
        "When Escape clears a cluster while focus is in its customer list, focus moves to that cluster's row, which never leaves the page.",
      ],
    },
  ],
  whenToUse: ["Seeing at a glance where spend concentrates and which part of the base is slipping.", "Bases of hundreds to a few thousand customers with a handful of attributes to group by."],
  whenNotToUse: ["Finding and acting on one account: use [Data Table](/docs/data-table).", "Exact totals by segment: a plain bar chart compares faster."],
};

export default meta;
