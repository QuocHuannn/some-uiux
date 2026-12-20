import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "leaderboard-podium",
  title: "Leaderboard Podium",
  description:
    "The top three of a leaderboard on a podium: second, first and third on stepped plinths in silver, gold and bronze tones, a crown over first, names and scores with rolling digits. The plinths rise on arrival with first landing last; when the standings change, people glide to their new plinth and the new top three is announced politely. Ties share a rank, and the reader's own place shows below in neutral words, never as a deficit.",
  section: "Blocks",
  category: "Engagement",
  usedFor: ["Challenges, contests and weekly leaderboards", "Team or class rankings on a dashboard card", "The header of a longer ranking table"],
  examples: [{ title: "Leaderboard Podium", controls: ["Standings", "Monday Wednesday Friday", "Your place", "Below On it Off", "Size", "Page Card"], registry: ["leaderboard-podium"] }],
  registry: ["leaderboard-podium"],
  props: [
    {
      title: "LeaderboardPodium",
      rows: [
        { name: "entries", type: "{ id, name, value, avatar? }[]", default: "required", description: "Everyone or just the leaders, in any order. Sorted by value here; the top three stand on the podium." },
        { name: "label", type: "string", default: "required", description: "Names the podium list: \"Top readers\"." },
        { name: "format / unit", type: "(n) => string / string", default: "grouped integers / -", description: "How a value reads, and the unit in spoken names and the your-place line." },
        { name: "highlight", type: "string", description: "The reader's id: their place on the podium gets a You tag." },
        { name: "you", type: "{ rank, value, total?, note?, name?, avatar? }", description: "The reader's place when they are not on the podium, in one neutral line under it." },
        { name: "announce", type: "boolean", default: "true", description: "Read the new top three once when the order changes; never on load." },
        { name: "size", type: "\"md\" | \"sm\"", default: "\"md\"", description: "A page, or a narrow card." },
      ],
    },
    {
      title: "rankEntries(entries)",
      rows: [{ name: "returns", type: "(T & { rank })[]", description: "Sorted by value with standard competition ranks: equal values share a rank and the next rank skips (1, 2, 2, 4)." }],
    },
  ],
  handles: [
    "People are keyed by id and plinths by place, so a change in standings glides a person from one plinth to another instead of swapping names in place.",
    "A tie shares its rank: both get the same number and ring, and the spoken names say so. The podium has three places: when more than three people share the top ranks, the first three in your order stand on it, so show the full list beside it for that case.",
    "Fewer than three people: the empty plinths stay as a quiet stage, hidden from assistive tech.",
    "Your place below the podium is one neutral line (rank, total, value and your own note); it never shows a gap as a loss.",
    "The new top three is announced once per change in one sentence; the podium is a list that reads first, second, third (the grid stands them second, first, third), each item carrying its rank, name and score.",
    "Long names truncate with the full name on hover; three columns fit a 390px phone.",
    "Tier tones carry their values as fallbacks, so they show in an app that installs only this item.",
  ],
  states: [
    { state: "Arrival", moves: "Plinths rise from the floor, third then second then first; people settle on top; the crown pops", timing: "420ms each, 90ms apart; 280ms; 670ms pop" },
    { state: "Standings change", moves: "Each person glides to their new plinth; changed digits roll", timing: "410ms glide; 420ms" },
    { state: "Reduced motion", moves: "Everything is in place at once; values change without rolling", timing: "0ms" },
  ],
  worksWith: [
    { slug: "model-leaderboard", title: "Model Leaderboard", note: "Ranking AI models with confidence intervals, cost and latency in a table." },
    { slug: "streak-calendar", title: "Streak Calendar", note: "Personal consistency next to a shared ranking." },
  ],
  notes: [
    {
      title: "Rankings without pressure",
      paragraphs: ["Show the reader's own place in their own terms (a personal best, a pace) rather than how far behind they are, let them hide from a public board, and rank effort over raw talent where you can. The podium's own copy stays neutral; keep your note in the same tone."],
    },
  ],
  whenToUse: ["A friendly contest where the top three deserve a moment, with the rest in a list below."],
  whenNotToUse: ["Comparing models or systems on several measures: use [Model Leaderboard](/docs/model-leaderboard).", "Rankings people did not opt into, such as staff productivity: a podium turns a metric into a contest."],
};

export default meta;
