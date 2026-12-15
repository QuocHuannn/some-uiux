import type { FeatureRequest } from "@/components/ui/some-uiux/feature-voting/feature-voting";

/** Requests for a meal-planning app. */
export const MEAL_IDEAS: FeatureRequest[] = [
  { id: "scale", title: "Scale recipes by number of servings", details: "Cooking for two from a recipe written for six means a lot of mental maths.", votes: 318, status: "planned", area: "Recipes", comments: 41, createdAt: "2026-10-02", trend: 22 },
  { id: "offline", title: "Shopping list that works offline", details: "The store basement has no signal, so the list never loads.", votes: 276, status: "progress", area: "Mobile", comments: 33, createdAt: "2026-09-14", trend: 9 },
  { id: "pantry", title: "Remind me before pantry items expire", votes: 190, status: "review", area: "Pantry", comments: 18, createdAt: "2026-11-21", trend: 47 },
  { id: "units", title: "Switch between metric and cups", votes: 152, status: "shipped", area: "Recipes", comments: 12, createdAt: "2026-08-03", trend: 2 },
  { id: "share", title: "Share a weekly plan with my household", details: "Everyone should see what's for dinner and add to the list.", votes: 133, status: "planned", area: "Planner", comments: 27, createdAt: "2026-11-30", trend: 31 },
  { id: "nutrition", title: "Show protein and fibre per serving", votes: 64, status: "review", area: "Recipes", comments: 6, createdAt: "2026-12-09", trend: 18 },
];

const AREAS = ["Recipes", "Mobile", "Planner", "Pantry", "Account", "Integrations"];
const STATUSES = ["review", "planned", "progress", "shipped"] as const;
const TOPICS = ["Batch-cook mode with freezer labels", "Import recipes from a photo of a cookbook page", "Leftover suggestions from what is in the fridge", "Dark mode for the cooking screen", "Timer per recipe step", "Print a weekly plan on one page", "Budget per week with price estimates", "Kid-friendly filter", "Seasonal produce calendar", "Swap an ingredient for an allergy", "Voice control while cooking", "Grocery delivery handoff", "Family member profiles with dislikes", "Calendar sync for planned meals", "Meal prep checklist for Sunday", "Notes on a recipe that only I can see", "Rate a recipe after cooking it", "Pantry barcode scanner", "Group recipes into cookbooks", "Watch a step as a short clip"];

/** Twenty-four ideas for the many-items case. */
export const MANY_IDEAS: FeatureRequest[] = [
  ...MEAL_IDEAS,
  ...TOPICS.slice(0, 18).map((title, i) => ({
    id: `m${i}`,
    title,
    votes: 40 + ((i * 37) % 210),
    status: STATUSES[i % 4],
    area: AREAS[i % AREAS.length],
    comments: (i * 7) % 23,
    createdAt: `2026-${String(1 + (i % 11)).padStart(2, "0")}-${String(1 + ((i * 3) % 27)).padStart(2, "0")}`,
    trend: (i * 11) % 40,
  })),
];

export const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });
