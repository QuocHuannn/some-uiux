/** Types, sample guides and search for the Support Widget. The sample is invented: a meal-planning app's help. */

export type GuideBlock = { kind: "text"; text: string } | { kind: "tips"; items: string[] };

export interface HelpGuide {
  id: string;
  title: string;
  /** One line under the title in lists. */
  summary: string;
  topic: string;
  /** Reading time in minutes. */
  minutes: number;
  /** Preformatted, such as "Dec 2". */
  updated: string;
  body: GuideBlock[];
}

export interface SupportAgent {
  name: string;
  avatar?: string;
}

export const SAMPLE_TEAM: SupportAgent[] = [{ name: "Inès Varga" }, { name: "Teodor Lind" }, { name: "Malia Fonoti" }];

export const SAMPLE_GUIDES: HelpGuide[] = [
  {
    id: "swap",
    title: "Swap a recipe and keep your shopping list",
    summary: "Ingredients you already bought stay ticked when a dinner changes.",
    topic: "Planning",
    minutes: 2,
    updated: "Dec 2",
    body: [
      { kind: "text", text: "Open the day in your plan and pick Swap. The list keeps anything you have ticked and only adds what the new recipe needs." },
      { kind: "tips", items: ["Swaps inside the same week never remove ticked items.", "Leftover ingredients are suggested first when you browse.", "Undo is available for ten seconds after a swap."] },
    ],
  },
  {
    id: "household",
    title: "Plan meals together with your household",
    summary: "Invite up to five people to edit the same week.",
    topic: "Sharing",
    minutes: 3,
    updated: "Nov 21",
    body: [
      { kind: "text", text: "From Settings, choose Household and send an invite link. Everyone you add sees the same plan and the same list, and changes appear for all of them within a few seconds." },
      { kind: "tips", items: ["Only the owner can change the number of servings.", "Each person can hide recipes they dislike from suggestions."] },
    ],
  },
  {
    id: "season",
    title: "Why an ingredient is marked out of season",
    summary: "Seasonal tags follow the region in your profile.",
    topic: "Recipes",
    minutes: 1,
    updated: "Oct 30",
    body: [{ kind: "text", text: "We tag produce by month for the region set in your profile. Move to another region and the tags follow; the recipe itself never changes." }],
  },
  {
    id: "print",
    title: "Print your shopping list by aisle",
    summary: "Group items the way your shop lays them out.",
    topic: "Lists",
    minutes: 2,
    updated: "Dec 9",
    body: [
      { kind: "text", text: "Open the list, choose Print and pick Group by aisle. The order is saved for the next time you print." },
      { kind: "tips", items: ["Drag aisles to match your shop.", "Ticked items are left off the printout."] },
    ],
  },
  {
    id: "servings",
    title: "Set the servings for every week at once",
    summary: "One number updates every recipe and the list.",
    topic: "Planning",
    minutes: 1,
    updated: "Nov 4",
    body: [{ kind: "text", text: "In Settings, under Plan, change Default servings. Weeks you already planned keep their numbers unless you choose Apply to planned weeks." }],
  },
  {
    id: "pause",
    title: "Pause deliveries while you travel",
    summary: "Skip up to six weeks without losing your plan.",
    topic: "Billing",
    minutes: 2,
    updated: "Dec 11",
    body: [
      { kind: "text", text: "Choose the weeks to skip from the calendar in Billing. Nothing is charged for a skipped week, and your saved recipes and lists stay where they are." },
      { kind: "tips", items: ["Skips can be changed until Thursday at noon for the next week.", "A reminder goes out two days before deliveries restart."] },
    ],
  },
];

export const SAMPLE_SUGGESTED = ["swap", "print", "pause"];

/** Guides whose title, summary or topic contain every word of the query, best title matches first. */
export function searchGuides(guides: HelpGuide[], query: string): HelpGuide[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hay = (g: HelpGuide) => `${g.title} ${g.summary} ${g.topic}`.toLowerCase();
  return guides
    .filter((g) => words.every((w) => hay(g).includes(w)))
    .map((g) => ({ g, score: words.filter((w) => g.title.toLowerCase().includes(w)).length }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.g);
}

/** The simulated team's answer when no `onSend` is wired. */
export function sampleReply(message: string): string {
  if (/pause|skip|travel|holiday/i.test(message)) return "You can skip weeks from Billing, up to six in a row. Want me to pause next week for you?";
  if (/print|list|aisle/i.test(message)) return "Printing by aisle is under List, then Print. Tell me your shop and I'll suggest an aisle order.";
  return "Thanks, I'm looking into it now. I'll reply here, and by email if you close this.";
}
