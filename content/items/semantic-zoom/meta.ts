import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "semantic-zoom",
  title: "Semantic Zoom",
  description:
    "A plan of a place that you explore by flying into it. From far away it shows the big areas and how full they are; closer, their rows and the shelf cells in them appear, coloured by stock; closer again, each cell shows its code and count, and the cell you land on opens into its own little card. The sample is a warehouse with zones, aisles and bins; feed it any three-level tree with stock-like numbers.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: ["An operations view that goes from a whole site down to one shelf", "A capacity or stock overview where people need both the big picture and the detail", "A guided walk through how a site is organised"],
  examples: [
    { title: "Semantic Zoom", controls: [], registry: ["semantic-zoom"] },
    { title: "Your own site", controls: ["onLocationChange"], registry: ["semantic-zoom"] },
  ],
  registry: ["semantic-zoom"],
  props: [
    {
      rows: [
        {
          name: "site",
          type: "{ name, zones: { id, name, note, aisles: { id, name, bins }[] }[] }",
          default: "SAMPLE_SITE",
          description: "The tree. A bin is { id, code, item, qty, capacity, reorder, picks }; a bin under its reorder point counts as low, and everything rolls up to aisles, zones and the site.",
        },
        { name: "title / description", type: "string", default: '"Inside the warehouse"', description: "The header. Without a description, a line with the counts and the controls is written for you." },
        { name: "onLocationChange", type: "(id) => void", description: 'Fires with the id the camera flies to ("site" for the whole plan).' },
        { name: "buildSite / SAMPLE_SITE", type: "exports", description: "The seeded sample warehouse." },
      ],
    },
  ],
  handles: [
    "Zoom eases in log scale and the centre moves with 1 / zoom, so a jump from the whole site to one bin reads as one smooth dive",
    "Detail is chosen by how wide a bin is on screen: cells first, then codes and counts, then the full card, so text never appears before it can be read",
    "A click inside the current place goes one level deeper; a click outside it moves sideways at the same level",
    "Drag pans without picking anything; only pinch or Ctrl + wheel zooms, so the page still scrolls under a plain wheel",
    "Resizing refits the place you are in",
    "Only the camera transform changes per frame; the plan re-renders only when the level of detail or the place changes",
  ],
  states: [
    { state: "Flying", moves: "Camera eases to the new place", timing: "720ms" },
    { state: "Detail appears", moves: "Aisle names, then bin codes and counts, then the bin card", timing: "at size thresholds" },
    { state: "Guided tour", moves: "Down into a zone, an aisle and a bin, back out, into another zone, home", timing: "a step every 2.6s; stops on any input" },
    { state: "Reduced motion", moves: "The camera jumps; detail still appears by size", timing: "instant" },
  ],
  worksWith: [
    { slug: "customer-galaxy", title: "Customer Galaxy", note: "Flat data grouped by attribute, rather than a tree." },
    { slug: "zoom-into-ui", title: "Zoom Into UI", note: "A scripted zoom into a product screen for marketing pages." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The plan is a focusable application whose name says where you are and what is picked. Arrow keys move the pick among the places inside the current one, Enter or Space goes in, Escape or Backspace goes up, + and − zoom and 0 or Home fits the whole site.",
        'The breadcrumb is a navigation landmark of buttons; the place you are in is the last one and carries aria-current="location". The panel repeats everything as buttons: one per child place with its fill and low count, plus Up a level, which stays on the page (aria-disabled at the top). Going in from the panel moves focus to the first new child, or to Up a level when there is none.',
        "Moves you make are read once from a polite region; the guided tour is not announced, and pressing, typing or focusing anything inside the block stops it.",
      ],
    },
  ],
  whenToUse: ["A tree of places or groups where each level needs its own kind of detail.", "Overviews where people should keep their bearings while drilling down."],
  whenNotToUse: ["A plain hierarchy to expand and scan: use [Tree View](/docs/tree-view).", "Ungrouped records clustered by attribute: use [Customer Galaxy](/docs/customer-galaxy)."],
};

export default meta;
