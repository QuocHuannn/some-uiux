import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "milestone-grid",
  title: "Milestone Grid",
  description:
    "A collection of milestones as medals. Earned ones shine in bronze, silver, gold or your accent with the date; locked ones stay grey with a ring and a count of how far along they are; hidden ones stay a surprise until earned. A summary bar counts what is earned, filter chips rearrange the grid with a glide, a medal earned while you watch pops in, and each medal can open its details. MilestoneBadge is one medal tile on its own.",
  section: "Blocks",
  category: "Engagement",
  variants: [{ title: "Milestone badge", description: "MilestoneBadge: one medal tile with its name and either the date it was earned or how far along it is. A button when you pass onSelect." }],
  usedFor: ["A profile or achievements page in a learning, fitness or hobby app", "A progress screen that shows what is earned and what is close", "One milestone next to the activity it belongs to (MilestoneBadge)"],
  examples: [
    { title: "Milestone Grid", controls: ["Knife lessons", "Finish lesson", "Reset", "Start over"], registry: ["milestone-grid", "milestone-unlocked"] },
    { title: "Milestone badges", controls: [], registry: ["milestone-grid"] },
  ],
  registry: ["milestone-grid"],
  props: [
    {
      title: "MilestoneGrid",
      rows: [
        { name: "milestones", type: "MilestoneItem[]", default: "required", description: "Every milestone, earned or not, in the order to show them." },
        { name: "label", type: "string", default: "required", description: "Names the collection and heads the summary: \"Kitchen milestones\"." },
        { name: "filters / filterLabels", type: "boolean / { all?, earned?, locked? }", default: "true / All, Earned, To earn", description: "Filter chips with counts over the grid. Off, the grid is a plain list." },
        { name: "value / defaultValue / onValueChange", type: "\"all\" | \"earned\" | \"locked\"", default: "\"all\"", description: "The active chip, controlled or not." },
        { name: "onSelect / selectedId", type: "(milestone) => void / string", description: "Makes each tile a button, and marks the open one with aria-pressed." },
        { name: "medalSize / minColumnWidth", type: "number / number", default: "64 / 128", description: "Medal width and the narrowest column, in px. Columns fill the width." },
        { name: "summary", type: "boolean", default: "true", description: "The count line (\"4 of 9 earned\") and bar above the grid." },
        { name: "empty / announce / secretLabel", type: "ReactNode / boolean / string", default: "\"Nothing here yet\" / true / \"Hidden milestone\"", description: "Text for an empty filter, whether a filter change is read out, and the name a secret shows until earned." },
      ],
    },
    {
      title: "MilestoneItem",
      rows: [
        { name: "id / name / icon", type: "string / string / ReactNode", default: "required", description: "The medal's glyph is an SVG using currentColor." },
        { name: "tier", type: "\"bronze\" | \"silver\" | \"gold\" | \"accent\"", default: "\"gold\"", description: "The medal's colour once earned." },
        { name: "earnedAt", type: "string", description: "\"YYYY-MM-DD\" or an ISO time. Set means earned." },
        { name: "progress", type: "{ value, goal, unit? }", description: "How far along a locked medal is: a ring and \"7 of 8 lessons\"." },
        { name: "secret", type: "boolean", description: "Name and progress stay hidden until it is earned." },
        { name: "description", type: "ReactNode", description: "What it marks. Yours to show in details." },
      ],
    },
    {
      title: "MilestoneBadge",
      rows: [
        { name: "milestone", type: "MilestoneItem", default: "required", description: "The medal to draw." },
        { name: "size / onSelect / selected / secretLabel", type: "number / (m) => void / boolean / string", default: "64", description: "As on the grid, for a single tile." },
      ],
    },
  ],
  handles: [
    "Locked medals sit a size smaller and grey, and say how close they are (a ring and \"7 of 8 lessons\"), never how far behind; a medal not started reads \"0 of 4\" around an empty track.",
    "A medal earned while the grid is on screen pops in once; the ring of a locked medal eases to its new value. Nothing plays on first render.",
    "The filter chips are the kit's FilterGrid: counts on each chip, a glide when the grid rearranges, focus handed to the grid when the focused tile leaves, and one polite line after a change (\"Earned: 4 of 9 shown\").",
    "Tiles are buttons only when there is something to open; their name is the visible name and status, with \"locked\" added for screen readers (\"Knife skills, locked, 7 of 8 lessons\").",
    "Secrets show a lock and \"Keep going to find out\" instead of their name and progress.",
    "Dates written as days (\"2026-11-14\") read the same in every time zone; ISO times show in the reader's own.",
  ],
  states: [
    { state: "Earned now", moves: "The medal swaps to its tier with a confirm pop; the summary bar grows", timing: "420ms" },
    { state: "Progress", moves: "The ring's arc eases to its new length", timing: "420ms" },
    { state: "Filter", moves: "Staying tiles glide, leaving ones fade where they stood, the height eases", timing: "410ms" },
    { state: "Reduced motion", moves: "Everything changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "milestone-unlocked", title: "Milestone Unlocked", note: "Celebrate the moment a medal is earned; the grid shows it afterwards." },
    { slug: "filter-grid", title: "Filter Grid", note: "The grid and chips under this block." },
    { slug: "streak-card", title: "Streak Card", note: "Streak milestones (7, 30, 100 days) belong here too." },
  ],
  notes: [
    {
      title: "Medals that invite, not nag",
      paragraphs: [
        "Show what is close and what it takes, keep secrets few, and never take an earned medal back. Rarity lines (\"3% of people\") can turn a collection into a comparison, so this block leaves them out; add them only where people asked for them.",
      ],
    },
  ],
  whenToUse: ["Showing everything someone can earn and what they already have.", "A small set of medals on a profile or a course page."],
  whenNotToUse: ["The moment of earning: use [Milestone Unlocked](/docs/milestone-unlocked).", "Ranked progress against other people: use [Leaderboard Rankings](/docs/leaderboard-rankings)."],
};

export default meta;
