import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "journey-flow",
  title: "Journey Flow",
  description:
    "Where people go between the steps of a funnel, as a Sankey from the first visit to an outcome: each ribbon is as wide as the people who took that path, drop-offs sit in a muted tone and the goal in green. Switch the segment (search, partners, social or any you define) and every ribbon and step springs to its new width. Hover or focus a step to light up every path through it, hover a ribbon to read it, and pin a step to list its sources and the steps its people moved on to. With nothing pinned, the side panel shows the goal count, the exits and the final split, and a button opens every path as a table.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "A trial funnel that branches: who set up, who invited a team, who paid",
    "Comparing acquisition channels by the paths their visitors take",
    "Finding the step where most people leave, and where they came from",
  ],
  examples: [
    { title: "Journey Flow", controls: [], registry: ["journey-flow"] },
    { title: "Pinned step kept by the page", controls: ["Step"], registry: ["journey-flow"] },
    { title: "Edge cases", controls: ["Data"], registry: ["journey-flow"] },
  ],
  registry: ["journey-flow"],
  props: [
    {
      rows: [
        { name: "stages", type: "JourneyStage[]", default: "required", description: "{ id, label }: the columns, left to right; the label sits under the column." },
        { name: "nodes", type: "JourneyNode[]", default: "required", description: "{ id, label, stage, kind? }. kind is step (default), drop for people who left, or goal for the outcome you want. Steps keep their given order within a stage." },
        { name: "links", type: "JourneyLink[]", default: "required", description: "{ source, target, values }, where values holds the people on that path per segment id. A step's size is the larger of its inflow and outflow." },
        { name: "segments", type: "{ id, label }[]", default: "required", description: "The segment switch. With one segment there is no switch." },
        { name: "segment / defaultSegment / onSegmentChange", type: "string / string / (id) => void", default: "first segment", description: "The segment shown, controlled or not." },
        { name: "selected / defaultSelected / onSelectedChange", type: "string | null", default: "null", description: "The pinned step, controlled or not. Picking the pinned step again unpins it." },
        { name: "unit", type: "string", default: "\"users\"", description: "What one unit of flow is, in sentences and the table." },
        { name: "title / description", type: "ReactNode", default: "\"Journeys\" / the count at the start", description: "Heading and the line under it." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Lays every stage out on one scale (the fullest column fills the height), so a ribbon's width compares across the whole journey; steps stack from the top with their label and count above them",
    "Orders ribbons out of a step by where they arrive and into a step by where they left, so they cross as little as the step order allows",
    "Recomputes the layout on every frame of a segment morph, so ribbons, steps and labels spring together without overshoot; a second switch mid-flight starts from what is drawn",
    "Traces every link upstream and downstream of the hovered, focused or pinned step and dims the rest",
    "Cuts labels to the room between columns (the full name stays on the step button and in the panel) and moves the panel under the chart below an 860px container",
  ],
  states: [
    { state: "Segment switch", moves: "Ribbons and steps spring to the new widths; counts in the panel tick", timing: "spring, about 450ms, no overshoot" },
    { state: "Hover or focus a step", moves: "Paths through it brighten, everything else dims", timing: "120ms" },
    { state: "Hover a ribbon", moves: "It brightens and a tooltip reads it", timing: "120ms" },
    { state: "Pin a step", moves: "The panel switches to the step; rows rise in one after another and their bars fill", timing: "180ms, 30ms stagger" },
    { state: "Paths as a table", moves: "Unfolds under the chart", timing: "180ms" },
    { state: "Empty", moves: "A dashed note instead of the chart", timing: "instant" },
    { state: "Reduced motion", moves: "Widths and counts land at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "sankey-chart", title: "Sankey Chart", note: "Any flow between categories, laid out by longest path, with a tooltip on every node." },
    { slug: "funnel-chart", title: "Funnel Chart", note: "A straight funnel without branches." },
    { slug: "retention-explorer", title: "Retention Explorer", note: "How the people who made it hold on afterwards." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "Steps are a toolbar with one tab stop. Up and Down stay in the column, Left and Right jump across to the closest step one column over, and Home and End go to either end of the journey. Focusing a step traces its paths; Enter or Space pins it (each step button has a pressed state and a name with its count and share of the start), and Escape anywhere inside unpins it.",
        "The diagram is an image with a one-sentence summary; the segment switch announces the new totals once. The Paths as a table button opens a real table of every path with its count and its share of the step it left.",
      ],
    },
    {
      title: "Data",
      paragraphs: ["Pass counts per segment on every link; shares and the panel are computed. Keep it to a dozen or so steps: past that the ribbons crowd and a table reads better."],
    },
  ],
  whenToUse: [
    "Showing where people go between funnel steps when the path branches.",
    "Comparing those paths across channels or segments.",
  ],
  whenNotToUse: [
    "A straight funnel with no branches: use Funnel Chart.",
    "A general flow between categories with no funnel: use Sankey Chart.",
    "How cohorts retain over time: use Retention Explorer.",
  ],
};

export default meta;
