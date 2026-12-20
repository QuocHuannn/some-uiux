import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "leaderboard-rankings",
  title: "Leaderboard Rankings",
  description:
    "A ranked list of people that keeps your own place in view. Each row has the rank, a quiet movement mark (up in green, down in grey, never red, or New), an avatar, the name and a score with rolling digits. The top of the board and the rows around you show, and the stretches between fold into a \"Show ranks 6–12\" row that opens in place. In a scrolling box your row sticks to the edge instead of scrolling away. Rows glide when the standings change, ties share a rank, and a change to your place is read once.",
  section: "Blocks",
  category: "Engagement",
  usedFor: ["Club, class or team leaderboards with dozens or hundreds of people", "A dashboard card that shows the leaders and where you stand", "The full list under a Leaderboard Podium"],
  examples: [{ title: "Leaderboard Rankings", controls: ["Standings", "Monday Thursday", "Your place", "Mid-table Near the top Signed out", "Height", "Scroll box Full height"], registry: ["leaderboard-rankings"] }],
  registry: ["leaderboard-rankings"],
  props: [
    {
      title: "LeaderboardRankings",
      rows: [
        { name: "entries", type: "{ id, name, value, avatar?, note?, previousRank? }[]", default: "required", description: "Everyone, in any order. `previousRank` drives the movement mark; `null` marks someone new; left out, no mark." },
        { name: "label", type: "string", default: "required", description: "Names the list: \"December distance\"." },
        { name: "format / unit", type: "(n) => string / string", default: "grouped integers / -", description: "How a score reads, and the unit in spoken text." },
        { name: "you", type: "string", description: "The reader's id: their row is tinted, tagged You, always shown, and sticks in view in a scrolling box." },
        { name: "top / around", type: "number / number", default: "5 / 1", description: "Rows always shown from the top, and on each side of yours. Everything else folds into Show ranks rows. A fold of one row just shows it." },
        { name: "maxHeight", type: "number", description: "Caps the height in px and scrolls the list. Without row buttons the box itself takes focus so the keyboard can scroll it." },
        { name: "onSelect", type: "(entry & { rank }) => void", description: "Makes each row a button, such as to open a profile." },
        { name: "movement", type: "boolean", default: "true", description: "Show the movement column." },
        { name: "announce", type: "boolean", default: "true", description: "Read a change to your place once (\"You are now 9th, up 5 places.\"). Never on load." },
      ],
    },
  ],
  handles: [
    "Ranks come from the podium's rankEntries: equal scores share a rank and the next one skips (1, 2, 2, 4), tied rows say \"tied\" to screen readers, and a fold of people who all share one rank reads \"Show 3 tied at 8th\".",
    "Movement is quiet: up is green with a count, down is grey, no change is a dash, and someone new gets a New tag. Nothing is red, and the reader's row never shows a gap to the person above.",
    "Your row is always shown with its neighbours, and in a scrolling box it is sticky at both edges, so it stays in view while you scroll through the leaders.",
    "Show ranks rows open in place and stay open across updates; focus moves to the first person they reveal because the fold button goes away. A focused row that folds away on an update hands focus to its fold.",
    "Each row reads as one sentence (\"14th: Noor Abbas, 233 km, up 1 place, you\") while the visual columns are hidden from screen readers.",
    "Rows are keyed by person and glide to their new place with the shared FLIP when the standings change.",
  ],
  states: [
    { state: "Standings change", moves: "Rows glide to their new place; scores roll their changed digits", timing: "410ms; 420ms" },
    { state: "Fold opened", moves: "The hidden rows appear in place; focus moves to the first", timing: "—" },
    { state: "Reduced motion", moves: "Rows and digits change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "leaderboard-podium", title: "Leaderboard Podium", note: "The top three on a podium above this list." },
    { slug: "model-leaderboard", title: "Model Leaderboard", note: "For ranking AI models by score with intervals, cost and latency columns." },
  ],
  notes: [
    {
      title: "Rankings without pressure",
      paragraphs: [
        "Rank people only where they opted in, show the reader's own place in neutral words, and keep falling places grey. Weekly or monthly boards that reset give everyone a fresh start; all-time boards mostly reward whoever started first.",
      ],
    },
    {
      title: "Why not a variant of Model Leaderboard",
      paragraphs: ["Model Leaderboard is a sortable table of AI models with confidence intervals, win rates, cost and latency. A board of people shares none of those columns; what it needs is a pinned own row, folded stretches and avatars, so it is its own item."],
    },
  ],
  whenToUse: ["A board with more people than fit on screen, where each reader cares most about the leaders and their own place.", "A ranked list under a podium."],
  whenNotToUse: ["Just the top three: use [Leaderboard Podium](/docs/leaderboard-podium).", "Comparing AI models across metrics: use [Model Leaderboard](/docs/model-leaderboard).", "People who did not choose to be ranked."],
};

export default meta;
