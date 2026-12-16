import type { BudgetDepartment, BudgetWindow } from "@/components/ui/some-uiux/budget-variance/budget-variance";

/** An invented software company's operating budget, closed through November 2026. */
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
    id: "rnd",
    name: "Research and development",
    owner: { name: "Ines Varga" },
    lines: [
      line("payroll", "Payroll and benefits", 968_000, [0.968, 0.981, 0.992]),
      line("compute", "Compute and hosting", 174_000, [1.214, 1.162, 1.071]),
      line("contract", "Contract engineering", 88_000, [0.952, 1.034, 1.018]),
      line("tooling", "Developer tooling", 46_500, [1.071, 1.046, 1.012]),
      line("events", "Conferences and travel", 13_000, [1.246, 0.884, 0.931]),
    ],
  },
  {
    id: "sales",
    name: "Field sales",
    owner: { name: "Tomás Reyes" },
    lines: [
      line("payroll", "Payroll and commission", 512_000, [1.094, 1.061, 1.032]),
      line("travel", "Customer travel", 61_000, [1.183, 1.122, 1.054]),
      line("crm", "Sales software", 24_000, [1.0, 1.0, 1.004]),
    ],
  },
  {
    id: "growth",
    name: "Brand and growth",
    owner: { name: "Aiko Brandt" },
    lines: [
      line("media", "Paid media", 318_000, [0.914, 0.948, 1.026]),
      line("content", "Content and video", 72_000, [0.87, 0.902, 0.958]),
      line("events", "Field events", 96_000, [1.012, 1.288, 1.074]),
    ],
  },
  {
    id: "support",
    name: "Customer support",
    owner: { name: "Kwame Asante" },
    lines: [
      line("payroll", "Payroll and benefits", 286_000, [1.041, 1.036, 1.018]),
      line("outsourced", "Overflow agents", 52_000, [1.296, 1.174, 1.083]),
      line("helpdesk", "Help desk software", 18_500, [1.0, 1.0, 0.997]),
    ],
  },
  {
    id: "design",
    name: "Design studio",
    owner: { name: "Lea Fontaine" },
    lines: [
      line("payroll", "Payroll and benefits", 214_000, [1.003, 0.998, 0.996]),
      line("research", "User research", 21_000, [0.962, 1.081, 0.94]),
    ],
  },
  {
    id: "ops",
    name: "Finance and operations",
    owner: { name: "Dev Malhotra" },
    lines: [
      line("payroll", "Payroll and benefits", 168_000, [1.012, 1.009, 1.002]),
      line("audit", "Audit and legal", 54_000, [1.356, 1.214, 1.048]),
      line("insurance", "Insurance", 22_000, [1.0, 1.0, 1.0]),
    ],
  },
  {
    id: "talent",
    name: "Talent",
    owner: { name: "Noor Haddad" },
    lines: [
      line("recruiting", "Recruiting fees", 64_000, [0.612, 0.744, 0.881]),
      line("learning", "Learning budget", 31_000, [0.824, 0.79, 0.912]),
      line("offsites", "Team offsites", 42_000, [0.9, 1.152, 0.968]),
    ],
  },
];
