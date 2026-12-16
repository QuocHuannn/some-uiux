import type { BudgetDepartment, BudgetWindow } from "@/components/ui/some-uiux/budget-variance/budget-variance";

/** An invented coffee roaster with a roastery, four cafés and an online shop: operating budget closed through November 2026. */
export const WINDOWS: BudgetWindow[] = [
  { id: "month", label: "Month", caption: "November 2026", phrase: "in November" },
  { id: "quarter", label: "Quarter", caption: "Fourth quarter to date, October and November", phrase: "in the fourth quarter so far" },
  { id: "ytd", label: "Year to date", caption: "January to November 2026", phrase: "so far this year" },
];

/** Months in each window: the budget of a line is its monthly plan times this. */
const SPAN: Record<string, number> = { month: 1, quarter: 2, ytd: 11 };

/** A line from its monthly plan and how actual compares with plan in each window (1.08 is 8% over). */
function line(id: string, name: string, monthly: number, [m, q, y]: [number, number, number]) {
  const f: Record<string, number> = { month: m, quarter: q, ytd: y };
  const budget: Record<string, number> = {};
  const actual: Record<string, number> = {};
  for (const w of Object.keys(SPAN)) {
    budget[w] = monthly * SPAN[w]!;
    actual[w] = Math.round(monthly * SPAN[w]! * f[w]!);
  }
  return { id, name, budget, actual };
}

export const DEPARTMENTS: BudgetDepartment[] = [
  {
    id: "cafes",
    name: "Cafés",
    owner: { name: "Ines Varga" },
    lines: [
      line("wages", "Barista wages", 118_000, [1.062, 1.041, 1.019]),
      line("rent", "Shop leases", 64_000, [1.0, 1.0, 1.0]),
      line("dairy", "Milk and pastries", 37_500, [1.138, 1.097, 1.044]),
      line("cards", "Card processing", 8_200, [0.946, 0.968, 0.987]),
    ],
  },
  {
    id: "roastery",
    name: "Roastery",
    owner: { name: "Kwame Asante" },
    lines: [
      line("green", "Green coffee", 142_000, [1.174, 1.121, 1.058]),
      line("energy", "Gas and power", 18_500, [0.912, 0.934, 0.978]),
      line("packaging", "Bags and labels", 26_000, [1.006, 1.028, 1.011]),
      line("upkeep", "Roaster servicing", 9_000, [0.41, 0.705, 1.132]),
    ],
  },
  {
    id: "online",
    name: "Online shop",
    owner: { name: "Aiko Brandt" },
    lines: [
      line("shipping", "Parcel shipping", 19_400, [1.215, 1.164, 1.073]),
      line("ads", "Search and social ads", 12_500, [0.872, 0.93, 0.981]),
      line("discounts", "Subscriber discounts", 6_800, [1.044, 1.02, 0.996]),
    ],
  },
  {
    id: "wholesale",
    name: "Wholesale",
    owner: { name: "Dev Malhotra" },
    lines: [
      line("reps", "Account managers", 22_000, [1.0, 0.996, 0.998]),
      line("vans", "Delivery vans", 14_800, [1.087, 1.112, 1.046]),
      line("samples", "Trade samples", 3_600, [0.62, 0.81, 0.902]),
    ],
  },
  {
    id: "office",
    name: "Head office",
    owner: { name: "Noor Haddad" },
    lines: [
      line("salaries", "Office salaries", 46_000, [0.998, 1.003, 1.001]),
      line("accounts", "Bookkeeping and tax", 7_500, [1.32, 1.18, 1.041]),
      line("software", "Software subscriptions", 4_900, [1.0, 1.0, 1.006]),
    ],
  },
];
