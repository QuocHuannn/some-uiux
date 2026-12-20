import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "points-levels-timeline",
  title: "Points Levels Timeline",
  description:
    "The levels of a points system on a vertical rail. Each level shows its icon, name, what it unlocks, its point range and its sub-levels, and a summary above says your points, your level and the points to the next one in plain words. The rail fills to exactly where you are, measured from the real rows rather than assumed even. When points arrive the fill grows, a level you reach pops its node, and the new level is read once.",
  section: "Blocks",
  category: "Engagement",
  usedFor: ["A levels or ranks page in a community, learning or loyalty program", "Explaining what each level unlocks before people start", "A profile panel that shows how far the next level is"],
  examples: [{ title: "Points Levels Timeline", controls: ["Earn", "Review an edit +40 Write a guide +180", "Start at", "0 520 1,450 4,200 XP"], registry: ["points-levels-timeline"] }],
  registry: ["points-levels-timeline"],
  props: [
    {
      title: "PointsLevelsTimeline",
      rows: [
        { name: "levels", type: "{ id, name, points, description?, icon?, subLevels? }[]", default: "required", description: "The levels, each with the points where it starts, in any order. Sub-levels are `{ name, points }` inside a level." },
        { name: "points", type: "number", description: "The reader's points. Left out, the timeline is a plain table of levels with no progress and no summary." },
        { name: "unit / format", type: "string / (n) => string", default: "\"XP\" / grouped integers", description: "The unit after numbers and how numbers read." },
        { name: "label", type: "string", default: "\"Levels\"", description: "Names the list." },
        { name: "currentLabel", type: "string", default: "\"You are here\"", description: "The tag on the current level." },
        { name: "summary", type: "boolean", default: "true with points", description: "Points, level and the points to the next level above the rail." },
        { name: "announce", type: "boolean", default: "true", description: "Read \"Reached Sapling II.\" once when points carry you into a new level or sub-level. Never on load, and never when points go down." },
      ],
    },
    {
      title: "levelProgress(levels, points)",
      rows: [{ name: "returns", type: "{ level, sub, toward, next }", description: "The level and sub-level indexes for a points total (-1 below the first), how far toward the next level (0 to 1) and the next level, for sorted levels." }],
    },
  ],
  handles: [
    "Ranges read \"600–1,599 XP\", from each level's start to one under the next; the top level reads \"4,000+ XP\". Sub-levels end where the next sub-level or level starts.",
    "The rail's fill is measured from the nodes' real centres (a ResizeObserver keeps it right when text wraps), so a tall level with sub-levels gets its full share; the fill grows with a transform.",
    "The summary says what is left in neutral words (\"80 XP to Sapling\") and \"Top level reached\" at the end; nothing counts down or warns.",
    "Screen readers hear each level with its state (\"Sprout, your level\", \"Grove, ahead\") and each sub-level with \"you are here\" or \"reached\"; the visual tag and checks are hidden copies.",
    "A level reached after the first render pops its node once; a jump over several levels pops each of them.",
  ],
  states: [
    { state: "Points arrive", moves: "The total rolls its digits; the rail's fill grows", timing: "420ms" },
    { state: "Level reached", moves: "The node fills with the accent and pops with a small overshoot", timing: "420ms" },
    { state: "Reduced motion", moves: "Fill, nodes and digits change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "points-boost", title: "Points Boost", note: "Tell people when points count double." },
    { slug: "milestone-grid", title: "Milestone Grid", note: "Medals for one-off achievements next to the steady climb of levels." },
  ],
  notes: [
    {
      title: "Levels people can plan for",
      paragraphs: ["Show every level and what it unlocks from the start, keep the gaps between levels honest about the effort, and never take a level away when points are spent or expire. The timeline only ever celebrates going up."],
    },
  ],
  whenToUse: ["A points system with named levels people climb over weeks or months.", "Explaining the levels on a help or program page (leave out `points`)."],
  whenNotToUse: ["One-off achievements: use [Milestone Grid](/docs/milestone-grid).", "Steps of a single task: use a stepper or [Progress](/docs/progress)."],
};

export default meta;
