import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-site-analytics",
  title: "Site Analytics",
  description:
    "A web analytics screen on the App Shell for a small shop with two sites. Four KPI tabs sit over one chart that you read day by day and drag across to zoom into, with the previous period as a dashed line when you want it. Cards for pages, channels and regions filter the whole screen when you click a row, each dimension has its own sortable, searchable table, saved views and a range menu set the scope, and Export downloads what you are looking at as CSV.",
  section: "Templates",
  category: "Dashboards",
  usedFor: ["The analytics area of a product or a shop", "A starting point for any screen of KPIs over a time series with breakdowns", "Showing how filters reshape every figure at once"],
  examples: [{ title: "Site Analytics", controls: [], registry: ["template-site-analytics"] }],
  registry: ["template-site-analytics"],
  props: [
    {
      rows: [
        { name: "layout", type: '"page" | "fill"', default: '"page"', description: "page: the window scrolls, the sidebar and topbar stick. fill: the screen fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a screen shown inside another page: no second main or aside, and unique navigation labels." },
        {
          name: "sites",
          type: "SiteData[]",
          default: "two sample sites",
          description: "{ id, name, people[], sessions[], orders[], rows: { page, channel, region } }. The arrays are daily totals, oldest first; rows are { name, share, convert, code? } with shares adding up to 1 per dimension.",
        },
        { name: "views", type: "{ id, name, range, filters }[]", default: "3 saved views", description: "Rows under Saved views in the sidebar; picking one sets the range and the filters." },
        { name: "defaultSite / defaultRange / defaultMetric", type: "string / string / SiteMetric", default: 'first site / "28d" / "people"', description: 'Where the screen opens. Ranges: "7d", "28d", "90d", "ytd". Metrics: people, sessions, orders, conversion.' },
        { name: "live", type: "boolean", default: "true", description: "The visitors-now card in the sidebar footer, ticking every 4 seconds while it is on screen." },
        { name: "Data", type: "site-analytics-data.ts", description: "SAMPLE_SITES, SAMPLE_VIEWS and RANGES. Replace them with your own source." },
      ],
    },
  ],
  handles: [
    "Builds a whole analytics product on the App Shell: sites in the workspace switcher, four pages, saved views as a sidebar group and a live visitors card in the footer.",
    "Derives every figure from daily series and row shares: a filter scales traffic by the share of rows it keeps and orders by their conversion, so KPIs, chart and the other cards agree.",
    "Compares each KPI with the period of the same length just before, with a sign, an arrow and a colour.",
    "Draws the chart as hand-built SVG with a monotone curve, so it never bends past a day's value; the axis rounds up to a readable maximum.",
    "Zooms by dragging across the chart or by Shift + arrows and Enter; Reset zoom and the range menu bring the full range back.",
    "Export writes an actual CSV file: the days in view on the overview, or the table rows on a dimension page.",
    "Keeps demo links on the page by cancelling link navigation, with Cmd or Ctrl+B turned off.",
  ],
  states: [
    { state: "Pick a metric, range, site or filter", moves: "Figures, curve and bars change in place; bars ease to their new length", timing: "280ms bars" },
    { state: "Inspect a day", moves: "A guide line, a dot and a small tooltip follow the pointer or the arrow keys", timing: "none" },
    { state: "Drag to zoom", moves: "A shaded band follows the drag; on release the chart redraws the selected days", timing: "none" },
    { state: "Export", moves: "The button reads Saved with a tick for two seconds, in the same width", timing: "2s" },
    { state: "Reduced motion", moves: "Bars change length at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App shell", note: "Installed with it. The screen is one shell with the analytics as its page." },
    { slug: "segmented-control", title: "Segmented control", note: "Installed with it. Each card switches between most traffic and best converting." },
    { slug: "menu", title: "Menu", note: "Installed with it. The range picker is a listbox menu." },
    { slug: "switch", title: "Switch", note: "Installed with it. It turns the previous period on." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The KPIs are a tab list with roving focus (arrow keys, Home, End), and the chart is their tab panel. The chart itself takes focus: Left and Right read one day aloud, Shift with them selects a span, Enter zooms to that span; Escape first drops the selection, then the zoom.",
        "Breakdown rows and table names are toggle buttons that add or remove a filter; each active filter shows as a chip you press to drop it, and its name says so (for example “Remove filter: Channel is Email”). When a chip goes, focus moves to the next chip, or to the selected KPI when none are left. Each column title in a table is a button; pressing it sorts, and the header cell reports the order through aria-sort.",
        "Filter, range, view, site and export changes are read once from a polite region. The live visitors card is not announced.",
      ],
    },
  ],
  whenToUse: ["An analytics area with a handful of KPIs over time and a few dimensions to slice by.", "A product screen where filters must reshape every number on the page together."],
  whenNotToUse: ["One chart to explore on its own: use [Revenue Explorer](/docs/revenue-explorer).", "Money screens with invoices and pipeline: use [Revenue Dashboard](/docs/template-revenue-dashboard)."],
};

export default meta;
