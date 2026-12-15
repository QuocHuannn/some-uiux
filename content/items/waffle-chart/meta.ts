import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "waffle-chart",
  title: "Waffle Chart",
  description: "A unit chart where every cell is one share of the whole: ten by ten, one cell per percent. When the data changes, cells lift out of the category that shrank and fly to the one that grew, and the legend shares roll to their new values. Shape is a second channel beside colour.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Where agent time goes this week",
    "Test runs by result",
    "Budget split across teams",
    "Any part-of-a-whole people should be able to count",
  ],
  examples: [
    { title: "Waffle Chart", controls: ["Period"], registry: ["waffle-chart"] },
    { title: "Pinned category", controls: [], registry: ["waffle-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["waffle-chart"] },
  ],
  registry: ["waffle-chart"],
  props: [
    {
      rows: [
        { name: "data", type: "{ key, label, value, color? }[]", default: "required", description: "Categories in fill order; the first fills from the bottom-left corner, column by column. Cells follow their category's key across datasets. Negatives count as zero; a zero total shows the empty state." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "rows / columns", type: "number", default: "10 / 10", description: "rows × columns cells make the whole. Whole cells per category by largest remainder, so the counts always add up. A wide grid (20 × 5) gets up to 480px." },
        { name: "accentKey", type: "string | null", default: "first category", description: "The category in the accent (--chart-1). The next four take --chart-2..5, then neutral steps. null keeps every category off the accent." },
        { name: "activeKey / defaultActiveKey / onActiveChange", type: "string | null", description: "The pinned category, controlled or not. The legend pins and unpins it; the others dim while one is pinned or pointed at." },
        { name: "legend", type: "boolean", default: "true", description: "The category list with rolling shares: beside the grid from 420px, under it below." },
        { name: "decimals", type: "number", default: "0", description: "Decimal places of the shares." },
        { name: "unit / format", type: "string / (value, category) => string", default: "\"\" / grouped numbers", description: "A raw value in the tooltip, live region and table." },
        { name: "empty", type: "ReactNode", default: "\"No data\"", description: "Shown in Chart's dashed empty box." },
      ],
    },
  ],
  handles: [
    "Keeps every cell a persistent element: a new dataset hands cells over with as few moves as possible, and each block keeps its order so flight paths never cross.",
    "Dips each travelling cell in scale while it flies, staggered from the first slot to the last, and changes its colour and shape on the same stagger.",
    "Gives categories off the accent a second, colour-free channel (square, round, framed), so neighbours differ without relying on hue.",
    "Retargets mid-flight: switching data again turns every cell from where it is.",
    "Shows the legend beside the grid in a wide box and as one list under it on a phone, using a container query.",
  ],
  states: [
    { state: "First view", moves: "Cells grow in a wave from the bottom-left corner", timing: "420ms each, staggered over 320ms, once" },
    { state: "New data", moves: "Cells that change category fly to their new slot and dip in scale on the way; shares roll", timing: "glide spring 410ms, dip 620ms, stagger up to 320ms" },
    { state: "Point or pin", moves: "The category's cells stay, the rest dim; the cell under the pointer gets a ring", timing: "180ms" },
    { state: "Reduced motion", moves: "Cells and shares land at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chart", title: "Chart", note: "A donut for the same share when exact angles matter less than a ring." },
    { slug: "animated-number", title: "Animated number", note: "Rolls the legend shares (built in)." },
    { slug: "segmented-control", title: "Segmented control", note: "Switch the period; cells fly." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The grid is one tab stop. Focus reads the first cell; arrow keys walk cell by cell, Page Up and Page Down jump between categories, Home and End go to the first and last filled cell, and Escape clears the reading. Each cell is announced as its category, share and value in a polite live region.",
        "The legend buttons pin a category with aria-pressed. A hidden table lists each category's value, share and number of cells.",
      ],
    },
  ],
  whenToUse: [
    "A part-of-a-whole where people should be able to count units: 23 of 100.",
    "Comparing how a mix shifts between periods, where cells flying explains the change.",
  ],
  whenNotToUse: [
    "More than six or seven categories: shares under 1% vanish into a cell or none.",
    "Change over many periods: use Streamgraph or Chart.",
  ],
};

export default meta;
