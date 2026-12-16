import type { RaceFrame, RaceGroup, RaceItem } from "@/components/ui/some-uiux/race-bar-chart/race-bar-chart";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const GROUPS: RaceGroup[] = [
  { id: "support", label: "Support" },
  { id: "finance", label: "Finance" },
  { id: "sales", label: "Sales" },
  { id: "eng", label: "Engineering" },
];

/** Agent templates with a launch month, first-month runs and monthly growth: early leaders, late fast climbers. */
const TEMPLATES: (RaceItem & { launch: number; base: number; growth: number })[] = [
  { id: "triage", label: "Inbox triage", group: "support", launch: 0, base: 21000, growth: 0.04 },
  { id: "deflect", label: "Ticket deflection", group: "support", launch: 0, base: 16000, growth: 0.07 },
  { id: "invoice", label: "Invoice matcher", group: "finance", launch: 1, base: 9000, growth: 0.17 },
  { id: "expense", label: "Expense auditor", group: "finance", launch: 3, base: 7000, growth: 0.13 },
  { id: "research", label: "Lead researcher", group: "sales", launch: 0, base: 18000, growth: 0.02 },
  { id: "coach", label: "Call coach", group: "sales", launch: 4, base: 12000, growth: 0.21 },
  { id: "review", label: "Code reviewer", group: "eng", launch: 0, base: 11000, growth: 0.11 },
  { id: "notes", label: "Release notes writer", group: "eng", launch: 2, base: 6000, growth: 0.09 },
  { id: "tests", label: "Test writer", group: "eng", launch: 5, base: 15000, growth: 0.16 },
  { id: "contract", label: "Contract checker", group: "finance", launch: 1, base: 5000, growth: 0.06 },
  { id: "summary", label: "Meeting summarizer", group: "sales", launch: 0, base: 9500, growth: 0.05 },
  { id: "churn", label: "Churn watcher", group: "support", launch: 6, base: 14000, growth: 0.12 },
];

export const ITEMS: RaceItem[] = TEMPLATES.map(({ id, label, group }) => ({ id, label, group }));

/** Runs so far this year (cumulative), month by month. A gentle seasonal dip in August. */
export const FRAMES: RaceFrame[] = (() => {
  const totals = new Map(TEMPLATES.map((t) => [t.id, 0]));
  return MONTHS.map((period, m) => {
    for (const t of TEMPLATES) {
      if (m < t.launch) continue;
      const season = m === 7 ? 0.82 : 1;
      totals.set(t.id, totals.get(t.id)! + Math.round(t.base * (1 + t.growth) ** (m - t.launch) * season));
    }
    return { period, values: Object.fromEntries(totals) };
  });
})();

export const runs = (v: number) => (v >= 1e6 ? `${Number((v / 1e6).toFixed(2))}M` : v >= 1e3 ? `${Number((v / 1e3).toFixed(v >= 1e5 ? 0 : 1))}k` : String(Math.round(v)));
